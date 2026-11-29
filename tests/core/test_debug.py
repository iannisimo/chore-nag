"""Debug actions (temporary). Remove together with core/debug.py."""

from datetime import timedelta

import pytest
from conftest import recurring

from custom_components.chore_nag.core import Nag, Triggered, UnknownParticipant
from custom_components.chore_nag.core.debug import NothingToUndo, UndoLog, force_nag, force_rollover
from custom_components.chore_nag.core.house import ChoreSpec

H = timedelta(hours=1)


def test_force_nag_ignores_presence_and_makes_due(house, t0):
    c = recurring(house, t0 + timedelta(days=2))  # not due yet
    eff = force_nag(house, c.id, "person.b", t0)
    assert c.status == "due"
    assert eff.notify == [Nag(c.id, "person.b")]
    assert "person.b" in c.nag.nagged_since_due
    assert c.nag.next_nag_at > t0


def test_forced_nag_is_real_ignoring_it_is_a_skip(house, t0):
    c = recurring(house, t0)
    house.tick(t0, set())
    force_nag(house, c.id, "person.a", t0)
    force_nag(house, c.id, "person.b", t0 + H)
    house.tick(t0 + 12 * H, set())
    assert house.state.scores.initiative["person.a"] == -1.0
    assert [s.participant for s in house.state.skips] == ["person.a"]


def test_force_nag_unknown_participant(house, t0):
    c = recurring(house, t0)
    with pytest.raises(UnknownParticipant):
        force_nag(house, c.id, "person.zed", t0)


def test_force_rollover_awards_and_keeps_month(house, t0):
    house.state.scores.points["person.a"] = 12
    eff = force_rollover(house, t0)
    assert [(e.month, e.title, e.winners) for e in house.state.hall_of_fame] == [
        ("2026-11", "hardest_worker", ["person.a"])
    ]
    assert eff.announce == ["Hardest Worker of November 2026: Ann (12 pts)"]
    assert house.state.scores.month == "2026-11"
    assert house.state.scores.points == {}


def test_undo_completion_restores_everything(house, t0):
    log = UndoLog()
    log.wrap(house, lambda: True)
    parent = recurring(house, t0, name="Load washing")
    child = house.create_chore("person.a", ChoreSpec("Hang clothes", 5, Triggered(2 * H, parent.id)), t0)
    house.tick(t0, set())
    feed_before = len(house.state.feed)

    house.complete("person.a", parent.id, t0 + H)
    assert house.state.scores.points["person.a"] == 30
    assert house.state.chores[child.id].due_at == t0 + 3 * H
    assert log.undoable(house) == [parent.id]

    log.undo(house, parent.id)
    restored = house.state.chores[parent.id]
    assert restored.status == "due" and restored.last_completed_at is None and restored.due_at == t0
    assert house.state.chores[child.id].due_at is None
    assert house.state.scores.points["person.a"] == 0
    assert house.state.scores.initiative["person.a"] == 0
    assert len(house.state.feed) == feed_before
    assert log.undoable(house) == []


def test_undo_without_record(house, t0):
    log = UndoLog()
    log.wrap(house, lambda: False)  # debug off: nothing recorded
    c = recurring(house, t0)
    house.complete("person.a", c.id, t0)
    with pytest.raises(NothingToUndo):
        log.undo(house, c.id)
