import math
import random
from datetime import UTC, datetime, time, timedelta
from zoneinfo import ZoneInfo

import pytest

from custom_components.chore_nag.core import Chore, NagWindow, Participant, Recurring, Triggered
from custom_components.chore_nag.core.schedule import (
    early_fraction,
    in_quiet_hours,
    in_time_range,
    month_key,
    nag_delay,
    nag_rate,
    next_month_start,
    next_window_start,
    quiet_hours_end,
    window_allows,
)
from custom_components.chore_nag.core import Settings

TZ = ZoneInfo("Europe/Rome")
T0 = datetime(2026, 11, 10, 18, 0, tzinfo=UTC)


def test_range_wraps_midnight():
    assert in_time_range(time(23, 30), time(23), time(7))
    assert in_time_range(time(6, 59), time(23), time(7))
    assert not in_time_range(time(7), time(23), time(7))
    assert not in_time_range(time(12), time(23), time(7))
    assert not in_time_range(time(12), time(12), time(12))


def test_quiet_hours_across_dst():
    p = Participant("person.a", "Ann", "ua", "notify.a", quiet_hours=(time(23), time(7)))
    now = datetime(2026, 3, 29, 4, 30, tzinfo=UTC)  # 06:30 CEST
    assert in_quiet_hours(p, now, TZ)
    assert quiet_hours_end(p, now, TZ) == datetime(2026, 3, 29, 5, 0, tzinfo=UTC)
    assert quiet_hours_end(p, datetime(2026, 3, 29, 10, 0, tzinfo=UTC), TZ) is None
    # before midnight: ends next morning
    assert quiet_hours_end(p, datetime(2026, 11, 10, 22, 30, tzinfo=UTC), TZ) == datetime(
        2026, 11, 11, 6, 0, tzinfo=UTC
    )


def test_next_window_start_across_dst():
    w = NagWindow(frozenset({6}), time(19), time(22))
    now = datetime(2026, 3, 28, 11, 0, tzinfo=UTC)
    assert next_window_start(w, now, TZ) == datetime(2026, 3, 29, 17, 0, tzinfo=UTC)


def test_wrapping_window_belongs_to_start_day():
    w = NagWindow(frozenset({6}), time(22), time(2))
    mon_0100 = datetime(2026, 11, 16, 1, 0, tzinfo=TZ).astimezone(UTC)
    mon_2300 = datetime(2026, 11, 16, 23, 0, tzinfo=TZ).astimezone(UTC)
    sun_2300 = datetime(2026, 11, 15, 23, 0, tzinfo=TZ).astimezone(UTC)
    assert window_allows(w, mon_0100, TZ)
    assert not window_allows(w, mon_2300, TZ)
    assert window_allows(w, sun_2300, TZ)
    assert window_allows(None, mon_2300, TZ)
    assert next_window_start(w, mon_2300, TZ) == datetime(2026, 11, 22, 22, 0, tzinfo=TZ).astimezone(UTC)


def test_nag_rate_matches_chance_within_leeway():
    week = timedelta(days=7)
    rate = nag_rate(week, Settings(nag_chance=0.75))
    assert 1 - math.exp(-rate * week.total_seconds()) == pytest.approx(0.75)
    # fridge example: one nag every ~5 days on average
    assert 1 / rate / 86400 == pytest.approx(5.05, abs=0.01)
    assert nag_rate(timedelta(days=1), Settings(nag_chance=0.5)) == pytest.approx(math.log(2) / 86400)


def test_nag_delay_hits_leeway_with_the_set_chance():
    s = Settings(nag_chance=0.75)
    rng = random.Random(0)
    leeway = timedelta(days=1)
    delays = [nag_delay(leeway, s, rng) for _ in range(20000)]
    assert all(d > timedelta(0) for d in delays)
    within = sum(d <= leeway for d in delays) / len(delays)
    assert within == pytest.approx(0.75, abs=0.01)
    # memoryless: past the leeway, the chance of a nag in the next leeway is still 75%
    late = [d - leeway for d in delays if d > leeway]
    assert sum(d <= leeway for d in late) / len(late) == pytest.approx(0.75, abs=0.03)


def test_early_fraction():
    c = Chore("c", "Bathroom", 30, Recurring(timedelta(days=7)), T0, last_completed_at=T0, due_at=T0 + timedelta(days=7))
    assert early_fraction(c, T0 + timedelta(days=3.5)) == 0.5
    assert early_fraction(c, T0 + timedelta(days=8)) == 1.0
    t = Chore("t", "Hang", 5, Triggered(timedelta(hours=2)), T0, last_completed_at=T0)
    assert early_fraction(t, T0 + timedelta(minutes=1)) == 1.0


def test_month_helpers():
    assert month_key(datetime(2026, 11, 30, 23, 30, tzinfo=UTC), TZ) == "2026-12"
    assert month_key(T0, TZ) == "2026-11"
    assert next_month_start(T0, TZ) == datetime(2026, 11, 30, 23, 0, tzinfo=UTC)
    assert next_month_start(datetime(2026, 12, 15, tzinfo=UTC), TZ) == datetime(2026, 12, 31, 23, 0, tzinfo=UTC)
