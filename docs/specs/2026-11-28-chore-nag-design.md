# chore-nag — Design

Status: draft for approval · Date: 2026-11-28

Items marked **(builder's call)** were proposed during design and accepted by default; they may be tuned without revisiting the design. Everything else was decided by the owner.

## 1. Intent

Housemates waste time at home instead of doing chores. chore-nag interrupts that idling: when someone is **home and available**, it nags them at irregular intervals about chores that are due, and turns doing chores into a friendly, glory-only competition between housemates.

It is deployed only when **everyone in the house agrees there is a problem and wants to use it**. It is a tool the household adopts together, not an enforcement tool. If someone turns it off, it wasn't meant for them.

## 2. Goals

- Nag people who are home and available, at irregular intervals so the nag doesn't become background noise.
- Make chores visible and competitive: housemates see each other's progress, scores and activity.
- Reward doing chores *before* being asked (initiative) separately from doing chores at all (points).
- Fit entirely inside an existing Home Assistant (HA) install: self-hosted by construction, no extra server, no separate app.
- Be low-friction for lazy people: completing a chore from the notification must be one tap.

## 3. Non-goals

- **Coercion.** No anti-tamper, no admin policing others, no making it hard to opt out. Trust is the honor system.
- Multiple households per install (one HA = one household).
- Roles or permission hierarchies (parent/child, admin/user). All housemates are equal.
- Prizes, money or any reward other than titles.
- A standalone app or PWA. HA dashboard + Companion app replace it.
- Doing presence detection itself. chore-nag consumes presence from HA.

## 4. Constraints

- Runs as an HA **custom integration** (Python, HA async rules), distributed via **HACS**. Must work on every HA install type (OS, Supervised, Container, Core).
- Every housemate is an HA **user**, linked to an HA **person** entity, with the **HA Companion app** installed (for notifications and attributing actions).
- Presence is whatever HA knows (`person.*` state `home`). The household chooses how (BLE via ESPresense/Bermuda, GPS zones, Wi-Fi, …). Owner's specific concern: Wi-Fi is rarely used, so BLE/GPS-based methods are expected; this is HA-side configuration, not chore-nag's.
- No cloud services of its own. (Companion app push relay used by HA is accepted.)
- All data stays in HA: HA storage for state, HA media folder for photos.

## 5. Approaches considered

| Approach | Trade-off | Verdict |
|---|---|---|
| **A. Custom integration + custom frontend** (Python integration via HACS, native entities, HA storage, sidebar panel + card) | Works on all HA install types; availability and scores are native entities usable in automations; no extra service. Must follow HA's async rules and track HA internal API churn; a bug can affect HA. | **Chosen** |
| B. HA add-on (own container, DB, ingress UI, MQTT bridging) | Any language, isolated, full UI freedom. Add-ons only exist on HA OS/Supervised; entities bridged via MQTT; two things to keep in sync. | Rejected |
| C. Standalone container talking to HA API | Most portable, most setup — contrary to the "lazy people" audience. | Rejected |
| D. Pure HA config (helpers, blueprints, to-do lists) | Weighted random nags, two scores and dependencies become fragile automation spaghetti. | Rejected early |

Approach A was chosen because the owner's "rules set availability" idea needs availability and scores as first-class HA entities, and a sidebar panel removes any UI-flexibility limit.

## 6. Concepts

### 6.1 Participants
A participant = one HA user + one `person` entity + one notify target (`notify.mobile_app_*`). Configured in the integration's config/options flow.

### 6.2 Availability
- chore-nag creates one entity per participant: `select.<person>_chore_availability`.
- Options: `available`, `busy`, `wfh`, `sleeping`, `guests` (list editable in options, **builder's call**). Only `available` is meaningful to chore-nag; every other value means "do not nag".
- Set by ordinary HA automations ("rules"), e.g. from Companion app Focus/DND sensors, a work calendar, time of day, a guest-mode toggle. chore-nag does not ship these rules; it may ship example blueprints (**builder's call**).
- Fallback: per-participant quiet hours in options, so it works before anyone writes automations (**builder's call**).
- **Eligible** = `person` state is `home` AND availability is `available` AND not inside quiet hours AND not personally snoozed.

### 6.3 Chores
Every housemate can create, edit and delete chores and change their points. Every such change is written to the feed (e.g. "Simone changed *Bathroom* from 30 → 10 pts"). A chore has:

- name; optional area of the house
- **points** (positive integer)
- **schedule**, exactly one of:
  - **recurring**: "due ~N days after last completed" (interval measured from last completion, not fixed calendar dates);
  - **triggered**: "due ~D after *<parent chore>* is completed" (e.g. *Hang clothes* due 2h after *Load washing machine*). A triggered chore is not *nagged about* until its trigger fires (it can still be completed anytime, see 6.5). Triggers may also come from any HA event: user automations call a `chore_nag.make_due` service (e.g. washing-machine smart plug power drops to 0).
  - **no schedule** (`manual`): never due or nagged on its own; logged whenever someone does it, earning full points. Its purpose is to be a starting point for triggered chores (*Load dishwasher* → *Unload dishwasher* 5h later). `make_due` can still make it due.
- optional **nag window** (days/times when nagging about this chore is allowed, e.g. bins only Sunday evening).

Chore states: `not_due` → `due` → (`completed` | `impossible`) → back to `not_due`.

### 6.4 Nags
- While at least one chore is due and at least one participant is eligible, chore-nag schedules nags at **random, memoryless times** (exponential delays). Each chore has a **leeway** (how long after it is due it's still fine; default **1 day**, set per chore). The nag rate is chosen so there is a fixed **chance of at least one nag within the leeway** (house-wide setting, default **75%**): `rate = −ln(1 − chance) / leeway`, i.e. on average one nag every `leeway / −ln(1 − chance)` (≈ 0.72 × leeway at 75%). The rate **does not change** once the leeway is over: no escalation while overdue. Example: fridge due monthly with a 1-week leeway → a nag every ~5 days on average. When a nag's time comes and nobody is eligible, it waits for the next eligible moment.
- **One nag = one chore.** When several chores are due, each is nagged about independently (ordering/interleaving of nags across chores is builder's call, but a participant should not receive several nags at the same moment).
- Each nag picks a recipient **uniformly at random among eligible participants**. Every nag re-rolls, so ignoring a nag doesn't make the chore go away — the next one may hit a housemate.
- Anyone may complete any due chore, regardless of who was nagged.
- Notifications use Android's **persistent/sticky** mode (cleared only via an action or when the chore is done) and iOS's **time-sensitive** interruption level so they pierce Focus summaries. iOS cannot make notifications non-dismissible, hence the platform-neutral skip definition in 6.7.
- Notification actions: **Done** (one tap, no photo), **Snooze**, **Open** (deep-links to the panel for done-with-photo or impossible) (**builder's call**; Android allows max 3 actions).

### 6.5 Completing a chore
- Done from notification, panel, card, HA to-do UI or service call; the acting HA user (service-call context) is credited.
- Optional **photo proof**, taken from the panel/card in the Companion app. A photo earns **bonus points** (default +20% of the chore's points, configurable — **builder's call**). Photos appear in the feed.
- Completion resets a recurring chore's interval and fires any triggered children.
- **Early completion** (recurring chore not yet due) is allowed and earns a **fraction of the points scaled with the due date**: `points × min(1, time since last completion / interval)` (linear curve is **builder's call**). Initiative for an early completion is scaled by the same fraction (**builder's call**, prevents farming initiative on not-yet-due chores). Triggered chores **may be completed before their trigger fires** (someone may have forgotten to log the parent); dependencies are never enforced. Such a completion earns full points (**builder's call**, honor system).
- **After completing**, the user is shown a screen listing the other currently due chores. Doing any of them earns the normal rewards — including +1 initiative, since the user wasn't nagged about them. There is **no bonus for streaks** of chores.

### 6.6 Marking a chore impossible
- Anyone can mark a due chore impossible, with an optional one-line reason.
- It **stops nags for that chore immediately** and **does not change points or initiative** for anyone.
- Logged in the feed as "X marked Z as impossible" (+ reason).
- The person marking it **must choose when it comes back**; "never" is not an option. Choices are the same everywhere: **1 day, 3 days, 1 week**, plus **"after next *<parent>*"** for triggered chores.

### 6.6b Timed chores (ad hoc)
- From the panel or card, a housemate **starts a timed chore** with a **required name** (free text; past names suggested). One running timer per housemate.
- While it runs, the starter's phone shows a persistent notification with **Stop**. It is **re-sent every 3 minutes** (silently: Android `alert_once`, iOS `passive`; same tag, so it replaces rather than stacks) and **immediately when dismissed** on Android.
- **Stop** (notification or panel) ends it **now**; the panel's end screen lets you set an earlier end time. There is **no automatic end**: a forgotten timer runs until stopped.
- On stop: **points = minutes × points-per-minute** (house setting, default 0.5), and **+1 initiative** (the unprompted-chore reward), with no minimum duration.
- The **end time stays editable after stopping** (by the person who did it) until the month rolls over; points are recomputed. Not before the start, not in the future. A running timer can also be **cancelled** (no points, no feed entry).
- Feed: "Ann did *Clean garage* for 42 min (+21 pts)".

### 6.7 Scoring (monthly, per participant)
Two independent scores, both reset at the start of each calendar month (HA timezone):

- **Points** → title **Hardest Worker**. Earned by completing chores (chore points + photo bonus).
- **Initiative** (signed) → title **Most Independent**.
  - **+1** when you complete a chore *you* were not nagged about since it last became due. It doesn't matter if a housemate was nagged about it, or if their nag is what prompted you.
  - **−1** when you **skip** a nag: the chore is still not done and you took no action on the nag when the next nag for that chore fires (whoever that next nag goes to). One definition on every platform; swipe-dismissal is not used as a signal.
  - **Snooze** costs less (default −0.5, **builder's call**) and pauses nags to that person for a while (default 30 min).
  - Being ineligible (away, not available) never costs initiative, since you are never nagged.
  - Values above are defaults, configurable (**builder's call**).
- At month end, winners of each title are announced to the house (notification + feed) and stored in a **hall of fame**. Ties share the title (**builder's call**).

### 6.8 Feed
A shared, chronological log visible to all: completions (with photos), impossible marks, chore created/edited/deleted, titles awarded. Feed retention 12 months (**builder's call**).

**Skips are kept separate** from the main feed: a distinct skip log (who skipped which chore, when), visible to all in its own view. The owner may later want skips merged into the main feed, so this should be a simple setting/toggle rather than a structural choice (**builder's call** on mechanism).

### 6.9 Photos
Stored locally under the HA media folder (`/media/chore_nag/<YYYY-MM>/`), served only to authenticated HA users, and **deleted when the month rolls over** (**builder's call**).
"Done with photo" opens the **system camera app** (`capture`; Companion app 2026.11+). Photos are **shrunk to 720p** (fit in 1280×720, EXIF orientation kept, JPEG) in the browser before upload; the dialog shows "Processing photo…" then "Uploading photo (size)…". Undecodable formats are uploaded as-is.

## 7. HA surface (all builder's calls unless noted)

- **Entities**: per-participant `select.*_chore_availability`, `sensor.*_chore_points`, `sensor.*_chore_initiative`; house-level `sensor.chore_nag_hardest_worker`, `sensor.chore_nag_most_independent` (current leader, last month's winner as attribute); a `todo.chore_nag` list of currently due chores.
- **Services**: `complete`, `mark_impossible`, `snooze`, `make_due`, plus chore CRUD.
- **Events** fired on the HA bus for user automations: `chore_nag_chore_due`, `chore_nag_nag_sent`, `chore_nag_chore_completed`, `chore_nag_title_awarded`.
- **UI**: a full-page **sidebar panel** (due chores, feed, leaderboard, chore editor, hall of fame) plus a compact **leaderboard/due-chores Lovelace card**. Owner's requirement: the UI must be freely designable (custom web components; Lit + TypeScript suggested).
  - Owner's requirement: chore-nag gets its **own entry in the HA sidebar** (full page), not just a dashboard card.
  - Owner's requirement: the look must be **HA-native** — use HA's theme variables, typography, cards and components so it reads as part of HA. No gradients, pills, glow, emoji-heavy decoration or other trendy flourishes.
- **Config flow**: pick participants (user ↔ person ↔ notify target), nag interval range, quiet hours, scoring constants.

## 8. Left to the builder

- Storage schema (HA `Store`), migration strategy.
- How nags for multiple simultaneously due chores are spaced and ordered.
- Frontend build tooling and test strategy (e.g. `pytest-homeassistant-custom-component`).
- i18n (English first).
