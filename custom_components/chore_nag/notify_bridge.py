"""Companion app notification payloads and action parsing."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from homeassistant.util import dt as dt_util

from .const import PANEL_URL

ACTION_DONE = "CHORE_NAG_DONE"
ACTION_SNOOZE = "CHORE_NAG_SNOOZE"
ACTION_START = "CHORE_NAG_START"
ACTION_TIMER_STOP = "CHORE_NAG_TIMER_STOP"
EVENT_NOTIFICATION_ACTION = "mobile_app_notification_action"
EVENT_NOTIFICATION_CLEARED = "mobile_app_notification_cleared"
TIMER_TAG_PREFIX = "chore_nag_timer_"
TITLE = "chore-nag"

Kind = Literal["done", "start", "snooze", "timer_stop"]
_KINDS: dict[str, Kind] = {
    ACTION_DONE: "done",
    ACTION_START: "start",
    ACTION_SNOOZE: "snooze",
    ACTION_TIMER_STOP: "timer_stop",
}


def tag(chore_id: str) -> str:
    return f"chore_nag_{chore_id}"


def until_label(deadline: datetime, now: datetime) -> str:
    """"21:30" today, "Tue 09:00" on another day (local time)."""
    local, today = dt_util.as_local(deadline), dt_util.as_local(now).date()
    return local.strftime("%H:%M") if local.date() == today else local.strftime("%a %H:%M")


def nag_payload(
    chore_id: str,
    chore_name: str,
    pid: str,
    deadline: datetime | None = None,
    *,
    now: datetime | None = None,
    timed: bool = False,
    reminder: bool = False,
) -> dict:
    """A nag: timed chores get "Start", others "Done". Not started/done by `deadline` = skipped."""
    message = f"{chore_name} needs doing."
    if reminder:
        message = f"Reminder: {message}"
    if deadline is not None:
        message += f" You have until {until_label(deadline, now or dt_util.utcnow())} to {'start' if timed else 'do'} it."
    first = (
        {"action": f"{ACTION_START}::{chore_id}::{pid}", "title": "Start"}
        if timed
        else {"action": f"{ACTION_DONE}::{chore_id}::{pid}", "title": "Done"}
    )
    return {
        "title": TITLE,
        "message": message,
        "data": {
            "tag": tag(chore_id),
            "persistent": True,
            "sticky": True,
            "push": {"interruption-level": "time-sensitive"},
            "actions": [
                first,
                {"action": f"{ACTION_SNOOZE}::{chore_id}::{pid}", "title": "Snooze"},
                {"action": "URI", "title": "Open", "uri": f"/{PANEL_URL}?chore={chore_id}"},
            ],
        },
    }


def clear_payload(chore_id: str) -> dict:
    return {"message": "clear_notification", "data": {"tag": tag(chore_id)}}


def announce_payload(text: str) -> dict:
    return {"title": TITLE, "message": text}


def timer_tag(timer_id: str) -> str:
    return f"{TIMER_TAG_PREFIX}{timer_id}"


def timer_payload(
    timer_id: str, name: str, started_at: datetime, pid: str, resend: bool, others: list[str] | None = None
) -> dict:
    """Running timed chore: persistent, live elapsed time on Android, silent when re-sent."""
    local = dt_util.as_local(started_at).strftime("%H:%M")
    with_ = f" With {', '.join(others)}." if others else ""
    return {
        "title": f"⏱ {name}",
        "message": f"Started at {local}.{with_} Tap Stop when you're done.",
        "data": {
            "tag": timer_tag(timer_id),
            "persistent": True,
            "sticky": True,
            "alert_once": True,
            "chronometer": True,
            "when": int(started_at.timestamp()),
            "push": {"interruption-level": "passive" if resend else "active"},
            "actions": [
                {"action": f"{ACTION_TIMER_STOP}::{timer_id}::{pid}", "title": "Stop"},
                {"action": "URI", "title": "Open", "uri": f"/{PANEL_URL}?timer={timer_id}"},
            ],
        },
    }


def timer_clear_payload(timer_id: str) -> dict:
    return {"message": "clear_notification", "data": {"tag": timer_tag(timer_id)}}


def parse_cleared_timer(tag_value: object) -> str | None:
    """Timer id from a dismissed notification's tag, if it was a timer notification."""
    if isinstance(tag_value, str) and tag_value.startswith(TIMER_TAG_PREFIX):
        return tag_value[len(TIMER_TAG_PREFIX) :] or None
    return None


def parse_action(action: str) -> tuple[Kind, str, str] | None:
    """Parse "CHORE_NAG_<KIND>::<chore_or_timer_id>::<pid>" into (kind, id, pid)."""
    parts = action.split("::") if isinstance(action, str) else []
    if len(parts) != 3 or parts[0] not in _KINDS or not parts[1] or not parts[2]:
        return None
    return _KINDS[parts[0]], parts[1], parts[2]
