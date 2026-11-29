"""chore_nag.* services, as specified in the frontend/integration contract."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from datetime import datetime, timedelta
from typing import Any

import voluptuous as vol

from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv
from homeassistant.util import dt as dt_util

from .const import DOMAIN, PHOTO_ID_RE
from .coordinator import ChoreNagCoordinator
from .core import (
    DEFAULT_LEEWAY,
    ChoreNagError,
    ChoreSpec,
    InvalidChore,
    InvalidReturn,
    NagWindow,
    NotDue,
    Manual,
    Recurring,
    ReturnAfter,
    Schedule,
    Triggered,
    UnknownChore,
    UnknownParticipant,
)

NOT_PARTICIPANT = "You are not a chore-nag participant"

ATTR_CHORE_ID = "chore_id"
ATTR_PARTICIPANT = "participant"
ATTR_SCHEDULE_TYPE = "schedule_type"
ATTR_INTERVAL_DAYS = "interval_days"
ATTR_DELAY_HOURS = "delay_hours"
ATTR_PARENT_ID = "parent_id"
ATTR_NAG_WINDOW = "nag_window"
ATTR_LEEWAY_HOURS = "leeway_hours"
ATTR_POINTS_PER_MINUTE = "points_per_minute"
SCHEDULE_FIELDS = (ATTR_SCHEDULE_TYPE, ATTR_INTERVAL_DAYS, ATTR_DELAY_HOURS, ATTR_PARENT_ID)

SERVICES = (
    "create_chore", "update_chore", "delete_chore", "complete", "mark_impossible", "snooze", "make_due",
    "start_timer", "start_chore", "join_timer", "stop_timer", "set_timer_end", "cancel_timer",
)
_WITH_RESPONSE = ("create_chore", "start_timer", "start_chore")

_POSITIVE = vol.All(vol.Coerce(float), vol.Range(min=0, min_included=False))
_PARTICIPANT = vol.All(cv.string, vol.Match(r"^person\."))
_NULLABLE_STR = vol.Any(None, cv.string)

NAG_WINDOW_SCHEMA = vol.Schema(
    {
        vol.Required("weekdays"): vol.All(
            cv.ensure_list, [vol.All(vol.Coerce(int), vol.Range(min=0, max=6))], vol.Length(min=1)
        ),
        vol.Required("start"): vol.All(cv.string, vol.Match(r"^\d{1,2}:\d{2}(:\d{2})?$"), cv.time),
        vol.Required("end"): vol.All(cv.string, vol.Match(r"^\d{1,2}:\d{2}(:\d{2})?$"), cv.time),
    }
)

_CHORE_FIELDS = {
    vol.Optional("area"): _NULLABLE_STR,
    vol.Optional(ATTR_INTERVAL_DAYS): _POSITIVE,
    vol.Optional(ATTR_DELAY_HOURS): _POSITIVE,
    vol.Optional(ATTR_PARENT_ID): _NULLABLE_STR,
    vol.Optional(ATTR_NAG_WINDOW): vol.Any(None, NAG_WINDOW_SCHEMA),
    vol.Optional(ATTR_LEEWAY_HOURS): _POSITIVE,
    # null: the default rate from the settings; 0: not timed (just marked done)
    vol.Optional(ATTR_POINTS_PER_MINUTE): vol.Any(None, vol.All(vol.Coerce(float), vol.Range(min=0))),
    vol.Optional(ATTR_PARTICIPANT): _PARTICIPANT,
}

CREATE_SCHEMA = vol.Schema(
    {
        vol.Required("name"): cv.string,
        vol.Required("points"): vol.All(vol.Coerce(int), vol.Range(min=0)),
        vol.Required(ATTR_SCHEDULE_TYPE): vol.In(["recurring", "triggered", "manual"]),
        **_CHORE_FIELDS,
    }
)

UPDATE_SCHEMA = vol.Schema(
    {
        vol.Required(ATTR_CHORE_ID): cv.string,
        vol.Optional("name"): cv.string,
        vol.Optional("points"): vol.All(vol.Coerce(int), vol.Range(min=0)),
        vol.Optional(ATTR_SCHEDULE_TYPE): vol.In(["recurring", "triggered", "manual"]),
        **_CHORE_FIELDS,
    }
)

DELETE_SCHEMA = vol.Schema({vol.Required(ATTR_CHORE_ID): cv.string, vol.Optional(ATTR_PARTICIPANT): _PARTICIPANT})

_PHOTO_ID = vol.Any(None, vol.All(cv.string, vol.Match(PHOTO_ID_RE)))

COMPLETE_SCHEMA = vol.Schema(
    {
        vol.Required(ATTR_CHORE_ID): cv.string,
        vol.Optional("photo_id"): _PHOTO_ID,
        vol.Optional(ATTR_PARTICIPANT): _PARTICIPANT,
    }
)

IMPOSSIBLE_SCHEMA = vol.Schema(
    {
        vol.Required(ATTR_CHORE_ID): cv.string,
        vol.Required("return_after"): vol.In([r.value for r in ReturnAfter]),
        vol.Optional("reason"): _NULLABLE_STR,
        vol.Optional(ATTR_PARTICIPANT): _PARTICIPANT,
    }
)

SNOOZE_SCHEMA = vol.Schema({vol.Optional(ATTR_PARTICIPANT): _PARTICIPANT})

MAKE_DUE_SCHEMA = vol.Schema({vol.Required(ATTR_CHORE_ID): cv.string})

ATTR_TIMER_ID = "timer_id"
ATTR_ENDED_AT = "ended_at"


def _aware(value: datetime) -> datetime:
    """Naive times are local (HA time zone); everything is stored in UTC."""
    if value.tzinfo is None:
        value = value.replace(tzinfo=dt_util.get_default_time_zone())
    return dt_util.as_utc(value)


_DATETIME = vol.All(cv.datetime, _aware)

START_TIMER_SCHEMA = vol.Schema({vol.Required("name"): cv.string, vol.Optional(ATTR_PARTICIPANT): _PARTICIPANT})
START_CHORE_SCHEMA = vol.Schema({vol.Required(ATTR_CHORE_ID): cv.string, vol.Optional(ATTR_PARTICIPANT): _PARTICIPANT})
JOIN_TIMER_SCHEMA = vol.Schema({vol.Required(ATTR_TIMER_ID): cv.string, vol.Optional(ATTR_PARTICIPANT): _PARTICIPANT})
STOP_TIMER_SCHEMA = vol.Schema(
    {
        vol.Required(ATTR_TIMER_ID): cv.string,
        vol.Optional(ATTR_ENDED_AT): _DATETIME,
        vol.Optional("photo_id"): _PHOTO_ID,
        vol.Optional(ATTR_PARTICIPANT): _PARTICIPANT,
    }
)
SET_TIMER_END_SCHEMA = vol.Schema(
    {
        vol.Required(ATTR_TIMER_ID): cv.string,
        vol.Required(ATTR_ENDED_AT): _DATETIME,
        vol.Optional(ATTR_PARTICIPANT): _PARTICIPANT,
    }
)
CANCEL_TIMER_SCHEMA = vol.Schema({vol.Required(ATTR_TIMER_ID): cv.string, vol.Optional(ATTR_PARTICIPANT): _PARTICIPANT})


# --- helpers --------------------------------------------------------------------------


def _coordinator(hass: HomeAssistant) -> ChoreNagCoordinator:
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    if not entries:
        raise ServiceValidationError("chore-nag is not loaded")
    return entries[0].runtime_data


def _actor(coordinator: ChoreNagCoordinator, call: ServiceCall) -> str:
    if (pid := call.data.get(ATTR_PARTICIPANT)) is not None:
        if pid not in coordinator.house.state.participants:
            raise ServiceValidationError(f"{pid} is not a chore-nag participant")
        return pid
    actor = coordinator.actor_for_user(call.context.user_id)
    if actor is None:
        raise ServiceValidationError(NOT_PARTICIPANT)
    return actor


def _message(err: ChoreNagError) -> str:
    detail = str(err)
    if isinstance(err, UnknownChore):
        return f"Unknown chore {detail}"
    if isinstance(err, UnknownParticipant):
        return f"Unknown participant {detail}"
    if isinstance(err, NotDue):
        return "This chore is not due"
    if isinstance(err, InvalidReturn):
        return f"Invalid return choice: {detail}"
    if isinstance(err, InvalidChore):
        return f"Invalid chore: {detail}"
    return detail or type(err).__name__


def _window(data: dict[str, Any] | None) -> NagWindow | None:
    if data is None:
        return None
    return NagWindow(frozenset(data["weekdays"]), data["start"], data["end"])


def _schedule(data: dict[str, Any], current: Schedule | None) -> Schedule:
    """Build a schedule from contract fields, filling unspecified fields from `current`."""
    kind = data.get(ATTR_SCHEDULE_TYPE)
    if kind is None:
        kind = (
            "recurring" if isinstance(current, Recurring) else "manual" if isinstance(current, Manual) else "triggered"
        )
    if kind == "manual":
        return Manual()
    if kind == "recurring":
        if ATTR_INTERVAL_DAYS in data:
            return Recurring(timedelta(days=data[ATTR_INTERVAL_DAYS]))
        if isinstance(current, Recurring):
            return Recurring(current.interval)
        raise ServiceValidationError("A recurring chore needs interval_days > 0")
    if ATTR_DELAY_HOURS in data:
        delay = timedelta(hours=data[ATTR_DELAY_HOURS])
    elif isinstance(current, Triggered):
        delay = current.delay
    else:
        raise ServiceValidationError("A triggered chore needs delay_hours > 0")
    if ATTR_PARENT_ID in data:
        parent = data[ATTR_PARENT_ID] or None
    else:
        parent = current.parent_id if isinstance(current, Triggered) else None
    return Triggered(delay, parent)


async def _run(coordinator: ChoreNagCoordinator, op: Callable) -> Any:
    try:
        return await coordinator.async_run(op)
    except ChoreNagError as err:
        raise ServiceValidationError(_message(err)) from err


# --- handlers -------------------------------------------------------------------------


async def _create_chore(call: ServiceCall) -> ServiceResponse:
    coordinator = _coordinator(call.hass)
    actor = _actor(coordinator, call)
    data = call.data
    spec = ChoreSpec(
        name=data["name"],
        points=data["points"],
        schedule=_schedule(data, None),
        area=data.get("area") or None,
        nag_window=_window(data.get(ATTR_NAG_WINDOW)),
        leeway=timedelta(hours=data[ATTR_LEEWAY_HOURS]) if ATTR_LEEWAY_HOURS in data else DEFAULT_LEEWAY,
        points_per_minute=data.get(ATTR_POINTS_PER_MINUTE),
    )
    chore = await _run(coordinator, lambda h, now: h.create_chore(actor, spec, now))
    return {"chore_id": chore.id}


async def _update_chore(call: ServiceCall) -> None:
    coordinator = _coordinator(call.hass)
    actor = _actor(coordinator, call)
    data = call.data
    chore_id = data[ATTR_CHORE_ID]
    chore = coordinator.house.state.chores.get(chore_id)
    if chore is None:
        raise ServiceValidationError(f"Unknown chore {chore_id}")
    changes: dict[str, Any] = {}
    for key in ("name", "points"):
        if key in data:
            changes[key] = data[key]
    if "area" in data:
        changes["area"] = data["area"] or None
    if any(key in data for key in SCHEDULE_FIELDS):
        changes["schedule"] = _schedule(data, chore.schedule)
    if ATTR_NAG_WINDOW in data:
        changes["nag_window"] = _window(data[ATTR_NAG_WINDOW])
    if ATTR_LEEWAY_HOURS in data:
        changes["leeway"] = timedelta(hours=data[ATTR_LEEWAY_HOURS])
    if ATTR_POINTS_PER_MINUTE in data:
        changes["points_per_minute"] = data[ATTR_POINTS_PER_MINUTE]
    await _run(coordinator, lambda h, now: h.update_chore(actor, chore_id, changes, now))


async def _delete_chore(call: ServiceCall) -> None:
    coordinator = _coordinator(call.hass)
    actor = _actor(coordinator, call)
    chore_id = call.data[ATTR_CHORE_ID]
    await _run(coordinator, lambda h, now: h.delete_chore(actor, chore_id, now))


async def _complete(call: ServiceCall) -> None:
    coordinator = _coordinator(call.hass)
    actor = _actor(coordinator, call)
    chore_id = call.data[ATTR_CHORE_ID]
    photo_id = call.data.get("photo_id")
    await _run(coordinator, lambda h, now: h.complete(actor, chore_id, now, photo_id))


async def _mark_impossible(call: ServiceCall) -> None:
    coordinator = _coordinator(call.hass)
    actor = _actor(coordinator, call)
    chore_id = call.data[ATTR_CHORE_ID]
    returns = call.data["return_after"]
    reason = call.data.get("reason") or None
    await _run(coordinator, lambda h, now: h.mark_impossible(actor, chore_id, returns, now, reason))


async def _snooze(call: ServiceCall) -> None:
    coordinator = _coordinator(call.hass)
    actor = _actor(coordinator, call)
    await _run(coordinator, lambda h, now: h.snooze(actor, now))


async def _make_due(call: ServiceCall) -> None:
    coordinator = _coordinator(call.hass)
    chore_id = call.data[ATTR_CHORE_ID]
    await _run(coordinator, lambda h, now: h.make_due(chore_id, now))


async def _start_timer(call: ServiceCall) -> ServiceResponse:
    coordinator = _coordinator(call.hass)
    actor = _actor(coordinator, call)
    name = call.data["name"]
    timer, _ = await _run(coordinator, lambda h, now: h.start_timer(actor, name, now))
    return {"timer_id": timer.id}


async def _start_chore(call: ServiceCall) -> ServiceResponse:
    coordinator = _coordinator(call.hass)
    actor = _actor(coordinator, call)
    chore_id = call.data[ATTR_CHORE_ID]
    timer, _ = await _run(coordinator, lambda h, now: h.start_chore(actor, chore_id, now))
    return {"timer_id": timer.id}


async def _join_timer(call: ServiceCall) -> None:
    coordinator = _coordinator(call.hass)
    actor = _actor(coordinator, call)
    timer_id = call.data[ATTR_TIMER_ID]
    await _run(coordinator, lambda h, now: h.join_timer(actor, timer_id, now))


async def _stop_timer(call: ServiceCall) -> None:
    coordinator = _coordinator(call.hass)
    actor = _actor(coordinator, call)
    timer_id, ended_at = call.data[ATTR_TIMER_ID], call.data.get(ATTR_ENDED_AT)
    photo_id = call.data.get("photo_id")
    await _run(coordinator, lambda h, now: h.stop_timer(actor, timer_id, now, ended_at, photo_id))


async def _set_timer_end(call: ServiceCall) -> None:
    coordinator = _coordinator(call.hass)
    actor = _actor(coordinator, call)
    timer_id, ended_at = call.data[ATTR_TIMER_ID], call.data[ATTR_ENDED_AT]
    await _run(coordinator, lambda h, now: h.set_timer_end(actor, timer_id, ended_at, now))


async def _cancel_timer(call: ServiceCall) -> None:
    coordinator = _coordinator(call.hass)
    actor = _actor(coordinator, call)
    timer_id = call.data[ATTR_TIMER_ID]
    await _run(coordinator, lambda h, now: h.cancel_timer(actor, timer_id, now))


_HANDLERS: dict[str, tuple[Callable[[ServiceCall], Awaitable[Any]], vol.Schema]] = {
    "create_chore": (_create_chore, CREATE_SCHEMA),
    "update_chore": (_update_chore, UPDATE_SCHEMA),
    "delete_chore": (_delete_chore, DELETE_SCHEMA),
    "complete": (_complete, COMPLETE_SCHEMA),
    "mark_impossible": (_mark_impossible, IMPOSSIBLE_SCHEMA),
    "snooze": (_snooze, SNOOZE_SCHEMA),
    "make_due": (_make_due, MAKE_DUE_SCHEMA),
    "start_timer": (_start_timer, START_TIMER_SCHEMA),
    "start_chore": (_start_chore, START_CHORE_SCHEMA),
    "join_timer": (_join_timer, JOIN_TIMER_SCHEMA),
    "stop_timer": (_stop_timer, STOP_TIMER_SCHEMA),
    "set_timer_end": (_set_timer_end, SET_TIMER_END_SCHEMA),
    "cancel_timer": (_cancel_timer, CANCEL_TIMER_SCHEMA),
}


def async_register_services(hass: HomeAssistant) -> None:
    for name, (handler, schema) in _HANDLERS.items():
        if hass.services.has_service(DOMAIN, name):
            continue
        supports = SupportsResponse.OPTIONAL if name in _WITH_RESPONSE else SupportsResponse.NONE
        hass.services.async_register(DOMAIN, name, handler, schema=schema, supports_response=supports)


def async_remove_services(hass: HomeAssistant) -> None:
    for name in SERVICES:
        hass.services.async_remove(DOMAIN, name)
