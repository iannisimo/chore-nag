"""JSON-safe (de)serialization of HouseState."""

from __future__ import annotations

from datetime import datetime, time, timedelta
from typing import Any

from .models import (
    Timer,
    DEFAULT_LEEWAY,
    Chore,
    FeedEntry,
    HallOfFameEntry,
    HouseState,
    Impossible,
    NagState,
    NagWindow,
    Participant,
    Manual,
    Recurring,
    Schedule,
    Scores,
    SkipEntry,
    Triggered,
)

VERSION = 1


def new_state(month: str) -> HouseState:
    return HouseState(
        chores={},
        participants={},
        scores=Scores(month=month, points={}, initiative={}),
        feed=[],
        skips=[],
        hall_of_fame=[],
    )


# --- primitives ---------------------------------------------------------------


def dt_to(v: datetime | None) -> str | None:
    return None if v is None else v.isoformat()


def dt_from(v: str | None) -> datetime | None:
    return None if v is None else datetime.fromisoformat(v)


def td_to(v: timedelta) -> float:
    return v.total_seconds()


def td_from(v: float) -> timedelta:
    return timedelta(seconds=v)


def time_to(v: time) -> str:
    return v.strftime("%H:%M")


def time_from(v: str) -> time:
    return time.fromisoformat(v)


def schedule_to_dict(s: Schedule) -> dict[str, Any]:
    if isinstance(s, Recurring):
        return {"type": "recurring", "interval": td_to(s.interval)}
    if isinstance(s, Manual):
        return {"type": "manual"}
    return {"type": "triggered", "delay": td_to(s.delay), "parent_id": s.parent_id}


def schedule_from_dict(d: dict[str, Any]) -> Schedule:
    if d["type"] == "recurring":
        return Recurring(interval=td_from(d["interval"]))
    if d["type"] == "triggered":
        return Triggered(delay=td_from(d["delay"]), parent_id=d.get("parent_id"))
    if d["type"] == "manual":
        return Manual()
    raise ValueError(f"unknown schedule type {d['type']!r}")


def window_to_dict(w: NagWindow | None) -> dict[str, Any] | None:
    if w is None:
        return None
    return {"weekdays": sorted(w.weekdays), "start": time_to(w.start), "end": time_to(w.end)}


def window_from_dict(d: dict[str, Any] | None) -> NagWindow | None:
    if d is None:
        return None
    return NagWindow(frozenset(d["weekdays"]), time_from(d["start"]), time_from(d["end"]))


# --- aggregates ---------------------------------------------------------------


def _impossible_to(i: Impossible | None) -> dict[str, Any] | None:
    if i is None:
        return None
    return {
        "by": i.by,
        "at": dt_to(i.at),
        "reason": i.reason,
        "resume_at": dt_to(i.resume_at),
        "after_parent": i.after_parent,
    }


def _impossible_from(d: dict[str, Any] | None) -> Impossible | None:
    if d is None:
        return None
    return Impossible(
        by=d["by"],
        at=dt_from(d["at"]),
        reason=d.get("reason"),
        resume_at=dt_from(d.get("resume_at")),
        after_parent=bool(d.get("after_parent", False)),
    )


def _nag_to(n: NagState) -> dict[str, Any]:
    return {
        "next_nag_at": dt_to(n.next_nag_at),
        "last_recipient": n.last_recipient,
        "last_sent_at": dt_to(n.last_sent_at),
        "last_acted": n.last_acted,
        "nagged_since_due": sorted(n.nagged_since_due),
    }


def _nag_from(d: dict[str, Any]) -> NagState:
    return NagState(
        next_nag_at=dt_from(d.get("next_nag_at")),
        last_recipient=d.get("last_recipient"),
        last_sent_at=dt_from(d.get("last_sent_at")),
        last_acted=bool(d.get("last_acted", True)),
        nagged_since_due=set(d.get("nagged_since_due", [])),
    )


def _chore_to(c: Chore) -> dict[str, Any]:
    return {
        "id": c.id,
        "name": c.name,
        "points": c.points,
        "schedule": schedule_to_dict(c.schedule),
        "created_at": dt_to(c.created_at),
        "area": c.area,
        "nag_window": window_to_dict(c.nag_window),
        "leeway": td_to(c.leeway),
        "status": c.status,
        "due_at": dt_to(c.due_at),
        "last_completed_at": dt_to(c.last_completed_at),
        "impossible": _impossible_to(c.impossible),
        "nag": _nag_to(c.nag),
    }


def _chore_from(d: dict[str, Any]) -> Chore:
    return Chore(
        id=d["id"],
        name=d["name"],
        points=d["points"],
        schedule=schedule_from_dict(d["schedule"]),
        created_at=dt_from(d["created_at"]),
        area=d.get("area"),
        nag_window=window_from_dict(d.get("nag_window")),
        leeway=td_from(d["leeway"]) if "leeway" in d else DEFAULT_LEEWAY,
        status=d.get("status", "not_due"),
        due_at=dt_from(d.get("due_at")),
        last_completed_at=dt_from(d.get("last_completed_at")),
        impossible=_impossible_from(d.get("impossible")),
        nag=_nag_from(d.get("nag", {})),
    )


def _participant_to(p: Participant) -> dict[str, Any]:
    return {
        "id": p.id,
        "name": p.name,
        "user_id": p.user_id,
        "notify_service": p.notify_service,
        "quiet_hours": None if p.quiet_hours is None else [time_to(t) for t in p.quiet_hours],
        "snoozed_until": dt_to(p.snoozed_until),
        "last_nagged_at": dt_to(p.last_nagged_at),
    }


def _participant_from(d: dict[str, Any]) -> Participant:
    qh = d.get("quiet_hours")
    return Participant(
        id=d["id"],
        name=d["name"],
        user_id=d.get("user_id"),
        notify_service=d["notify_service"],
        quiet_hours=None if qh is None else (time_from(qh[0]), time_from(qh[1])),
        snoozed_until=dt_from(d.get("snoozed_until")),
        last_nagged_at=dt_from(d.get("last_nagged_at")),
    )


def state_to_dict(state: HouseState) -> dict:
    return {
        "version": VERSION,
        "chores": [_chore_to(c) for c in state.chores.values()],
        "participants": [_participant_to(p) for p in state.participants.values()],
        "scores": {
            "month": state.scores.month,
            "points": dict(state.scores.points),
            "initiative": dict(state.scores.initiative),
        },
        "feed": [
            {
                "at": dt_to(e.at),
                "kind": e.kind,
                "actor": e.actor,
                "chore_id": e.chore_id,
                "chore_name": e.chore_name,
                "data": e.data,
            }
            for e in state.feed
        ],
        "skips": [
            {"at": dt_to(e.at), "participant": e.participant, "chore_id": e.chore_id, "chore_name": e.chore_name}
            for e in state.skips
        ],
        "hall_of_fame": [
            {"month": e.month, "title": e.title, "winners": list(e.winners), "score": e.score}
            for e in state.hall_of_fame
        ],
        "timers": [
            {
                "id": t.id,
                "participant": t.participant,
                "name": t.name,
                "started_at": dt_to(t.started_at),
                "ended_at": dt_to(t.ended_at),
                "points": t.points,
                "next_notify_at": dt_to(t.next_notify_at),
                "last_notified_at": dt_to(t.last_notified_at),
            }
            for t in state.timers.values()
        ],
    }


def state_from_dict(data: dict) -> HouseState:
    version = data.get("version", VERSION)
    if version != VERSION:
        raise ValueError(f"unsupported state version {version!r}")
    chores = [_chore_from(c) for c in data.get("chores", [])]
    participants = [_participant_from(p) for p in data.get("participants", [])]
    sc = data["scores"]
    return HouseState(
        chores={c.id: c for c in chores},
        participants={p.id: p for p in participants},
        scores=Scores(month=sc["month"], points=dict(sc.get("points", {})), initiative=dict(sc.get("initiative", {}))),
        feed=[
            FeedEntry(
                at=dt_from(e["at"]),
                kind=e["kind"],
                actor=e.get("actor"),
                chore_id=e.get("chore_id"),
                chore_name=e.get("chore_name"),
                data=e.get("data", {}),
            )
            for e in data.get("feed", [])
        ],
        skips=[
            SkipEntry(at=dt_from(e["at"]), participant=e["participant"], chore_id=e["chore_id"], chore_name=e["chore_name"])
            for e in data.get("skips", [])
        ],
        hall_of_fame=[
            HallOfFameEntry(month=e["month"], title=e["title"], winners=list(e["winners"]), score=e["score"])
            for e in data.get("hall_of_fame", [])
        ],
        timers={
            t["id"]: Timer(
                id=t["id"],
                participant=t["participant"],
                name=t["name"],
                started_at=dt_from(t["started_at"]),
                ended_at=dt_from(t.get("ended_at")),
                points=t.get("points", 0.0),
                next_notify_at=dt_from(t.get("next_notify_at")),
                last_notified_at=dt_from(t.get("last_notified_at")),
            )
            for t in data.get("timers", [])
        },
    )
