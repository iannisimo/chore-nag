"""Configured chores that are timed (start/stop), shared timers, and migration of older state."""

import json
from datetime import timedelta

import pytest
from conftest import pend, recurring

from custom_components.chore_nag.core import (
    EVENT_CHORE_COMPLETED,
    InvalidChore,
    Nag,
    TimerError,
    TimerNotice,
    state_from_dict,
    state_to_dict,
)
from custom_components.chore_nag.core.debug import UndoLog

M = timedelta(minutes=1)
AB = {"person.a", "person.b"}


def timed(house, t, rate=None, points=30):
    c = recurring(house, t, points=points, rate=rate)
    c.status = "due"
    return c


def test_rate_default_own_or_untimed(house, t0):
    assert house.rate(timed(house, t0)) == 0.5  # Settings default
    assert house.rate(timed(house, t0, rate=2)) == 2
    assert not house.is_timed(recurring(house, t0, rate=0))


def test_timed_chore_cannot_just_be_done(house, t0):
    c = timed(house, t0)
    with pytest.raises(InvalidChore):
        house.complete("person.a", c.id, t0)
    untimed = recurring(house, t0, rate=0)
    with pytest.raises(InvalidChore):
        house.start_chore("person.a", untimed.id, t0)


def test_solo_timed_chore(house, t0):
    c = timed(house, t0)
    timer, eff = house.start_chore("person.a", c.id, t0)
    assert (timer.chore_id, timer.name, timer.participant) == (c.id, "Bathroom", "person.a")
    assert eff.timer_notify == [TimerNotice(timer.id, "person.a")]
    eff = house.stop_timer("person.a", timer.id, t0 + 20 * M)
    # 20 min x 0.5 + the whole 30 bonus
    assert house.state.scores.points["person.a"] == 40.0
    assert house.state.scores.initiative["person.a"] == 1.0
    assert c.status == "not_due" and c.last_completed_at == t0 + 20 * M
    assert c.due_at == t0 + 20 * M + timedelta(days=7)
    e = house.state.feed[-1]
    assert e.kind == "chore_completed" and e.chore_id == c.id
    assert e.data["timer_id"] == timer.id and e.data["minutes"] == 20.0 and e.data["points"] == 40.0
    ev = dict(eff.events)[EVENT_CHORE_COMPLETED]
    assert ev["participants"] == ["person.a"] and ev["points"] == 40.0


def test_together_split_bonus_full_time_each(house, t0):
    c = timed(house, t0, rate=1)
    timer, _ = house.start_chore("person.a", c.id, t0)
    same, eff = house.start_chore("person.b", c.id, t0 + 5 * M)  # already started: joins
    assert same is timer and eff.timer_notify == [TimerNotice(timer.id, "person.b")]
    eff = house.stop_timer("person.b", timer.id, t0 + 15 * M)  # anyone on it can stop it, for everyone
    assert set(eff.timer_clear) == {TimerNotice(timer.id, "person.a"), TimerNotice(timer.id, "person.b")}
    pts = house.state.scores.points
    assert pts["person.a"] == 15 + 15.0  # 15 min + half the bonus
    assert pts["person.b"] == 10 + 15.0
    assert house.state.feed[-1].data["members"] == {
        "person.a": {"points": 30.0, "initiative": 1.0},
        "person.b": {"points": 25.0, "initiative": 1.0},
    }


def test_join_rules(house, t0):
    c = timed(house, t0)
    timer, _ = house.start_chore("person.a", c.id, t0)
    assert house.join_timer("person.a", timer.id, t0 + M)[1].timer_notify == []  # already on it
    house.start_timer("person.b", "Garden", t0)
    with pytest.raises(TimerError):
        house.join_timer("person.b", timer.id, t0 + M)  # one running timer per person
    adhoc = next(t for t in house.state.timers.values() if t.chore_id is None)
    with pytest.raises(TimerError):
        house.stop_timer("person.a", adhoc.id, t0 + M)  # not on it


def test_starting_answers_all_pending_nags_without_skips(house, t0):
    c = timed(house, t0)
    pend(c, "person.a", t0)
    pend(c, "person.b", t0)
    timer, eff = house.start_chore("person.b", c.id, t0 + M)
    assert set(eff.clear) == {Nag(c.id, "person.a"), Nag(c.id, "person.b")}
    assert c.nag.pending == {}
    house.tick(t0 + timedelta(days=1), AB)
    assert house.state.skips == []


def test_no_nags_while_someone_works_on_it(house, t0):
    c = timed(house, t0)
    house.tick(t0, AB)
    timer, _ = house.start_chore("person.a", c.id, t0)
    later = t0 + timedelta(hours=5)
    c.nag.next_nag_at = t0 + M
    assert house.tick(later, AB).notify == []
    assert house.next_wakeup(later) > later  # not stuck on the paused nag
    # Last one out: the timer is discarded and nags resume.
    eff = house.cancel_timer("person.a", timer.id, later)
    assert eff.timer_clear == [TimerNotice(timer.id, "person.a")]
    assert timer.id not in house.state.timers
    assert c.nag.next_nag_at is not None and c.nag.next_nag_at > later
    assert house.state.scores.points == {}


def test_leaving_keeps_the_timer_for_the_others(house, t0):
    c = timed(house, t0)
    timer, _ = house.start_chore("person.a", c.id, t0)
    house.start_chore("person.b", c.id, t0 + M)
    house.cancel_timer("person.a", timer.id, t0 + 2 * M)
    assert set(timer.members) == {"person.b"} and timer.participant == "person.b"
    house.stop_timer("person.b", timer.id, t0 + 11 * M)
    assert house.state.scores.points == {"person.b": 5.0 + 30}


def test_nagged_member_gets_no_initiative(house, t0):
    c = timed(house, t0)
    c.nag.nagged_since_due = {"person.a"}
    timer, _ = house.start_chore("person.a", c.id, t0)
    house.start_chore("person.b", c.id, t0)
    house.stop_timer("person.a", timer.id, t0 + M)
    assert house.state.scores.initiative == {"person.a": 0, "person.b": 1.0}


def test_early_fraction_scales_bonus_only_photo_scales_all(house, t0):
    c = recurring(house, t0, rate=1, points=10)
    house.tick(t0, AB)
    first, _ = house.start_chore("person.a", c.id, t0)
    house.stop_timer("person.a", first.id, t0)  # 0 min: just the bonus
    assert house.state.scores.points["person.a"] == 10.0
    start = t0 + timedelta(days=3.5) - 10 * M  # half the interval when stopped
    timer, _ = house.start_chore("person.b", c.id, start)
    house.stop_timer("person.b", timer.id, start + 10 * M, photo_id="2026-11/x.jpg")
    assert house.state.scores.points["person.b"] == round((10 + 10 * 0.5) * 1.2, 2)


def test_end_time_correction_for_everyone(house, t0):
    c = timed(house, t0, rate=1, points=0)
    timer, _ = house.start_chore("person.a", c.id, t0)
    house.start_chore("person.b", c.id, t0 + 10 * M)
    with pytest.raises(TimerError):
        house.stop_timer("person.a", timer.id, t0 + timedelta(hours=3), ended_at=t0 + 5 * M)  # before b joined
    house.stop_timer("person.a", timer.id, t0 + timedelta(hours=3))
    house.set_timer_end("person.b", timer.id, t0 + 30 * M, t0 + timedelta(hours=4))
    assert house.state.scores.points == {"person.a": 30.0, "person.b": 20.0}
    assert house.state.feed[-1].data["points"] == 50.0 and house.state.feed[-1].data["minutes"] == 30.0


def test_chore_with_running_timer_is_protected(house, t0):
    c = timed(house, t0)
    house.start_chore("person.a", c.id, t0)
    with pytest.raises(InvalidChore):
        house.delete_chore("person.a", c.id, t0)
    with pytest.raises(InvalidChore):
        house.update_chore("person.a", c.id, {"points_per_minute": 0}, t0)
    with pytest.raises(InvalidChore):
        house.mark_impossible("person.a", c.id, "1d", t0)
    house.update_chore("person.a", c.id, {"points_per_minute": 2}, t0)  # still timed: fine


def test_undo_timed_completion(house, t0):
    log = UndoLog()
    log.wrap(house, lambda: True)
    c = timed(house, t0)
    timer, _ = house.start_chore("person.a", c.id, t0)
    house.start_chore("person.b", c.id, t0)
    house.stop_timer("person.a", timer.id, t0 + 10 * M)
    log.undo(house, c.id)
    assert house.state.scores.points == {"person.a": 0, "person.b": 0}
    assert house.state.chores[c.id].status == "due"
    assert timer.id not in house.state.timers


def test_roundtrip_shared_timer_and_pending(house, t0):
    c = timed(house, t0)
    pend(c, "person.a", t0)
    timer, _ = house.start_timer("person.b", "Garage", t0)
    house.join_timer("person.a", timer.id, t0 + M)
    st = state_from_dict(json.loads(json.dumps(state_to_dict(house.state))))
    assert st.timers[timer.id] == timer
    assert st.chores[c.id] == c


def test_migrates_old_nag_and_timer_state(house, t0):
    c = timed(house, t0)
    data = json.loads(json.dumps(state_to_dict(house.state)))
    nag = data["chores"][0]["nag"]
    del nag["pending"]
    nag.update(last_recipient="person.a", last_sent_at=t0.isoformat(), last_acted=False)
    del data["chores"][0]["points_per_minute"]
    data["timers"] = [
        {"id": "t1", "participant": "person.b", "name": "Garage", "started_at": t0.isoformat(),
         "ended_at": (t0 + 40 * M).isoformat(), "points": 20.0},
    ]
    st = state_from_dict(data)
    chore = st.chores[c.id]
    assert chore.points_per_minute is None
    assert chore.nag.pending["person.a"].deadline == t0 + timedelta(hours=12)
    t = st.timers["t1"]
    assert t.members["person.b"].points == 20.0 and t.points == 20.0 and t.rate == 0.5
