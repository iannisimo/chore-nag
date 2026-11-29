"""Manual (no schedule) chores: never due on their own, done whenever, can be parents."""

from datetime import timedelta



from custom_components.chore_nag.core import Manual, Triggered
from custom_components.chore_nag.core.house import ChoreSpec
from custom_components.chore_nag.core.serialize import schedule_from_dict, schedule_to_dict

A = {"person.a"}


def manual(house, t, name="Load dishwasher", points=10):
    return house.create_chore("person.a", ChoreSpec(name=name, points=points, schedule=Manual(), points_per_minute=0), t)


def test_never_due_on_its_own(house, t0):
    c = manual(house, t0)
    assert c.status == "not_due" and c.due_at is None
    eff = house.tick(t0 + timedelta(days=60), A)
    assert c.status == "not_due" and c.nag.next_nag_at is None
    assert eff.notify == []


def test_complete_earns_full_points_and_triggers_child(house, t0):
    parent = manual(house, t0)
    child = house.create_chore(
        "person.a", ChoreSpec(name="Unload dishwasher", points=10, schedule=Triggered(timedelta(hours=5), parent.id), points_per_minute=0), t0
    )
    now = t0 + timedelta(hours=1)
    house.complete("person.b", parent.id, now)
    assert house.state.scores.points["person.b"] == 10.0
    assert house.state.scores.initiative["person.b"] == 1.0
    assert parent.status == "not_due" and parent.due_at is None
    assert child.due_at == now + timedelta(hours=5)
    house.tick(now + timedelta(hours=5), A)
    assert child.status == "due"


def test_make_due_then_done_goes_back_to_no_schedule(house, t0):
    c = manual(house, t0)
    house.make_due(c.id, t0)
    house.tick(t0, A)
    assert c.status == "due"
    house.complete("person.a", c.id, t0 + timedelta(hours=1))
    assert c.status == "not_due" and c.due_at is None


def test_switch_schedule_to_manual_clears_due_date(house, t0):
    c = house.create_chore("person.a", ChoreSpec(name="X", points=5, schedule=Triggered(timedelta(hours=2))), t0)
    c.due_at = t0 + timedelta(hours=2)
    house.update_chore("person.a", c.id, {"schedule": Manual()}, t0)
    assert c.schedule == Manual() and c.due_at is None


def test_serialize_roundtrip():
    assert schedule_to_dict(Manual()) == {"type": "manual"}
    assert schedule_from_dict({"type": "manual"}) == Manual()
