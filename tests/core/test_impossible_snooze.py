from datetime import timedelta

import pytest
from conftest import recurring

from custom_components.chore_nag.core import (
    Impossible,
    InvalidReturn,
    Nag,
    NagState,
    NotDue,
    ReturnAfter,
    Triggered,
    UnknownParticipant,
)
from custom_components.chore_nag.core.house import ChoreSpec


def due_chore(house, t):
    c = recurring(house, t)
    c.status = "due"
    return c


def test_impossible_requires_due(house, t0):
    c = recurring(house, t0)
    with pytest.raises(NotDue):
        house.mark_impossible("person.a", c.id, ReturnAfter.DAY_1, t0)


def test_impossible_3d(house, t0):
    c = due_chore(house, t0)
    c.nag.last_recipient = "person.b"
    c.nag.last_acted = False
    c.nag.nagged_since_due = {"person.b"}
    eff = house.mark_impossible("person.a", c.id, ReturnAfter.DAYS_3, t0, reason="no clean sheets")
    assert c.status == "impossible"
    assert c.impossible == Impossible("person.a", t0, "no clean sheets", t0 + timedelta(days=3), False)
    assert house.state.scores.points == {} and house.state.scores.initiative == {}
    e = house.state.feed[-1]
    assert e.kind == "chore_impossible" and e.actor == "person.a"
    assert e.data == {"reason": "no clean sheets", "returns": "3d"}
    assert c.nag == NagState()
    assert eff.clear == [Nag(c.id, "person.b")]


def test_impossible_1w(house, t0):
    c = due_chore(house, t0)
    house.mark_impossible("person.a", c.id, ReturnAfter.WEEK_1, t0)
    assert c.impossible.resume_at == t0 + timedelta(days=7)


def test_after_parent_only_for_triggered_with_parent(house, t0):
    c = due_chore(house, t0)
    with pytest.raises(InvalidReturn):
        house.mark_impossible("person.a", c.id, ReturnAfter.AFTER_PARENT, t0)
    orphan = house.create_chore("person.a", ChoreSpec("Hang", 5, Triggered(timedelta(hours=2))), t0)
    orphan.status = "due"
    with pytest.raises(InvalidReturn):
        house.mark_impossible("person.a", orphan.id, ReturnAfter.AFTER_PARENT, t0)
    child = house.create_chore("person.a", ChoreSpec("Fold", 5, Triggered(timedelta(hours=2), c.id)), t0)
    child.status = "due"
    house.mark_impossible("person.a", child.id, ReturnAfter.AFTER_PARENT, t0)
    assert child.impossible.after_parent is True and child.impossible.resume_at is None


def test_snooze_with_pending_nag(house, t0):
    c = due_chore(house, t0)
    c.nag.last_recipient = "person.b"
    c.nag.last_acted = False
    eff = house.snooze("person.b", t0)
    assert house.state.scores.initiative["person.b"] == -0.5
    assert house.state.participants["person.b"].snoozed_until == t0 + timedelta(minutes=30)
    assert c.nag.last_acted is True
    assert eff.clear == [Nag(c.id, "person.b")]
    assert all(e.kind != "snooze" for e in house.state.feed[1:])


def test_snooze_penalty_once_for_many_pending(house, t0):
    for _ in range(2):
        c = due_chore(house, t0)
        c.nag.last_recipient = "person.b"
        c.nag.last_acted = False
    eff = house.snooze("person.b", t0)
    assert house.state.scores.initiative["person.b"] == -0.5
    assert len(eff.clear) == 2


def test_snooze_without_pending_is_free(house, t0):
    c = due_chore(house, t0)
    c.nag.last_recipient = "person.a"
    c.nag.last_acted = False
    eff = house.snooze("person.b", t0)
    assert house.state.scores.initiative.get("person.b", 0) == 0
    assert house.state.participants["person.b"].snoozed_until == t0 + timedelta(minutes=30)
    assert eff.clear == []
    with pytest.raises(UnknownParticipant):
        house.snooze("person.zz", t0)


def test_make_due_clears_impossible(house, t0):
    c = due_chore(house, t0)
    house.mark_impossible("person.a", c.id, ReturnAfter.WEEK_1, t0)
    now = t0 + timedelta(hours=1)
    house.make_due(c.id, now)
    assert c.impossible is None
    assert c.due_at == now
    assert c.status == "not_due"


def test_make_due_noop_when_due(house, t0):
    c = due_chore(house, t0)
    c.due_at = t0
    house.make_due(c.id, t0 + timedelta(hours=1))
    assert c.due_at == t0 and c.status == "due"


def test_make_due_triggered(house, t0):
    c = house.create_chore("person.a", ChoreSpec("Hang", 5, Triggered(timedelta(hours=2))), t0)
    house.make_due(c.id, t0)
    assert c.due_at == t0
