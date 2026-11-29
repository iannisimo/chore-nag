"""chore_nag.* services (contract: Mutations)."""

from __future__ import annotations

from datetime import time, timedelta

from homeassistant.core import Context
from homeassistant.exceptions import ServiceValidationError
import pytest
import voluptuous as vol

from custom_components.chore_nag.const import DOMAIN
from custom_components.chore_nag.core import Manual, NagWindow, Recurring, Triggered


async def call(hass, service, data, user_id=None, return_response=False):
    return await hass.services.async_call(
        DOMAIN, service, data, blocking=True, context=Context(user_id=user_id), return_response=return_response
    )


@pytest.fixture
def ann(hass_admin_user):
    return hass_admin_user.id


async def create(hass, ann, **data):
    payload = {"name": "Bathroom", "points": 30, "schedule_type": "recurring", "interval_days": 7, **data}
    response = await call(hass, "create_chore", payload, ann, return_response=True)
    return response["chore_id"]


async def test_create_recurring(hass, coordinator, ann):
    chore_id = await create(
        hass, ann, area="Upstairs", nag_window={"weekdays": [6], "start": "19:00", "end": "22:00"}
    )
    chore = coordinator.house.state.chores[chore_id]
    assert chore.name == "Bathroom"
    assert chore.points == 30
    assert chore.area == "Upstairs"
    assert chore.schedule == Recurring(timedelta(days=7))
    assert chore.nag_window == NagWindow(frozenset({6}), time(19), time(22))
    assert coordinator.house.state.feed[-1].actor == "person.ann"


async def test_create_triggered(hass, coordinator, ann):
    parent = await create(hass, ann, name="Load washing")
    child = await create(
        hass, ann, name="Hang clothes", schedule_type="triggered", delay_hours=2, parent_id=parent
    )
    assert coordinator.house.state.chores[child].schedule == Triggered(timedelta(hours=2), parent)


async def test_create_manual_and_switch(hass, coordinator, ann):
    chore_id = await create(hass, ann, name="Load dishwasher", schedule_type="manual")
    chore = coordinator.house.state.chores[chore_id]
    assert chore.schedule == Manual() and chore.due_at is None
    await call(hass, "update_chore", {"chore_id": chore_id, "name": "Load the dishwasher"}, ann)
    assert chore.schedule == Manual()
    await call(hass, "update_chore", {"chore_id": chore_id, "schedule_type": "recurring", "interval_days": 2}, ann)
    assert chore.schedule == Recurring(timedelta(days=2))


async def test_leeway_hours(hass, coordinator, ann):
    chore_id = await create(hass, ann, name="Clean fridge", interval_days=30, leeway_hours=168)
    chore = coordinator.house.state.chores[chore_id]
    assert chore.leeway == timedelta(days=7)
    await call(hass, "update_chore", {"chore_id": chore_id, "leeway_hours": 12}, ann)
    assert chore.leeway == timedelta(hours=12)
    default = coordinator.house.state.chores[await create(hass, ann, name="Bins")]
    assert default.leeway == timedelta(days=1)
    with pytest.raises(vol.Invalid):
        await call(hass, "update_chore", {"chore_id": chore_id, "leeway_hours": 0}, ann)


async def test_schedule_fields_required(hass, coordinator, ann):
    with pytest.raises(ServiceValidationError):
        await call(hass, "create_chore", {"name": "X", "points": 1, "schedule_type": "recurring"}, ann)
    with pytest.raises(ServiceValidationError):
        await call(hass, "create_chore", {"name": "X", "points": 1, "schedule_type": "triggered"}, ann)
    with pytest.raises(vol.Invalid):
        await call(hass, "create_chore", {"name": "X", "points": 1, "schedule_type": "recurring", "interval_days": 0}, ann)


async def test_update_points_logs_diff(hass, coordinator, ann):
    chore_id = await create(hass, ann)
    await call(hass, "update_chore", {"chore_id": chore_id, "points": 10}, ann)
    entry = coordinator.house.state.feed[-1]
    assert entry.kind == "chore_updated"
    assert entry.data == {"changes": {"points": [30, 10]}}


async def test_update_partial_fields(hass, coordinator, ann):
    parent = await create(hass, ann, name="Load washing")
    child = await create(
        hass, ann, name="Hang clothes", area="Garden", schedule_type="triggered", delay_hours=2, parent_id=parent,
        nag_window={"weekdays": [0, 1], "start": "08:00", "end": "20:00"},
    )
    # Only the changed fields are sent; null clears.
    await call(hass, "update_chore", {"chore_id": child, "area": None}, ann)
    await call(hass, "update_chore", {"chore_id": child, "parent_id": None}, ann)
    await call(hass, "update_chore", {"chore_id": child, "nag_window": None}, ann)
    chore = coordinator.house.state.chores[child]
    assert chore.area is None
    assert chore.schedule == Triggered(timedelta(hours=2), None)
    assert chore.nag_window is None
    # Changing only the delay keeps the (now absent) parent.
    await call(hass, "update_chore", {"chore_id": child, "delay_hours": 3}, ann)
    assert chore.schedule == Triggered(timedelta(hours=3), None)
    # Switching type needs the new type's duration.
    with pytest.raises(ServiceValidationError):
        await call(hass, "update_chore", {"chore_id": child, "schedule_type": "recurring"}, ann)
    await call(hass, "update_chore", {"chore_id": child, "schedule_type": "recurring", "interval_days": 2}, ann)
    assert chore.schedule == Recurring(timedelta(days=2))
    await call(hass, "update_chore", {"chore_id": child, "interval_days": 1.5}, ann)
    assert chore.schedule == Recurring(timedelta(days=1.5))


async def test_delete(hass, coordinator, ann):
    chore_id = await create(hass, ann)
    await call(hass, "delete_chore", {"chore_id": chore_id}, ann)
    assert chore_id not in coordinator.house.state.chores


async def test_complete_with_participant(hass, coordinator, ann):
    chore_id = await create(hass, ann, points_per_minute=0)
    await call(hass, "complete", {"chore_id": chore_id, "participant": "person.bob"})
    assert coordinator.house.state.scores.points == {"person.bob": 30}


async def test_complete_with_photo(hass, coordinator, ann):
    chore_id = await create(hass, ann, points_per_minute=0)
    photo = "2026-11/" + "a" * 32 + ".jpg"
    await call(hass, "complete", {"chore_id": chore_id, "photo_id": photo}, ann)
    assert coordinator.house.state.scores.points == {"person.ann": 36}
    assert coordinator.house.state.feed[-1].data["photo_id"] == photo
    with pytest.raises(vol.Invalid):
        await call(hass, "complete", {"chore_id": chore_id, "photo_id": "../etc/passwd"}, ann)


async def test_complete_impossible_chore_allowed(hass, coordinator, ann):
    chore_id = await create(hass, ann, points_per_minute=0)
    await call(hass, "mark_impossible", {"chore_id": chore_id, "return_after": "1d", "reason": "no soap"}, ann)
    assert coordinator.house.state.chores[chore_id].status == "impossible"
    await call(hass, "complete", {"chore_id": chore_id}, ann)
    assert coordinator.house.state.chores[chore_id].status == "not_due"
    assert coordinator.house.state.scores.points == {"person.ann": 30}


async def test_non_participant_user_rejected(hass, coordinator, ann):
    chore_id = await create(hass, ann)
    stranger = await hass.auth.async_create_user("Stranger", group_ids=["system-admin"])
    with pytest.raises(ServiceValidationError, match="You are not a chore-nag participant"):
        await call(hass, "complete", {"chore_id": chore_id}, stranger.id)
    with pytest.raises(ServiceValidationError, match="You are not a chore-nag participant"):
        await call(hass, "snooze", {})


async def test_unknown_participant_rejected(hass, coordinator, ann):
    with pytest.raises(ServiceValidationError):
        await call(hass, "snooze", {"participant": "person.carl"}, ann)


async def test_mark_impossible_after_parent_on_recurring(hass, coordinator, ann):
    chore_id = await create(hass, ann)
    with pytest.raises(ServiceValidationError):
        await call(hass, "mark_impossible", {"chore_id": chore_id, "return_after": "after_parent"}, ann)


async def test_unknown_chore(hass, coordinator, ann):
    with pytest.raises(ServiceValidationError, match="Unknown chore"):
        await call(hass, "delete_chore", {"chore_id": "nope"}, ann)


async def test_snooze(hass, coordinator, ann):
    await call(hass, "snooze", {}, ann)
    assert coordinator.house.state.participants["person.ann"].snoozed_until is not None


async def test_make_due_triggered(hass, coordinator, ann):
    child = await create(hass, ann, name="Hang clothes", schedule_type="triggered", delay_hours=2)
    assert coordinator.house.state.chores[child].status == "not_due"
    await call(hass, "make_due", {"chore_id": child})
    assert coordinator.house.state.chores[child].status == "due"


async def test_services_removed_on_unload(hass, coordinator, config_entry):
    assert hass.services.has_service(DOMAIN, "complete")
    assert await hass.config_entries.async_unload(config_entry.entry_id)
    assert not hass.services.has_service(DOMAIN, "complete")


async def test_points_per_minute_default_set_and_cleared(hass, coordinator, ann):
    chore_id = await create(hass, ann)
    chore = coordinator.house.state.chores[chore_id]
    assert chore.points_per_minute is None and coordinator.house.is_timed(chore)
    with pytest.raises(ServiceValidationError):
        await call(hass, "complete", {"chore_id": chore_id}, ann)
    await call(hass, "update_chore", {"chore_id": chore_id, "points_per_minute": 1.5}, ann)
    assert chore.points_per_minute == 1.5
    await call(hass, "update_chore", {"chore_id": chore_id, "points_per_minute": None}, ann)
    assert chore.points_per_minute is None
    await call(hass, "update_chore", {"chore_id": chore_id, "points": 0}, ann)
    assert chore.points == 0


async def test_start_join_and_stop_chore_together(hass, coordinator, ann):
    chore_id = await create(hass, ann, points_per_minute=1)
    response = await call(hass, "start_chore", {"chore_id": chore_id}, ann, return_response=True)
    timer_id = response["timer_id"]
    await call(hass, "join_timer", {"timer_id": timer_id, "participant": "person.bob"})
    photo = "2026-11/" + "b" * 32 + ".jpg"
    await call(hass, "stop_timer", {"timer_id": timer_id, "photo_id": photo, "participant": "person.bob"})
    # no time passed: the 30 bonus split, +20% for the photo
    assert coordinator.house.state.scores.points == {"person.ann": 18.0, "person.bob": 18.0}
    assert coordinator.house.state.chores[chore_id].status == "not_due"
