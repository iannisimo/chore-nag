# chore-nag

A Home Assistant integration that nags housemates about chores when they're home and idle. It also turns chores into a friendly, glory-only competition.

- **Nags at irregular intervals**, only when someone is home and available. Each nag goes to a random housemate who is home, so ignoring it won't make the chore go away.
- **A nag has a deadline**: half the chore's leeway. The notification says "you have until …"; a reminder comes halfway there. Not started (or, for untimed chores, done) by then counts as a skip. Meanwhile other housemates can still be nagged about it, and if anyone starts or does it first, nobody skips.
- **Leeway per chore** sets how pushy it is: how long after it's due it's still fine (default 1 day). Nags come at a steady random rate with a 75% chance (configurable) of one within the leeway. A fridge cleaned monthly with a 1-week leeway gets about one nag every 5 days; the rate doesn't climb when it's overdue.
- **Two monthly titles:**
  - **Hardest Worker** goes to whoever earns the most points for completed chores.
  - **Most Independent** goes to whoever has the highest *initiative*. Initiative goes up when you do a chore you weren't nagged about, and down when you skip a nag.
- **Honor system with optional photo proof.** A photo earns +20% points.
- **Chores can depend on each other.** For example, *Hang clothes* becomes due 2h after *Load washing machine*. Any HA automation can also make a chore due, for example when a washing-machine plug's power drops to zero.
- **Chores with no schedule** are never nagged on their own; you log them when you do them. They work as starting points: *Load dishwasher* (no schedule) → *Unload dishwasher* (5h after).
- **Chores are timed by default**: you start them, and stop them when you're done (from the panel or the notification, which keeps coming back until you do). You earn points per minute worked (default 0.5, or the chore's own rate), plus the chore's bonus. Set a chore's points per minute to 0 to make it untimed: it's just marked done for its bonus.
- **Do it together**: when someone has started a chore, others can join. Everyone gets their own time points and the bonus is split, so more hands finish faster without anyone losing out. Stopping ends it for everyone.
- **Ad-hoc timed chores** for anything not on the list: start a timer with a name from the panel or the dashboard card. Same points per minute, plus initiative. End times can be corrected afterwards from the feed.
- **Mark a chore "impossible"** (for example, no clean sheets) and choose when it comes back: 1 day, 3 days, 1 week, or after the next parent chore. Marking a chore impossible earns no points and costs no initiative.
- **Runs entirely inside Home Assistant.** chore-nag has no cloud service of its own. Notifications go through the HA Companion app.

chore-nag is meant for households where **everyone agrees there's a problem** and wants to use it. It doesn't try to force anyone.

## Requirements

- Home Assistant 2026.10 or newer.
- Every housemate needs:
  - an HA **user**,
  - linked to an HA **person**,
  - with the **Companion app** installed.
- Working presence detection for each person, so their `person.*` entity reports `home`. Any method HA supports works: BLE (ESPresense, Bermuda), GPS zones, Wi-Fi, and so on.

## Install (HACS custom repository)

1. In HACS, open the menu and choose **Custom repositories**.
2. Add `https://github.com/iannisimo/chore-nag` with type **Integration**.
3. Install **chore-nag** and restart Home Assistant.
4. Go to **Settings → Devices & services → Add integration** and choose **chore-nag**.
5. Open the integration's **Configure** menu and choose **Add participant** once for each housemate. Pick their person, their `notify.mobile_app_*` service, and optional quiet hours.

A **Chores** entry appears in the sidebar. To add the dashboard card, add a card of type `custom:chore-nag-card`.

## Availability

Each participant gets a `select.<person>_chore_availability` entity with the options `available`, `busy`, `wfh`, `sleeping` and `guests` (you can change the list in the options). chore-nag only nags people who are home **and** `available`. Set the value with ordinary automations, for example from your phone's Focus or Do Not Disturb sensor:

```yaml
automation:
  - alias: "chore-nag: busy while Focus is on"
    triggers:
      - trigger: state
        entity_id: binary_sensor.ann_phone_focus
    actions:
      - action: select.select_option
        target:
          entity_id: select.ann_chore_availability
        data:
          option: "{{ 'busy' if trigger.to_state.state == 'on' else 'available' }}"
```

## Entities, services, events

- **Sensors** for each person:
  - `sensor.<person>_chore_points`
  - `sensor.<person>_chore_initiative`
- **House sensors:**
  - `sensor.chore_nag_hardest_worker`
  - `sensor.chore_nag_most_independent`
- **To-do list:** `todo.chore_nag` lists the chores that are currently due.
- **Services:** `chore_nag.create_chore`, `update_chore`, `delete_chore`, `complete`, `mark_impossible`, `snooze`, `make_due`, `start_chore`, `start_timer`, `join_timer`, `stop_timer`, `set_timer_end`, `cancel_timer`.
- **Events:** `chore_nag_chore_due`, `chore_nag_nag_sent`, `chore_nag_chore_completed`, `chore_nag_timer_stopped`, `chore_nag_title_awarded`.

## Debug mode (temporary)

Turn on **Debug mode** under the integration's **Configure → Settings** to get a **Debug** tab in the panel:

- See who can be nagged right now, and why not.
- See each chore's next nag time.
- **Nag now**: sends a nag to a housemate you pick, ignoring presence and timing.
- **Make due**: makes a chore due immediately.
- **Undo completion**: reverses the latest completion of a chore.
- **Run month rollover now**: awards this month's titles and resets the scores.

These actions affect the game for real. Debug mode exists to validate a new install and will be removed later.

## Development

The design is in [`docs/specs/`](docs/specs/) and the implementation plans are in [`docs/plans/`](docs/plans/).

```sh
# Python (core + integration); the HA test package needs Python 3.14
uv venv --python 3.14 && uv pip install -r requirements_test.txt
.venv/bin/pytest tests

# Frontend (panel + card); the build writes to custom_components/chore_nag/frontend/dist/
cd frontend && npm ci && npx vitest run && npm run build
```
