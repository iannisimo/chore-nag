"""Availability, score, leader and to-do entities."""

from __future__ import annotations

from homeassistant.core import Context, State
from homeassistant.exceptions import ServiceValidationError
import pytest
from pytest_homeassistant_custom_component.common import mock_restore_cache

from custom_components.chore_nag.core import HallOfFameEntry

from .conftest import create_recurring

ENTITY_IDS = [
    "select.ann_chore_availability",
    "select.bob_chore_availability",
    "sensor.ann_chore_points",
    "sensor.ann_chore_initiative",
    "sensor.bob_chore_points",
    "sensor.bob_chore_initiative",
    "sensor.chore_nag_hardest_worker",
    "sensor.chore_nag_most_independent",
    "todo.chore_nag",
]


async def test_entity_ids_exist(hass, coordinator):
    for entity_id in ENTITY_IDS:
        assert hass.states.get(entity_id) is not None, entity_id
    select = hass.states.get("select.ann_chore_availability")
    assert select.state == "available"
    assert select.attributes["options"] == ["available", "busy", "wfh", "sleeping", "guests"]
    assert hass.states.get("sensor.ann_chore_points").state == "0"
    assert hass.states.get("sensor.chore_nag_hardest_worker").state == "none"


async def test_availability_select(hass, coordinator):
    await hass.services.async_call(
        "select", "select_option",
        {"entity_id": "select.ann_chore_availability", "option": "sleeping"}, blocking=True,
    )
    await hass.async_block_till_done(wait_background_tasks=True)
    assert hass.states.get("select.ann_chore_availability").state == "sleeping"
    assert "person.ann" not in coordinator.present()


async def test_availability_restored(hass, setup_ha, config_entry):
    mock_restore_cache(hass, [State("select.ann_chore_availability", "sleeping")])
    assert await hass.config_entries.async_setup(config_entry.entry_id)
    await hass.async_block_till_done(wait_background_tasks=True)
    coordinator = config_entry.runtime_data
    assert coordinator.availability("person.ann") == "sleeping"
    assert hass.states.get("select.ann_chore_availability").state == "sleeping"
    assert coordinator.present() == set()


async def test_points_sensor_updates(hass, coordinator):
    chore = await create_recurring(coordinator)
    await coordinator.async_run(lambda h, now: h.complete("person.bob", chore.id, now))
    await hass.async_block_till_done()
    assert float(hass.states.get("sensor.bob_chore_points").state) == 30
    assert float(hass.states.get("sensor.bob_chore_initiative").state) == 1
    leader = hass.states.get("sensor.chore_nag_hardest_worker")
    assert leader.state == "Bob"
    assert leader.attributes["leaders"] == ["person.bob"]
    assert leader.attributes["score"] == 30


async def test_leader_tie(hass, coordinator):
    def op(h, now):
        h.state.scores.points.update({"person.ann": 10, "person.bob": 10})
        h.state.hall_of_fame.append(HallOfFameEntry("2026-10", "hardest_worker", ["person.bob"], 50))

    await coordinator.async_run(op)
    await hass.async_block_till_done()
    leader = hass.states.get("sensor.chore_nag_hardest_worker")
    assert leader.state == "Ann & Bob"
    assert leader.attributes["leaders"] == ["person.ann", "person.bob"]
    assert leader.attributes["last_month"] == {"month": "2026-10", "winners": ["person.bob"]}
    assert hass.states.get("sensor.chore_nag_most_independent").attributes["last_month"] is None


async def test_todo_lists_and_completes(hass, coordinator, hass_admin_user):
    chore = await create_recurring(coordinator)
    await create_recurring(coordinator, name="Fold laundry")  # becomes due too
    await hass.async_block_till_done()
    assert hass.states.get("todo.chore_nag").state == "2"
    result = await hass.services.async_call(
        "todo", "get_items", {"entity_id": "todo.chore_nag"}, blocking=True, return_response=True
    )
    items = result["todo.chore_nag"]["items"]
    assert {i["summary"] for i in items} == {"Bathroom", "Fold laundry"}
    assert all(i["status"] == "needs_action" for i in items)

    await hass.services.async_call(
        "todo", "update_item", {"entity_id": "todo.chore_nag", "item": chore.id, "status": "completed"},
        blocking=True, context=Context(user_id=hass_admin_user.id),
    )
    await hass.async_block_till_done()
    assert coordinator.house.state.scores.points["person.ann"] == 30
    assert hass.states.get("todo.chore_nag").state == "1"


async def test_todo_non_participant_rejected(hass, coordinator):
    stranger = await hass.auth.async_create_user("Stranger", group_ids=["system-users"])
    chore = await create_recurring(coordinator)
    await hass.async_block_till_done()
    with pytest.raises(ServiceValidationError):
        await hass.services.async_call(
            "todo", "update_item", {"entity_id": "todo.chore_nag", "item": chore.id, "status": "completed"},
            blocking=True, context=Context(user_id=stranger.id),
        )
    assert coordinator.house.state.scores.points == {}


async def test_participant_removed_reloads(hass, coordinator, config_entry):
    options = dict(config_entry.options)
    options["participants"] = [p for p in options["participants"] if p["person"] != "person.bob"]
    hass.config_entries.async_update_entry(config_entry, options=options)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert set(config_entry.runtime_data.house.state.participants) == {"person.ann"}
    assert hass.states.get("select.ann_chore_availability") is not None
    bob = hass.states.get("select.bob_chore_availability")
    assert bob is None or bob.state == "unavailable"
