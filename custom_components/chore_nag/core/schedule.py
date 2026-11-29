"""Pure time helpers. All inputs/outputs are aware datetimes; results are UTC."""

from __future__ import annotations

import math
import random
from datetime import UTC, date, datetime, time, timedelta, tzinfo

from .models import Chore, NagWindow, Participant, Recurring, Settings


def _local(now: datetime, tz: tzinfo) -> datetime:
    return now.astimezone(tz)


def _at(d: date, t: time, tz: tzinfo) -> datetime:
    """Local wall-clock d+t in tz, as UTC."""
    return datetime.combine(d, t, tzinfo=tz).astimezone(UTC)


def in_time_range(t: time, start: time, end: time) -> bool:
    """start <= t < end; wraps midnight if end < start; start == end -> False."""
    if start == end:
        return False
    if start < end:
        return start <= t < end
    return t >= start or t < end


def in_quiet_hours(p: Participant, now: datetime, tz: tzinfo) -> bool:
    if p.quiet_hours is None:
        return False
    start, end = p.quiet_hours
    return in_time_range(_local(now, tz).time(), start, end)


def quiet_hours_end(p: Participant, now: datetime, tz: tzinfo) -> datetime | None:
    """Next end of quiet hours if currently quiet, else None."""
    if not in_quiet_hours(p, now, tz):
        return None
    _, end = p.quiet_hours  # type: ignore[misc]
    local = _local(now, tz)
    candidate = _at(local.date(), end, tz)
    if candidate <= now:
        candidate = _at(local.date() + timedelta(days=1), end, tz)
    return candidate


def window_allows(w: NagWindow | None, now: datetime, tz: tzinfo) -> bool:
    """None -> True. A window spanning midnight belongs to its start weekday.

    A window with start == end covers 24 hours from start.
    """
    if w is None:
        return True
    local = _local(now, tz)
    t = local.time()
    wd = local.weekday()
    prev = (wd - 1) % 7
    if w.start == w.end:
        return (wd in w.weekdays and t >= w.start) or (prev in w.weekdays and t < w.end)
    if w.start < w.end:
        return wd in w.weekdays and w.start <= t < w.end
    return (wd in w.weekdays and t >= w.start) or (prev in w.weekdays and t < w.end)


def next_window_start(w: NagWindow, now: datetime, tz: tzinfo) -> datetime:
    """now if the window currently allows; else the next window start strictly after now (UTC)."""
    if window_allows(w, now, tz):
        return now
    if not w.weekdays:
        raise ValueError("nag window has no weekdays")
    today = _local(now, tz).date()
    for offset in range(0, 9):
        d = today + timedelta(days=offset)
        if d.weekday() in w.weekdays:
            candidate = _at(d, w.start, tz)
            if candidate > now:
                return candidate
    raise AssertionError("unreachable: a weekday recurs within 8 days")


def nag_rate(leeway: timedelta, s: Settings) -> float:
    """Nags per second such that P(at least one nag within `leeway`) = s.nag_chance."""
    return -math.log(1 - s.nag_chance) / leeway.total_seconds()


def nag_delay(leeway: timedelta, s: Settings, rng: random.Random) -> timedelta:
    """Memoryless (exponential) delay to the next nag; the rate never changes while overdue."""
    return timedelta(seconds=rng.expovariate(nag_rate(leeway, s)))


def early_fraction(chore: Chore, now: datetime) -> float:
    """Fraction of points a completion earns now (early completion of a recurring chore)."""
    if (
        isinstance(chore.schedule, Recurring)
        and chore.status == "not_due"
        and chore.last_completed_at is not None
    ):
        elapsed = now - chore.last_completed_at
        return max(0.0, min(1.0, elapsed / chore.schedule.interval))
    return 1.0


def month_key(now: datetime, tz: tzinfo) -> str:
    local = _local(now, tz)
    return f"{local.year:04d}-{local.month:02d}"


def next_month_start(now: datetime, tz: tzinfo) -> datetime:
    """1st of next month, 00:00 local, as UTC."""
    local = _local(now, tz)
    if local.month == 12:
        d = date(local.year + 1, 1, 1)
    else:
        d = date(local.year, local.month + 1, 1)
    return _at(d, time(0, 0), tz)
