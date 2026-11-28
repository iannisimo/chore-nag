# chore-nag Frontend Implementation Plan

> **For agentic workers:** Implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The chore-nag sidebar panel and a compact Lovelace card, built against the contract, looking like native Home Assistant.

**Architecture:** Lit 3 + TypeScript web components. A thin typed API layer (`api.ts`) over `hass.callWS` / `hass.callService` / `hass.fetchWithAuth`; a store (`store.ts`) that fetches `chore_nag/state` and refetches on `chore_nag/subscribe` messages; pure formatting helpers; view components composed by the panel. Vite library build emits two ES modules into `custom_components/chore_nag/frontend/dist/`.

**Tech Stack:** Node 22, npm, `lit@3`, `typescript@5`, `vite@6`, `vitest@3`, `happy-dom`.

**Spec:** `docs/specs/2026-11-28-chore-nag-design.md` (§6, §7 UI bullets) · **Contract:** `docs/plans/2026-11-28-chore-nag-api-contract.md` (the only backend interface; the backend may not exist yet — test against a fake `hass`).

## Global Constraints

- Own sidebar panel `chore-nag-panel` at `/chore-nag`; card `chore-nag-card`. Module file names `chore-nag-panel.js`, `chore-nag-card.js`.
- **HA-native look (owner requirement):** only HA theme CSS variables (`--primary-color`, `--primary-text-color`, `--secondary-text-color`, `--card-background-color`, `--divider-color`, `--ha-card-border-radius`, `--app-header-background-color`, `--app-header-text-color`, `--error-color`, `--success-color`, `--paper-font-*`/`--mdc-typography-*` via inheritance). Use `ha-card`, `ha-icon`, `ha-icon-button`, `ha-menu-button` where available (they are in the HA frontend); list rows styled like HA settings lists (56–72px rows, divider lines). **Forbidden:** gradients, pill/chip badges, glow, custom fonts, custom box-shadows, emoji decoration, hard-coded colors (except via `var(--x, fallback)`). Works in light and dark themes.
- Works in the Companion app webview at phone width (≥ 320px) and desktop; respects `narrow` (show `ha-menu-button` in the toolbar).
- Notification "Open" deep link: `?chore=<id>` opens that chore's action dialog on load.
- Impossible dialog offers exactly 1 day / 3 days / 1 week, plus "After next <parent name>" only for triggered chores with a parent. No "never".
- After completing a chore, show an "Also due" list of the other due chores (each with Done). No streak messaging.
- Photo: `<input type="file" accept="image/*" capture="environment">`; label shows the bonus `+20%` from `settings.photo_bonus`.
- Copy is English, plain, sentence case.

## Review Focus

1. **Expired / missing photos** (404 after rollover): feed shows "Photo expired" text, no broken image icon. → test in Task 4.
2. **User is not a participant** (`me === null`): panel is read-only, shows "You're not part of chore-nag. Ask a housemate to add you in the integration options." and hides action buttons. → test in Task 3.
3. **Websocket reconnect** (HA restart): store re-subscribes and refetches when the connection's `ready` event fires. → test in Task 2.
4. **Service errors** (e.g. chore deleted by a mate meanwhile): show the error message in an inline alert, refetch state. → test in Task 3.
5. **Empty states**: no chores, nothing due, no hall of fame yet — each view shows one sentence instead of an empty box. → test in Task 3/4.

---

## File Structure

```
frontend/package.json, tsconfig.json, vite.config.ts, vitest.config.ts
frontend/src/types.ts          # contract types verbatim
frontend/src/api.ts            # typed calls
frontend/src/store.ts          # ChoreNagStore
frontend/src/format.ts         # pure helpers
frontend/src/styles.ts         # shared Lit css (HA vars only)
frontend/src/components/due-list.ts, chore-actions-dialog.ts, feed-view.ts,
                        leaderboard.ts, chore-editor.ts, hall-of-fame.ts, skips-view.ts
frontend/src/panel.ts          # <chore-nag-panel>
frontend/src/card.ts           # <chore-nag-card>
frontend/test/fake-hass.ts     # fake hass with scripted callWS/callService/fetchWithAuth/connection
frontend/test/*.test.ts
custom_components/chore_nag/frontend/dist/   # build output (committed)
```

---

### Task 1: Scaffold, types, API layer, formatting helpers

**Files:** Create `package.json`, configs, `src/types.ts`, `src/api.ts`, `src/format.ts`, `test/fake-hass.ts`; Test `test/api.test.ts`, `test/format.test.ts`

**Interfaces — Produces:**
```ts
// api.ts
getState(hass): Promise<State>
getFeed(hass, opts?: { limit?: number; before?: string }): Promise<FeedEntry[]>
getSkips(hass, opts?): Promise<FeedEntry[]>
subscribe(hass, onChange: () => void): Promise<() => void>      // hass.connection.subscribeMessage
createChore(hass, data), updateChore(hass, id, data), deleteChore(hass, id)
complete(hass, choreId: string, photoId?: string): Promise<void>
markImpossible(hass, choreId: string, returnAfter: ReturnAfter, reason?: string): Promise<void>
snooze(hass): Promise<void>
uploadPhoto(hass, file: File): Promise<string>                   // photo_id
signedPhotoUrl(hass, photoId: string): Promise<string>
// format.ts
relativeTime(iso: string, now: Date): string        // "in 3 days", "2 hours ago", "just now" (Intl.RelativeTimeFormat "en")
formatPoints(n: number): string                     // 36 -> "36", 15.5 -> "15.5", 0.004 -> "0"
formatInitiative(n: number): string                 // 5 -> "+5", -1.5 -> "−1.5", 0 -> "0"
leaderboard(state: State, key: "points" | "initiative"): { id: string; name: string; value: number }[]  // desc, all participants, missing = 0
monthLabel(month: string): string                   // "2026-11" -> "November 2026"
returnLabel(opt: ReturnAfter, parentName?: string): string   // "1 day" | "3 days" | "1 week" | `After next ${parentName}`
feedLine(e: FeedEntry, names: Record<string, string>): string
```
`feedLine` copy: `"Ann completed Bathroom (+30 pts)"`, `"Ann marked Bathroom as impossible: no clean sheets"`, `"Ann changed Bathroom: points 30 → 10"`, `"Ann created Bathroom"`, `"Ann deleted Bathroom"`, `"Ann skipped Dishes"`, `"Ann is Hardest Worker of November 2026"` (ties joined `" & "`, `"are"`).

- [ ] **Step 1: Write failing tests:** each `api` function sends the exact WS type / service name / data from the contract (assert on fake-hass call log); `uploadPhoto` posts `FormData` with field `file` to `/api/chore_nag/photo`; format cases above as literal assertions.
- [ ] **Step 2: Run** `cd frontend && npx vitest run` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(frontend): scaffold, API layer, formatting`.

---

### Task 2: Store

**Files:** Create `src/store.ts`; Test `test/store.test.ts`

**Interfaces — Produces:**
```ts
class ChoreNagStore extends EventTarget {        // dispatches "change"
  constructor(hass: HomeAssistant)
  state: State | null; feed: FeedEntry[]; skips: FeedEntry[]; error: string | null
  setHass(hass): void                             // keep latest hass object
  connect(): Promise<void>                        // fetch state+feed(+skips unless skips_in_feed), subscribe, listen to connection "ready"
  disconnect(): void
  refresh(): Promise<void>
  run(action: () => Promise<void>): Promise<boolean>   // sets error on rejection (err.message), always refreshes, returns success
}
```
- [ ] **Step 1: Write failing tests:** `connect` loads state and feed; a subscription message triggers refresh; connection `ready` event re-subscribes and refreshes; `run` with rejecting action sets `error` to the message and refreshes; `disconnect` unsubscribes.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(frontend): state store`.

---

### Task 3: Panel shell, due list, actions dialog

**Files:** Create `src/styles.ts`, `src/panel.ts`, `src/components/due-list.ts`, `src/components/chore-actions-dialog.ts`; Test `test/panel.test.ts`

- Panel: HA-style toolbar (`ha-menu-button` when `narrow`, title "Chores"); tab row (underline style, like HA config tabs): **Due**, **Feed**, **Leaderboard**, **Chores**, **Hall of fame**, plus **Skips** when `!settings.skips_in_feed`. Selected tab kept in URL hash. Inline error alert from `store.error`. Read-only notice when `me === null`.
- Due list: one `ha-card` with rows for `status === "due"` chores (name, area, "due 2 hours ago", points) and a **Done** button; tapping the row opens the actions dialog. Below, a "Coming up" section: `not_due` chores sorted by `due_at`, with "Done early (+15 pts)" using `early_fraction`. Impossible chores in a "Paused" section with "back in 3 days" / "after next Load washing machine".
- Actions dialog (`ha-dialog` if available, else native `<dialog>` styled with HA vars): **Done**, **Done with photo (+20%)**, **Mark impossible** → return options + optional reason field. After a completion, the dialog shows "Also due" with the remaining due chores, each with Done, and a Close button.
- Deep link `?chore=<id>` opens the dialog once on first load.

- [ ] **Step 1: Write failing tests** (render with fake hass): due rows show only due chores; Done calls `chore_nag.complete` with `chore_id`; impossible dialog for a recurring chore offers exactly `["1 day","3 days","1 week"]`, for a triggered chore with parent also `"After next Load washing machine"`; after completion the "Also due" list lists the other due chore; `?chore=` opens the dialog; `me === null` hides Done buttons and shows the notice; service rejection shows its message; empty due list shows "Nothing is due. Enjoy it while it lasts."; Skips tab hidden when `skips_in_feed`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(frontend): panel, due list, chore actions`.

---

### Task 4: Feed, skips, leaderboard, hall of fame, chore editor

**Files:** Create `components/feed-view.ts`, `skips-view.ts`, `leaderboard.ts`, `hall-of-fame.ts`, `chore-editor.ts`; Test `test/views.test.ts`

- Feed: rows with `feedLine` + `relativeTime`; completion rows with `data.photo_id` show a thumbnail (signed URL, lazy); image `error` → text "Photo expired". "Load more" uses `before`.
- Skips: same row style from `getSkips`.
- Leaderboard: two `ha-card`s, "Hardest Worker" (points) and "Most Independent" (initiative), month label, ranked rows, current user's row in `--primary-color` text.
- Hall of fame: grouped by month, newest first; empty → "No titles yet. The first ones are awarded on the 1st."
- Chore editor (Chores tab): list of all chores with edit/delete; form fields name, area, points, schedule type (recurring: "Every ~N days"; triggered: "~N hours after" + parent select incl. "Only via automation" = null), optional nag window (weekday checkboxes, start/end time). Validation mirrors backend (name required, points ≥ 1, interval/delay > 0). Delete asks for confirmation.

- [ ] **Step 1: Write failing tests:** feed renders `"Ann completed Bathroom (+30 pts)"`; photo error renders "Photo expired"; leaderboard orders by value with missing participants at 0; editor submit calls `create_chore` with `{name, points, schedule_type: "recurring", interval_days: 7}`; triggered with "Only via automation" sends no `parent_id`; empty hall of fame sentence.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(frontend): feed, leaderboard, hall of fame, editor`.

---

### Task 5: Card and build

**Files:** Create `src/card.ts`; Modify `vite.config.ts`, `package.json` (`"build"`); Test `test/card.test.ts`; Output `custom_components/chore_nag/frontend/dist/chore-nag-panel.js`, `chore-nag-card.js`

- `chore-nag-card`: `ha-card` titled "Chores" (config `title` overrides); due chores (max `config.max_due`, default 5) with Done; compact leaderboard (points + initiative leaders); footer link "Open" → `/chore-nag`. `static getStubConfig() { return {} }`, `getCardSize() = 3`, registers in `window.customCards` (`type: "chore-nag-card"`, `name: "chore-nag"`, `description: "Due chores and leaderboard"`).
- Vite lib build, two entries, ES format, Lit bundled in, no hashes in filenames, `emptyOutDir` keeps `.gitkeep`.

- [ ] **Step 1: Write failing tests:** card shows at most `max_due` due chores; Done calls `complete`; registers `window.customCards` entry.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Build:** `npm run build` → both files exist in `custom_components/chore_nag/frontend/dist/`; `grep -E "gradient|box-shadow" dist/*.js` finds nothing from our sources.
- [ ] **Step 6: Commit** `feat(frontend): dashboard card and build output`.
