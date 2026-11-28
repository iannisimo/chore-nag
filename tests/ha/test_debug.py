"""Debug mode (temporary). Remove together with debug.py."""

from __future__ import annotations

from homeassistant.core import Context
from homeassistant.exceptions import ServiceValidationError
import pytest

from custom_components.chore_nag.const import DOMAIN

from .conftest import create_recurring, make_options


async def enable_debug(hass, config_entry):
    hass.config_entries.async_update_entry(config_entry, options=make_options(debug=True))
    await hass.async_block_till_done()


async def call(hass, service, data, user_id=None):
    await hass.services.async_call(DOMAIN, service, data, blocking=True, context=Context(user_id=user_id))


async def test_debug_services_refused_when_off(hass, coordinator):
    chore = await create_recurring(coordinator)
    with pytest.raises(ServiceValidationError, match="Debug mode is off"):
        await call(hass, "debug_nag_now", {"chore_id": chore.id, "participant": "person.bob"})
    with pytest.raises(ServiceValidationError, match="Debug mode is off"):
        await call(hass, "debug_rollover", {})


async def test_nag_now_reaches_someone_not_home(hass, coordinator, config_entry, notify_calls):
    await enable_debug(hass, config_entry)
    chore = await create_recurring(coordinator)
    await call(hass, "debug_nag_now", {"chore_id": chore.id, "participant": "person.bob"})
    assert len(notify_calls["bob"]) == 1
    assert notify_calls["bob"][0].data["data"]["tag"] == f"chore_nag_{chore.id}"


async def test_undo_completion(hass, coordinator, config_entry, hass_admin_user):
    await enable_debug(hass, config_entry)
    chore = await create_recurring(coordinator)
    await call(hass, "complete", {"chore_id": chore.id}, hass_admin_user.id)
    assert coordinator.house.state.scores.points["person.ann"] == 30
    await call(hass, "debug_undo_completion", {"chore_id": chore.id})
    assert coordinator.house.state.scores.points["person.ann"] == 0
    assert coordinator.house.state.chores[chore.id].status == "due"
    with pytest.raises(ServiceValidationError, match="Nothing to undo"):
        await call(hass, "debug_undo_completion", {"chore_id": chore.id})


async def test_rollover_now_announces(hass, coordinator, config_entry, notify_calls):
    await enable_debug(hass, config_entry)
    coordinator.house.state.scores.points["person.ann"] = 12
    await call(hass, "debug_rollover", {})
    messages = [c.data["message"] for c in notify_calls["ann"]]
    assert "Hardest Worker of November 2026: Ann (12 pts)" in messages
    assert coordinator.house.state.scores.points == {}


async def test_debug_info(hass, coordinator, config_entry, hass_ws_client):
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "chore_nag/debug_info"})
    response = await client.receive_json()
    assert not response["success"] and response["error"]["code"] == "debug_off"

    await enable_debug(hass, config_entry)
    await create_recurring(coordinator)
    await client.send_json_auto_id({"type": "chore_nag/debug_info"})
    result = (await client.receive_json())["result"]
    by_id = {p["id"]: p for p in result["participants"]}
    assert by_id["person.ann"]["eligible"] is True and by_id["person.ann"]["reasons"] == []
    assert by_id["person.bob"]["eligible"] is False
    assert by_id["person.bob"]["reasons"] == ["not home (not_home)"]
    assert result["chores"][0]["status"] == "due"
    assert result["undoable"] == []
