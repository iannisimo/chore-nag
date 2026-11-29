"""Debug actions (temporary, for validating chore-nag in a real house).

Everything here has real effects on the game: a forced nag can be skipped, a forced
rollover awards titles. Remove this module, its tests and the HA `debug.py` together.
"""

from __future__ import annotations

from collections.abc import Callable
import copy
from dataclasses import dataclass
from datetime import datetime

from .house import House
from .models import (
    EVENT_CHORE_DUE,
    Chore,
    ChoreNagError,
    Effects,
    FeedEntry,
    NagState,
    Triggered,
)
from .schedule import month_key


class NothingToUndo(ChoreNagError):
    """No recorded completion for this chore."""


def force_nag(house: House, chore_id: str, participant_id: str, now: datetime) -> Effects:
    """Nag `participant_id` about `chore_id` right now, ignoring presence, windows and gaps.

    A chore that isn't due becomes due first. The recipient gets the usual deadline (leeway / 2).
    """
    house._require_participant(participant_id)
    chore = house._chore(chore_id)
    effects = Effects()
    if chore.status != "due":
        chore.status = "due"
        chore.impossible = None
        chore.nag = NagState()
        if chore.due_at is None or chore.due_at > now:
            chore.due_at = now
        effects.events.append((EVENT_CHORE_DUE, {"chore_id": chore.id, "name": chore.name}))
    house._send_nag(chore, participant_id, now, effects)
    return effects


def force_rollover(house: House, now: datetime) -> Effects:
    """Award this month's titles now and restart the month with empty scores."""
    return house._rollover(now, month_key(now, house.tz))


@dataclass
class UndoRecord:
    chores_before: dict[str, Chore]   # the completed chore and its triggered children, before completion
    entry: FeedEntry                  # the chore_completed feed entry
    actor: str
    month: str


class UndoLog:
    """Remembers, per chore, how to revert its most recent completion (in memory only)."""

    def __init__(self) -> None:
        self.records: dict[str, UndoRecord] = {}

    def wrap(self, house: House, enabled: Callable[[], bool]) -> None:
        """Make `house.complete` and chore timers' `stop_timer` record an undo entry whenever `enabled()` is true."""
        original_complete = house.complete
        original_stop = house.stop_timer

        def record(actor: str, chore_id: str, run: Callable[[], Effects]) -> Effects:
            before = {
                c.id: copy.deepcopy(c)
                for c in house.state.chores.values()
                if c.id == chore_id or (isinstance(c.schedule, Triggered) and c.schedule.parent_id == chore_id)
            }
            effects = run()
            self.records[chore_id] = UndoRecord(
                chores_before=before, entry=house.state.feed[-1], actor=actor, month=house.state.scores.month
            )
            return effects

        def complete(actor: str, chore_id: str, now: datetime, photo_id: str | None = None) -> Effects:
            if not enabled():
                return original_complete(actor, chore_id, now, photo_id)
            return record(actor, chore_id, lambda: original_complete(actor, chore_id, now, photo_id))

        def stop_timer(actor: str, timer_id: str, now: datetime, ended_at=None, photo_id=None) -> Effects:
            timer = house.state.timers.get(timer_id)
            if not enabled() or timer is None or timer.chore_id is None or timer.chore_id not in house.state.chores:
                return original_stop(actor, timer_id, now, ended_at, photo_id)
            return record(actor, timer.chore_id, lambda: original_stop(actor, timer_id, now, ended_at, photo_id))

        house.complete = complete  # type: ignore[method-assign]
        house.stop_timer = stop_timer  # type: ignore[method-assign]

    def undoable(self, house: House) -> list[str]:
        return [cid for cid in self.records if cid in house.state.chores]

    def undo(self, house: House, chore_id: str) -> Effects:
        """Revert the most recent recorded completion of `chore_id`."""
        house._chore(chore_id)
        record = self.records.pop(chore_id, None)
        if record is None:
            raise NothingToUndo("Nothing to undo for this chore")
        for cid, before in record.chores_before.items():
            if cid in house.state.chores:
                house.state.chores[cid] = before
        scores = house.state.scores
        data = record.entry.data
        if scores.month == record.month:
            # A timed completion credited everyone on the timer (with points as last corrected).
            credits = data.get("members") or {record.actor: data}
            for a, credit in credits.items():
                scores.points[a] = round(scores.points.get(a, 0) - float(credit.get("points", 0)), 2)
                scores.initiative[a] = round(scores.initiative.get(a, 0) - float(credit.get("initiative", 0)), 2)
        if (timer_id := data.get("timer_id")) is not None:
            house.state.timers.pop(timer_id, None)
        house.state.feed = [e for e in house.state.feed if e is not record.entry]
        return Effects()
