import random
from datetime import UTC, datetime, timedelta
from zoneinfo import ZoneInfo

import pytest

from custom_components.chore_nag.core import Chore, Participant, Recurring, Settings, new_state
from custom_components.chore_nag.core.house import ChoreSpec, House

TZ = ZoneInfo("Europe/Rome")
T0 = datetime(2026, 11, 10, 18, 0, tzinfo=UTC)  # Tuesday, 19:00 local


def participants() -> list[Participant]:
    return [
        Participant(id="person.a", name="Ann", user_id="ua", notify_service="notify.mobile_app_a"),
        Participant(id="person.b", name="Bob", user_id="ub", notify_service="notify.mobile_app_b"),
    ]


def recurring(house: House, t: datetime, name: str = "Bathroom", points: int = 30, days: float = 7) -> Chore:
    return house.create_chore("person.a", ChoreSpec(name=name, points=points, schedule=Recurring(timedelta(days=days))), t)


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
