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


_UPDATABLE = ("name", "points", "area", "schedule", "nag_window", "leeway")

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
        if chore.nag.last_recipient is not None and not chore.nag.last_acted:
            effects.clear.append(Nag(chore.id, chore.nag.last_recipient))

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
        if not isinstance(points, int) or isinstance(points, bool) or points < 1:
            raise InvalidChore("points must be a positive integer")
        return points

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

    def complete(self, actor: str, chore_id: str, now: datetime, photo_id: str | None = None) -> Effects:
        self._require_participant(actor)
        chore = self._chore(chore_id)
        s = self.settings
        effects = Effects()

        fraction = early_fraction(chore, now)
        bonus = (1 + s.photo_bonus) if photo_id else 1
        points = round(chore.points * fraction * bonus, 2)
        initiative = 0 if actor in chore.nag.nagged_since_due else round(s.initiative_reward * fraction, 2)
        scores = self.state.scores
        scores.points[actor] = round(scores.points.get(actor, 0) + points, 2)
        scores.initiative[actor] = round(scores.initiative.get(actor, 0) + initiative, 2)

        self._clear_pending(chore, effects)
        chore.nag = NagState()
        if isinstance(chore.schedule, Recurring):
            chore.due_at = now + chore.schedule.interval
        else:
            chore.due_at = None
        chore.status = "not_due"
        chore.impossible = None
        chore.last_completed_at = now

        for child in self.state.chores.values():
            if not (isinstance(child.schedule, Triggered) and child.schedule.parent_id == chore_id):
                continue
            if child.impossible is not None and child.impossible.after_parent:
                child.impossible = None
                child.status = "not_due"
            if child.status != "due":
                child.due_at = now + child.schedule.delay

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
            if chore.nag.last_recipient == actor and not chore.nag.last_acted:
                chore.nag.last_acted = True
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

    def tick(self, now: datetime, present: set[str]) -> Effects:
        """Advance time: due transitions, nag dispatch, skip detection.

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

        # 2. Eligible participants.
        eligible = self._eligible(now, present)

        # 3. Nags whose time came while nobody was eligible (next_nag_at None) go out now.
        if eligible:
            for chore in self.state.chores.values():
                if chore.status == "due" and chore.nag.next_nag_at is None:
                    chore.nag.next_nag_at = now

        # 4. Send nags that are due, oldest first; at most one per chore.
        ready = sorted(
            (
                c
                for c in self.state.chores.values()
                if c.status == "due" and c.nag.next_nag_at is not None and c.nag.next_nag_at <= now
            ),
            key=lambda c: (c.nag.next_nag_at, c.id),
        )
        for chore in ready:
            nag = chore.nag
            if not window_allows(chore.nag_window, now, self.tz):
                nag.next_nag_at = next_window_start(chore.nag_window, now, self.tz)
                continue
            if not eligible:
                nag.next_nag_at = None  # held until someone is eligible (step 3)
                continue
            gap_start = now - s.min_gap
            candidates = {
                pid
                for pid in eligible
                if participants[pid].last_nagged_at is None or participants[pid].last_nagged_at <= gap_start
            }
            if not candidates:
                nag.next_nag_at = min(participants[pid].last_nagged_at for pid in eligible) + s.min_gap
                continue

            self._send_nag(chore, self.rng.choice(sorted(candidates)), now, effects)

        return effects

    def _send_nag(self, chore: Chore, recipient: str, now: datetime, effects: Effects) -> None:
        """Nag `recipient` about a due chore: count a skip for an unacted previous nag, schedule the next."""
        s = self.settings
        participants = self.state.participants
        nag = chore.nag
        last = nag.last_recipient
        if last is not None and last in participants and not nag.last_acted:
            ini = self.state.scores.initiative
            ini[last] = round(ini.get(last, 0) - s.skip_penalty, 2)
            self.state.skips.append(SkipEntry(at=now, participant=last, chore_id=chore.id, chore_name=chore.name))
            if last != recipient:
                effects.clear.append(Nag(chore.id, last))

        nag.last_recipient = recipient
        nag.last_sent_at = now
        nag.last_acted = False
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
            elif c.status == "due" and c.nag.next_nag_at is not None:
                times.append(c.nag.next_nag_at)
            elif c.status == "impossible" and c.impossible is not None and c.impossible.resume_at is not None:
                times.append(c.impossible.resume_at)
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

    def _timer(self, actor: str, timer_id: str) -> Timer:
        self._require_participant(actor)
        timer = self.state.timers.get(timer_id)
        if timer is None:
            raise TimerError(f"unknown timer {timer_id}")
        if timer.participant != actor:
            raise TimerError("only the person who started a timer can change it")
        return timer

    def _timer_points(self, timer: Timer) -> float:
        assert timer.ended_at is not None
        minutes = (timer.ended_at - timer.started_at) / timedelta(minutes=1)
        return round(minutes * self.settings.timer_points_per_minute, 2)

    @staticmethod
    def _check_end(timer: Timer, ended_at: datetime, now: datetime) -> None:
        if ended_at < timer.started_at:
            raise TimerError("the end time can't be before the start")
        if ended_at > now:
            raise TimerError("the end time can't be in the future")

    def _timer_feed_entry(self, timer_id: str) -> FeedEntry | None:
        for e in reversed(self.state.feed):
            if e.kind == "timed_chore" and e.data.get("timer_id") == timer_id:
                return e
        return None

    def start_timer(self, actor: str, name: str, now: datetime) -> tuple[Timer, Effects]:
        self._require_participant(actor)
        name = self._validate_name(name)
        if any(t.running and t.participant == actor for t in self.state.timers.values()):
            raise TimerError("you already have a timed chore running")
        timer_id = uuid4().hex[:12]
        timer = Timer(
            id=timer_id, participant=actor, name=name, started_at=now,
            next_notify_at=now + TIMER_RESEND, last_notified_at=now,
        )
        self.state.timers[timer_id] = timer
        return timer, Effects(timer_notify=[TimerNotice(timer_id, actor)])

    def stop_timer(self, actor: str, timer_id: str, now: datetime, ended_at: datetime | None = None) -> Effects:
        timer = self._timer(actor, timer_id)
        if not timer.running:
            raise TimerError("this timer is already stopped")
        end = now if ended_at is None else ended_at
        self._check_end(timer, end, now)
        timer.ended_at = end
        timer.next_notify_at = None
        timer.points = self._timer_points(timer)
        initiative = self.settings.initiative_reward
        scores = self.state.scores
        scores.points[actor] = round(scores.points.get(actor, 0) + timer.points, 2)
        scores.initiative[actor] = round(scores.initiative.get(actor, 0) + initiative, 2)
        minutes = round((end - timer.started_at) / timedelta(minutes=1), 1)
        self.state.feed.append(
            FeedEntry(
                at=now, kind="timed_chore", actor=actor, chore_id=None, chore_name=timer.name,
                data={"timer_id": timer.id, "minutes": minutes, "points": timer.points, "initiative": initiative},
            )
        )
        return Effects(
            timer_clear=[TimerNotice(timer.id, actor)],
            events=[(EVENT_TIMER_STOPPED, {"participant": actor, "name": timer.name, "minutes": minutes, "points": timer.points})],
        )

    def set_timer_end(self, actor: str, timer_id: str, ended_at: datetime, now: datetime) -> Effects:
        """Correct a stopped timer's end time; points follow. Only within the month it was credited."""
        timer = self._timer(actor, timer_id)
        if timer.running:
            raise TimerError("stop the timer first")
        self._check_end(timer, ended_at, now)
        old = timer.points
        timer.ended_at = ended_at
        timer.points = self._timer_points(timer)
        scores = self.state.scores
        scores.points[actor] = round(scores.points.get(actor, 0) - old + timer.points, 2)
        entry = self._timer_feed_entry(timer.id)
        if entry is not None:
            entry.data = {
                **entry.data,
                "minutes": round((ended_at - timer.started_at) / timedelta(minutes=1), 1),
                "points": timer.points,
            }
        return Effects()

    def cancel_timer(self, actor: str, timer_id: str, now: datetime) -> Effects:
        timer = self._timer(actor, timer_id)
        if not timer.running:
            raise TimerError("this timer is already stopped")
        del self.state.timers[timer_id]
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
                effects.timer_notify.append(TimerNotice(timer.id, timer.participant, resend=True))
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
