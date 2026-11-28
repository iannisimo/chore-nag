# chore-nag Core Engine Implementation Plan

> **For agentic workers:** Implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A pure-Python, Home-Assistant-free engine that holds all chore-nag rules: chores, due logic, nag scheduling, skip detection, points/initiative scoring, impossible marks, feed, monthly rollover.

**Architecture:** Plain dataclasses for state (`models.py`), pure time helpers (`schedule.py`), JSON (de)serialization (`serialize.py`), and one aggregate `House` (`house.py`) whose methods take `now` explicitly, mutate state and return an `Effects` value describing side effects (notifications to send/clear, house announcements, bus events). The HA layer (plan 2) executes effects; the core never does I/O.

**Tech Stack:** Python ≥3.13, stdlib only (`dataclasses`, `zoneinfo`, `random`, `enum`), pytest. Env: `uv venv && uv pip install pytest`.

**Spec:** `docs/specs/2026-11-28-chore-nag-design.md`

## Global Constraints

- No `homeassistant` imports anywhere under `custom_components/chore_nag/core/`.
- All datetimes are timezone-aware UTC; local-time logic (nag windows, quiet hours, months) uses the `tz: ZoneInfo` given to `House`.
- Nag delay default range 20–60 min; shrinks while overdue.
- Photo bonus default +20% of the chore's points.
- Initiative: +1 when completing a chore you weren't nagged about since it last became due; −1 per skipped nag; snooze −0.5 and pauses nags to that person 30 min.
- Impossible return choices: exactly `1d`, `3d`, `1w`, and `after_parent` (triggered chores with a parent only). No "never".
- Early completion of a recurring chore earns `points × min(1, time since last completion / interval)`; initiative scaled by the same fraction. Triggered chores completed before their trigger earn full points. Dependencies are never enforced.
- Scores reset each calendar month (HA timezone). Titles: `hardest_worker` (points), `most_independent` (initiative). Ties share.
- Skips go to a separate log, not the feed. Feed and skip log retained 365 days.
- Accrued points/initiative are rounded to 2 decimals per award.

## Review Focus

1. **HA was down for hours** (missed nag times, missed month boundary): one `tick` must send at most one nag per chore, and roll over the stored month exactly once. → tests in Task 6 and Task 7.
2. **A parent chore is deleted** while children reference it or are impossible "after next parent": children become event-only triggered; an `after_parent` impossible becomes `resume_at = now + 1d` (never "never"). → test in Task 3.
3. **Quiet hours across midnight and DST** (Europe/Rome, 2026-03-29): eligibility and next window start computed in local wall-clock time. → tests in Task 2.
4. **Stale "Done" tap** after a mate already completed the chore: second completion seconds later earns ≈0 points and ≈0 initiative, no crash. → test in Task 4.
5. **Participant removed** while they are a chore's last recipient: skip evaluation must ignore unknown ids, no crash, no skip entry. → test in Task 6.

---

## File Structure

```
pyproject.toml                                   # pytest config (testpaths=tests, pythonpath=.)
custom_components/__init__.py                    # empty
custom_components/chore_nag/__init__.py          # empty for now (plan 2 fills it)
custom_components/chore_nag/core/__init__.py     # re-exports public names
custom_components/chore_nag/core/models.py       # dataclasses, enums, errors, Settings, Effects
custom_components/chore_nag/core/schedule.py     # pure time helpers
custom_components/chore_nag/core/serialize.py    # HouseState <-> dict
custom_components/chore_nag/core/house.py        # House aggregate
tests/core/conftest.py                           # fixtures: tz, t0, house
tests/core/test_*.py
```

Shared test fixtures (`tests/core/conftest.py`):
- `tz = ZoneInfo("Europe/Rome")`
- `t0 = datetime(2026, 11, 10, 18, 0, tzinfo=UTC)` (a Tuesday, 19:00 local)
- `house`: `House(new_state("2026-11"), Settings(), tz, random.Random(0))` with participants `Participant(id="person.a", name="Ann", user_id="ua", notify_service="notify.mobile_app_a")` and `person.b`/"Bob"/"ub"/`notify.mobile_app_b` set via `set_participants`.
- helper `recurring(house, t, name="Bathroom", points=30, days=7) -> Chore` creating a chore by `person.a`.

---

### Task 1: Models and serialization

**Files:**
- Create: `pyproject.toml`, `custom_components/__init__.py`, `custom_components/chore_nag/__init__.py`, `core/__init__.py`, `core/models.py`, `core/serialize.py`
- Test: `tests/core/test_serialize.py`

**Interfaces — Produces (`core/models.py`):**
```python
ChoreStatus = Literal["not_due", "due", "impossible"]

@dataclass
class Recurring: interval: timedelta
@dataclass
class Triggered: delay: timedelta; parent_id: str | None = None
Schedule = Recurring | Triggered

@dataclass(frozen=True)
class NagWindow: weekdays: frozenset[int]; start: time; end: time   # 0=Mon; weekday of the window's start; end<start wraps midnight

@dataclass
class Impossible: by: str; at: datetime; reason: str | None; resume_at: datetime | None; after_parent: bool

@dataclass
class NagState:
    next_nag_at: datetime | None = None
    last_recipient: str | None = None
    last_sent_at: datetime | None = None
    last_acted: bool = True
    nagged_since_due: set[str] = field(default_factory=set)

@dataclass
class Chore:
    id: str; name: str; points: int; schedule: Schedule; created_at: datetime
    area: str | None = None; nag_window: NagWindow | None = None
    status: ChoreStatus = "not_due"; due_at: datetime | None = None
    last_completed_at: datetime | None = None; impossible: Impossible | None = None
    nag: NagState = field(default_factory=NagState)

@dataclass
class Participant:
    id: str; name: str; user_id: str | None; notify_service: str
    quiet_hours: tuple[time, time] | None = None
    snoozed_until: datetime | None = None; last_nagged_at: datetime | None = None

@dataclass
class FeedEntry: at: datetime; kind: str; actor: str | None; chore_id: str | None; chore_name: str | None; data: dict
@dataclass
class SkipEntry: at: datetime; participant: str; chore_id: str; chore_name: str
@dataclass
class HallOfFameEntry: month: str; title: Literal["hardest_worker", "most_independent"]; winners: list[str]; score: float
@dataclass
class Scores: month: str; points: dict[str, float]; initiative: dict[str, float]

@dataclass
class HouseState:
    chores: dict[str, Chore]; participants: dict[str, Participant]; scores: Scores
    feed: list[FeedEntry]; skips: list[SkipEntry]; hall_of_fame: list[HallOfFameEntry]

@dataclass(frozen=True)
class Settings:
    nag_min: timedelta = timedelta(minutes=20); nag_max: timedelta = timedelta(minutes=60)
    nag_floor_factor: float = 0.25; min_gap: timedelta = timedelta(minutes=5)
    photo_bonus: float = 0.2; initiative_reward: float = 1.0
    skip_penalty: float = 1.0; snooze_penalty: float = 0.5
    snooze_duration: timedelta = timedelta(minutes=30)
    retention: timedelta = timedelta(days=365)

class ReturnAfter(StrEnum): DAY_1 = "1d"; DAYS_3 = "3d"; WEEK_1 = "1w"; AFTER_PARENT = "after_parent"

@dataclass(frozen=True)
class Nag: chore_id: str; participant_id: str

@dataclass
class Effects:
    notify: list[Nag] = field(default_factory=list)
    clear: list[Nag] = field(default_factory=list)
    announce: list[str] = field(default_factory=list)
    events: list[tuple[str, dict]] = field(default_factory=list)
    def merge(self, other: "Effects") -> "Effects": ...   # in-place extend, returns self

class ChoreNagError(Exception): ...
class UnknownChore(ChoreNagError): ...
class UnknownParticipant(ChoreNagError): ...
class NotDue(ChoreNagError): ...
class InvalidReturn(ChoreNagError): ...
class InvalidChore(ChoreNagError): ...
```
Event type constants: `EVENT_CHORE_DUE = "chore_nag_chore_due"`, `EVENT_NAG_SENT = "chore_nag_nag_sent"`, `EVENT_CHORE_COMPLETED = "chore_nag_chore_completed"`, `EVENT_TITLE_AWARDED = "chore_nag_title_awarded"`.

**`core/serialize.py`:** `new_state(month: str) -> HouseState`, `state_to_dict(state: HouseState) -> dict`, `state_from_dict(data: dict) -> HouseState`. JSON-safe: datetimes ISO 8601, timedeltas as seconds (float), times `"HH:MM"`, sets/frozensets as sorted lists, schedule as `{"type": "recurring"|"triggered", ...}`. Top-level key `"version": 1`.

- [ ] **Step 1: Write failing test** `test_roundtrip_full_state`: build a state with one Recurring chore (nag_window Sun 19:00–22:00, impossible set, nag with `nagged_since_due={"person.a"}`), one Triggered chore with parent, participant with quiet hours `(23:00, 07:00)`, a feed entry, skip entry, hall-of-fame entry; assert `state_from_dict(json.loads(json.dumps(state_to_dict(s)))) == s`. Also `test_new_state_is_empty`: `new_state("2026-11").scores.month == "2026-11"` and all collections empty.
- [ ] **Step 2: Run** `pytest tests/core/test_serialize.py -v` → FAIL (import error).
- [ ] **Step 3: Implement** models and serialize as above.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(core): state models and serialization`.

---

### Task 2: Time helpers

**Files:** Create `core/schedule.py`; Test `tests/core/test_schedule.py`

**Interfaces — Produces:**
```python
def in_time_range(t: time, start: time, end: time) -> bool         # start<=t<end; wraps if end<start; start==end -> False
def in_quiet_hours(p: Participant, now: datetime, tz: tzinfo) -> bool
def quiet_hours_end(p: Participant, now: datetime, tz: tzinfo) -> datetime | None   # next end if currently quiet, else None
def window_allows(w: NagWindow | None, now: datetime, tz: tzinfo) -> bool          # None -> True; a wrapping window belongs to its start weekday
def next_window_start(w: NagWindow, now: datetime, tz: tzinfo) -> datetime          # strictly after now if not currently allowed, UTC
def nag_delay(overdue: timedelta, s: Settings, rng: random.Random) -> timedelta
def early_fraction(chore: Chore, now: datetime) -> float
def month_key(now: datetime, tz: tzinfo) -> str                                      # "YYYY-MM" local
def next_month_start(now: datetime, tz: tzinfo) -> datetime                          # 1st 00:00 local of next month, UTC
```
`nag_delay`: `f = max(s.nag_floor_factor, 0.5 ** (max(overdue, 0) / 1 day))`; return `rng.uniform(nag_min*f, nag_max*f)` (as timedelta).
`early_fraction`: Recurring with `status == "not_due"` and `last_completed_at` set → `min(1.0, (now - last_completed_at) / interval)`; everything else → `1.0`.

- [ ] **Step 1: Write failing tests:**
  - `test_range_wraps_midnight`: `in_time_range(time(23,30), time(23), time(7))` and `time(6,59)` True; `time(7)` and `time(12)` False.
  - `test_quiet_hours_across_dst`: participant quiet `(23:00, 07:00)`; `now = datetime(2026,3,29,4,30,tzinfo=UTC)` (06:30 CEST) → quiet True; `quiet_hours_end` → `datetime(2026,3,29,5,0,tzinfo=UTC)`.
  - `test_next_window_start_across_dst`: window `{6}` (Sun) 19:00–22:00; `now = datetime(2026,3,28,11,0,tzinfo=UTC)` → `datetime(2026,3,29,17,0,tzinfo=UTC)`.
  - `test_wrapping_window_belongs_to_start_day`: window `{6}` 22:00–02:00; Mon 2026-11-16 01:00 local allowed; Mon 23:00 local not allowed.
  - `test_nag_delay_bounds`: 200 samples with `overdue=0` all in `[20m, 60m]`; with `overdue=1 day` all in `[10m, 30m]`; with `overdue=10 days` all in `[5m, 15m]`.
  - `test_early_fraction`: Recurring 7d, completed `t0`, `not_due`; at `t0+3.5d` → `0.5`; at `t0+8d` → `1.0`; Triggered not_due → `1.0`.
  - `test_month_helpers`: `month_key(datetime(2026,11,30,23,30,tzinfo=UTC), tz) == "2026-12"`; `next_month_start(t0, tz) == datetime(2026,11,30,23,0,tzinfo=UTC)`.
- [ ] **Step 2: Run** `pytest tests/core/test_schedule.py -v` → FAIL.
- [ ] **Step 3: Implement** functions above.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(core): time helpers`.

---

### Task 3: House — participants and chore CRUD

**Files:** Create `core/house.py`; Test `tests/core/test_crud.py`, `tests/core/conftest.py`

**Interfaces — Produces:**
```python
@dataclass
class ChoreSpec:
    name: str; points: int; schedule: Schedule
    area: str | None = None; nag_window: NagWindow | None = None

class House:
    def __init__(self, state: HouseState, settings: Settings, tz: tzinfo, rng: random.Random): ...
    state: HouseState; settings: Settings      # settings may be reassigned by the HA layer
    def set_participants(self, participants: list[Participant]) -> None
    def create_chore(self, actor: str, spec: ChoreSpec, now: datetime) -> Chore
    def update_chore(self, actor: str, chore_id: str, changes: dict, now: datetime) -> Effects
    def delete_chore(self, actor: str, chore_id: str, now: datetime) -> Effects
```
- `set_participants` replaces the participant set; for ids already present it keeps `snoozed_until` and `last_nagged_at`.
- Chore id: `uuid4().hex[:12]`. New Recurring: `due_at = now`. New Triggered: `due_at = None`.
- `changes` keys: any of `name, points, area, schedule, nag_window`. Changing a Recurring interval recomputes `due_at = (last_completed_at or created_at) + interval` when not due.
- Validation → `InvalidChore`: empty/whitespace name; `points < 1`; non-positive interval/delay; parent unknown; parent is itself; parent chain cycle.
- Feed entries: `chore_created` (data `{"points": p}`), `chore_updated` (data `{"changes": {field: [old, new]}}`, timedeltas as seconds, windows/schedules via serialize helpers), `chore_deleted`.
- `delete_chore`: children with `parent_id == id` get `parent_id = None`; a child impossible with `after_parent` gets `after_parent=False, resume_at=now + 1d`. Effects clears the deleted chore's `last_recipient` notification if not acted.
- Unknown actor → `UnknownParticipant`; unknown chore → `UnknownChore`.

- [ ] **Step 1: Write failing tests:**
  - `test_create_recurring_due_now`: `recurring(house, t0)` → `status == "not_due"`, `due_at == t0`; feed last entry `kind == "chore_created"`, `actor == "person.a"`, `data == {"points": 30}`.
  - `test_update_points_logs_diff`: update `{"points": 10}` → feed `data == {"changes": {"points": [30, 10]}}`.
  - `test_invalid_chores`: `points=0`, `name="  "`, Triggered with unknown parent, A→B then update A's parent to B → each raises `InvalidChore`.
  - `test_delete_parent_detaches_children`: parent "Load washing" + child Triggered(2h, parent) marked impossible with `after_parent` (set state directly) → after delete: child `schedule.parent_id is None`, `impossible.after_parent is False`, `impossible.resume_at == now + timedelta(days=1)`.
  - `test_set_participants_keeps_runtime`: set `snoozed_until` on person.a, call `set_participants` again with person.a only → snooze kept, person.b gone.
- [ ] **Step 2: Run** `pytest tests/core/test_crud.py -v` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(core): participants and chore CRUD`.

---

### Task 4: Completion and scoring

**Files:** Modify `core/house.py`; Test `tests/core/test_complete.py`

**Interfaces — Produces:** `House.complete(actor: str, chore_id: str, now: datetime, photo_id: str | None = None) -> Effects`

Rules:
- `fraction = early_fraction(chore, now)`; `points = round(chore.points * fraction * (1 + photo_bonus if photo_id else 1), 2)`; `initiative = round(initiative_reward * fraction, 2)` if `actor not in chore.nag.nagged_since_due` else `0`.
- Add to `scores.points[actor]` / `scores.initiative[actor]` (default 0).
- If `nag.last_recipient` set and not acted → `effects.clear` that `Nag`. Then reset `nag = NagState()`.
- Recurring → `due_at = now + interval`; Triggered → `due_at = None`. `status = "not_due"`, `impossible = None`, `last_completed_at = now`.
- Children (Triggered with `parent_id == chore_id`): if impossible with `after_parent` → `impossible = None`, `status = "not_due"`; if child status is not `"due"` → `due_at = now + child.delay`.
- Feed `chore_completed`, data `{"points": points, "initiative": initiative, "photo_id": photo_id}`. Event `(EVENT_CHORE_COMPLETED, {"chore_id", "participant", "points", "initiative", "photo": bool})`.
- Completing an `impossible` chore is allowed (fraction 1).

- [ ] **Step 1: Write failing tests:**
  - `test_complete_due_not_nagged`: chore due (status `"due"`) → points 30.0, initiative 1.0; `due_at == now + 7d`; feed kind `chore_completed`.
  - `test_photo_bonus`: → points 36.0.
  - `test_nagged_actor_gets_no_initiative`: `nagged_since_due={"person.a"}`; a completes → initiative 0; b completes instead → b initiative 1.0.
  - `test_early_completion_scaled`: complete at t0, again at t0+3.5d → second award points 15.0, initiative 0.5.
  - `test_stale_double_done`: complete at t0+7d (due), b completes at +5 s → b points < 0.01 and initiative < 0.01.
  - `test_completion_triggers_children`: parent completed at t → child `due_at == t + 2h`; child previously impossible `after_parent` → cleared.
  - `test_triggered_before_trigger_full_points`: child (Triggered, not_due, due_at None) completed → full points.
  - `test_clears_pending_notification`: `nag.last_recipient="person.b", last_acted=False` → `effects.clear == [Nag(id, "person.b")]`.
  - `test_unknown_chore`: raises `UnknownChore`.
- [ ] **Step 2: Run** `pytest tests/core/test_complete.py -v` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(core): completion and scoring`.

---

### Task 5: Impossible, snooze, make_due

**Files:** Modify `core/house.py`; Test `tests/core/test_impossible_snooze.py`

**Interfaces — Produces:**
```python
House.mark_impossible(actor: str, chore_id: str, returns: ReturnAfter, now: datetime, reason: str | None = None) -> Effects
House.snooze(actor: str, now: datetime) -> Effects
House.make_due(chore_id: str, now: datetime) -> Effects
```
- `mark_impossible`: requires `status == "due"` else `NotDue`. `AFTER_PARENT` requires Triggered with `parent_id` else `InvalidReturn`. Sets `status="impossible"`, `Impossible(by=actor, at=now, reason, resume_at=now+{1d,3d,7d} or None, after_parent)`. Clears pending notification, resets `nag = NagState()` (so no skip is ever counted for it). No score changes. Feed `chore_impossible`, data `{"reason": reason, "returns": returns.value}`.
- `snooze`: `snoozed_until = now + snooze_duration`. For every chore whose `nag.last_recipient == actor and not last_acted`: set `last_acted = True`, clear that notification. Penalty `snooze_penalty` applied once **only if** at least one such pending nag existed (builder's call: snoozing with nothing pending is free, like setting availability). Not logged in feed.
- `make_due`: for any chore: clear `impossible`, set `due_at = now`; if already `"due"` → no-op. (Becoming `"due"` happens in `tick`.)

- [ ] **Step 1: Write failing tests:**
  - `test_impossible_requires_due` → `NotDue`.
  - `test_impossible_3d`: status `"impossible"`, `resume_at == now+3d`, scores unchanged, feed data `{"reason": "no clean sheets", "returns": "3d"}`, `nag == NagState()`.
  - `test_after_parent_only_for_triggered_with_parent` → `InvalidReturn` on Recurring.
  - `test_snooze_with_pending_nag`: b last recipient unacted → b initiative −0.5, `snoozed_until == now+30m`, `last_acted` True, clear effect present.
  - `test_snooze_without_pending_is_free`: initiative unchanged, snooze set.
  - `test_make_due_clears_impossible`: impossible chore → `impossible is None`, `due_at == now`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(core): impossible, snooze, make_due`.

---

### Task 6: tick — due transitions, nags, skips; next_wakeup

**Files:** Modify `core/house.py`; Test `tests/core/test_tick.py`

**Interfaces — Produces:**
```python
House.tick(now: datetime, present: set[str]) -> Effects      # present = participant ids home AND availability == "available" (HA layer computes)
House.next_wakeup(now: datetime) -> datetime
```
`tick` algorithm (calls `rollover_if_needed` from Task 7 first; until Task 7 exists, stub it to return `Effects()`):
1. **Become due:** for chores `not_due` with `due_at <= now`, and `impossible` with `resume_at <= now`: `status="due"`, `impossible=None`, `nag=NagState()`, schedule (step 4), event `(EVENT_CHORE_DUE, {"chore_id", "name"})`.
2. **Eligible** = ids in `present` ∩ `state.participants` that are not in quiet hours and not snoozed (`snoozed_until > now`).
3. **Send:** due chores with `next_nag_at <= now`, ordered by `next_nag_at` ascending. If `!window_allows` → `next_nag_at = next_window_start`. Else candidates = eligible minus anyone with `last_nagged_at > now - min_gap` (includes those nagged earlier in this same tick). If `eligible` empty → `next_nag_at = None`. Else if candidates empty → `next_nag_at = min(last_nagged_at) + min_gap` over eligible. Else:
   - if `last_recipient` in participants and not `last_acted` → skip: `initiative[last] -= skip_penalty`, append `SkipEntry`; and `effects.clear` the previous recipient's notification if it differs from the new one.
   - recipient = `rng.choice(sorted(candidates))`; `nag.last_recipient`, `last_sent_at=now`, `last_acted=False`, `nagged_since_due.add`; participant `last_nagged_at=now`; `effects.notify.append(Nag)`; event `(EVENT_NAG_SENT, {"chore_id", "participant"})`; `next_nag_at = now + nag_delay(now - due_at)`.
4. **Schedule** (used by step 1 and for due chores with `next_nag_at is None` when `eligible` non-empty): `next_nag_at = now + nag_delay(now - due_at)` if window allows, else `next_window_start`.

`next_wakeup` = min of: `due_at` (not_due), `next_nag_at` (due), `resume_at` (impossible), each participant's future `snoozed_until`, each `quiet_hours_end` for participants currently quiet, and `next_month_start(now)`.

- [ ] **Step 1: Write failing tests:**
  - `test_becomes_due_and_schedules`: recurring at t0, `tick(t0, {"person.a"})` → status due, event `chore_nag_chore_due`, `next_nag_at` in `[t0+20m, t0+60m]`, no notify.
  - `test_sends_nag`: tick at `next_nag_at` → `notify == [Nag(id, "person.a")]`, `"person.a" in nagged_since_due`.
  - `test_ignored_nag_is_skip`: next tick at following `next_nag_at` with only a present → a initiative −1.0, one `SkipEntry`, a nagged again.
  - `test_acted_nag_is_not_skip`: after nag, a snoozes; next nag → no SkipEntry for the nag (snooze penalty only).
  - `test_no_one_present_waits`: tick with `set()` at `next_nag_at` → no notify, `next_nag_at is None`; tick later with `{"person.b"}` → `next_nag_at` in `[+20m, +60m]` from that time (no immediate nag).
  - `test_min_gap_one_nag_at_a_time`: two due chores with `next_nag_at <= now`, only a present → one notify; the other's `next_nag_at == now + 5m`.
  - `test_outside_window_defers`: chore window Sun 19–22 local, t0 Tuesday → `next_nag_at == next_window_start(...)`.
  - `test_quiet_and_snoozed_not_eligible`.
  - `test_downtime_no_burst`: `next_nag_at = t0`, tick at `t0 + 5h` → exactly one notify for that chore.
  - `test_removed_recipient_no_skip`: last_recipient "person.b" unacted, `set_participants([a])`, next nag → no SkipEntry, no error.
  - `test_impossible_resumes`: resume_at reached → status due.
  - `test_next_wakeup_min`: one not_due chore due at t0+2d, month start earlier/later — assert min.
- [ ] **Step 2: Run** `pytest tests/core/test_tick.py -v` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(core): tick, nag dispatch, skip detection`.

---

### Task 7: Monthly rollover

**Files:** Modify `core/house.py`; Test `tests/core/test_rollover.py`

**Interfaces — Produces:** `House.rollover_if_needed(now: datetime) -> Effects` (called by `tick`).

- If `month_key(now) == scores.month` → empty Effects.
- Else award for `scores.month` only (missed months are not invented): `hardest_worker` if max points > 0; `most_independent` if any initiative ≠ 0; winners = all ids at the max (sorted). Append `HallOfFameEntry`, feed `title_awarded` (actor None, data `{"month", "title", "winners", "score"}`), event `(EVENT_TITLE_AWARDED, {"month", "title", "winners"})`, announce copy:
  - `"Hardest Worker of November 2026: Ann (123 pts)"` (score formatted `:g`)
  - `"Most Independent of November 2026: Ann & Bob (+5)"` (signed `:+g`)
  - names from participants, falling back to the id; month name in English.
- Reset `scores = Scores(month_key(now), {}, {})`. Prune feed and skips with `at < now - retention`.

- [ ] **Step 1: Write failing tests:**
  - `test_awards_and_resets`: month "2026-11", points a=123, b=50, initiative a=5, b=5; tick at `datetime(2026,11,30,23,0,tzinfo=UTC)` (Dec 1 00:00 Rome) → hall of fame `[("2026-11","hardest_worker",["person.a"],123), ("2026-11","most_independent",["person.a","person.b"],5)]`; announce exactly the two strings above; scores month `"2026-12"` and empty.
  - `test_no_award_when_zero`: no scores → no entries, no announce, month advanced.
  - `test_long_downtime_single_rollover`: month "2026-09", now in December → awards for "2026-09" only, month "2026-12".
  - `test_prunes_old_entries`: feed entry 400 days old removed, 10 days old kept.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** full suite `pytest tests/core -v` → all PASS.
- [ ] **Step 5: Commit** `feat(core): monthly rollover and hall of fame`.
