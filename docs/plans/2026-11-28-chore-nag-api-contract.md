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
  id: string; name: string; area: string | null;
  points: number;                    // bonus (>= 0): on top of time points if timed; split between everyone on it
  schedule: Schedule; nag_window: NagWindow | null;
  status: "not_due" | "due" | "impossible";
  due_at: string | null; last_completed_at: string | null;
  impossible: { by: string; at: string; reason: string | null; resume_at: string | null; after_parent: boolean } | null;
  last_recipient: string | null;
  early_fraction: number;            // fraction of points a completion would earn right now
  leeway_hours: number;              // how long after due it's still fine (default 24); sets the nag rate
  points_per_minute: number | null;  // null = settings.timer_points_per_minute; 0 = not timed (just marked done)
  timed: boolean;                    // started/stopped (start_chore / stop_timer) rather than `complete`
  timer_id: string | null;           // running timer: someone is on it (no nags meanwhile)
  pending_nags: { participant: string; sent_at: string; deadline: string }[];  // unanswered; deadline = sent + leeway/2
};

type Timer = {
  id: string; participant: string;   // who started it (or the earliest remaining member)
  chore_id: string | null;           // null = ad-hoc
  name: string; started_at: string; ended_at: string | null;
  points: number;                    // total for everyone
  members: { participant: string; joined_at: string; points: number }[];
};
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
| `create_chore` | `name`, `points` (bonus, >= 0), `area?`, `schedule_type: "recurring"\|"triggered"\|"manual"`, `interval_days?`, `delay_hours?`, `parent_id?`, `nag_window?: NagWindow`, `leeway_hours?` (default 24), `points_per_minute?` (null/absent = default, 0 = untimed) |
| `update_chore` | `chore_id` + any field of `create_chore` (`nag_window: null` removes it) |
| `delete_chore` | `chore_id` |
| `complete` | `chore_id`, `photo_id?`, `participant?` — untimed chores only |
| `mark_impossible` | `chore_id`, `return_after: "1d"\|"3d"\|"1w"\|"after_parent"`, `reason?`, `participant?` |
| `snooze` | `participant?` |
| `make_due` | `chore_id` |
| `start_chore` | `chore_id`, `participant?` → response `{ timer_id }`; timed chores; joins the running timer if there is one; answers all pending nags for it |
| `start_timer` | `name` (required), `participant?` → response `{ timer_id }`; ad-hoc; one running timer per person (started or joined) |
| `join_timer` | `timer_id`, `participant?` — running only |
| `stop_timer` | `timer_id`, `ended_at?` (ISO, default now; not before the last join, not in future), `photo_id?`, `participant?` — any member; stops it for everyone; a chore's timer completes the chore |
| `set_timer_end` | `timer_id`, `ended_at`, `participant?` — any member; stopped timers of the current month; everyone's points recomputed |
| `cancel_timer` | `timer_id`, `participant?` — running only; leaves without points; the last one out discards it (nags resume) |

Timed chores: each member gets `(own minutes × rate + bonus / members × early_fraction) × (1 + photo_bonus if photo)`; rate = the chore's `points_per_minute` or the default; ad-hoc: default rate, no bonus, +1 initiative each. Configured chores: initiative as for `complete`, per member. Feed: ad-hoc `kind: "timed_chore"`, chore `kind: "chore_completed"`; `data: { timer_id, minutes, points, initiative, members: { [pid]: { points, initiative } }, photo_id? }`. Notification tag `chore_nag_timer_<id>`, action `CHORE_NAG_TIMER_STOP::<id>::<pid>`, URI `/chore-nag?timer=<id>` opens the end screen.

Nags: message "… You have until HH:MM to start it" (timed: action `CHORE_NAG_START::<chore>::<pid>`) or "… to do it" (`CHORE_NAG_DONE`). A reminder ("Reminder: …", same tag) at sent + leeway/4, after quiet hours if needed. At sent + leeway/2 an unanswered nag is a skip (−skip_penalty, notification cleared). Other housemates can be nagged meanwhile (not the one with a pending nag). Starting, completing, marking impossible or deleting the chore withdraws all pending nags without skips; snoozing withdraws your own (snooze penalty).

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

- WS `chore_nag/debug_info` → `{ now, next_wakeup, participants: [{id, name, eligible, reasons: string[], last_nagged_at}], chores: [{id, name, status, due_at, next_nag_at, last_recipient, pending: [{participant, deadline, remind_at}]}], undoable: string[] }`; error code `debug_off` when disabled.
- Services (refused with "Debug mode is off" when disabled), all with real game effects:
  - `debug_nag_now`: `chore_id`, `participant` — nag now, ignoring presence/availability/quiet hours/windows/gap; makes the chore due if needed; the recipient gets the usual deadline.
  - `debug_undo_completion`: `chore_id` — revert the latest completion recorded while debug was on (in memory; lost on restart or entry reload).
  - `debug_rollover` — award the current month's titles now and reset scores.
