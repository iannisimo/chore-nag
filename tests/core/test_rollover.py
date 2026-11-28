from datetime import UTC, datetime, timedelta

from custom_components.chore_nag.core import EVENT_TITLE_AWARDED, FeedEntry, SkipEntry

DEC1 = datetime(2026, 11, 30, 23, 0, tzinfo=UTC)  # Dec 1 00:00 Rome


def hof(house):
    return [(e.month, e.title, e.winners, e.score) for e in house.state.hall_of_fame]


def test_no_rollover_within_month(house, t0):
    house.state.scores.points["person.a"] = 5
    eff = house.rollover_if_needed(t0)
    assert eff.announce == [] and house.state.scores.points == {"person.a": 5}


def test_awards_and_resets(house):
    sc = house.state.scores
    sc.points.update({"person.a": 123, "person.b": 50})
    sc.initiative.update({"person.a": 5, "person.b": 5})
    eff = house.tick(DEC1, set())
    assert hof(house) == [
        ("2026-11", "hardest_worker", ["person.a"], 123),
        ("2026-11", "most_independent", ["person.a", "person.b"], 5),
    ]
    assert eff.announce == [
        "Hardest Worker of November 2026: Ann (123 pts)",
        "Most Independent of November 2026: Ann & Bob (+5)",
    ]
    assert (EVENT_TITLE_AWARDED, {"month": "2026-11", "title": "hardest_worker", "winners": ["person.a"]}) in eff.events
    feed = [e for e in house.state.feed if e.kind == "title_awarded"]
    assert len(feed) == 2 and feed[0].actor is None
    assert feed[1].data == {
        "month": "2026-11",
        "title": "most_independent",
        "winners": ["person.a", "person.b"],
        "score": 5,
    }
    assert house.state.scores.month == "2026-12"
    assert house.state.scores.points == {} and house.state.scores.initiative == {}
    # second tick in the same month does nothing more
    assert house.tick(DEC1 + timedelta(hours=1), set()).announce == []
    assert len(house.state.hall_of_fame) == 2


def test_negative_initiative_and_unknown_name(house):
    sc = house.state.scores
    sc.points.update({"person.gone": 10.5})
    sc.initiative.update({"person.a": -1, "person.b": -2.5})
    eff = house.rollover_if_needed(DEC1)
    assert eff.announce == [
        "Hardest Worker of November 2026: person.gone (10.5 pts)",
        "Most Independent of November 2026: Ann (-1)",
    ]


def test_no_award_when_zero(house):
    house.state.scores.points["person.a"] = 0
    house.state.scores.initiative["person.a"] = 0
    eff = house.tick(DEC1, set())
    assert house.state.hall_of_fame == []
    assert eff.announce == []
    assert house.state.scores.month == "2026-12"


def test_long_downtime_single_rollover(house):
    house.state.scores.month = "2026-09"
    house.state.scores.points["person.b"] = 7
    now = datetime(2026, 12, 15, 12, 0, tzinfo=UTC)
    eff = house.tick(now, set())
    assert hof(house) == [("2026-09", "hardest_worker", ["person.b"], 7)]
    assert eff.announce == ["Hardest Worker of September 2026: Bob (7 pts)"]
    assert house.state.scores.month == "2026-12"


def test_prunes_old_entries(house):
    old = DEC1 - timedelta(days=400)
    recent = DEC1 - timedelta(days=10)
    house.state.feed[:] = [
        FeedEntry(old, "chore_created", "person.a", "x", "X", {}),
        FeedEntry(recent, "chore_created", "person.a", "y", "Y", {}),
    ]
    house.state.skips[:] = [SkipEntry(old, "person.a", "x", "X"), SkipEntry(recent, "person.a", "y", "Y")]
    house.tick(DEC1, set())
    assert [e.chore_id for e in house.state.feed] == ["y"]
    assert [e.chore_id for e in house.state.skips] == ["y"]
