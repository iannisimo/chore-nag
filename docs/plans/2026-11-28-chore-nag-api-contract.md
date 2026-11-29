# chore-nag Frontend ↔ Integration Contract

Shared by plan 2 (integration implements it) and plan 3 (frontend consumes it). Any change must be made here first.

Times are ISO 8601 UTC strings. Participant ids are `person.*` entity ids. Durations are numbers in the unit named by the field.

## Types

```ts
type Participant = { id: string; name: string; user_id: string | null; home: boolean; availability: string };

type Schedule =
  | { type: "recurring"; interval_days: number }
  | { type: "triggered"; delay_hours: number; parent_id: string | null }
  | { type: "manual" };              // no schedule: never due on its own; done whenever; can be a parent

type NagWindow = { weekdays: number[]; start: string; end: string };   // 0=Mon, "HH:MM" local

type Chore = {
  id: string; name: string; area: string | null; points: number;
  schedule: Schedule; nag_window: NagWindow | null;
  status: "not_due" | "due" | "impossible";
  due_at: string | null; last_completed_at: string | null;
  impossible: { by: string; at: string; reason: string | null; resume_at: string | null; after_parent: boolean } | null;
  last_recipient: string | null;
  early_fraction: number;            // fraction of points a completion would earn right now
  leeway_hours: number;              // how long after due it's still fine (default 24); sets the nag rate
};

type Timer = { id: string; participant: string; name: string; started_at: string; ended_at: string | null; points: number };
// running (ended_at null) and this month's stopped ones (end time still editable)

type Scores = { month: string; points: Record<string, number>; initiative: Record<string, number> };
type HallOfFameEntry = { month: string; title: "hardest_worker" | "most_independent"; winners: string[]; score: number };

type FeedEntry = {
  at: string;
  kind: "chore_created" | "chore_updated" | "chore_deleted" | "chore_completed" | "chore_impossible" | "title_awarded" | "skip" | "timed_chore";
  actor: string | null; chore_id: string | null; chore_name: string | null;
  data: Record<string, unknown>;     // see plan 1 for per-kind data; chore_completed.data.photo_id may be set
};

type State = {
  me: string | null;                 // participant id of the connected HA user, null if not a participant
  participants: Participant[];
  chores: Chore[];
  scores: Scores;
  hall_of_fame: HallOfFameEntry[];
  timers: Timer[];
  settings: { skips_in_feed: boolean; photo_bonus: number; nag_chance: number /* 0..1, chance of ≥1 nag within leeway */; timer_points_per_minute: number; return_options: ["1d", "3d", "1w", "after_parent"] };
};
```

## Websocket commands (`hass.callWS`)

| type | params | result |
|---|---|---|
| `chore_nag/state` | — | `State` |
| `chore_nag/feed` | `limit?: number` (default 50, max 200), `before?: string` | `{ entries: FeedEntry[] }` newest first; includes `kind: "skip"` entries only when `settings.skips_in_feed` |
| `chore_nag/skips` | `limit?`, `before?` | `{ entries: FeedEntry[] }` (all `kind: "skip"`, `actor` = skipper) |
| `chore_nag/subscribe` | — | subscription; each message is `{ "event": "changed" }` after any state change. Client refetches. |

## Mutations: services (`hass.callService("chore_nag", <service>, data)`)

The acting participant is resolved from the calling HA user; `participant` (a `person.*` id) overrides it.

| service | data |
|---|---|
| `create_chore` | `name`, `points`, `area?`, `schedule_type: "recurring"\|"triggered"\|"manual"`, `interval_days?`, `delay_hours?`, `parent_id?`, `nag_window?: NagWindow`, `leeway_hours?` (default 24) |
| `update_chore` | `chore_id` + any field of `create_chore` (`nag_window: null` removes it) |
| `delete_chore` | `chore_id` |
| `complete` | `chore_id`, `photo_id?`, `participant?` |
| `mark_impossible` | `chore_id`, `return_after: "1d"\|"3d"\|"1w"\|"after_parent"`, `reason?`, `participant?` |
| `snooze` | `participant?` |
| `make_due` | `chore_id` |
| `start_timer` | `name` (required), `participant?` → response `{ timer_id }`; one running per person |
| `stop_timer` | `timer_id`, `ended_at?` (ISO, default now; not before start, not in future), `participant?` |
| `set_timer_end` | `timer_id`, `ended_at`, `participant?` — stopped timers of the current month; points recomputed |
| `cancel_timer` | `timer_id`, `participant?` — running only; no points |

Timed chores: points = minutes × `timer_points_per_minute`, +1 initiative on stop. Feed `kind: "timed_chore"`, `chore_name` = timer name, `data: { timer_id, minutes, points, initiative }`. Notification tag `chore_nag_timer_<id>`, action `CHORE_NAG_TIMER_STOP::<id>::<pid>`, URI `/chore-nag?timer=<id>` opens the end screen.

Errors surface as HA `ServiceValidationError` with a human-readable message.

## Photos

- Upload: `POST /api/chore_nag/photo` via `hass.fetchWithAuth`, `multipart/form-data` field `file`; image/jpeg, image/png, image/webp, image/heic; ≤ 10 MB. Response `{ "photo_id": "2026-11/<uuid>.jpg" }`. Then pass `photo_id` to `complete`.
- View: `GET /api/chore_nag/photo/<photo_id>`, authenticated. For `<img>`, obtain a signed URL with `hass.callWS({ type: "auth/sign_path", path: "/api/chore_nag/photo/<photo_id>" })` → `{ path }`.
- Photos from past months are deleted at rollover; a 404 must render as "photo expired".

## Panel and card

- Sidebar panel at `/chore-nag`, custom element `chore-nag-panel`, module `/chore_nag_static/chore-nag-panel.js`, receives `hass`, `narrow`, `route`, `panel`.
- Deep link `/chore-nag?chore=<id>` opens that chore's actions (used by the notification "Open" button).
- Lovelace card `custom:chore-nag-card`, module `/chore_nag_static/chore-nag-card.js` (auto-loaded by the integration).
- Built bundles live in `custom_components/chore_nag/frontend/dist/` and are committed.

## Debug mode (temporary)

Enabled by the `debug` option (integration settings). `State.settings.debug: boolean`.

- WS `chore_nag/debug_info` → `{ now, next_wakeup, participants: [{id, name, eligible, reasons: string[], last_nagged_at}], chores: [{id, name, status, due_at, next_nag_at, last_recipient, last_acted}], undoable: string[] }`; error code `debug_off` when disabled.
- Services (refused with "Debug mode is off" when disabled), all with real game effects:
  - `debug_nag_now`: `chore_id`, `participant` — nag now, ignoring presence/availability/quiet hours/windows/gap; makes the chore due if needed; an unacted previous nag counts as a skip.
  - `debug_undo_completion`: `chore_id` — revert the latest completion recorded while debug was on (in memory; lost on restart or entry reload).
  - `debug_rollover` — award the current month's titles now and reset scores.
