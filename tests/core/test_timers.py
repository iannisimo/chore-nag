"""Ad-hoc timed chores."""

import json
from datetime import timedelta

import pytest

from custom_components.chore_nag.core import (
    EVENT_TIMER_STOPPED,
    InvalidChore,
    TimerError,
    TimerNotice,
    state_from_dict,
    state_to_dict,
)

M = timedelta(minutes=1)
A = {"person.a"}


def test_start_requires_a_name(house, t0):
    with pytest.raises(InvalidChore):
        house.start_timer("person.a", "   ", t0)


def test_start_notifies_and_allows_one_running_per_person(house, t0):
    timer, eff = house.start_timer("person.a", " Clean garage ", t0)
    assert timer.name == "Clean garage" and timer.running
    assert eff.timer_notify == [TimerNotice(timer.id, "person.a")]
    with pytest.raises(TimerError):
        house.start_timer("person.a", "Other", t0)
    house.start_timer("person.b", "Garden", t0)  # someone else may run one at the same time


def test_resent_silently_every_3_minutes(house, t0):
    timer, _ = house.start_timer("person.a", "Clean garage", t0)
    assert house.next_wakeup(t0) <= t0 + 3 * M
    assert house.tick(t0 + 2 * M, A).timer_notify == []
    eff = house.tick(t0 + 3 * M, A)
    assert eff.timer_notify == [TimerNotice(timer.id, "person.a", resend=True)]
    assert timer.next_notify_at == t0 + 6 * M


def test_dismissed_notification_comes_back(house, t0):
    timer, _ = house.start_timer("person.a", "Clean garage", t0)
    house.resend_timer(timer.id, t0 + 5 * timedelta(seconds=1))  # echo of our own send: ignored
    assert timer.next_notify_at == t0 + 3 * M
    house.resend_timer(timer.id, t0 + M)
    assert house.tick(t0 + M, A).timer_notify == [TimerNotice(timer.id, "person.a", resend=True)]


def test_stop_awards_points_per_minute_and_initiative(house, t0):
    timer, _ = house.start_timer("person.a", "Clean garage", t0)
    eff = house.stop_timer("person.a", timer.id, t0 + 42 * M)
    assert house.state.scores.points["person.a"] == 21.0
    assert house.state.scores.initiative["person.a"] == 1.0
    assert eff.timer_clear == [TimerNotice(timer.id, "person.a")]
    assert eff.events == [
        (
            EVENT_TIMER_STOPPED,
            {"participant": "person.a", "participants": ["person.a"], "name": "Clean garage", "chore_id": None, "minutes": 42.0, "points": 21.0},
        )
    ]
    e = house.state.feed[-1]
    assert (e.kind, e.actor, e.chore_name) == ("timed_chore", "person.a", "Clean garage")
    assert e.data == {
        "timer_id": timer.id, "minutes": 42.0, "points": 21.0, "initiative": 1.0,
        "members": {"person.a": {"points": 21.0, "initiative": 1.0}},
    }
    assert house.tick(t0 + 60 * M, A).timer_notify == []


def test_initiative_counts_right_away(house, t0):
    timer, _ = house.start_timer("person.a", "Quick", t0)
    house.stop_timer("person.a", timer.id, t0)
    assert house.state.scores.initiative["person.a"] == 1.0
    assert house.state.scores.points["person.a"] == 0


def test_stop_with_earlier_end(house, t0):
    timer, _ = house.start_timer("person.a", "Clean garage", t0)
    house.stop_timer("person.a", timer.id, t0 + 10 * 60 * M, ended_at=t0 + 40 * M)
    assert house.state.scores.points["person.a"] == 20.0
    with pytest.raises(TimerError):
        house.stop_timer("person.a", timer.id, t0 + 11 * 60 * M)


def test_end_time_bounds(house, t0):
    timer, _ = house.start_timer("person.a", "Clean garage", t0)
    with pytest.raises(TimerError):
        house.stop_timer("person.a", timer.id, t0 + M, ended_at=t0 - M)
    with pytest.raises(TimerError):
        house.stop_timer("person.a", timer.id, t0 + M, ended_at=t0 + 2 * M)


def test_edit_end_after_stopping_recomputes_points(house, t0):
    timer, _ = house.start_timer("person.a", "Clean garage", t0)
    house.stop_timer("person.a", timer.id, t0 + 8 * 60 * M)  # forgotten overnight: 240 pts
    assert house.state.scores.points["person.a"] == 240.0
    house.set_timer_end("person.a", timer.id, t0 + 40 * M, t0 + 9 * 60 * M)
    assert house.state.scores.points["person.a"] == 20.0
    assert house.state.scores.initiative["person.a"] == 1.0
    assert house.state.feed[-1].data["minutes"] == 40.0 and house.state.feed[-1].data["points"] == 20.0


def test_only_the_owner_can_change_a_timer(house, t0):
    timer, _ = house.start_timer("person.a", "Clean garage", t0)
    with pytest.raises(TimerError):
        house.stop_timer("person.b", timer.id, t0 + M)
    with pytest.raises(TimerError):
        house.cancel_timer("person.b", timer.id, t0 + M)


def test_cancel_gives_nothing(house, t0):
    timer, _ = house.start_timer("person.a", "Oops", t0)
    eff = house.cancel_timer("person.a", timer.id, t0 + 5 * M)
    assert eff.timer_clear == [TimerNotice(timer.id, "person.a")]
    assert timer.id not in house.state.timers
    assert house.state.scores.points == {} and house.state.feed == []


def test_rollover_freezes_stopped_timers_but_keeps_running_ones(house, t0):
    done, _ = house.start_timer("person.a", "Garage", t0)
    house.stop_timer("person.a", done.id, t0 + 30 * M)
    running, _ = house.start_timer("person.b", "Garden", t0)
    house.tick(t0 + timedelta(days=25), A)  # into December
    assert done.id not in house.state.timers
    assert running.id in house.state.timers
    with pytest.raises(TimerError):
        house.set_timer_end("person.a", done.id, t0 + 20 * M, t0 + timedelta(days=25))


def test_timers_roundtrip(house, t0):
    running, _ = house.start_timer("person.a", "Garage", t0)
    st = state_from_dict(json.loads(json.dumps(state_to_dict(house.state))))
    assert st.timers[running.id] == running
