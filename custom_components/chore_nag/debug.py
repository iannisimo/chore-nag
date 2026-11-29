"""Debug mode (temporary): debug services and the `chore_nag/debug_info` websocket command.

Only active when the `debug` option is on. Actions have real effects on the game.
To remove debug mode: delete this file, core/debug.py, their tests and frontend/src/components/debug-view.ts,
then drop the lines marked "debug" in __init__.py, coordinator.py, const.py, config_flow.py, websocket.py,
services.yaml, strings.json / translations and the panel.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, ServiceCall, callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv
from homeassistant.util import dt as dt_util

from .const import AVAILABLE, CONF_DEBUG, DOMAIN
from .core import ChoreNagError, in_quiet_hours
from .core.debug import UndoLog, force_nag, force_rollover
from .core.serialize import dt_to

if TYPE_CHECKING:
    from .coordinator import ChoreNagCoordinator

DEBUG_SERVICES = ("debug_nag_now", "debug_undo_completion", "debug_rollover")
DEBUG_OFF = "Debug mode is off"


def attach_debug(coordinator: ChoreNagCoordinator) -> None:
    """Record undo information for completions while debug mode is on."""
    coordinator.debug_undo = UndoLog()
    coordinator.debug_undo.wrap(coordinator.house, lambda: bool(coordinator.options[CONF_DEBUG]))


def _debug_coordinator(hass: HomeAssistant) -> ChoreNagCoordinator:
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    if not entries:
        raise ServiceValidationError("chore-nag is not loaded")
    coordinator = entries[0].runtime_data
    if not coordinator.options[CONF_DEBUG]:
        raise ServiceValidationError(DEBUG_OFF)
    return coordinator


async def _run(coordinator: ChoreNagCoordinator, op) -> None:
    try:
        await coordinator.async_run(op)
    except ChoreNagError as err:
        raise ServiceValidationError(str(err)) from err


async def _nag_now(call: ServiceCall) -> None:
    c = _debug_coordinator(call.hass)
    chore_id, pid = call.data["chore_id"], call.data["participant"]
    await _run(c, lambda h, now: force_nag(h, chore_id, pid, now))


async def _undo_completion(call: ServiceCall) -> None:
    c = _debug_coordinator(call.hass)
    chore_id = call.data["chore_id"]
    await _run(c, lambda h, now: c.debug_undo.undo(h, chore_id))


async def _rollover(call: ServiceCall) -> None:
    c = _debug_coordinator(call.hass)
    await _run(c, lambda h, now: force_rollover(h, now))


_HANDLERS = {
    "debug_nag_now": (
        _nag_now,
        vol.Schema({vol.Required("chore_id"): cv.string, vol.Required("participant"): cv.entity_domain("person")}),
    ),
    "debug_undo_completion": (_undo_completion, vol.Schema({vol.Required("chore_id"): cv.string})),
    "debug_rollover": (_rollover, vol.Schema({})),
}


def async_register_debug_services(hass: HomeAssistant) -> None:
    for name, (handler, schema) in _HANDLERS.items():
        if not hass.services.has_service(DOMAIN, name):
            hass.services.async_register(DOMAIN, name, handler, schema=schema)


def async_remove_debug_services(hass: HomeAssistant) -> None:
    for name in DEBUG_SERVICES:
        hass.services.async_remove(DOMAIN, name)


def debug_info(coordinator: ChoreNagCoordinator) -> dict[str, Any]:
    house = coordinator.house
    now = dt_util.utcnow()
    present = coordinator.present()
    eligible = house._eligible(now, present)
    gap_start = now - house.settings.min_gap
    participants = []
    for p in house.state.participants.values():
        person = coordinator.hass.states.get(p.id)
        reasons: list[str] = []
        if person is None:
            reasons.append("person entity missing")
        elif person.state != "home":
            reasons.append(f"not home ({person.state})")
        if (avail := coordinator.availability(p.id)) != AVAILABLE:
            reasons.append(f"availability is {avail}")
        if in_quiet_hours(p, now, house.tz):
            reasons.append("quiet hours")
        if p.snoozed_until is not None and p.snoozed_until > now:
            reasons.append(f"snoozed until {dt_to(p.snoozed_until)}")
        if p.last_nagged_at is not None and p.last_nagged_at > gap_start:
            reasons.append("nagged less than the minimum gap ago")
        participants.append(
            {
                "id": p.id,
                "name": p.name,
                "eligible": p.id in eligible,
                "reasons": reasons,
                "last_nagged_at": dt_to(p.last_nagged_at),
            }
        )
    chores = [
        {
            "id": c.id,
            "name": c.name,
            "status": c.status,
            "due_at": dt_to(c.due_at),
            "next_nag_at": dt_to(c.nag.next_nag_at),
            "last_recipient": c.nag.last_recipient,
            "pending": [
                {"participant": pid, "deadline": dt_to(p.deadline), "remind_at": dt_to(p.remind_at)}
                for pid, p in c.nag.pending.items()
            ],
        }
        for c in house.state.chores.values()
    ]
    return {
        "now": dt_to(now),
        "next_wakeup": dt_to(house.next_wakeup(now)),
        "participants": participants,
        "chores": chores,
        "undoable": coordinator.debug_undo.undoable(house),
    }


@websocket_api.websocket_command({vol.Required("type"): "chore_nag/debug_info"})
@callback
def ws_debug_info(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    if not entries:
        connection.send_error(msg["id"], "not_loaded", "chore-nag is not loaded")
        return
    coordinator = entries[0].runtime_data
    if not coordinator.options[CONF_DEBUG]:
        connection.send_error(msg["id"], "debug_off", DEBUG_OFF)
        return
    connection.send_result(msg["id"], debug_info(coordinator))


@callback
def async_register_debug(hass: HomeAssistant) -> None:
    websocket_api.async_register_command(hass, ws_debug_info)
