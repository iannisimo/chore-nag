# chore-nag Home Assistant Integration Implementation Plan

> **For agentic workers:** Implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Wrap the core engine (plan 1) as an HA custom integration: config/options flow, persistence, presence-driven ticking, Companion-app notifications with actions, entities, services, websocket API, photo storage, and panel/card registration.

**Architecture:** One `ChoreNagCoordinator` per config entry owns a `House`, a `Store`, and a single wakeup timer. Every operation (service call, notification action, presence change, timer) goes through `coordinator.async_run(fn)`, which runs the core op, rolls over if needed, ticks, executes the returned `Effects`, saves, reschedules, and notifies listeners (entities + websocket subscribers).

**Tech Stack:** Python, Home Assistant (current stable), `pytest-homeassistant-custom-component` (phcc), `uv`. Env: `uv venv --python <version phcc requires> && uv pip install pytest-homeassistant-custom-component`.

**Spec:** `docs/specs/2026-11-28-chore-nag-design.md` · **Core:** `docs/plans/2026-11-28-chore-nag-1-core.md` (read its Interfaces blocks) · **Contract:** `docs/plans/2026-11-28-chore-nag-api-contract.md` (must be implemented exactly)

## Global Constraints

- Domain `chore_nag`; single config entry (`single_config_entry: true`). Works on all HA install types (no add-on/supervisor APIs).
- `manifest.json`: `"iot_class": "calculated"`, `"config_flow": true`, `"dependencies": ["http", "person", "mobile_app", "frontend", "panel_custom"]`, `"after_dependencies": ["media_source"]`, `"version": "0.1.0"`. `hacs.json` at repo root: `{"name": "chore-nag", "render_readme": true}`.
- No I/O in the event loop: file operations via `hass.async_add_executor_job`.
- Core is imported from `.core`; no rule logic is duplicated in the HA layer.
- Notification payload (exact):
  ```python
  {"title": "chore-nag", "message": f"{chore.name} needs doing",
   "data": {"tag": f"chore_nag_{chore_id}", "persistent": True, "sticky": True,
            "push": {"interruption-level": "time-sensitive"},
            "actions": [
              {"action": f"CHORE_NAG_DONE::{chore_id}::{pid}", "title": "Done"},
              {"action": f"CHORE_NAG_SNOOZE::{chore_id}::{pid}", "title": "Snooze"},
              {"action": "URI", "title": "Open", "uri": f"/chore-nag?chore={chore_id}"}]}}
  ```
  Clear: `{"message": "clear_notification", "data": {"tag": f"chore_nag_{chore_id}"}}`. Announcements: `{"title": "chore-nag", "message": text}` to every participant.
- Options defaults mirror core `Settings` (minutes for durations); plus `skips_in_feed: False`, `availability_options: ["available","busy","wfh","sleeping","guests"]`.

## Review Focus

1. **Notify service missing / phone removed:** a failing `notify.*` call is logged and skipped; other effects and saving still happen. → test in Task 3.
2. **HA restarts mid-month or across a month:** state reloads from Store; setup runs `async_run(noop)` so rollover and overdue nags happen once. → test in Task 2.
3. **Service called by a non-participant user** (e.g. admin from dev tools) without `participant`: `ServiceValidationError("You are not a chore-nag participant")`. → test in Task 5.
4. **Path traversal / bad photo ids** on the photo GET view (`../`, absolute paths): 404. → test in Task 6.
5. **Person entity deleted** while still configured as a participant: treated as not home, no crash. → test in Task 2.

---

## File Structure

```
custom_components/chore_nag/
  manifest.json, const.py, __init__.py         # setup/unload, panel + static registration
  config_flow.py                               # config + options flow
  coordinator.py                               # ChoreNagCoordinator
  notify_bridge.py                             # payload builders + action event parsing
  entity.py, select.py, sensor.py, todo.py     # platforms
  services.py, services.yaml
  websocket.py, photos.py                      # contract WS commands; photo views + cleanup
  strings.json, translations/en.json
hacs.json
requirements_test.txt
tests/ha/conftest.py, tests/ha/test_*.py
```

`const.py`: `DOMAIN = "chore_nag"`, `STORAGE_KEY = "chore_nag.state"`, `STORAGE_VERSION = 1`, `PANEL_URL = "chore-nag"`, `STATIC_URL = "/chore_nag_static"`, `SIGNAL_CHANGED = "chore_nag_changed"`.

Options shape (`entry.options`):
```python
{"participants": [{"person": "person.ann", "notify_service": "notify.mobile_app_ann",
                   "quiet_start": "23:00" | None, "quiet_end": "07:00" | None}],
 "nag_min": 20, "nag_max": 60, "min_gap": 5, "photo_bonus": 0.2,
 "skip_penalty": 1.0, "snooze_penalty": 0.5, "snooze_minutes": 30,
 "skips_in_feed": False, "availability_options": [...]}
```
Participant `name` = person state's `friendly_name`; `user_id` = person state attribute `user_id`.

Test fixture (`tests/ha/conftest.py`): `enable_custom_integrations` autouse; set up persons `person.ann` (user_id "ua") and `person.bob` ("ub") via `hass.states.async_set` with attributes; register mock notify services `notify.mobile_app_ann`/`_bob` recording calls (`async_mock_service`); create a `MockConfigEntry` with the options above; freeze time with `freezer` at `2026-11-10T18:00:00Z`; HA time zone `Europe/Rome`.

---

### Task 1: Skeleton, config flow, options flow

**Files:** Create `manifest.json`, `const.py`, `__init__.py` (setup returns True, stores nothing yet), `config_flow.py`, `strings.json`, `translations/en.json`, `hacs.json`, `requirements_test.txt`; Test `tests/ha/test_config_flow.py`

**Interfaces — Produces:** `ChoreNagConfigFlow` (step `user`: no fields, creates entry titled "chore-nag" with default options); `ChoreNagOptionsFlow` menu `["settings", "add_participant", "remove_participant"]`:
- `settings`: all numeric options + `skips_in_feed` + `availability_options` (list, must contain `"available"`).
- `add_participant`: `person` (EntitySelector domain person; error `no_user` if the person has no `user_id`, `duplicate` if already added), `notify_service` (select of `notify.mobile_app_*` services), optional `quiet_start`/`quiet_end` (TimeSelector, both or neither → error `quiet_pair`).
- `remove_participant`: select one.

- [ ] **Step 1: Write failing tests:** `test_user_step_creates_entry` (default options exactly as above, `participants == []`); `test_second_entry_aborts`; `test_add_participant` (options contain the dict); `test_add_participant_without_user` → error `no_user`; `test_quiet_pair_required`; `test_availability_must_include_available`.
- [ ] **Step 2: Run** `pytest tests/ha/test_config_flow.py -v` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(ha): integration skeleton and config flows`.

---

### Task 2: Coordinator, persistence, presence ticking

**Files:** Create `coordinator.py`; Modify `__init__.py`; Test `tests/ha/test_coordinator.py`

**Interfaces — Consumes:** `House`, `Settings`, `Participant`, `Effects`, `new_state`, `state_to_dict`, `state_from_dict`, `month_key` from `.core`.
**Produces:**
```python
class ChoreNagCoordinator:
    def __init__(self, hass: HomeAssistant, entry: ConfigEntry): ...
    house: House
    async def async_setup(self) -> None                    # load Store (or new_state(month_key(now))), apply options, subscribe, run noop
    async def async_unload(self) -> None
    async def async_run(self, op: Callable[[House, datetime], Effects | Any]) -> Any   # returns op's result
    def present(self) -> set[str]                          # person state == "home" and availability select == "available"
    def actor_for_user(self, user_id: str | None) -> str | None
    def availability(self, pid: str) -> str                # current select value, default "available"
    def set_availability(self, pid: str, value: str) -> None   # called by select entity, then async_run(noop)
    def add_listener(self, cb: Callable[[], None]) -> Callable[[], None]
```
`entry.runtime_data = coordinator`. `async_run`: `now = dt_util.utcnow()`; result = op(house, now); effects = result if Effects else Effects(); merge `house.tick(now, self.present())` (tick performs rollover); execute effects (Task 3; stub: no-op in this task); `store.async_delay_save(..., 1)`; reschedule a single `async_track_point_in_utc_time` at `house.next_wakeup(now)` (cancel previous); call listeners; `async_dispatcher_send(hass, SIGNAL_CHANGED)`. Serialize calls with an `asyncio.Lock`. Track `person.*` of participants via `async_track_state_change_event` → `async_run(noop)`. Options update listener → rebuild `Settings` + `set_participants` → `async_run(noop)`.

- [ ] **Step 1: Write failing tests:**
  - `test_setup_creates_state_and_ticks`: create a recurring chore via `async_run(lambda h, now: h.create_chore("person.ann", ChoreSpec(...), now))`; with ann home → chore `status == "due"`.
  - `test_state_persists_across_reload`: reload entry → chore still present (Store round trip via `hass_storage`).
  - `test_present_requires_home_and_available`: ann `home` + availability `available` → in; availability `sleeping` → out; bob `not_home` → out.
  - `test_presence_change_triggers_tick`: due chore with `next_nag_at None` (nobody home); set ann home → `next_nag_at` set.
  - `test_timer_fires_nag`: advance `freezer` to `next_nag_at` + `async_fire_time_changed` → `house` recorded a nag to ann.
  - `test_deleted_person_entity`: remove `person.bob` state → `present()` excludes bob, no exception.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(ha): coordinator, storage, presence ticking`.

---

### Task 3: Notifications and notification actions

**Files:** Create `notify_bridge.py`; Modify `coordinator.py`; Test `tests/ha/test_notify.py`

**Interfaces — Produces (`notify_bridge.py`):**
```python
def nag_payload(chore_id: str, chore_name: str, pid: str) -> dict          # exact payload in Global Constraints
def clear_payload(chore_id: str) -> dict
def parse_action(action: str) -> tuple[Literal["done", "snooze"], str, str] | None   # (kind, chore_id, pid)
```
Coordinator executes effects: `notify` → `hass.services.async_call("notify", service, nag_payload(...))`; `clear` → clear payload to that participant; `announce` → each participant; `events` → `hass.bus.async_fire(type, data)`. Each call wrapped: on `HomeAssistantError`/`ServiceNotFound` log warning and continue. Listen to `mobile_app_notification_action`: `done` → `async_run(lambda h, now: h.complete(pid, chore_id, now))`; `snooze` → `h.snooze(pid, now)`; `UnknownChore` logged at debug and ignored (stale button).

- [ ] **Step 1: Write failing tests:** `test_nag_payload_exact` (dict equality with constant); `test_parse_action` (`"CHORE_NAG_DONE::abc::person.ann"` → `("done","abc","person.ann")`; `"URI"` → None); `test_nag_sends_notification` (mock `notify.mobile_app_ann` called with payload); `test_done_action_completes` (fire event → ann points == chore points, clear sent); `test_snooze_action`; `test_stale_action_ignored` (deleted chore id → no exception); `test_missing_notify_service_logged` (participant notify service unregistered → warning in `caplog`, state still saved).
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(ha): companion notifications and actions`.

---

### Task 4: Entities

**Files:** Create `entity.py`, `select.py`, `sensor.py`, `todo.py`; Modify `__init__.py` (`PLATFORMS = [SELECT, SENSOR, TODO]`); Test `tests/ha/test_entities.py`

- `select.<person_slug>_chore_availability` per participant (`RestoreEntity`, options from settings, default `available`; `async_select_option` → `coordinator.set_availability`). `<person_slug>` = person entity object id.
- `sensor.<person_slug>_chore_points`, `sensor.<person_slug>_chore_initiative` (state_class measurement, value from `scores`, default 0).
- `sensor.chore_nag_hardest_worker`, `sensor.chore_nag_most_independent`: state = current leader names joined `" & "` or `"none"`; attributes `leaders` (ids), `score`, `last_month` (`{month, winners}` from hall of fame or None).
- `todo.chore_nag`: items = due chores (`uid` = chore id, `summary` = name, `status` needs_action, `due` = `due_at`); supported feature `UPDATE_TODO_ITEM` only; marking an item completed → `complete(actor_for_user(context.user_id), uid)`; non-participant → `ServiceValidationError`.
- Entities subscribe via `coordinator.add_listener` and `async_write_ha_state`. Participant added/removed → entry reload (options listener).

- [ ] **Step 1: Write failing tests:** entity ids exist for ann/bob; availability `sleeping` removes ann from `present()`; restore of availability after restart (`mock_restore_cache`); points sensor updates after completion; leader sensor shows `"Ann & Bob"` on tie; todo lists due chores and completing via `todo.update_item` credits the calling user (`hass_admin_user` mapped to ann's user_id in fixture).
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(ha): availability, score and todo entities`.

---

### Task 5: Services

**Files:** Create `services.py`, `services.yaml`; Modify `__init__.py`, `strings.json`; Test `tests/ha/test_services.py`

Services and schemas exactly as in the contract. `schedule_type == "recurring"` requires `interval_days > 0`; `"triggered"` requires `delay_hours > 0`. `nag_window` schema `{weekdays: [0..6], start: "HH:MM", end: "HH:MM"}`. Actor = `participant` if given (must be configured) else `actor_for_user(call.context.user_id)`; none → `ServiceValidationError("You are not a chore-nag participant")`. Core `ChoreNagError` subclasses → `ServiceValidationError(str(err))`. `make_due` needs no actor. Registered once in `async_setup_entry`, removed on unload.

- [ ] **Step 1: Write failing tests:** create → chore exists with matching fields; update points logs diff; complete with `participant`; non-participant user without `participant` → `ServiceValidationError` with that message; `mark_impossible` `"after_parent"` on recurring → `ServiceValidationError`; `make_due` on triggered → due after tick.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(ha): services`.

---

### Task 6: Websocket API, photos, panel and card registration

**Files:** Create `websocket.py`, `photos.py`; Modify `__init__.py`, `coordinator.py`; Test `tests/ha/test_websocket.py`, `tests/ha/test_photos.py`

- `websocket.py`: the four commands of the contract (`async_register_command`, `@websocket_api.async_response`). `state.me = actor_for_user(connection.user.id)`. Chore view includes `early_fraction` (core `early_fraction(chore, now)`) and `last_recipient`. Skip entries map to `FeedEntry` with `kind="skip"`, `actor=participant`, `data={}`. Pagination by `before` (strictly older), newest first. `subscribe` sends `{"event": "changed"}` on `SIGNAL_CHANGED`.
- `photos.py`: `PhotoUploadView` (`/api/chore_nag/photo`, POST, `requires_auth=True`) and `PhotoView` (`/api/chore_nag/photo/{month}/{name}`, GET). Directory: `Path(hass.config.media_dirs.get("local", hass.config.path("media"))) / "chore_nag" / month`. `month` must match `^\d{4}-\d{2}$`, `name` must match `^[0-9a-f]{32}\.(jpg|png|webp|heic)$`, else 404. Size > 10 MB → 413; other content types → 415. `async def async_cleanup_photos(hass, keep_month: str) -> None` deletes month dirs ≠ `keep_month`; coordinator calls it when `scores.month` changes during `async_run`, and once at setup.
- `__init__.py`: `hass.http.async_register_static_paths([StaticPathConfig(STATIC_URL, <integration>/frontend/dist, cache_headers=False)])`; `async_register_panel(hass, frontend_url_path=PANEL_URL, webcomponent_name="chore-nag-panel", module_url=f"{STATIC_URL}/chore-nag-panel.js", sidebar_title="Chores", sidebar_icon="mdi:broom", require_admin=False)` (from `homeassistant.components.panel_custom`); `add_extra_js_url(hass, f"{STATIC_URL}/chore-nag-card.js")`. Remove panel on unload. Static path and panel registration must not fail if `dist/` is empty (create it with a `.gitkeep`).

- [ ] **Step 1: Write failing tests** (`hass_ws_client`, `hass_client`): `chore_nag/state` matches contract keys and `me == "person.ann"`; `chore_nag/feed` respects `limit`/`before`, excludes skips unless `skips_in_feed`; `chore_nag/skips` returns `kind: "skip"`; `subscribe` receives `changed` after a service call; photo upload returns `photo_id` matching `^2026-11/[0-9a-f]{32}\.jpg$` and GET returns bytes; GET with `..%2F`-style or malformed name → 404; > 10 MB → 413; rollover deletes previous month dir; panel `chore-nag` registered in `hass.data["frontend_panels"]`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** full suite `pytest tests -v` → all PASS.
- [ ] **Step 5: Commit** `feat(ha): websocket API, photos, panel registration`.
