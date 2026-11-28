"""Companion app notifications and notification actions."""

from __future__ import annotations

from datetime import timedelta
import logging

from pytest_homeassistant_custom_component.common import async_capture_events, async_fire_time_changed

from custom_components.chore_nag.const import STORAGE_KEY
from custom_components.chore_nag.notify_bridge import clear_payload, nag_payload, parse_action

from .conftest import create_recurring

EXPECTED_PAYLOAD = {
    "title": "chore-nag",
    "message": "Bathroom needs doing",
    "data": {
        "tag": "chore_nag_abc",
        "persistent": True,
        "sticky": True,
        "push": {"interruption-level": "time-sensitive"},
        "actions": [
            {"action": "CHORE_NAG_DONE::abc::person.ann", "title": "Done"},
            {"action": "CHORE_NAG_SNOOZE::abc::person.ann", "title": "Snooze"},
            {"action": "URI", "title": "Open", "uri": "/chore-nag?chore=abc"},
        ],
    },
}


def test_nag_payload_exact():
    assert nag_payload("abc", "Bathroom", "person.ann") == EXPECTED_PAYLOAD


def test_clear_payload():
    assert clear_payload("abc") == {"message": "clear_notification", "data": {"tag": "chore_nag_abc"}}


def test_parse_action():
    assert parse_action("CHORE_NAG_DONE::abc::person.ann") == ("done", "abc", "person.ann")
    assert parse_action("CHORE_NAG_SNOOZE::abc::person.bob") == ("snooze", "abc", "person.bob")
    assert parse_action("URI") is None
    assert parse_action("CHORE_NAG_DONE::abc") is None
    assert parse_action("OTHER::abc::person.ann") is None


async def _nag(hass, coordinator, frozen_time):
    chore = await create_recurring(coordinator)
    when = chore.nag.next_nag_at
    frozen_time.move_to(when)
    async_fire_time_changed(hass, when)
    await hass.async_block_till_done(wait_background_tasks=True)
    return chore


async def test_nag_sends_notification(hass, coordinator, notify_calls, frozen_time):
    events = async_capture_events(hass, "chore_nag_nag_sent")
    chore = await _nag(hass, coordinator, frozen_time)
    assert len(notify_calls["ann"]) == 1
    assert notify_calls["ann"][0].data == nag_payload(chore.id, "Bathroom", "person.ann")
    assert notify_calls["bob"] == []
    assert [e.data for e in events] == [{"chore_id": chore.id, "participant": "person.ann"}]


async def test_done_action_completes(hass, coordinator, notify_calls, frozen_time):
    chore = await _nag(hass, coordinator, frozen_time)
    hass.bus.async_fire("mobile_app_notification_action", {"action": f"CHORE_NAG_DONE::{chore.id}::person.ann"})
    await hass.async_block_till_done(wait_background_tasks=True)
    assert coordinator.house.state.scores.points["person.ann"] == 30
    assert notify_calls["ann"][-1].data == clear_payload(chore.id)


async def test_snooze_action(hass, coordinator, notify_calls, frozen_time):
    chore = await _nag(hass, coordinator, frozen_time)
    hass.bus.async_fire("mobile_app_notification_action", {"action": f"CHORE_NAG_SNOOZE::{chore.id}::person.ann"})
    await hass.async_block_till_done(wait_background_tasks=True)
    ann = coordinator.house.state.participants["person.ann"]
    assert ann.snoozed_until is not None
    assert coordinator.house.state.scores.initiative["person.ann"] == -0.5
    assert notify_calls["ann"][-1].data == clear_payload(chore.id)


async def test_stale_action_ignored(hass, coordinator, notify_calls):
    hass.bus.async_fire("mobile_app_notification_action", {"action": "CHORE_NAG_DONE::gone::person.ann"})
    hass.bus.async_fire("mobile_app_notification_action", {"action": "CHORE_NAG_DONE::gone::person.zed"})
    await hass.async_block_till_done(wait_background_tasks=True)
    assert coordinator.house.state.scores.points == {}


async def test_announce_sent_to_everyone(hass, coordinator, notify_calls, frozen_time):
    from custom_components.chore_nag.core import Effects

    await coordinator.async_run(lambda h, now: Effects(announce=["Hello house"]))
    assert notify_calls["ann"][-1].data == {"title": "chore-nag", "message": "Hello house"}
    assert notify_calls["bob"][-1].data == {"title": "chore-nag", "message": "Hello house"}


async def test_missing_notify_service_logged(hass, coordinator, notify_calls, frozen_time, caplog, hass_storage):
    hass.services.async_remove("notify", "mobile_app_ann")
    with caplog.at_level(logging.WARNING):
        chore = await _nag(hass, coordinator, frozen_time)
    assert "notify.mobile_app_ann" in caplog.text
    assert coordinator.house.state.chores[chore.id].nag.last_recipient == "person.ann"
    later = chore.nag.last_sent_at + timedelta(seconds=5)
    frozen_time.move_to(later)
    async_fire_time_changed(hass, later)
    await hass.async_block_till_done(wait_background_tasks=True)
    stored = hass_storage[STORAGE_KEY]["data"]
    assert stored["chores"][0]["nag"]["last_recipient"] == "person.ann"
