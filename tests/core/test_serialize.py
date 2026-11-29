import json
from datetime import UTC, datetime, time, timedelta

from custom_components.chore_nag.core import (
    Chore,
    FeedEntry,
    HallOfFameEntry,
    Impossible,
    NagState,
    NagWindow,
    Participant,
    PendingNag,
    Recurring,
    SkipEntry,
    Triggered,
    new_state,
    state_from_dict,
    state_to_dict,
)

T = datetime(2026, 11, 10, 18, 0, tzinfo=UTC)


def test_roundtrip_full_state():
    s = new_state("2026-11")
    s.chores["c1"] = Chore(
        id="c1",
        name="Bins",
        points=10,
        schedule=Recurring(interval=timedelta(days=7)),
        created_at=T,
        area="Kitchen",
        nag_window=NagWindow(frozenset({6}), time(19, 0), time(22, 0)),
        status="impossible",
        due_at=T,
        last_completed_at=T - timedelta(days=7),
        impossible=Impossible(
            by="person.a", at=T, reason="no bags", resume_at=T + timedelta(days=1), after_parent=False
        ),
        nag=NagState(
            next_nag_at=T + timedelta(minutes=30),
            last_recipient="person.a",
            last_sent_at=T,
            pending={"person.a": PendingNag(sent_at=T, deadline=T + timedelta(hours=12), remind_at=None)},
            nagged_since_due={"person.a"},
        ),
    )
    s.chores["c2"] = Chore(
        id="c2",
        name="Hang clothes",
        points=5,
        schedule=Triggered(delay=timedelta(hours=2), parent_id="c1"),
        created_at=T,
    )
    s.participants["person.a"] = Participant(
        id="person.a",
        name="Ann",
        user_id="ua",
        notify_service="notify.mobile_app_a",
        quiet_hours=(time(23, 0), time(7, 0)),
        snoozed_until=T,
        last_nagged_at=T,
    )
    s.scores.points["person.a"] = 12.5
    s.scores.initiative["person.a"] = -1.0
    s.feed.append(FeedEntry(T, "chore_created", "person.a", "c1", "Bins", {"points": 10}))
    s.skips.append(SkipEntry(T, "person.a", "c1", "Bins"))
    s.hall_of_fame.append(HallOfFameEntry("2026-10", "hardest_worker", ["person.a"], 123.0))
    data = json.loads(json.dumps(state_to_dict(s)))
    assert data["version"] == 1
    assert state_from_dict(data) == s


def test_new_state_is_empty():
    s = new_state("2026-11")
    assert s.scores.month == "2026-11"
    assert not s.chores and not s.participants and not s.feed and not s.skips and not s.hall_of_fame
    assert not s.scores.points and not s.scores.initiative


def test_leeway_roundtrip_and_default_for_old_data():
    st = new_state("2026-11")
    st.chores["f"] = Chore("f", "Fridge", 5, Recurring(timedelta(days=30)), T, leeway=timedelta(days=7))
    data = json.loads(json.dumps(state_to_dict(st)))
    assert state_from_dict(data).chores["f"].leeway == timedelta(days=7)
    del data["chores"][0]["leeway"]  # saved before leeway existed
    assert state_from_dict(data).chores["f"].leeway == timedelta(days=1)
