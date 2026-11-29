from datetime import UTC, datetime, time, timedelta

from conftest import pend, participants, recurring

from custom_components.chore_nag.core import (
    EVENT_CHORE_DUE,
    EVENT_NAG_SENT,
    Impossible,
    Nag,
    NagWindow,
    next_window_start,
)

M = timedelta(minutes=1)
A = {"person.a"}
AB = {"person.a", "person.b"}


def test_becomes_due_and_schedules(house, t0):
    c = recurring(house, t0)
    eff = house.tick(t0, A)
    assert c.status == "due"
    assert (EVENT_CHORE_DUE, {"chore_id": c.id, "name": "Bathroom"}) in eff.events
    assert c.nag.next_nag_at > t0
    assert eff.notify == []


def test_not_due_before_due_at(house, t0):
    c = recurring(house, t0 + timedelta(hours=1))
    house.tick(t0, A)
    assert c.status == "not_due"


def test_sends_nag(house, t0):
    c = recurring(house, t0)
    house.tick(t0, A)
    now = c.nag.next_nag_at
    eff = house.tick(now, A)
    assert eff.notify == [Nag(c.id, "person.a")]
    assert (EVENT_NAG_SENT, {"chore_id": c.id, "participant": "person.a"}) in eff.events
    assert "person.a" in c.nag.nagged_since_due
    assert c.nag.last_recipient == "person.a" and c.nag.last_sent_at == now
    p = c.nag.pending["person.a"]
    assert (p.sent_at, p.deadline, p.remind_at) == (now, now + timedelta(hours=12), now + timedelta(hours=6))
    assert house.state.participants["person.a"].last_nagged_at == now
    assert c.nag.next_nag_at > now


def _nagged(house, t0, present=A):
    c = recurring(house, t0)
    house.tick(t0, present)
    sent = c.nag.next_nag_at
    house.tick(sent, present)
    c.nag.next_nag_at = sent + timedelta(days=3)  # no further nags in the way
    return c, sent


def test_reminder_halfway_then_skip_at_deadline(house, t0):
    c, sent = _nagged(house, t0)  # 1-day leeway: 12 h to start it
    assert house.next_wakeup(sent) == sent + timedelta(hours=6)
    assert house.tick(sent + timedelta(hours=6) - M, A).notify == []
    eff = house.tick(sent + timedelta(hours=6), A)
    assert eff.notify == [Nag(c.id, "person.a", reminder=True)]
    assert house.tick(sent + timedelta(hours=7), A).notify == []  # only one reminder
    assert house.state.skips == []
    assert house.next_wakeup(sent + timedelta(hours=7)) == sent + timedelta(hours=12)
    deadline = sent + timedelta(hours=12)
    eff = house.tick(deadline, A)
    assert house.state.scores.initiative["person.a"] == -1.0
    s = house.state.skips[0]
    assert (s.at, s.participant, s.chore_id, s.chore_name) == (deadline, "person.a", c.id, "Bathroom")
    assert eff.clear == [Nag(c.id, "person.a")]
    assert c.nag.pending == {}


def test_reminder_waits_for_quiet_hours_to_end(house, t0):
    c = recurring(house, t0)
    house.tick(t0, A)
    c.nag.next_nag_at = t0 + timedelta(days=3)
    pend(c, "person.a", t0)  # t0 is 19:00 local: reminder due at 01:00, deadline 07:00
    house.state.participants["person.a"].quiet_hours = (time(0), time(3))
    assert house.tick(t0 + timedelta(hours=6), A).notify == []
    assert house.next_wakeup(t0 + timedelta(hours=6)) == t0 + timedelta(hours=8)
    eff = house.tick(t0 + timedelta(hours=8), A)
    assert eff.notify == [Nag(c.id, "person.a", reminder=True)]


def test_others_get_nagged_while_one_is_pending(house, t0):
    c, sent = _nagged(house, t0, AB)
    first = c.nag.last_recipient
    other = ({"person.a", "person.b"} - {first}).pop()
    now = sent + timedelta(hours=1)
    c.nag.next_nag_at = now
    eff = house.tick(now, AB)
    assert eff.notify == [Nag(c.id, other)]  # the pending one isn't picked again
    assert eff.clear == [] and house.state.skips == []  # and nobody skipped yet
    assert set(c.nag.pending) == {first, other}
    # Everyone has a pending nag: the next waits until a deadline frees someone.
    c.nag.next_nag_at = now + M
    house.tick(now + M, AB)
    assert c.nag.next_nag_at == sent + timedelta(hours=12)


def test_done_before_deadline_is_no_skip(house, t0):
    c, sent = _nagged(house, t0)
    eff = house.complete("person.b", c.id, sent + timedelta(hours=8))
    assert eff.clear == [Nag(c.id, "person.a")]
    house.tick(sent + timedelta(hours=13), A)
    assert house.state.skips == [] and house.state.scores.initiative.get("person.a", 0) == 0


def test_acted_nag_is_not_skip(house, t0):
    c = recurring(house, t0)
    house.tick(t0, A)
    house.tick(c.nag.next_nag_at, A)
    house.snooze("person.a", c.nag.last_sent_at)
    eff = house.tick(c.nag.next_nag_at, AB)
    assert house.state.skips == []
    assert house.state.scores.initiative["person.a"] == -0.5
    assert eff.notify == [Nag(c.id, "person.b")]  # a is snoozed


def test_no_one_present_waits(house, t0):
    c = recurring(house, t0)
    house.tick(t0, A)
    eff = house.tick(c.nag.next_nag_at, set())
    assert eff.notify == []
    assert c.nag.next_nag_at is None
    # The held nag goes out as soon as someone is eligible, then the next is drawn.
    later = t0 + 90 * M
    eff = house.tick(later, {"person.b"})
    assert eff.notify == [Nag(c.id, "person.b")]
    assert c.nag.next_nag_at > later


def test_min_gap_one_nag_at_a_time(house, t0):
    c1 = recurring(house, t0, name="One")
    c2 = recurring(house, t0, name="Two")
    house.tick(t0, A)
    now = t0 + 2 * timedelta(hours=1)
    c1.nag.next_nag_at = now - 2 * M
    c2.nag.next_nag_at = now - M
    eff = house.tick(now, A)
    assert eff.notify == [Nag(c1.id, "person.a")]
    assert c2.nag.next_nag_at == now + 5 * M


def test_outside_window_defers(house, t0, tz):
    w = NagWindow(frozenset({6}), time(19), time(22))
    c = recurring(house, t0)
    house.update_chore("person.a", c.id, {"nag_window": w}, t0)
    eff = house.tick(t0, A)
    assert c.status == "due"
    assert c.nag.next_nag_at == next_window_start(w, t0, tz)
    assert c.nag.next_nag_at == datetime(2026, 11, 15, 18, 0, tzinfo=UTC)
    eff = house.tick(c.nag.next_nag_at, A)
    assert eff.notify == [Nag(c.id, "person.a")]


def test_quiet_and_snoozed_not_eligible(house, t0):
    c = recurring(house, t0)
    house.tick(t0, A)
    now = c.nag.next_nag_at = t0 + 30 * M  # inside Ann's quiet hours
    house.state.participants["person.a"].quiet_hours = (time(18), time(23))  # t0 is 19:00 local
    house.state.participants["person.b"].snoozed_until = now + M
    eff = house.tick(now, AB)
    assert eff.notify == []
    assert c.nag.next_nag_at is None
    # snooze over -> the held nag goes to the housemate whose snooze ended
    assert house.next_wakeup(now) == now + M
    eff = house.tick(now + M, AB)
    assert eff.notify == [Nag(c.id, "person.b")]
    assert c.nag.next_nag_at is not None


def test_unknown_present_ids_ignored(house, t0):
    c = recurring(house, t0)
    house.tick(t0, {"person.zz"})
    eff = house.tick(c.nag.next_nag_at, {"person.zz"})
    assert eff.notify == [] and c.nag.next_nag_at is None


def test_downtime_no_burst(house, t0):
    c = recurring(house, t0)
    house.tick(t0, A)
    c.nag.next_nag_at = t0
    eff = house.tick(t0 + timedelta(hours=5), AB)
    assert len([n for n in eff.notify if n.chore_id == c.id]) == 1
    assert c.nag.next_nag_at > t0 + timedelta(hours=5)


def test_removed_recipient_no_skip(house, t0):
    c = recurring(house, t0)
    house.tick(t0, A)
    pend(c, "person.b", t0)
    house.set_participants([participants()[0]])
    eff = house.tick(c.nag.next_nag_at, AB)
    assert house.state.skips == []
    assert eff.notify == [Nag(c.id, "person.a")]
    assert "person.b" not in house.state.scores.initiative


def test_impossible_resumes(house, t0):
    c = recurring(house, t0)
    c.status = "impossible"
    c.impossible = Impossible("person.a", t0, None, t0 + timedelta(days=1), False)
    house.tick(t0 + timedelta(hours=23), A)
    assert c.status == "impossible"
    eff = house.tick(t0 + timedelta(days=1), A)
    assert c.status == "due" and c.impossible is None
    assert eff.events[0][0] == EVENT_CHORE_DUE
    assert c.nag.next_nag_at is not None


def test_after_parent_impossible_does_not_resume(house, t0):
    c = recurring(house, t0)
    c.status = "impossible"
    c.impossible = Impossible("person.a", t0, None, None, True)
    house.tick(t0 + timedelta(days=30), A)
    assert c.status == "impossible"


def test_next_wakeup_min(house, t0):
    c = recurring(house, t0 + timedelta(days=2))
    assert house.next_wakeup(t0) == t0 + timedelta(days=2)
    c.due_at = t0 + timedelta(days=30)
    assert house.next_wakeup(t0) == datetime(2026, 11, 30, 23, 0, tzinfo=UTC)
    house.state.participants["person.b"].snoozed_until = t0 + M
    assert house.next_wakeup(t0) == t0 + M
    house.state.participants["person.b"].snoozed_until = t0 - M  # past snooze ignored
    house.state.participants["person.a"].quiet_hours = (time(18), time(20))  # t0 is 19:00 local
    assert house.next_wakeup(t0) == t0 + timedelta(hours=1)


def test_leeway_sets_nag_rate(house, t0):
    """A 1-week leeway nags far less often than the 1-day default (mean ~5 days vs ~17 h at 75%)."""
    from custom_components.chore_nag.core.house import ChoreSpec
    from custom_components.chore_nag.core import Recurring

    def mean_first_nag(leeway):
        total = timedelta(0)
        for i in range(400):
            c = house.create_chore(
                "person.a", ChoreSpec(name=f"c{i}", points=1, schedule=Recurring(timedelta(days=30)), leeway=leeway), t0
            )
            house.tick(t0, A)
            total += c.nag.next_nag_at - t0
            house.delete_chore("person.a", c.id, t0)
        return total / 400

    assert timedelta(hours=14) < mean_first_nag(timedelta(days=1)) < timedelta(hours=21)
    assert timedelta(days=4) < mean_first_nag(timedelta(days=7)) < timedelta(days=6)


def test_changing_leeway_redraws_pending_nag(house, t0):
    c = recurring(house, t0)
    house.tick(t0, A)
    house.update_chore("person.a", c.id, {"leeway": timedelta(minutes=1)}, t0)
    assert c.nag.next_nag_at < t0 + timedelta(hours=1)
    assert house.state.feed[-1].data == {"changes": {"leeway": [24.0, 1 / 60]}}
