"""Timed chores: services, notifications, Android dismissal, state view."""

from __future__ import annotations

from datetime import timedelta

from homeassistant.core import Context
from homeassistant.exceptions import ServiceValidationError
import pytest
from pytest_homeassistant_custom_component.common import async_fire_time_changed

from custom_components.chore_nag.const import DOMAIN
from custom_components.chore_nag.notify_bridge import (
    parse_action,
    parse_cleared_timer,
    timer_clear_payload,
    timer_payload,
)


async def call(hass, service, data, user_id, return_response=False):
    return await hass.services.async_call(
        DOMAIN, service, data, blocking=True, context=Context(user_id=user_id), return_response=return_response
    )


async def start(hass, user_id, name="Clean garage"):
    response = await call(hass, "start_timer", {"name": name}, user_id, return_response=True)
    return response["timer_id"]


async def advance(hass, frozen_time, delta):
    frozen_time.tick(delta)
    async_fire_time_changed(hass)
    await hass.async_block_till_done(wait_background_tasks=True)


def test_timer_payload():
    from datetime import UTC, datetime

    p = timer_payload("t1", "Clean garage", datetime(2026, 11, 10, 18, 0, tzinfo=UTC), "person.ann", resend=True)
    assert p["title"] == "⏱ Clean garage"
    d = p["data"]
    assert d["tag"] == "chore_nag_timer_t1"
    assert d["persistent"] and d["sticky"] and d["alert_once"] and d["chronometer"]
    assert d["when"] == int(datetime(2026, 11, 10, 18, 0, tzinfo=UTC).timestamp())
    assert d["push"] == {"interruption-level": "passive"}
    assert d["actions"][0] == {"action": "CHORE_NAG_TIMER_STOP::t1::person.ann", "title": "Stop"}
    assert d["actions"][1]["uri"] == "/chore-nag?timer=t1"
    assert parse_action("CHORE_NAG_TIMER_STOP::t1::person.ann") == ("timer_stop", "t1", "person.ann")
    assert parse_cleared_timer("chore_nag_timer_t1") == "t1"
    assert parse_cleared_timer("chore_nag_abc") is None


async def test_name_required(hass, coordinator, hass_admin_user):
    with pytest.raises(ServiceValidationError):
        await call(hass, "start_timer", {"name": "  "}, hass_admin_user.id)


async def test_start_notifies_resends_and_stop_from_notification(
    hass, coordinator, notify_calls, frozen_time, hass_admin_user
):
    timer_id = await start(hass, hass_admin_user.id)
    timer = coordinator.house.state.timers[timer_id]
    assert notify_calls["ann"][-1].data == timer_payload(timer_id, "Clean garage", timer.started_at, "person.ann", False)

    await advance(hass, frozen_time, timedelta(minutes=3))
    assert notify_calls["ann"][-1].data["data"]["push"] == {"interruption-level": "passive"}
    sent = len(notify_calls["ann"])

    # Android: dismissed -> back right away
    await advance(hass, frozen_time, timedelta(minutes=1))
    hass.bus.async_fire("mobile_app_notification_cleared", {"tag": f"chore_nag_timer_{timer_id}"})
    await hass.async_block_till_done(wait_background_tasks=True)
    assert len(notify_calls["ann"]) == sent + 1

    await advance(hass, frozen_time, timedelta(minutes=36))
    hass.bus.async_fire("mobile_app_notification_action", {"action": f"CHORE_NAG_TIMER_STOP::{timer_id}::person.ann"})
    await hass.async_block_till_done(wait_background_tasks=True)
    scores = coordinator.house.state.scores
    assert scores.points["person.ann"] == 20.0  # 40 min x 0.5
    assert scores.initiative["person.ann"] == 1.0
    assert notify_calls["ann"][-1].data == timer_clear_payload(timer_id)


async def test_stop_with_end_and_edit_later(hass, coordinator, frozen_time, hass_admin_user):
    timer_id = await start(hass, hass_admin_user.id)
    started = coordinator.house.state.timers[timer_id].started_at
    await advance(hass, frozen_time, timedelta(hours=8))
    await call(hass, "stop_timer", {"timer_id": timer_id, "ended_at": (started + timedelta(hours=1)).isoformat()}, hass_admin_user.id)
    assert coordinator.house.state.scores.points["person.ann"] == 30.0
    await call(hass, "set_timer_end", {"timer_id": timer_id, "ended_at": (started + timedelta(minutes=30)).isoformat()}, hass_admin_user.id)
    assert coordinator.house.state.scores.points["person.ann"] == 15.0
    with pytest.raises(ServiceValidationError):
        await call(hass, "set_timer_end", {"timer_id": timer_id, "ended_at": (started - timedelta(minutes=1)).isoformat()}, hass_admin_user.id)


async def test_cancel_and_state(hass, coordinator, notify_calls, hass_ws_client, hass_admin_user):
    timer_id = await start(hass, hass_admin_user.id)
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "chore_nag/state"})
    state = (await client.receive_json())["result"]
    assert state["timers"] == [
        {
            "id": timer_id,
            "participant": "person.ann",
            "chore_id": None,
            "name": "Clean garage",
            "started_at": coordinator.house.state.timers[timer_id].started_at.isoformat(),
            "ended_at": None,
            "points": 0.0,
            "members": [
                {"participant": "person.ann", "joined_at": coordinator.house.state.timers[timer_id].started_at.isoformat(), "points": 0.0}
            ],
        }
    ]
    await call(hass, "cancel_timer", {"timer_id": timer_id}, hass_admin_user.id)
    assert coordinator.house.state.timers == {}
    assert notify_calls["ann"][-1].data == timer_clear_payload(timer_id)
