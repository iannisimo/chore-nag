from datetime import timedelta

import pytest
from conftest import recurring

from custom_components.chore_nag.core import (
    EVENT_CHORE_COMPLETED,
    Impossible,
    Nag,
    NagState,
    Triggered,
    UnknownChore,
    UnknownParticipant,
)
from custom_components.chore_nag.core.house import ChoreSpec


def due_chore(house, t):
    c = recurring(house, t)
    c.status = "due"
    return c


def test_complete_due_not_nagged(house, t0):
    c = due_chore(house, t0)
    now = t0 + timedelta(hours=1)
    eff = house.complete("person.a", c.id, now)
    assert house.state.scores.points["person.a"] == 30.0
    assert house.state.scores.initiative["person.a"] == 1.0
    assert c.status == "not_due" and c.due_at == now + timedelta(days=7)
    assert c.last_completed_at == now and c.nag == NagState()
    e = house.state.feed[-1]
    assert e.kind == "chore_completed" and e.actor == "person.a"
    assert e.data == {"points": 30.0, "initiative": 1.0, "photo_id": None}
    assert eff.events == [
        (EVENT_CHORE_COMPLETED, {"chore_id": c.id, "participant": "person.a", "points": 30.0, "initiative": 1.0, "photo": False})
    ]
    assert eff.clear == []


def test_photo_bonus(house, t0):
    c = due_chore(house, t0)
    eff = house.complete("person.a", c.id, t0, photo_id="2026-11/abc.jpg")
    assert house.state.scores.points["person.a"] == 36.0
    assert house.state.feed[-1].data["photo_id"] == "2026-11/abc.jpg"
    assert eff.events[0][1]["photo"] is True


def test_nagged_actor_gets_no_initiative(house, t0):
    c = due_chore(house, t0)
    c.nag.nagged_since_due = {"person.a"}
    house.complete("person.a", c.id, t0)
    assert house.state.scores.initiative["person.a"] == 0

    c2 = due_chore(house, t0)
    c2.nag.nagged_since_due = {"person.a"}
    house.complete("person.b", c2.id, t0)
    assert house.state.scores.initiative["person.b"] == 1.0


def test_early_completion_scaled(house, t0):
    c = recurring(house, t0)
    house.complete("person.a", c.id, t0)
    house.complete("person.b", c.id, t0 + timedelta(days=3.5))
    assert house.state.scores.points["person.b"] == 15.0
    assert house.state.scores.initiative["person.b"] == 0.5


def test_stale_double_done(house, t0):
    c = due_chore(house, t0)
    now = t0 + timedelta(days=7)
    house.complete("person.a", c.id, now)
    house.complete("person.b", c.id, now + timedelta(seconds=5))
    assert house.state.scores.points["person.b"] < 0.01
    assert house.state.scores.initiative["person.b"] < 0.01


def test_completion_triggers_children(house, t0):
    parent = recurring(house, t0, name="Load washing")
    child = house.create_chore("person.a", ChoreSpec("Hang clothes", 5, Triggered(timedelta(hours=2), parent.id)), t0)
    other = house.create_chore("person.a", ChoreSpec("Fold", 5, Triggered(timedelta(hours=3), parent.id)), t0)
    other.status = "impossible"
    other.impossible = Impossible("person.b", t0, None, None, after_parent=True)
    t = t0 + timedelta(hours=1)
    house.complete("person.b", parent.id, t)
    assert child.due_at == t + timedelta(hours=2) and child.status == "not_due"
    assert other.impossible is None and other.status == "not_due"
    assert other.due_at == t + timedelta(hours=3)


def test_due_child_not_rescheduled(house, t0):
    parent = recurring(house, t0)
    child = house.create_chore("person.a", ChoreSpec("Hang", 5, Triggered(timedelta(hours=2), parent.id)), t0)
    child.status = "due"
    child.due_at = t0
    house.complete("person.a", parent.id, t0 + timedelta(hours=1))
    assert child.due_at == t0 and child.status == "due"


def test_triggered_before_trigger_full_points(house, t0):
    child = house.create_chore("person.a", ChoreSpec("Hang clothes", 5, Triggered(timedelta(hours=2))), t0)
    assert child.due_at is None
    house.complete("person.b", child.id, t0 + timedelta(minutes=1))
    assert house.state.scores.points["person.b"] == 5.0
    assert child.due_at is None and child.status == "not_due"


def test_complete_impossible_chore(house, t0):
    c = due_chore(house, t0)
    c.status = "impossible"
    c.impossible = Impossible("person.a", t0, None, t0 + timedelta(days=1), False)
    house.complete("person.b", c.id, t0)
    assert c.impossible is None and c.status == "not_due"
    assert house.state.scores.points["person.b"] == 30.0


def test_clears_pending_notification(house, t0):
    c = due_chore(house, t0)
    c.nag.last_recipient = "person.b"
    c.nag.last_acted = False
    eff = house.complete("person.a", c.id, t0)
    assert eff.clear == [Nag(c.id, "person.b")]


def test_unknown_chore(house, t0):
    with pytest.raises(UnknownChore):
        house.complete("person.a", "nope", t0)
    c = due_chore(house, t0)
    with pytest.raises(UnknownParticipant):
        house.complete("person.zz", c.id, t0)
