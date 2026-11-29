import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/components/chore-editor";
import "../src/components/feed-view";
import "../src/components/hall-of-fame";
import "../src/components/leaderboard";
import "../src/components/skips-view";
import "../src/panel";
import { ChoreNagStore } from "../src/store";
import type { State } from "../src/types";
import { byText, click, deepQuery, deepQueryAll, deepText, setInput, settle } from "./dom";
import { type FakeHass, feedEntry, makeFakeHass, makeState } from "./fake-hass";

async function mountView(tag: string, state: State = makeState(), setup?: (h: FakeHass) => void) {
  const hass = makeFakeHass(state);
  setup?.(hass);
  const store = new ChoreNagStore(hass);
  await store.connect();
  const el = document.createElement(tag) as HTMLElement & { store: ChoreNagStore; now: Date };
  el.store = store;
  el.now = new Date("2026-11-28T12:00:00Z");
  store.addEventListener("change", () => (el as unknown as { requestUpdate(): void }).requestUpdate());
  document.body.appendChild(el);
  await settle(el);
  return { el, hass, store };
}

function check(el: Element, selector: string, checked = true) {
  const input = deepQuery<HTMLInputElement>(el, selector);
  if (!input) throw new Error(`no input ${selector}`);
  input.checked = checked;
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

afterEach(() => {
  document.body.innerHTML = "";
});

// happy-dom never reports intersections; make every observed element visible at once.
class VisibleObserver {
  constructor(private cb: (e: { isIntersecting: boolean }[]) => void) {}
  observe() {
    queueMicrotask(() => this.cb([{ isIntersecting: true }]));
  }
  disconnect() {}
  unobserve() {}
}

describe("feed view", () => {
  beforeEach(() => {
    vi.stubGlobal("IntersectionObserver", VisibleObserver);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders feed lines with relative time", async () => {
    const { el } = await mountView("chore-nag-feed-view", makeState(), (h) => {
      h.ws["chore_nag/feed"] = {
        entries: [feedEntry({ kind: "chore_completed", at: "2026-11-28T10:00:00Z", data: { points: 30, initiative: 1 } })],
      };
    });
    const text = deepText(el);
    expect(text).toContain("Ann completed Bathroom (+30 pts)");
    expect(text).toContain("2 hours ago");
  });

  it("shows a photo thumbnail and 'Photo expired' when it fails to load", async () => {
    const { el, hass } = await mountView("chore-nag-feed-view", makeState(), (h) => {
      h.ws["chore_nag/feed"] = {
        entries: [feedEntry({ kind: "chore_completed", data: { points: 36, photo_id: "2026-10/old.jpg" } })],
      };
    });
    await settle(el);
    const img = deepQuery<HTMLImageElement>(el, "img");
    expect(img).not.toBeNull();
    expect(img!.getAttribute("src")).toBe("/api/chore_nag/photo/2026-10/old.jpg?authSig=x");
    expect(hass.wsCalls).toContainEqual({ type: "auth/sign_path", path: "/api/chore_nag/photo/2026-10/old.jpg" });
    img!.dispatchEvent(new Event("error"));
    await settle(el);
    expect(deepQuery(el, "img")).toBeNull();
    expect(deepText(el)).toContain("Photo expired");
  });

  it("shows one sentence when the feed is empty", async () => {
    const { el } = await mountView("chore-nag-feed-view");
    expect(deepText(el)).toContain("Nothing has happened yet.");
  });

  it("Load more pages with before", async () => {
    const page1 = Array.from({ length: 50 }, (_, i) =>
      feedEntry({ kind: "chore_created", at: new Date(Date.UTC(2026, 10, 28, 0, 50 - i)).toISOString() }),
    );
    const { el, hass } = await mountView("chore-nag-feed-view", makeState(), (h) => {
      h.ws["chore_nag/feed"] = (m: Record<string, unknown>) => ({
        entries: m.before ? [feedEntry({ kind: "chore_deleted", at: "2026-11-01T00:00:00Z" })] : page1,
      });
    });
    click(byText(el, "[data-action]", "Load more"));
    await settle(el);
    expect(hass.wsCalls.at(-1)).toMatchObject({ type: "chore_nag/feed", before: page1[49].at });
    expect(deepText(el)).toContain("Ann deleted Bathroom");
  });
});

describe("skips view", () => {
  it("renders skip rows", async () => {
    const { el } = await mountView("chore-nag-skips-view", makeState(), (h) => {
      h.ws["chore_nag/skips"] = { entries: [feedEntry({ kind: "skip", actor: "person.bob", chore_name: "Dishes" })] };
    });
    expect(deepText(el)).toContain("Bob skipped Dishes");
  });
  it("empty skips sentence", async () => {
    const { el } = await mountView("chore-nag-skips-view");
    expect(deepText(el)).toContain("No skipped nags.");
  });
});

describe("leaderboard", () => {
  it("orders by value with missing participants at 0 and highlights me", async () => {
    const st = makeState();
    st.participants.push({ id: "person.cat", name: "Cat", user_id: null, home: true, availability: "available" });
    const { el } = await mountView("chore-nag-leaderboard", st);
    const rows = (key: string) =>
      deepQueryAll(el, `[data-board="${key}"] [data-rank-id]`).map((r) => [r.getAttribute("data-rank-id"), deepText(r)]);
    expect(rows("points").map((r) => r[0])).toEqual(["person.bob", "person.ann", "person.cat"]);
    expect(rows("points")[2][1]).toContain("0");
    expect(rows("initiative").map((r) => r[0])).toEqual(["person.ann", "person.bob", "person.cat"]);
    expect(rows("initiative")[0][1]).toContain("+2");
    expect(deepText(el)).toContain("Hardest Worker");
    expect(deepText(el)).toContain("Most Independent");
    expect(deepText(el)).toContain("November 2026");
    expect(deepQueryAll(el, '[data-rank-id="person.ann"].me')).toHaveLength(2);
  });
});

describe("hall of fame", () => {
  it("shows the empty sentence", async () => {
    const { el } = await mountView("chore-nag-hall-of-fame");
    expect(deepText(el)).toContain("No titles yet. The first ones are awarded on the 1st.");
  });
  it("groups by month, newest first, ties joined", async () => {
    const st = makeState({
      hall_of_fame: [
        { month: "2026-09", title: "hardest_worker", winners: ["person.bob"], score: 100 },
        { month: "2026-10", title: "hardest_worker", winners: ["person.ann"], score: 120 },
        { month: "2026-10", title: "most_independent", winners: ["person.ann", "person.bob"], score: 3 },
      ],
    });
    const { el } = await mountView("chore-nag-hall-of-fame", st);
    const months = deepQueryAll(el, "[data-month]").map((m) => m.getAttribute("data-month"));
    expect(months).toEqual(["2026-10", "2026-09"]);
    expect(deepText(el)).toContain("October 2026");
    expect(deepText(el)).toContain("Ann & Bob");
  });
});

describe("chore editor", () => {
  it("creates a recurring chore with exactly the contract fields", async () => {
    const { el, hass } = await mountView("chore-nag-chore-editor");
    click(deepQuery(el, '[data-action="add"]'));
    await settle(el);
    setInput(el, "input[name=name]", "Bins");
    setInput(el, "input[name=points]", "5");
    setInput(el, "input[name=interval_days]", "7");
    await settle(el);
    click(deepQuery(el, '[data-action="save"]'));
    await settle(el);
    expect(hass.serviceCalls).toEqual([
      {
        domain: "chore_nag",
        service: "create_chore",
        data: { name: "Bins", points: 5, schedule_type: "recurring", interval_days: 7, leeway_hours: 24 },
      },
    ]);
  });

  it("triggered with Only via automation sends no parent_id", async () => {
    const { el, hass } = await mountView("chore-nag-chore-editor");
    click(deepQuery(el, '[data-action="add"]'));
    await settle(el);
    setInput(el, "input[name=name]", "Empty dehumidifier");
    setInput(el, "input[name=points]", "3");
    check(el, 'input[name=schedule_type][value="triggered"]');
    await settle(el);
    setInput(el, "input[name=delay_hours]", "2");
    setInput(el, "select[name=parent_id]", "");
    await settle(el);
    const opts = deepQueryAll<HTMLOptionElement>(el, "select[name=parent_id] option").map((o) => o.textContent?.trim());
    expect(opts[0]).toBe("Only via automation");
    click(deepQuery(el, '[data-action="save"]'));
    await settle(el);
    expect(hass.serviceCalls).toEqual([
      {
        domain: "chore_nag",
        service: "create_chore",
        data: { name: "Empty dehumidifier", points: 3, schedule_type: "triggered", delay_hours: 2, leeway_hours: 24 },
      },
    ]);
  });

  it("leeway: shows the resulting nag rate and sends hours", async () => {
    const { el, hass } = await mountView("chore-nag-chore-editor");
    click(deepQuery(el, '[data-action="add"]'));
    await settle(el);
    // default 1 day at 75%: one nag every ~17.3 h
    expect(deepText(deepQuery(el, "[data-leeway-hint]")!)).toContain("about one nag every 17.3 h");
    setInput(el, "input[name=name]", "Clean fridge");
    setInput(el, "input[name=points]", "10");
    setInput(el, "input[name=interval_days]", "30");
    setInput(el, "select[name=leeway_unit]", "weeks");
    await settle(el);
    expect(deepText(deepQuery(el, "[data-leeway-hint]")!)).toContain("about one nag every 5 days");
    click(deepQuery(el, '[data-action="save"]'));
    await settle(el);
    expect(hass.serviceCalls[0].data).toMatchObject({ name: "Clean fridge", leeway_hours: 168 });
  });

  it("creates a chore with no schedule", async () => {
    const { el, hass } = await mountView("chore-nag-chore-editor");
    click(deepQuery(el, '[data-action="add"]'));
    await settle(el);
    setInput(el, "input[name=name]", "Load dishwasher");
    setInput(el, "input[name=points]", "3");
    check(el, 'input[name=schedule_type][value="manual"]');
    await settle(el);
    expect(deepQuery(el, "input[name=interval_days]")).toBeNull();
    expect(deepQuery(el, "input[name=delay_hours]")).toBeNull();
    click(deepQuery(el, '[data-action="save"]'));
    await settle(el);
    expect(hass.serviceCalls).toEqual([
      {
        domain: "chore_nag",
        service: "create_chore",
        data: { name: "Load dishwasher", points: 3, schedule_type: "manual", leeway_hours: 24 },
      },
    ]);
  });

  it("triggered with a parent sends parent_id, plus nag window", async () => {
    const { el, hass } = await mountView("chore-nag-chore-editor");
    click(deepQuery(el, '[data-action="add"]'));
    await settle(el);
    setInput(el, "input[name=name]", "Fold clothes");
    setInput(el, "input[name=points]", "4");
    check(el, 'input[name=schedule_type][value="triggered"]');
    await settle(el);
    setInput(el, "input[name=delay_hours]", "1.5");
    setInput(el, "select[name=parent_id]", "washing");
    check(el, "input[name=nag_enabled]");
    await settle(el);
    check(el, 'input[name=weekday][value="6"]');
    setInput(el, "input[name=start]", "19:00");
    setInput(el, "input[name=end]", "22:00");
    await settle(el);
    click(deepQuery(el, '[data-action="save"]'));
    await settle(el);
    expect(hass.serviceCalls[0].data).toEqual({
      name: "Fold clothes",
      points: 4,
      schedule_type: "triggered",
      delay_hours: 1.5,
      parent_id: "washing",
      leeway_hours: 24,
      nag_window: { weekdays: [6], start: "19:00", end: "22:00" },
    });
  });

  it("validates like the backend", async () => {
    const { el, hass } = await mountView("chore-nag-chore-editor");
    click(deepQuery(el, '[data-action="add"]'));
    await settle(el);
    setInput(el, "input[name=points]", "-1");
    setInput(el, "input[name=points_per_minute]", "-2");
    setInput(el, "input[name=interval_days]", "0");
    await settle(el);
    click(deepQuery(el, '[data-action="save"]'));
    await settle(el);
    expect(hass.serviceCalls).toEqual([]);
    const text = deepText(el);
    expect(text).toContain("Enter a name.");
    expect(text).toContain("Must be a whole number, 0 or more.");
    expect(text).toContain("Must be 0 or more, or empty.");
    expect(text).toContain("Must be more than 0.");
  });

  it("points per minute: empty is the default, 0 is untimed, cleared sends null", async () => {
    const { el, hass } = await mountView("chore-nag-chore-editor");
    click(deepQuery(el, '[data-action="add"]'));
    await settle(el);
    setInput(el, "input[name=name]", "Garage");
    setInput(el, "input[name=points]", "0");
    setInput(el, "input[name=interval_days]", "30");
    await settle(el);
    expect(deepText(el)).toContain("0.5 pts per minute");
    click(deepQuery(el, '[data-action="save"]'));
    await settle(el);
    const created = hass.serviceCalls.at(-1)!.data as Record<string, unknown>;
    expect(created.points).toBe(0);
    expect("points_per_minute" in created).toBe(false);

    click(deepQuery(el, '[data-action="edit"][data-id="bathroom"]')); // fixture: untimed (0)
    await settle(el);
    expect(deepQuery<HTMLInputElement>(el, "input[name=points_per_minute]")!.value).toBe("0");
    setInput(el, "input[name=points_per_minute]", "");
    await settle(el);
    click(deepQuery(el, '[data-action="save"]'));
    await settle(el);
    expect(hass.serviceCalls.at(-1)).toEqual({
      domain: "chore_nag",
      service: "update_chore",
      data: { chore_id: "bathroom", points_per_minute: null },
    });
  });

  it("edits only changed fields", async () => {
    const { el, hass } = await mountView("chore-nag-chore-editor");
    click(deepQuery(el, '[data-action="edit"][data-id="bathroom"]'));
    await settle(el);
    expect(deepQuery<HTMLInputElement>(el, "input[name=name]")!.value).toBe("Bathroom");
    setInput(el, "input[name=points]", "10");
    await settle(el);
    click(deepQuery(el, '[data-action="save"]'));
    await settle(el);
    expect(hass.serviceCalls).toEqual([
      { domain: "chore_nag", service: "update_chore", data: { chore_id: "bathroom", points: 10 } },
    ]);
  });

  it("delete asks for confirmation", async () => {
    const { el, hass } = await mountView("chore-nag-chore-editor");
    click(deepQuery(el, '[data-action="delete"][data-id="dishes"]'));
    await settle(el);
    expect(hass.serviceCalls).toEqual([]);
    expect(deepText(el)).toContain("Delete Dishes?");
    click(deepQuery(el, '[data-action="confirm-delete"]'));
    await settle(el);
    expect(hass.serviceCalls).toEqual([{ domain: "chore_nag", service: "delete_chore", data: { chore_id: "dishes" } }]);
  });

  it("empty chores list sentence", async () => {
    const { el } = await mountView("chore-nag-chore-editor", makeState({ chores: [] }));
    expect(deepText(el)).toContain("No chores yet.");
  });

  it("is read-only for non-participants", async () => {
    const hass = makeFakeHass(makeState({ me: null }));
    const store = new ChoreNagStore(hass);
    await store.connect();
    const el = document.createElement("chore-nag-chore-editor") as HTMLElement & {
      store: ChoreNagStore;
      readOnly: boolean;
    };
    el.store = store;
    el.readOnly = true;
    document.body.appendChild(el);
    await settle(el);
    expect(deepQueryAll(el, '[data-action="add"]')).toHaveLength(0);
    expect(deepQueryAll(el, '[data-action="edit"]')).toHaveLength(0);
    expect(deepText(el)).toContain("Bathroom");
  });
});

describe("panel wiring", () => {
  it("each tab renders its view", async () => {
    history.replaceState(null, "", "/chore-nag#hall-of-fame");
    const hass = makeFakeHass(makeState());
    const el = document.createElement("chore-nag-panel") as HTMLElement & { hass: unknown };
    el.hass = hass;
    document.body.appendChild(el);
    await settle(el);
    expect(deepText(el)).toContain("No titles yet.");
    click(byText(el, "[role=tab]", "Leaderboard"));
    await settle(el);
    expect(deepQuery(el, "chore-nag-leaderboard")).not.toBeNull();
    click(byText(el, "[role=tab]", "Chores"));
    await settle(el);
    expect(deepQuery(el, "chore-nag-chore-editor")).not.toBeNull();
    click(byText(el, "[role=tab]", "Feed"));
    await settle(el);
    expect(deepQuery(el, "chore-nag-feed-view")).not.toBeNull();
    click(byText(el, "[role=tab]", "Skips"));
    await settle(el);
    expect(deepQuery(el, "chore-nag-skips-view")).not.toBeNull();
    history.replaceState(null, "", "/chore-nag");
  });
});
