import random
from datetime import UTC, datetime, timedelta
from zoneinfo import ZoneInfo

import pytest

from custom_components.chore_nag.core import Chore, Participant, PendingNag, Recurring, Settings, new_state
from custom_components.chore_nag.core.house import ChoreSpec, House

TZ = ZoneInfo("Europe/Rome")
T0 = datetime(2026, 11, 10, 18, 0, tzinfo=UTC)  # Tuesday, 19:00 local


def participants() -> list[Participant]:
    return [
        Participant(id="person.a", name="Ann", user_id="ua", notify_service="notify.mobile_app_a"),
        Participant(id="person.b", name="Bob", user_id="ub", notify_service="notify.mobile_app_b"),
    ]


def recurring(
    house: House, t: datetime, name: str = "Bathroom", points: int = 30, days: float = 7, rate: float | None = 0
) -> Chore:
    """A recurring chore; untimed (just marked done) unless `rate` is given (None = the default rate)."""
    spec = ChoreSpec(name=name, points=points, schedule=Recurring(timedelta(days=days)), points_per_minute=rate)
    return house.create_chore("person.a", spec, t)


def pend(chore: Chore, pid: str, t: datetime) -> None:
    """Give `pid` an unanswered nag for `chore`, sent at `t`."""
    chore.nag.last_recipient = pid
    chore.nag.last_sent_at = t
    chore.nag.pending[pid] = PendingNag(sent_at=t, deadline=t + chore.leeway / 2, remind_at=t + chore.leeway / 4)


@pytest.fixture
def tz():
    return TZ


@pytest.fixture
def t0():
    return T0


@pytest.fixture
def house(tz):
    h = House(new_state("2026-11"), Settings(), tz, random.Random(0))
    h.set_participants(participants())
    return h
