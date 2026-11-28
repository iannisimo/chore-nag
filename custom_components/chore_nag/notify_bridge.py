"""Companion app notification payloads and action parsing."""

from __future__ import annotations

from typing import Literal

from .const import PANEL_URL

ACTION_DONE = "CHORE_NAG_DONE"
ACTION_SNOOZE = "CHORE_NAG_SNOOZE"
EVENT_NOTIFICATION_ACTION = "mobile_app_notification_action"
TITLE = "chore-nag"

_KINDS: dict[str, Literal["done", "snooze"]] = {ACTION_DONE: "done", ACTION_SNOOZE: "snooze"}


def tag(chore_id: str) -> str:
    return f"chore_nag_{chore_id}"


def nag_payload(chore_id: str, chore_name: str, pid: str) -> dict:
    return {
        "title": TITLE,
        "message": f"{chore_name} needs doing",
        "data": {
            "tag": tag(chore_id),
            "persistent": True,
            "sticky": True,
            "push": {"interruption-level": "time-sensitive"},
            "actions": [
                {"action": f"{ACTION_DONE}::{chore_id}::{pid}", "title": "Done"},
                {"action": f"{ACTION_SNOOZE}::{chore_id}::{pid}", "title": "Snooze"},
                {"action": "URI", "title": "Open", "uri": f"/{PANEL_URL}?chore={chore_id}"},
            ],
        },
    }


def clear_payload(chore_id: str) -> dict:
    return {"message": "clear_notification", "data": {"tag": tag(chore_id)}}


def announce_payload(text: str) -> dict:
    return {"title": TITLE, "message": text}


def parse_action(action: str) -> tuple[Literal["done", "snooze"], str, str] | None:
    """Parse "CHORE_NAG_<KIND>::<chore_id>::<pid>" into (kind, chore_id, pid)."""
    parts = action.split("::") if isinstance(action, str) else []
    if len(parts) != 3 or parts[0] not in _KINDS or not parts[1] or not parts[2]:
        return None
    return _KINDS[parts[0]], parts[1], parts[2]
