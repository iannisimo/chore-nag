"""Websocket commands, as specified in the frontend/integration contract."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.util import dt as dt_util

from .const import CONF_DEBUG, CONF_SKIPS_IN_FEED, DOMAIN, SIGNAL_CHANGED
from .coordinator import ChoreNagCoordinator
from .core import Chore, FeedEntry, House, Manual, Recurring, ReturnAfter, SkipEntry, early_fraction
from .core.serialize import window_to_dict

DEFAULT_LIMIT = 50
MAX_LIMIT = 200

_PAGING = {
    vol.Optional("limit", default=DEFAULT_LIMIT): vol.All(vol.Coerce(int), vol.Range(min=1, max=MAX_LIMIT)),
    vol.Optional("before"): vol.Any(None, str),
}


def _iso(value: datetime | None) -> str | None:
    return None if value is None else value.astimezone(UTC).isoformat()


def _number(value: float) -> float | int:
    """Render whole floats as ints (7.0 -> 7) for friendlier JSON."""
    return int(value) if float(value).is_integer() else value


def chore_view(chore: Chore, now: datetime, house: House) -> dict[str, Any]:
    if isinstance(chore.schedule, Recurring):
        schedule: dict[str, Any] = {
            "type": "recurring",
            "interval_days": _number(chore.schedule.interval.total_seconds() / 86400),
        }
    elif isinstance(chore.schedule, Manual):
        schedule = {"type": "manual"}
    else:
        schedule = {
            "type": "triggered",
            "delay_hours": _number(chore.schedule.delay.total_seconds() / 3600),
            "parent_id": chore.schedule.parent_id,
        }
    imp = chore.impossible
    return {
        "id": chore.id,
        "name": chore.name,
        "area": chore.area,
        "points": chore.points,
        "schedule": schedule,
        "nag_window": window_to_dict(chore.nag_window),
        "leeway_hours": _number(chore.leeway.total_seconds() / 3600),
        "points_per_minute": chore.points_per_minute,  # null = the default rate, 0 = not timed
        "timed": house.is_timed(chore),
        "timer_id": running.id if (running := house.chore_timer(chore.id)) is not None else None,
        "pending_nags": [
            {"participant": pid, "sent_at": _iso(p.sent_at), "deadline": _iso(p.deadline)}
            for pid, p in sorted(chore.nag.pending.items(), key=lambda i: i[1].deadline)
        ],
        "status": chore.status,
        "due_at": _iso(chore.due_at),
        "last_completed_at": _iso(chore.last_completed_at),
        "impossible": None
        if imp is None
        else {
            "by": imp.by,
            "at": _iso(imp.at),
            "reason": imp.reason,
            "resume_at": _iso(imp.resume_at),
            "after_parent": imp.after_parent,
        },
        "last_recipient": chore.nag.last_recipient,
        "early_fraction": early_fraction(chore, now),
    }


def state_view(coordinator: ChoreNagCoordinator, user_id: str | None) -> dict[str, Any]:
    hass = coordinator.hass
    house = coordinator.house
    now = dt_util.utcnow()
    participants = []
    for p in house.state.participants.values():
        person = hass.states.get(p.id)
        participants.append(
            {
                "id": p.id,
                "name": p.name,
                "user_id": p.user_id,
                "home": person is not None and person.state == "home",
                "availability": coordinator.availability(p.id),
            }
        )
    scores = house.state.scores
    return {
        "me": coordinator.actor_for_user(user_id),
        "participants": participants,
        "chores": [chore_view(c, now, house) for c in house.state.chores.values()],
        "scores": {"month": scores.month, "points": dict(scores.points), "initiative": dict(scores.initiative)},
        "timers": [
            {
                "id": t.id,
                "participant": t.participant,
                "chore_id": t.chore_id,
                "name": t.name,
                "started_at": _iso(t.started_at),
                "ended_at": _iso(t.ended_at),
                "points": t.points,
                "members": [
                    {"participant": pid, "joined_at": _iso(m.joined_at), "points": m.points}
                    for pid, m in sorted(t.members.items(), key=lambda i: i[1].joined_at)
                ],
            }
            for t in sorted(house.state.timers.values(), key=lambda t: t.started_at)
        ],
        "hall_of_fame": [
            {"month": e.month, "title": e.title, "winners": list(e.winners), "score": e.score}
            for e in house.state.hall_of_fame
        ],
        "settings": {
            "skips_in_feed": bool(coordinator.options[CONF_SKIPS_IN_FEED]),
            "debug": bool(coordinator.options[CONF_DEBUG]),
            "photo_bonus": house.settings.photo_bonus,
            "nag_chance": house.settings.nag_chance,
            "timer_points_per_minute": house.settings.timer_points_per_minute,
            "return_options": [r.value for r in ReturnAfter],
        },
    }


def _feed_entry(e: FeedEntry) -> tuple[datetime, dict[str, Any]]:
    return e.at, {
        "at": _iso(e.at),
        "kind": e.kind,
        "actor": e.actor,
        "chore_id": e.chore_id,
        "chore_name": e.chore_name,
        "data": e.data,
    }


def _skip_entry(e: SkipEntry) -> tuple[datetime, dict[str, Any]]:
    return e.at, {
        "at": _iso(e.at),
        "kind": "skip",
        "actor": e.participant,
        "chore_id": e.chore_id,
        "chore_name": e.chore_name,
        "data": {},
    }


def _page(items: list[tuple[datetime, dict[str, Any]]], limit: int, before: datetime | None) -> list[dict[str, Any]]:
    if before is not None:
        items = [i for i in items if i[0] < before]
    # Newest first; entries with equal times keep newest-inserted first (sort is stable).
    items = list(reversed(items))
    items.sort(key=lambda i: i[0], reverse=True)
    return [d for _, d in items[:limit]]


def _parse_before(value: str | None) -> datetime | None:
    if not value:
        return None
    parsed = dt_util.parse_datetime(value)
    if parsed is None:
        raise vol.Invalid(f"invalid datetime {value!r}")
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=UTC)


def _coordinator(hass: HomeAssistant) -> ChoreNagCoordinator | None:
    entries = hass.config_entries.async_loaded_entries(DOMAIN)
    return entries[0].runtime_data if entries else None


def _with_coordinator(handler):
    """Resolve the coordinator or reply not_loaded."""

    @callback
    def wrapper(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
        coordinator = _coordinator(hass)
        if coordinator is None:
            connection.send_error(msg["id"], "not_loaded", "chore-nag is not loaded")
            return
        try:
            handler(coordinator, connection, msg)
        except vol.Invalid as err:
            connection.send_error(msg["id"], websocket_api.ERR_INVALID_FORMAT, str(err))

    return wrapper


@websocket_api.websocket_command({vol.Required("type"): "chore_nag/state"})
@callback
@_with_coordinator
def ws_state(coordinator: ChoreNagCoordinator, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    connection.send_result(msg["id"], state_view(coordinator, connection.user.id))


@websocket_api.websocket_command({vol.Required("type"): "chore_nag/feed", **_PAGING})
@callback
@_with_coordinator
def ws_feed(coordinator: ChoreNagCoordinator, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    before = _parse_before(msg.get("before"))
    state = coordinator.house.state
    items = [_feed_entry(e) for e in state.feed]
    if coordinator.options[CONF_SKIPS_IN_FEED]:
        items.extend(_skip_entry(e) for e in state.skips)
    connection.send_result(msg["id"], {"entries": _page(items, msg["limit"], before)})


@websocket_api.websocket_command({vol.Required("type"): "chore_nag/skips", **_PAGING})
@callback
@_with_coordinator
def ws_skips(coordinator: ChoreNagCoordinator, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    before = _parse_before(msg.get("before"))
    items = [_skip_entry(e) for e in coordinator.house.state.skips]
    connection.send_result(msg["id"], {"entries": _page(items, msg["limit"], before)})


@websocket_api.websocket_command({vol.Required("type"): "chore_nag/subscribe"})
@callback
def ws_subscribe(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    @callback
    def forward() -> None:
        connection.send_message(websocket_api.event_message(msg["id"], {"event": "changed"}))

    connection.subscriptions[msg["id"]] = async_dispatcher_connect(hass, SIGNAL_CHANGED, forward)
    connection.send_result(msg["id"])


@callback
def async_register_websocket(hass: HomeAssistant) -> None:
    for handler in (ws_state, ws_feed, ws_skips, ws_subscribe):
        websocket_api.async_register_command(hass, handler)
