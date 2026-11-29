"""Websocket API (contract: Websocket commands) and panel registration."""

from __future__ import annotations

import re
from datetime import UTC, datetime, timedelta

from homeassistant.core import Context

from custom_components.chore_nag.const import DOMAIN
from custom_components.chore_nag.core import Effects, SkipEntry

from .conftest import create_recurring, make_options

STATE_KEYS = {"me", "participants", "chores", "scores", "hall_of_fame", "settings", "timers"}
CHORE_KEYS = {
    "id", "name", "area", "points", "schedule", "nag_window", "status", "due_at", "last_completed_at",
    "impossible", "last_recipient", "early_fraction", "leeway_hours",
    "points_per_minute", "timed", "timer_id", "pending_nags",
}


async def _ws(hass_ws_client, hass, msg):
    client = await hass_ws_client(hass)
    await client.send_json_auto_id(msg)
    response = await client.receive_json()
    assert response["success"], response
    return response["result"]


async def test_state_matches_contract(hass, coordinator, hass_ws_client, hass_admin_user):
    parent = await create_recurring(coordinator, name="Load washing")
    await hass.services.async_call(
        DOMAIN, "create_chore",
        {"name": "Hang clothes", "points": 5, "schedule_type": "triggered", "delay_hours": 2, "parent_id": parent.id,
         "nag_window": {"weekdays": [6, 0], "start": "19:00", "end": "22:00"}},
        blocking=True, context=Context(user_id=hass_admin_user.id),
    )
    await hass.services.async_call(
        DOMAIN, "mark_impossible", {"chore_id": parent.id, "return_after": "3d", "reason": "broken"},
        blocking=True, context=Context(user_id=hass_admin_user.id),
    )
    await hass.services.async_call(
        DOMAIN, "create_chore", {"name": "Load dishwasher", "points": 5, "schedule_type": "manual"},
        blocking=True, context=Context(user_id=hass_admin_user.id),
    )
    state = await _ws(hass_ws_client, hass, {"type": "chore_nag/state"})
    assert set(state) == STATE_KEYS
    assert state["me"] == "person.ann"
    assert state["participants"] == [
        {"id": "person.ann", "name": "Ann", "user_id": hass_admin_user.id, "home": True, "availability": "available"},
        {"id": "person.bob", "name": "Bob", "user_id": "ub", "home": False, "availability": "available"},
    ]
    chores = {c["name"]: c for c in state["chores"]}
    for chore in chores.values():
        assert set(chore) == CHORE_KEYS
    wash = chores["Load washing"]
    assert wash["schedule"] == {"type": "recurring", "interval_days": 7}
    assert wash["status"] == "impossible"
    assert wash["nag_window"] is None
    assert wash["impossible"] == {
        "by": "person.ann", "at": "2026-11-10T18:00:00+00:00", "reason": "broken",
        "resume_at": "2026-11-13T18:00:00+00:00", "after_parent": False,
    }
    assert wash["due_at"] == "2026-11-10T18:00:00+00:00"
    assert wash["early_fraction"] == 1.0
    hang = chores["Hang clothes"]
    assert hang["schedule"] == {"type": "triggered", "delay_hours": 2, "parent_id": parent.id}
    assert hang["nag_window"] == {"weekdays": [0, 6], "start": "19:00", "end": "22:00"}
    assert hang["status"] == "not_due"
    assert hang["due_at"] is None
    assert hang["area"] is None
    assert hang["last_recipient"] is None
    assert hang["leeway_hours"] == 24
    dish = chores["Load dishwasher"]
    assert dish["schedule"] == {"type": "manual"}
    assert dish["status"] == "not_due" and dish["due_at"] is None
    assert dish["early_fraction"] == 1.0
    assert state["scores"] == {"month": "2026-11", "points": {}, "initiative": {}}
    assert state["hall_of_fame"] == []
    assert state["settings"] == {
        "skips_in_feed": False, "debug": False, "photo_bonus": 0.2, "nag_chance": 0.75, "timer_points_per_minute": 0.5, "return_options": ["1d", "3d", "1w", "after_parent"],
    }


async def test_state_me_null_for_non_participant(hass, coordinator, hass_ws_client, hass_admin_user):
    hass.states.async_set("person.ann", "home", {"friendly_name": "Ann", "user_id": "someone-else"})
    await hass.async_block_till_done(wait_background_tasks=True)
    state = await _ws(hass_ws_client, hass, {"type": "chore_nag/state"})
    assert state["me"] is None


async def test_early_fraction_after_completion(hass, coordinator, hass_ws_client, frozen_time):
    chore = await create_recurring(coordinator)
    await coordinator.async_run(lambda h, now: h.complete("person.ann", chore.id, now))
    client = await hass_ws_client(hass)  # authenticate before moving time past the token's expiry
    frozen_time.tick(timedelta(days=3.5))
    await client.send_json_auto_id({"type": "chore_nag/state"})
    state = (await client.receive_json())["result"]
    assert state["chores"][0]["early_fraction"] == 0.5
    assert state["chores"][0]["last_completed_at"] == "2026-11-10T18:00:00+00:00"


def _add_skip(at):
    def op(h, now):
        h.state.skips.append(SkipEntry(at, "person.bob", "c1", "Bathroom"))

    return op


async def test_feed_paging_and_skips(hass, coordinator, hass_ws_client, frozen_time, config_entry):
    for i in range(5):
        await create_recurring(coordinator, name=f"Chore {i}")
        frozen_time.tick(timedelta(minutes=1))
    await coordinator.async_run(_add_skip(datetime(2026, 11, 10, 18, 2, 30, tzinfo=UTC)))

    result = await _ws(hass_ws_client, hass, {"type": "chore_nag/feed", "limit": 2})
    entries = result["entries"]
    assert [e["chore_name"] for e in entries] == ["Chore 4", "Chore 3"]
    assert set(entries[0]) == {"at", "kind", "actor", "chore_id", "chore_name", "data"}
    assert entries[0]["kind"] == "chore_created"
    assert entries[0]["data"] == {"points": 30}

    result = await _ws(hass_ws_client, hass, {"type": "chore_nag/feed", "before": entries[-1]["at"]})
    assert [e["chore_name"] for e in result["entries"]] == ["Chore 2", "Chore 1", "Chore 0"]
    assert all(e["kind"] != "skip" for e in result["entries"])

    hass.config_entries.async_update_entry(config_entry, options=make_options(skips_in_feed=True))
    await hass.async_block_till_done(wait_background_tasks=True)
    result = await _ws(hass_ws_client, hass, {"type": "chore_nag/feed"})
    kinds = [(e["kind"], e["chore_name"]) for e in result["entries"]]
    assert kinds == [
        ("chore_created", "Chore 4"), ("chore_created", "Chore 3"), ("skip", "Bathroom"),
        ("chore_created", "Chore 2"), ("chore_created", "Chore 1"), ("chore_created", "Chore 0"),
    ]


async def test_feed_passes_update_changes_through(hass, coordinator, hass_ws_client):
    chore = await create_recurring(coordinator)
    await coordinator.async_run(
        lambda h, now: h.update_chore("person.ann", chore.id, {"points": 10, "area": "Hall"}, now)
    )
    result = await _ws(hass_ws_client, hass, {"type": "chore_nag/feed", "limit": 1})
    assert result["entries"][0]["kind"] == "chore_updated"
    assert result["entries"][0]["data"] == {"changes": {"points": [30, 10], "area": [None, "Hall"]}}


async def test_feed_limit_bounds(hass, coordinator, hass_ws_client):
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "chore_nag/feed", "limit": 201})
    response = await client.receive_json()
    assert not response["success"]


async def test_skips(hass, coordinator, hass_ws_client):
    await create_recurring(coordinator)
    await coordinator.async_run(_add_skip(datetime(2026, 11, 10, 17, 0, tzinfo=UTC)))
    await coordinator.async_run(_add_skip(datetime(2026, 11, 10, 17, 30, tzinfo=UTC)))
    result = await _ws(hass_ws_client, hass, {"type": "chore_nag/skips"})
    assert result["entries"] == [
        {"at": "2026-11-10T17:30:00+00:00", "kind": "skip", "actor": "person.bob", "chore_id": "c1",
         "chore_name": "Bathroom", "data": {}},
        {"at": "2026-11-10T17:00:00+00:00", "kind": "skip", "actor": "person.bob", "chore_id": "c1",
         "chore_name": "Bathroom", "data": {}},
    ]
    result = await _ws(hass_ws_client, hass, {"type": "chore_nag/skips", "limit": 1, "before": "2026-11-10T17:30:00Z"})
    assert [e["at"] for e in result["entries"]] == ["2026-11-10T17:00:00+00:00"]


async def test_subscribe_receives_changed(hass, coordinator, hass_ws_client, hass_admin_user):
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "chore_nag/subscribe"})
    response = await client.receive_json()
    assert response["success"]
    sub_id = response["id"]
    await hass.services.async_call(DOMAIN, "snooze", {}, blocking=True, context=Context(user_id=hass_admin_user.id))
    message = await client.receive_json()
    assert message == {"id": sub_id, "type": "event", "event": {"event": "changed"}}


async def test_panel_and_card_registered(hass, coordinator, config_entry):
    panels = hass.data["frontend_panels"]
    assert "chore-nag" in panels
    panel = panels["chore-nag"]
    assert panel.sidebar_title == "Chores"
    assert panel.sidebar_icon == "mdi:broom"
    assert panel.require_admin is False
    custom = panel.config["_panel_custom"]
    assert custom["name"] == "chore-nag-panel"
    assert re.fullmatch(r"/chore_nag_static/chore-nag-panel\.js\?v=[0-9a-f]{10}", custom["module_url"])
    assert any(
        re.fullmatch(r"/chore_nag_static/chore-nag-card\.js\?v=[0-9a-f]{10}", u)
        for u in hass.data["frontend_extra_module_url"].urls
    )
    assert await hass.config_entries.async_unload(config_entry.entry_id)
    assert "chore-nag" not in hass.data["frontend_panels"]


async def test_announce_effects_not_broken_by_ws(hass, coordinator):
    # Effects with only events still work after the websocket module is loaded.
    await coordinator.async_run(lambda h, now: Effects(events=[("chore_nag_test", {})]))
