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
    Member,
    PendingNag,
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
        "pending": {
            pid: {"sent_at": dt_to(p.sent_at), "deadline": dt_to(p.deadline), "remind_at": dt_to(p.remind_at)}
            for pid, p in n.pending.items()
        },
        "nagged_since_due": sorted(n.nagged_since_due),
    }


def _nag_from(d: dict[str, Any], leeway: timedelta) -> NagState:
    if "pending" in d:
        pending = {
            pid: PendingNag(
                sent_at=dt_from(p["sent_at"]), deadline=dt_from(p["deadline"]), remind_at=dt_from(p.get("remind_at"))
            )
            for pid, p in d["pending"].items()
        }
    else:
        # Before deadlines: an unacted last nag becomes pending until half the leeway after it was sent.
        pending = {}
        last, sent = d.get("last_recipient"), dt_from(d.get("last_sent_at"))
        if last is not None and sent is not None and not d.get("last_acted", True):
            pending[last] = PendingNag(sent_at=sent, deadline=sent + leeway / 2, remind_at=None)
    return NagState(
        next_nag_at=dt_from(d.get("next_nag_at")),
        last_recipient=d.get("last_recipient"),
        last_sent_at=dt_from(d.get("last_sent_at")),
        pending=pending,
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
        "points_per_minute": c.points_per_minute,
        "status": c.status,
        "due_at": dt_to(c.due_at),
        "last_completed_at": dt_to(c.last_completed_at),
        "impossible": _impossible_to(c.impossible),
        "nag": _nag_to(c.nag),
    }


def _chore_from(d: dict[str, Any]) -> Chore:
    leeway = td_from(d["leeway"]) if "leeway" in d else DEFAULT_LEEWAY
    return Chore(
        id=d["id"],
        name=d["name"],
        points=d["points"],
        schedule=schedule_from_dict(d["schedule"]),
        created_at=dt_from(d["created_at"]),
        area=d.get("area"),
        nag_window=window_from_dict(d.get("nag_window")),
        leeway=leeway,
        points_per_minute=d.get("points_per_minute"),
        status=d.get("status", "not_due"),
        due_at=dt_from(d.get("due_at")),
        last_completed_at=dt_from(d.get("last_completed_at")),
        impossible=_impossible_from(d.get("impossible")),
        nag=_nag_from(d.get("nag", {}), leeway),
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


def _timer_to(t: Timer) -> dict[str, Any]:
    return {
        "id": t.id,
        "participant": t.participant,
        "name": t.name,
        "started_at": dt_to(t.started_at),
        "chore_id": t.chore_id,
        "members": {
            pid: {"joined_at": dt_to(m.joined_at), "points": m.points, "initiative": m.initiative}
            for pid, m in t.members.items()
        },
        "ended_at": dt_to(t.ended_at),
        "photo_id": t.photo_id,
        "rate": t.rate,
        "bonus": t.bonus,
        "fraction": t.fraction,
        "next_notify_at": dt_to(t.next_notify_at),
        "last_notified_at": dt_to(t.last_notified_at),
    }


def _timer_from(t: dict[str, Any]) -> Timer:
    started = dt_from(t["started_at"])
    if "members" in t:
        members = {
            pid: Member(joined_at=dt_from(m["joined_at"]), points=m.get("points", 0.0), initiative=m.get("initiative", 0.0))
            for pid, m in t["members"].items()
        }
        rate = t.get("rate", 0.0)
    else:  # one-person ad-hoc timer from before shared timers
        ended_at = dt_from(t.get("ended_at"))
        points = t.get("points", 0.0)
        members = {t["participant"]: Member(joined_at=started, points=points, initiative=0.0 if ended_at is None else 1.0)}
        minutes = 0.0 if ended_at is None else (ended_at - started) / timedelta(minutes=1)
        rate = points / minutes if minutes > 0 else 0.0  # what it was credited at, for end-time corrections
    return Timer(
        id=t["id"],
        participant=t["participant"],
        name=t["name"],
        started_at=started,
        chore_id=t.get("chore_id"),
        members=members,
        ended_at=dt_from(t.get("ended_at")),
        photo_id=t.get("photo_id"),
        rate=rate,
        bonus=t.get("bonus", 0.0),
        fraction=t.get("fraction", 1.0),
        next_notify_at=dt_from(t.get("next_notify_at")),
        last_notified_at=dt_from(t.get("last_notified_at")),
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
        "timers": [_timer_to(t) for t in state.timers.values()],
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
        timers={t["id"]: _timer_from(t) for t in data.get("timers", [])},
    )
