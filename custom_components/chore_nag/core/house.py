"""The House aggregate: all chore-nag rules. Methods take `now`, mutate state, return Effects."""

from __future__ import annotations

import random
from dataclasses import dataclass
from datetime import datetime, timedelta, tzinfo
from typing import Any
from uuid import uuid4

from .models import (
    EVENT_TIMER_STOPPED,
    TIMER_RESEND,
    Timer,
    TimerError,
    TimerNotice,
    EVENT_CHORE_COMPLETED,
    EVENT_CHORE_DUE,
    EVENT_NAG_SENT,
    EVENT_TITLE_AWARDED,
    Chore,
    Effects,
    FeedEntry,
    HallOfFameEntry,
    HouseState,
    Impossible,
    InvalidChore,
    InvalidReturn,
    Nag,
    NagState,
    NagWindow,
    NotDue,
    Participant,
    Manual,
    Member,
    PendingNag,
    DEFAULT_LEEWAY,
    Recurring,
    ReturnAfter,
    Schedule,
    Scores,
    Settings,
    SkipEntry,
    Triggered,
    UnknownChore,
    UnknownParticipant,
)
from .schedule import (
    early_fraction,
    in_quiet_hours,
    month_key,
    nag_delay,
    next_month_start,
    next_window_start,
    quiet_hours_end,
    window_allows,
)
from .serialize import schedule_to_dict, window_to_dict


@dataclass
class ChoreSpec:
    name: str
    points: int
    schedule: Schedule
    area: str | None = None
    nag_window: NagWindow | None = None
    leeway: timedelta = DEFAULT_LEEWAY
    points_per_minute: float | None = None


_UPDATABLE = ("name", "points", "area", "schedule", "nag_window", "leeway", "points_per_minute")

_MONTH_NAMES = (
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
)

_RETURN_DELAYS = {
    ReturnAfter.DAY_1: timedelta(days=1),
    ReturnAfter.DAYS_3: timedelta(days=3),
    ReturnAfter.WEEK_1: timedelta(days=7),
}


class House:
    def __init__(self, state: HouseState, settings: Settings, tz: tzinfo, rng: random.Random) -> None:
        self.state = state
        self.settings = settings
        self.tz = tz
        self.rng = rng

    # --- lookups --------------------------------------------------------------

    def _chore(self, chore_id: str) -> Chore:
        try:
            return self.state.chores[chore_id]
        except KeyError:
            raise UnknownChore(chore_id) from None

    def _require_participant(self, pid: str) -> Participant:
        try:
            return self.state.participants[pid]
        except KeyError:
            raise UnknownParticipant(pid) from None

    def _log(self, now: datetime, kind: str, actor: str | None, chore: Chore | None, data: dict) -> None:
        self.state.feed.append(
            FeedEntry(
                at=now,
                kind=kind,
                actor=actor,
                chore_id=chore.id if chore else None,
                chore_name=chore.name if chore else None,
                data=data,
            )
        )

    @staticmethod
    def _clear_pending(chore: Chore, effects: Effects) -> None:
        """Withdraw every unanswered nag for the chore (no skips)."""
        for pid in chore.nag.pending:
            effects.clear.append(Nag(chore.id, pid))
        chore.nag.pending.clear()

    # --- participants -----------------------------------------------------------

    def set_participants(self, participants: list[Participant]) -> None:
        """Replace the participant set, keeping runtime fields of ids already present."""
        old = self.state.participants
        new: dict[str, Participant] = {}
        for p in participants:
            prev = old.get(p.id)
            if prev is not None:
                p.snoozed_until = prev.snoozed_until
                p.last_nagged_at = prev.last_nagged_at
            new[p.id] = p
        self.state.participants = new

    # --- validation -------------------------------------------------------------

    def _validate_name(self, name: Any) -> str:
        if not isinstance(name, str) or not name.strip():
            raise InvalidChore("name must not be empty")
        return name.strip()

    @staticmethod
    def _validate_points(points: Any) -> int:
        if not isinstance(points, int) or isinstance(points, bool) or points < 0:
            raise InvalidChore("points must be a whole number, 0 or more")
        return points

    @staticmethod
    def _validate_rate(rate: Any) -> float | None:
        if rate is None:
            return None
        if not isinstance(rate, int | float) or isinstance(rate, bool) or rate < 0:
            raise InvalidChore("points per minute must be 0 or more")
        return float(rate)

    @staticmethod
    def _validate_window(w: Any) -> NagWindow | None:
        if w is None:
            return None
        if not isinstance(w, NagWindow):
            raise InvalidChore("invalid nag window")
        if not w.weekdays or any(d not in range(7) for d in w.weekdays):
            raise InvalidChore("nag window needs weekdays in 0..6")
        return w

    @staticmethod
    def _validate_leeway(leeway: Any) -> timedelta:
        if not isinstance(leeway, timedelta) or leeway <= timedelta(0):
            raise InvalidChore("leeway must be positive")
        return leeway

    def _validate_schedule(self, schedule: Any, chore_id: str | None) -> Schedule:
        if isinstance(schedule, Recurring):
            if schedule.interval <= timedelta(0):
                raise InvalidChore("interval must be positive")
            return schedule
        if isinstance(schedule, Triggered):
            if schedule.delay <= timedelta(0):
                raise InvalidChore("delay must be positive")
            pid = schedule.parent_id
            if pid is not None:
                if pid == chore_id:
                    raise InvalidChore("a chore cannot be its own parent")
                if pid not in self.state.chores:
                    raise InvalidChore(f"unknown parent chore {pid}")
                seen: set[str] = set()
                cur: str | None = pid
                while cur is not None and cur not in seen:
                    if cur == chore_id:
                        raise InvalidChore("parent chain would form a cycle")
                    seen.add(cur)
                    parent = self.state.chores.get(cur)
                    cur = parent.schedule.parent_id if parent and isinstance(parent.schedule, Triggered) else None
            return schedule
        if isinstance(schedule, Manual):
            return schedule
        raise InvalidChore("invalid schedule")

    # --- CRUD -------------------------------------------------------------------

    def create_chore(self, actor: str, spec: ChoreSpec, now: datetime) -> Chore:
        self._require_participant(actor)
        name = self._validate_name(spec.name)
        points = self._validate_points(spec.points)
        schedule = self._validate_schedule(spec.schedule, None)
        window = self._validate_window(spec.nag_window)
        leeway = self._validate_leeway(spec.leeway)
        rate = self._validate_rate(spec.points_per_minute)
        chore_id = uuid4().hex[:12]
        while chore_id in self.state.chores:
            chore_id = uuid4().hex[:12]
        chore = Chore(
            id=chore_id,
            name=name,
            points=points,
            schedule=schedule,
            created_at=now,
            area=spec.area,
            nag_window=window,
            leeway=leeway,
            points_per_minute=rate,
            due_at=now if isinstance(schedule, Recurring) else None,
        )
        self.state.chores[chore_id] = chore
        self._log(now, "chore_created", actor, chore, {"points": points})
        return chore

    def update_chore(self, actor: str, chore_id: str, changes: dict, now: datetime) -> Effects:
        self._require_participant(actor)
        chore = self._chore(chore_id)
        unknown = set(changes) - set(_UPDATABLE)
        if unknown:
            raise InvalidChore(f"cannot change {', '.join(sorted(unknown))}")
        # Validate everything before mutating anything.
        new: dict[str, Any] = {}
        if "name" in changes:
            new["name"] = self._validate_name(changes["name"])
        if "points" in changes:
            new["points"] = self._validate_points(changes["points"])
        if "area" in changes:
            new["area"] = changes["area"]
        if "schedule" in changes:
            new["schedule"] = self._validate_schedule(changes["schedule"], chore_id)
        if "nag_window" in changes:
            new["nag_window"] = self._validate_window(changes["nag_window"])
        if "leeway" in changes:
            new["leeway"] = self._validate_leeway(changes["leeway"])
        if "points_per_minute" in changes:
            new["points_per_minute"] = self._validate_rate(changes["points_per_minute"])
            if new["points_per_minute"] == 0 and self.chore_timer(chore_id) is not None:
                raise InvalidChore("someone is working on this chore: stop the timer first")

        diff: dict[str, list] = {}
        for key, value in new.items():
            old = getattr(chore, key)
            if old == value:
                continue
            if key == "schedule":
                diff[key] = [schedule_to_dict(old), schedule_to_dict(value)]
            elif key == "nag_window":
                diff[key] = [window_to_dict(old), window_to_dict(value)]
            elif key == "leeway":
                diff[key] = [old.total_seconds() / 3600, value.total_seconds() / 3600]  # hours
            else:
                diff[key] = [old, value]
            setattr(chore, key, value)

        if "schedule" in diff and chore.status == "not_due":
            if isinstance(chore.schedule, Recurring):
                chore.due_at = (chore.last_completed_at or chore.created_at) + chore.schedule.interval
            else:
                chore.due_at = None

        # Memoryless nags: a pending nag can be redrawn with the new leeway at no bias.
        if "leeway" in diff and chore.status == "due" and chore.nag.next_nag_at is not None and chore.nag.next_nag_at > now:
            self._schedule_nag(chore, now)

        if diff:
            self._log(now, "chore_updated", actor, chore, {"changes": diff})
        return Effects()

    def delete_chore(self, actor: str, chore_id: str, now: datetime) -> Effects:
        self._require_participant(actor)
        chore = self._chore(chore_id)
        if self.chore_timer(chore_id) is not None:
            raise InvalidChore("someone is working on this chore: stop or cancel the timer first")
        effects = Effects()
        self._clear_pending(chore, effects)
        del self.state.chores[chore_id]
        for child in self.state.chores.values():
            if isinstance(child.schedule, Triggered) and child.schedule.parent_id == chore_id:
                child.schedule.parent_id = None
                if child.impossible is not None and child.impossible.after_parent:
                    child.impossible.after_parent = False
                    child.impossible.resume_at = now + timedelta(days=1)
        self._log(now, "chore_deleted", actor, chore, {})
        return effects

    # --- completion -------------------------------------------------------------

    def rate(self, chore: Chore) -> float:
        """Points per minute for a timed chore; 0 = not timed."""
        return self.settings.timer_points_per_minute if chore.points_per_minute is None else chore.points_per_minute

    def is_timed(self, chore: Chore) -> bool:
        return self.rate(chore) > 0

    def _initiative(self, chore: Chore, pid: str, fraction: float) -> float:
        return 0 if pid in chore.nag.nagged_since_due else round(self.settings.initiative_reward * fraction, 2)

    def _finish(self, chore: Chore, at: datetime, effects: Effects) -> None:
        """Bookkeeping of a completion: nags off, next due, triggered children."""
        self._clear_pending(chore, effects)
        chore.nag = NagState()
        if isinstance(chore.schedule, Recurring):
            chore.due_at = at + chore.schedule.interval
        else:
            chore.due_at = None
        chore.status = "not_due"
        chore.impossible = None
        chore.last_completed_at = at

        for child in self.state.chores.values():
            if not (isinstance(child.schedule, Triggered) and child.schedule.parent_id == chore.id):
                continue
            if child.impossible is not None and child.impossible.after_parent:
                child.impossible = None
                child.status = "not_due"
            if child.status != "due":
                child.due_at = at + child.schedule.delay

    def complete(self, actor: str, chore_id: str, now: datetime, photo_id: str | None = None) -> Effects:
        """Mark an untimed chore done. Timed chores are started and stopped instead."""
        self._require_participant(actor)
        chore = self._chore(chore_id)
        if self.is_timed(chore):
            raise InvalidChore("this chore is timed: start it, and stop it when you're done")
        s = self.settings
        effects = Effects()

        fraction = early_fraction(chore, now)
        bonus = (1 + s.photo_bonus) if photo_id else 1
        points = round(chore.points * fraction * bonus, 2)
        initiative = self._initiative(chore, actor, fraction)
        scores = self.state.scores
        scores.points[actor] = round(scores.points.get(actor, 0) + points, 2)
        scores.initiative[actor] = round(scores.initiative.get(actor, 0) + initiative, 2)

        self._finish(chore, now, effects)
        self._log(
            now, "chore_completed", actor, chore, {"points": points, "initiative": initiative, "photo_id": photo_id}
        )
        effects.events.append(
            (
                EVENT_CHORE_COMPLETED,
                {
                    "chore_id": chore.id,
                    "participant": actor,
                    "points": points,
                    "initiative": initiative,
                    "photo": photo_id is not None,
                },
            )
        )
        return effects

    # --- impossible, snooze, make_due ---------------------------------------------

    def mark_impossible(
        self, actor: str, chore_id: str, returns: ReturnAfter, now: datetime, reason: str | None = None
    ) -> Effects:
        self._require_participant(actor)
        chore = self._chore(chore_id)
        if chore.status != "due":
            raise NotDue(chore_id)
        if self.chore_timer(chore_id) is not None:
            raise InvalidChore("someone is working on this chore")
        try:
            returns = ReturnAfter(returns)
        except ValueError:
            raise InvalidReturn(str(returns)) from None
        after_parent = returns is ReturnAfter.AFTER_PARENT
        if after_parent and not (isinstance(chore.schedule, Triggered) and chore.schedule.parent_id):
            raise InvalidReturn("after_parent requires a triggered chore with a parent")
        effects = Effects()
        self._clear_pending(chore, effects)
        chore.nag = NagState()
        chore.status = "impossible"
        chore.impossible = Impossible(
            by=actor,
            at=now,
            reason=reason,
            resume_at=None if after_parent else now + _RETURN_DELAYS[returns],
            after_parent=after_parent,
        )
        self._log(now, "chore_impossible", actor, chore, {"reason": reason, "returns": returns.value})
        return effects

    def snooze(self, actor: str, now: datetime) -> Effects:
        participant = self._require_participant(actor)
        s = self.settings
        effects = Effects()
        participant.snoozed_until = now + s.snooze_duration
        pending = False
        for chore in self.state.chores.values():
            if chore.nag.pending.pop(actor, None) is not None:
                effects.clear.append(Nag(chore.id, actor))
                pending = True
        if pending:
            ini = self.state.scores.initiative
            ini[actor] = round(ini.get(actor, 0) - s.snooze_penalty, 2)
        return effects

    def make_due(self, chore_id: str, now: datetime) -> Effects:
        """Schedule the chore to become due now (the transition happens in tick)."""
        chore = self._chore(chore_id)
        if chore.status == "due":
            return Effects()
        chore.impossible = None
        chore.status = "not_due"
        chore.due_at = now
        return Effects()

    # --- tick -------------------------------------------------------------------

    def _schedule_nag(self, chore: Chore, now: datetime) -> None:
        if window_allows(chore.nag_window, now, self.tz):
            chore.nag.next_nag_at = now + nag_delay(chore.leeway, self.settings, self.rng)
        else:
            chore.nag.next_nag_at = next_window_start(chore.nag_window, now, self.tz)

    def _eligible(self, now: datetime, present: set[str]) -> set[str]:
        out: set[str] = set()
        for pid in present:
            p = self.state.participants.get(pid)
            if p is None:
                continue
            if in_quiet_hours(p, now, self.tz):
                continue
            if p.snoozed_until is not None and p.snoozed_until > now:
                continue
            out.add(pid)
        return out

    def _nags_active(self, chore: Chore) -> bool:
        """Due and nobody is working on it."""
        return chore.status == "due" and self.chore_timer(chore.id) is None

    def tick(self, now: datetime, present: set[str]) -> Effects:
        """Advance time: due transitions, skip deadlines, reminders, nag dispatch.

        `present` = participant ids that are home AND availability == "available".
        """
        effects = self.rollover_if_needed(now)
        s = self.settings
        participants = self.state.participants
        self._tick_timers(now, effects)

        # 1. Become due.
        for chore in self.state.chores.values():
            becomes_due = (
                chore.status == "not_due" and chore.due_at is not None and chore.due_at <= now
            ) or (
                chore.status == "impossible"
                and chore.impossible is not None
                and chore.impossible.resume_at is not None
                and chore.impossible.resume_at <= now
            )
            if not becomes_due:
                continue
            chore.status = "due"
            chore.impossible = None
            chore.nag = NagState()
            self._schedule_nag(chore, now)
            effects.events.append((EVENT_CHORE_DUE, {"chore_id": chore.id, "name": chore.name}))

        # 2. Unanswered nags: skipped at their deadline, reminded halfway there.
        for chore in self.state.chores.values():
            if chore.nag.pending:
                self._tick_pending(chore, now, effects)

        # 3. Eligible participants.
        eligible = self._eligible(now, present)

        # 4. Nags whose time came while nobody was eligible (next_nag_at None) go out now.
        if eligible:
            for chore in self.state.chores.values():
                if self._nags_active(chore) and chore.nag.next_nag_at is None:
                    chore.nag.next_nag_at = now

        # 5. Send nags that are due, oldest first; at most one per chore.
        ready = sorted(
            (
                c
                for c in self.state.chores.values()
                if self._nags_active(c) and c.nag.next_nag_at is not None and c.nag.next_nag_at <= now
            ),
            key=lambda c: (c.nag.next_nag_at, c.id),
        )
        for chore in ready:
            nag = chore.nag
            if not window_allows(chore.nag_window, now, self.tz):
                nag.next_nag_at = next_window_start(chore.nag_window, now, self.tz)
                continue
            if not eligible:
                nag.next_nag_at = None  # held until someone is eligible (step 4)
                continue
            # Free again after the minimum gap and once their own nag for this chore has run out.
            free_at: dict[str, datetime] = {}
            for pid in eligible:
                last = participants[pid].last_nagged_at
                at = now if last is None else last + s.min_gap
                if (pending := nag.pending.get(pid)) is not None:
                    at = max(at, pending.deadline)
                free_at[pid] = at
            candidates = {pid for pid, at in free_at.items() if at <= now}
            if not candidates:
                nag.next_nag_at = min(free_at.values())
                continue

            self._send_nag(chore, self.rng.choice(sorted(candidates)), now, effects)

        return effects

    def _tick_pending(self, chore: Chore, now: datetime, effects: Effects) -> None:
        participants = self.state.participants
        for pid, pending in list(chore.nag.pending.items()):
            p = participants.get(pid)
            if p is None:  # removed participant: no skip
                del chore.nag.pending[pid]
            elif pending.deadline <= now:
                del chore.nag.pending[pid]
                ini = self.state.scores.initiative
                ini[pid] = round(ini.get(pid, 0) - self.settings.skip_penalty, 2)
                self.state.skips.append(SkipEntry(at=now, participant=pid, chore_id=chore.id, chore_name=chore.name))
                effects.clear.append(Nag(chore.id, pid))
            elif pending.remind_at is not None and pending.remind_at <= now and not in_quiet_hours(p, now, self.tz):
                pending.remind_at = None
                effects.notify.append(Nag(chore.id, pid, reminder=True))

    def _send_nag(self, chore: Chore, recipient: str, now: datetime, effects: Effects) -> None:
        """Nag `recipient` about a due chore: they have leeway/2 to start it (or do it); schedule the next."""
        s = self.settings
        participants = self.state.participants
        nag = chore.nag
        window = chore.leeway / 2
        nag.pending[recipient] = PendingNag(sent_at=now, deadline=now + window, remind_at=now + window / 2)
        nag.last_recipient = recipient
        nag.last_sent_at = now
        nag.nagged_since_due.add(recipient)
        participants[recipient].last_nagged_at = now
        effects.notify.append(Nag(chore.id, recipient))
        effects.events.append((EVENT_NAG_SENT, {"chore_id": chore.id, "participant": recipient}))
        nag.next_nag_at = now + nag_delay(chore.leeway, s, self.rng)

    def next_wakeup(self, now: datetime) -> datetime:
        """Earliest moment at which tick may have something to do."""
        times: list[datetime] = [next_month_start(now, self.tz)]
        for c in self.state.chores.values():
            if c.status == "not_due" and c.due_at is not None:
                times.append(c.due_at)
            elif self._nags_active(c) and c.nag.next_nag_at is not None:
                times.append(c.nag.next_nag_at)
            elif c.status == "impossible" and c.impossible is not None and c.impossible.resume_at is not None:
                times.append(c.impossible.resume_at)
            for pid, pending in c.nag.pending.items():
                times.append(pending.deadline)
                if pending.remind_at is not None:
                    p = self.state.participants.get(pid)
                    # A reminder held by quiet hours waits for their end (listed below), not a busy loop.
                    if pending.remind_at > now or p is None or not in_quiet_hours(p, now, self.tz):
                        times.append(pending.remind_at)
        for t in self.state.timers.values():
            if t.running and t.next_notify_at is not None:
                times.append(t.next_notify_at)
        for p in self.state.participants.values():
            if p.snoozed_until is not None and p.snoozed_until > now:
                times.append(p.snoozed_until)
            end = quiet_hours_end(p, now, self.tz)
            if end is not None:
                times.append(end)
        return min(times)

    # --- timed chores -----------------------------------------------------------

    def chore_timer(self, chore_id: str) -> Timer | None:
        """The running timer of a chore, if someone is working on it."""
        for t in self.state.timers.values():
            if t.running and t.chore_id == chore_id:
                return t
        return None

    def _check_free(self, actor: str) -> None:
        if any(t.running and actor in t.members for t in self.state.timers.values()):
            raise TimerError("you already have a timed chore running")

    def _timer(self, actor: str, timer_id: str) -> Timer:
        self._require_participant(actor)
        timer = self.state.timers.get(timer_id)
        if timer is None:
            raise TimerError(f"unknown timer {timer_id}")
        if actor not in timer.members:
            raise TimerError("only the people working on a timer can change it")
        return timer

    @staticmethod
    def _check_end(timer: Timer, ended_at: datetime, now: datetime) -> None:
        if ended_at < timer.started_at:
            raise TimerError("the end time can't be before the start")
        if ended_at < max(m.joined_at for m in timer.members.values()):
            raise TimerError("the end time can't be before someone joined")
        if ended_at > now:
            raise TimerError("the end time can't be in the future")

    def _member_points(self, timer: Timer, member: Member) -> float:
        assert timer.ended_at is not None
        minutes = max(0.0, (timer.ended_at - member.joined_at) / timedelta(minutes=1))
        photo = (1 + self.settings.photo_bonus) if timer.photo_id else 1
        share = timer.bonus / len(timer.members)
        # Early completion scales the bonus only: the time was really spent.
        return round((minutes * timer.rate + share * timer.fraction) * photo, 2)

    @staticmethod
    def _minutes(timer: Timer) -> float:
        assert timer.ended_at is not None
        return round((timer.ended_at - timer.started_at) / timedelta(minutes=1), 1)

    @staticmethod
    def _members_data(timer: Timer) -> dict[str, dict[str, float]]:
        return {pid: {"points": m.points, "initiative": m.initiative} for pid, m in timer.members.items()}

    def _timer_feed_entry(self, timer_id: str) -> FeedEntry | None:
        for e in reversed(self.state.feed):
            if e.kind in ("timed_chore", "chore_completed") and e.data.get("timer_id") == timer_id:
                return e
        return None

    def _new_timer(self, actor: str, name: str, now: datetime, chore_id: str | None) -> tuple[Timer, Effects]:
        timer_id = uuid4().hex[:12]
        while timer_id in self.state.timers:
            timer_id = uuid4().hex[:12]
        timer = Timer(
            id=timer_id, participant=actor, name=name, started_at=now, chore_id=chore_id,
            members={actor: Member(joined_at=now)},
            next_notify_at=now + TIMER_RESEND, last_notified_at=now,
        )
        self.state.timers[timer_id] = timer
        return timer, Effects(timer_notify=[TimerNotice(timer_id, actor)])

    def start_timer(self, actor: str, name: str, now: datetime) -> tuple[Timer, Effects]:
        """Start an ad-hoc timed chore."""
        self._require_participant(actor)
        name = self._validate_name(name)
        self._check_free(actor)
        return self._new_timer(actor, name, now, None)

    def start_chore(self, actor: str, chore_id: str, now: datetime) -> tuple[Timer, Effects]:
        """Start working on a timed chore, or join whoever already is. Answers every pending nag."""
        self._require_participant(actor)
        chore = self._chore(chore_id)
        if not self.is_timed(chore):
            raise InvalidChore("this chore isn't timed: mark it done instead")
        if (running := self.chore_timer(chore_id)) is not None:
            return self.join_timer(actor, running.id, now)
        self._check_free(actor)
        timer, effects = self._new_timer(actor, chore.name, now, chore_id)
        # Started: the recipient acted, everyone else's nag is moot. No skips.
        self._clear_pending(chore, effects)
        return timer, effects

    def join_timer(self, actor: str, timer_id: str, now: datetime) -> tuple[Timer, Effects]:
        self._require_participant(actor)
        timer = self.state.timers.get(timer_id)
        if timer is None:
            raise TimerError(f"unknown timer {timer_id}")
        if not timer.running:
            raise TimerError("this timer is already stopped")
        if actor in timer.members:
            return timer, Effects()
        self._check_free(actor)
        timer.members[actor] = Member(joined_at=now)
        return timer, Effects(timer_notify=[TimerNotice(timer.id, actor)])

    def stop_timer(
        self, actor: str, timer_id: str, now: datetime, ended_at: datetime | None = None, photo_id: str | None = None
    ) -> Effects:
        """End a timer for everyone on it. A chore's timer completes the chore."""
        timer = self._timer(actor, timer_id)
        if not timer.running:
            raise TimerError("this timer is already stopped")
        end = now if ended_at is None else ended_at
        self._check_end(timer, end, now)
        chore = self.state.chores.get(timer.chore_id) if timer.chore_id else None
        s = self.settings
        timer.ended_at = end
        timer.next_notify_at = None
        timer.photo_id = photo_id
        if chore is not None:
            timer.rate = self.rate(chore)
            timer.bonus = float(chore.points)
            timer.fraction = early_fraction(chore, end)
        else:
            timer.rate = s.timer_points_per_minute
        scores = self.state.scores
        for pid, m in timer.members.items():
            m.points = self._member_points(timer, m)
            m.initiative = (
                self._initiative(chore, pid, timer.fraction) if chore is not None else s.initiative_reward
            )
            scores.points[pid] = round(scores.points.get(pid, 0) + m.points, 2)
            scores.initiative[pid] = round(scores.initiative.get(pid, 0) + m.initiative, 2)

        effects = Effects(timer_clear=[TimerNotice(timer.id, pid) for pid in timer.members])
        minutes = self._minutes(timer)
        data = {
            "timer_id": timer.id,
            "minutes": minutes,
            "points": timer.points,
            "initiative": round(sum(m.initiative for m in timer.members.values()), 2),
            "members": self._members_data(timer),
        }
        participants = sorted(timer.members)
        if chore is not None:
            self._finish(chore, end, effects)
            self._log(now, "chore_completed", actor, chore, {**data, "photo_id": photo_id})
            effects.events.append(
                (
                    EVENT_CHORE_COMPLETED,
                    {
                        "chore_id": chore.id,
                        "participant": actor,
                        "participants": participants,
                        "points": timer.points,
                        "initiative": data["initiative"],
                        "minutes": minutes,
                        "photo": photo_id is not None,
                    },
                )
            )
        else:
            self.state.feed.append(
                FeedEntry(at=now, kind="timed_chore", actor=actor, chore_id=None, chore_name=timer.name, data=data)
            )
        effects.events.append(
            (
                EVENT_TIMER_STOPPED,
                {
                    "participant": actor,
                    "participants": participants,
                    "name": timer.name,
                    "chore_id": timer.chore_id,
                    "minutes": minutes,
                    "points": timer.points,
                },
            )
        )
        return effects

    def set_timer_end(self, actor: str, timer_id: str, ended_at: datetime, now: datetime) -> Effects:
        """Correct a stopped timer's end time; everyone's points follow. Only within the month it was credited."""
        timer = self._timer(actor, timer_id)
        if timer.running:
            raise TimerError("stop the timer first")
        self._check_end(timer, ended_at, now)
        timer.ended_at = ended_at
        scores = self.state.scores
        for pid, m in timer.members.items():
            old = m.points
            m.points = self._member_points(timer, m)
            scores.points[pid] = round(scores.points.get(pid, 0) - old + m.points, 2)
        entry = self._timer_feed_entry(timer.id)
        if entry is not None:
            entry.data = {
                **entry.data,
                "minutes": self._minutes(timer),
                "points": timer.points,
                "members": self._members_data(timer),
            }
        return Effects()

    def cancel_timer(self, actor: str, timer_id: str, now: datetime) -> Effects:
        """Leave a running timer without points; the last one out discards it (nags resume)."""
        timer = self._timer(actor, timer_id)
        if not timer.running:
            raise TimerError("this timer is already stopped")
        del timer.members[actor]
        if timer.members:
            if timer.participant == actor:
                timer.participant = min(timer.members, key=lambda pid: timer.members[pid].joined_at)
        else:
            del self.state.timers[timer_id]
            chore = self.state.chores.get(timer.chore_id) if timer.chore_id else None
            if chore is not None and chore.status == "due":
                self._schedule_nag(chore, now)
        return Effects(timer_clear=[TimerNotice(timer_id, actor)])

    def resend_timer(self, timer_id: str, now: datetime) -> None:
        """The notification was dismissed: show it again on the next tick (ignores echoes of our own sends)."""
        timer = self.state.timers.get(timer_id)
        if timer is None or not timer.running:
            return
        if timer.last_notified_at is not None and now - timer.last_notified_at < timedelta(seconds=10):
            return
        timer.next_notify_at = now

    def _tick_timers(self, now: datetime, effects: Effects) -> None:
        for timer in self.state.timers.values():
            if timer.running and timer.next_notify_at is not None and timer.next_notify_at <= now:
                effects.timer_notify.extend(TimerNotice(timer.id, pid, resend=True) for pid in timer.members)
                timer.last_notified_at = now
                timer.next_notify_at = now + TIMER_RESEND

    # --- monthly rollover -------------------------------------------------------

    def rollover_if_needed(self, now: datetime) -> Effects:
        """At most once per call: award titles for the stored month, reset scores, prune logs."""
        current = month_key(now, self.tz)
        if current == self.state.scores.month:
            return Effects()
        return self._rollover(now, current)

    def _rollover(self, now: datetime, new_month: str) -> Effects:
        """Award titles for the stored month, start `new_month` with empty scores, prune logs."""
        effects = Effects()
        scores = self.state.scores
        month = scores.month
        awards: list[tuple[str, dict[str, float]]] = []
        if scores.points and max(scores.points.values()) > 0:
            awards.append(("hardest_worker", scores.points))
        if any(v != 0 for v in scores.initiative.values()):
            awards.append(("most_independent", scores.initiative))

        for title, table in awards:
            best = float(max(table.values()))
            winners = sorted(pid for pid, v in table.items() if v == best)
            self.state.hall_of_fame.append(HallOfFameEntry(month=month, title=title, winners=winners, score=best))
            self._log(now, "title_awarded", None, None, {"month": month, "title": title, "winners": winners, "score": best})
            effects.events.append((EVENT_TITLE_AWARDED, {"month": month, "title": title, "winners": winners}))
            effects.announce.append(self._announcement(month, title, winners, best))

        self.state.scores = Scores(month=new_month, points={}, initiative={})
        # Stopped timers were credited to the old month; their end time is final now.
        self.state.timers = {k: t for k, t in self.state.timers.items() if t.running}
        cutoff = now - self.settings.retention
        self.state.feed = [e for e in self.state.feed if e.at >= cutoff]
        self.state.skips = [e for e in self.state.skips if e.at >= cutoff]
        return effects

    def _announcement(self, month: str, title: str, winners: list[str], score: float) -> str:
        year, mon = month.split("-")
        label = f"{_MONTH_NAMES[int(mon) - 1]} {year}"
        names = " & ".join(
            self.state.participants[w].name if w in self.state.participants else w for w in winners
        )
        if title == "hardest_worker":
            return f"Hardest Worker of {label}: {names} ({score:g} pts)"
        return f"Most Independent of {label}: {names} ({score:+g})"
