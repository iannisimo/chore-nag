from datetime import timedelta

import pytest
from conftest import participants, pend, recurring

from custom_components.chore_nag.core import (
    Impossible,
    InvalidChore,
    Nag,
    Recurring,
    Triggered,
    UnknownChore,
    UnknownParticipant,
)
from custom_components.chore_nag.core.house import ChoreSpec


def test_create_recurring_due_now(house, t0):
    c = recurring(house, t0)
    assert c.status == "not_due"
    assert c.due_at == t0
    assert c.id in house.state.chores and len(c.id) == 12
    e = house.state.feed[-1]
    assert e.kind == "chore_created"
    assert e.actor == "person.a"
    assert e.chore_id == c.id and e.chore_name == "Bathroom"
    assert e.data == {"points": 30}


def test_create_triggered_not_scheduled(house, t0):
    c = house.create_chore("person.b", ChoreSpec("Hang clothes", 5, Triggered(timedelta(hours=2))), t0)
    assert c.due_at is None and c.status == "not_due"


def test_update_points_logs_diff(house, t0):
    c = recurring(house, t0)
    house.update_chore("person.b", c.id, {"points": 10}, t0)
    assert c.points == 10
    e = house.state.feed[-1]
    assert e.kind == "chore_updated" and e.actor == "person.b"
    assert e.data == {"changes": {"points": [30, 10]}}


def test_update_interval_recomputes_due(house, t0):
    c = recurring(house, t0)
    house.update_chore("person.a", c.id, {"schedule": Recurring(timedelta(days=3))}, t0)
    assert c.due_at == t0 + timedelta(days=3)
    assert house.state.feed[-1].data == {
        "changes": {
            "schedule": [
                {"type": "recurring", "interval": 7 * 86400.0},
                {"type": "recurring", "interval": 3 * 86400.0},
            ]
        }
    }


def test_invalid_chores(house, t0):
    with pytest.raises(InvalidChore):
        house.create_chore("person.a", ChoreSpec("Bins", -1, Recurring(timedelta(days=7))), t0)
    with pytest.raises(InvalidChore):
        house.create_chore("person.a", ChoreSpec("Bins", 5, Recurring(timedelta(days=7)), points_per_minute=-1), t0)
    with pytest.raises(InvalidChore):
        house.create_chore("person.a", ChoreSpec("  ", 5, Recurring(timedelta(days=7))), t0)
    with pytest.raises(InvalidChore):
        house.create_chore("person.a", ChoreSpec("Hang", 5, Triggered(timedelta(hours=2), "nope")), t0)
    with pytest.raises(InvalidChore):
        house.create_chore("person.a", ChoreSpec("Bins", 5, Recurring(timedelta(0))), t0)
    a = house.create_chore("person.a", ChoreSpec("A", 5, Triggered(timedelta(hours=1))), t0)
    b = house.create_chore("person.a", ChoreSpec("B", 5, Triggered(timedelta(hours=1), a.id)), t0)
    with pytest.raises(InvalidChore):
        house.update_chore("person.a", a.id, {"schedule": Triggered(timedelta(hours=1), b.id)}, t0)
    with pytest.raises(InvalidChore):
        house.update_chore("person.a", a.id, {"schedule": Triggered(timedelta(hours=1), a.id)}, t0)
    assert a.schedule.parent_id is None


def test_unknown_actor_and_chore(house, t0):
    with pytest.raises(UnknownParticipant):
        recurring_spec = ChoreSpec("Bins", 5, Recurring(timedelta(days=7)))
        house.create_chore("person.zz", recurring_spec, t0)
    with pytest.raises(UnknownChore):
        house.update_chore("person.a", "missing", {"points": 3}, t0)
    with pytest.raises(UnknownChore):
        house.delete_chore("person.a", "missing", t0)


def test_delete_parent_detaches_children(house, t0):
    parent = recurring(house, t0, name="Load washing")
    child = house.create_chore("person.a", ChoreSpec("Hang clothes", 5, Triggered(timedelta(hours=2), parent.id)), t0)
    child.status = "impossible"
    child.impossible = Impossible(by="person.b", at=t0, reason=None, resume_at=None, after_parent=True)
    now = t0 + timedelta(hours=1)
    house.delete_chore("person.b", parent.id, now)
    assert parent.id not in house.state.chores
    assert child.schedule.parent_id is None
    assert child.impossible.after_parent is False
    assert child.impossible.resume_at == now + timedelta(days=1)
    e = house.state.feed[-1]
    assert e.kind == "chore_deleted" and e.chore_name == "Load washing"


def test_delete_clears_pending_nag(house, t0):
    c = recurring(house, t0)
    pend(c, "person.b", t0)
    eff = house.delete_chore("person.a", c.id, t0)
    assert eff.clear == [Nag(c.id, "person.b")]


def test_set_participants_keeps_runtime(house, t0):
    house.state.participants["person.a"].snoozed_until = t0
    house.state.participants["person.a"].last_nagged_at = t0
    house.set_participants([participants()[0]])
    assert set(house.state.participants) == {"person.a"}
    assert house.state.participants["person.a"].snoozed_until == t0
    assert house.state.participants["person.a"].last_nagged_at == t0
