"""Coordinator, persistence and presence ticking."""

from __future__ import annotations

from datetime import UTC, datetime

from pytest_homeassistant_custom_component.common import async_fire_time_changed

from custom_components.chore_nag.const import STORAGE_KEY
from custom_components.chore_nag.core import state_from_dict

from .conftest import create_recurring


async def test_setup_creates_state_and_ticks(hass, coordinator):
    assert coordinator.house.state.scores.month == "2026-11"
    assert set(coordinator.house.state.participants) == {"person.ann", "person.bob"}
    assert coordinator.house.state.participants["person.ann"].name == "Ann"
    chore = await create_recurring(coordinator)
    assert coordinator.house.state.chores[chore.id].status == "due"


async def test_state_persists_across_reload(hass, coordinator, config_entry, hass_storage):
    chore = await create_recurring(coordinator)
    assert await hass.config_entries.async_reload(config_entry.entry_id)
    await hass.async_block_till_done(wait_background_tasks=True)
    stored = state_from_dict(hass_storage[STORAGE_KEY]["data"])
    assert chore.id in stored.chores
    new = config_entry.runtime_data
    assert new is not coordinator
    assert new.house.state.chores[chore.id].name == "Bathroom"


async def test_restart_across_month_rolls_over_once(hass, setup_ha, config_entry, hass_storage):
    hass_storage[STORAGE_KEY] = {
        "version": 1,
        "minor_version": 1,
        "key": STORAGE_KEY,
        "data": {
            "version": 1,
            "chores": [],
            "participants": [],
            "scores": {"month": "2026-10", "points": {"person.ann": 12.0}, "initiative": {}},
            "feed": [],
            "skips": [],
            "hall_of_fame": [],
        },
    }
    assert await hass.config_entries.async_setup(config_entry.entry_id)
    await hass.async_block_till_done(wait_background_tasks=True)
    house = config_entry.runtime_data.house
    assert house.state.scores.month == "2026-11"
    assert [(e.month, e.title, e.winners) for e in house.state.hall_of_fame] == [
        ("2026-10", "hardest_worker", ["person.ann"])
    ]


async def test_present_requires_home_and_available(hass, coordinator):
    assert coordinator.present() == {"person.ann"}
    coordinator.set_availability("person.ann", "sleeping")
    await hass.async_block_till_done(wait_background_tasks=True)
    assert coordinator.availability("person.ann") == "sleeping"
    assert coordinator.present() == set()
    coordinator.set_availability("person.ann", "available")
    hass.states.async_set("person.bob", "home", {"friendly_name": "Bob", "user_id": "ub"})
    await hass.async_block_till_done(wait_background_tasks=True)
    assert coordinator.present() == {"person.ann", "person.bob"}


async def test_presence_change_triggers_tick(hass, coordinator, hass_admin_user, frozen_time):
    hass.states.async_set("person.ann", "not_home", {"friendly_name": "Ann", "user_id": hass_admin_user.id})
    await hass.async_block_till_done(wait_background_tasks=True)
    chore = await create_recurring(coordinator)
    assert chore.status == "due"
    # The core schedules the first nag when a chore becomes due; with nobody
    # eligible at that time it waits (next_nag_at None).
    when = chore.nag.next_nag_at
    frozen_time.move_to(when)
    async_fire_time_changed(hass, when)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert chore.nag.next_nag_at is None
    assert chore.nag.last_recipient is None
    hass.states.async_set("person.ann", "home", {"friendly_name": "Ann", "user_id": hass_admin_user.id})
    await hass.async_block_till_done(wait_background_tasks=True)
    assert coordinator.house.state.chores[chore.id].nag.next_nag_at is not None


async def test_timer_fires_nag(hass, coordinator, frozen_time):
    chore = await create_recurring(coordinator)
    when = chore.nag.next_nag_at
    assert when is not None
    frozen_time.move_to(when)
    async_fire_time_changed(hass, when)
    await hass.async_block_till_done(wait_background_tasks=True)
    nag = coordinator.house.state.chores[chore.id].nag
    assert nag.last_recipient == "person.ann"
    assert nag.last_sent_at == when


async def test_deleted_person_entity(hass, coordinator):
    hass.states.async_set("person.bob", "home", {"friendly_name": "Bob", "user_id": "ub"})
    await hass.async_block_till_done(wait_background_tasks=True)
    assert "person.bob" in coordinator.present()
    hass.states.async_remove("person.bob")
    await hass.async_block_till_done(wait_background_tasks=True)
    assert coordinator.present() == {"person.ann"}
    await create_recurring(coordinator)
    assert "person.bob" in coordinator.house.state.participants


async def test_actor_for_user(hass, coordinator, hass_admin_user):
    assert coordinator.actor_for_user(hass_admin_user.id) == "person.ann"
    assert coordinator.actor_for_user("ub") == "person.bob"
    assert coordinator.actor_for_user("nobody") is None
    assert coordinator.actor_for_user(None) is None


async def test_settings_from_options(hass, coordinator, config_entry):
    hass.config_entries.async_update_entry(config_entry, options={**config_entry.options, "nag_min": 10})
    await hass.async_block_till_done(wait_background_tasks=True)
    assert config_entry.runtime_data.house.settings.nag_min.total_seconds() == 600


async def test_listener_called(hass, coordinator):
    calls = []
    unsub = coordinator.add_listener(lambda: calls.append(1))
    await create_recurring(coordinator)
    assert calls
    unsub()
    calls.clear()
    await create_recurring(coordinator, name="Kitchen")
    assert calls == []


def test_frozen_time_constant():
    assert datetime(2026, 11, 10, 18, 0, tzinfo=UTC).weekday() == 1
