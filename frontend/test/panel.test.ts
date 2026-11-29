import { afterEach, beforeEach, describe, expect, it } from "vitest";
import "../src/panel";
import type { State } from "../src/types";
import { byText, click, deepQuery, deepQueryAll, deepText, settle } from "./dom";
import { makeChore, makeFakeHass, makeState } from "./fake-hass";

type Panel = HTMLElement & { hass: unknown; narrow: boolean };

async function mount(state: State = makeState(), hass = makeFakeHass(state)) {
  const el = document.createElement("chore-nag-panel") as Panel;
  el.hass = hass;
  el.narrow = false;
  document.body.appendChild(el);
  await settle(el);
  return { el, hass };
}

const dueIds = (el: Element) => deepQueryAll(el, "[data-due-id]").map((r) => r.getAttribute("data-due-id"));

async function openDialog(el: Element, id: string) {
  click(deepQuery(el, `[data-due-id="${id}"] .row-main`));
  await settle(el);
}

beforeEach(() => {
  history.replaceState(null, "", "/chore-nag");
});
afterEach(() => {
  document.body.innerHTML = "";
});

describe("chore-nag-panel: due list", () => {
  it("shows only due chores in the due list", async () => {
    const { el } = await mount();
    expect(dueIds(el)).toEqual(["bathroom", "dishes"]);
    expect(deepText(el)).toContain("Coming up");
  });

  it("has no quick Done; Open shows the chore's actions without completing it", async () => {
    const { el, hass } = await mount();
    expect(deepQueryAll(el, 'chore-nag-due-list [data-action="done"]')).toHaveLength(0);
    click(deepQuery(el, '[data-action="open"][data-id="bathroom"]'));
    await settle(el);
    expect(deepQuery(el, "chore-nag-actions-dialog")?.getAttribute("data-open-id")).toBe("bathroom");
    expect(byText(el, "[data-action]", "Done with photo (+20%)")).toBeTruthy();
    expect(hass.serviceCalls).toEqual([]);
  });

  it("shows the empty sentence when nothing is due", async () => {
    const st = makeState();
    st.chores = st.chores.filter((c) => c.status !== "due");
    const { el } = await mount(st);
    expect(deepText(el)).toContain("Nothing is due. Enjoy it while it lasts.");
    expect(dueIds(el)).toEqual([]);
  });

  it("shows done-early points for coming-up chores", async () => {
    const { el } = await mount();
    const row = deepQuery(el, '[data-chore-id="washing"]');
    expect(row && deepText(row)).toContain("+2.5 pts");
    expect(deepQuery(el, '[data-action="open"][data-id="washing"]')).toBeTruthy();
  });
});

describe("chore-nag-panel: actions dialog", () => {
  it("impossible options for a recurring chore are exactly 1 day / 3 days / 1 week", async () => {
    const { el } = await mount();
    await openDialog(el, "bathroom");
    click(byText(el, "[data-action]", "Mark impossible"));
    await settle(el);
    const labels = deepQueryAll(el, "[data-return]").map((r) => deepText(r));
    expect(labels).toEqual(["1 day", "3 days", "1 week"]);
  });

  it("a triggered chore with a parent also offers After next <parent>", async () => {
    const st = makeState();
    st.chores = st.chores.map((c) => (c.id === "hang" ? { ...c, status: "due", due_at: "2026-11-28T09:00:00Z" } : c));
    const { el, hass } = await mount(st);
    await openDialog(el, "hang");
    click(byText(el, "[data-action]", "Mark impossible"));
    await settle(el);
    const labels = deepQueryAll(el, "[data-return]").map((r) => deepText(r));
    expect(labels).toEqual(["1 day", "3 days", "1 week", "After next Load washing machine"]);
    const radio = deepQuery<HTMLInputElement>(el, '[data-return="after_parent"] input');
    radio!.checked = true;
    radio!.dispatchEvent(new Event("change"));
    const reason = deepQuery<HTMLInputElement>(el, "input[name=reason]");
    reason!.value = "no pegs";
    reason!.dispatchEvent(new Event("input"));
    await settle(el);
    click(deepQuery(el, '[data-action="confirm-impossible"]'));
    await settle(el);
    expect(hass.serviceCalls).toEqual([
      {
        domain: "chore_nag",
        service: "mark_impossible",
        data: { chore_id: "hang", return_after: "after_parent", reason: "no pegs" },
      },
    ]);
  });

  it("photo label shows the bonus percentage", async () => {
    const { el } = await mount();
    await openDialog(el, "bathroom");
    expect(byText(el, "[data-action]", "Done with photo (+20%)")).not.toBeNull();
  });

  it("Done with photo asks for the system camera, then uploads and completes", async () => {
    const { el, hass } = await mount();
    await openDialog(el, "bathroom");
    const input = deepQuery<HTMLInputElement>(el, "input[data-photo]")!;
    expect(input.getAttribute("accept")).toBe("image/*");
    expect(input.getAttribute("capture")).toBe("environment");
    let opened = false;
    input.addEventListener("click", () => (opened = true));
    click(byText(el, "[data-action]", "Done with photo (+20%)"));
    expect(opened).toBe(true);
    let release!: () => void;
    const uploaded = new Promise<void>((r) => (release = r));
    const respond = hass.fetchResponse;
    hass.fetchResponse = () => uploaded.then(() => respond());
    const file = new File(["x"], "photo.jpg", { type: "image/jpeg" });
    Object.defineProperty(input, "files", { value: [file], configurable: true });
    input.dispatchEvent(new Event("change"));
    await settle(el);
    expect(deepText(deepQuery(el, "[data-photo-status]")!)).toMatch(/Processing photo…|Uploading photo \(1 KB\)…/);
    await settle(el);
    expect(deepText(deepQuery(el, "[data-photo-status]")!)).toContain("Uploading photo (1 KB)…");
    release();
    await settle(el);
    await settle(el);
    expect(deepQuery(el, "[data-photo-status]")).toBeNull();
    expect(hass.serviceCalls).toEqual([
      { domain: "chore_nag", service: "complete", data: { chore_id: "bathroom", photo_id: "2026-11/abc.jpg" } },
    ]);
  });

  it("after completing, lists the other due chores under Also due", async () => {
    const st = makeState();
    const hass = makeFakeHass(st);
    hass.services.complete = (d) => {
      st.chores = st.chores.map((c) =>
        c.id === d.chore_id ? { ...c, status: "not_due", due_at: "2026-12-05T08:00:00Z" } : c,
      );
    };
    const { el } = await mount(st, hass);
    await openDialog(el, "bathroom");
    click(deepQuery(el, '[data-action="dialog-done"]'));
    await settle(el);
    expect(deepText(el)).toContain("Also due");
    const also = deepQueryAll(el, "[data-also-id]").map((r) => r.getAttribute("data-also-id"));
    expect(also).toEqual(["dishes"]);
    click(deepQuery(el, '[data-also-id="dishes"] [data-action="open"]'));
    await settle(el);
    expect(hass.serviceCalls.map((c) => c.data.chore_id)).toEqual(["bathroom"]);
    expect(deepQuery(el, "chore-nag-actions-dialog")?.getAttribute("data-open-id")).toBe("dishes");
    click(deepQuery(el, '[data-action="dialog-done"]'));
    await settle(el);
    expect(hass.serviceCalls.map((c) => c.data.chore_id)).toEqual(["bathroom", "dishes"]);
    expect(deepText(el)).toContain("Nothing else is due.");
  });

  it("?chore=<id> opens that chore's dialog on load", async () => {
    history.replaceState(null, "", "/chore-nag?chore=dishes");
    const { el } = await mount();
    const dlg = deepQuery(el, "chore-nag-actions-dialog");
    expect(dlg?.getAttribute("data-open-id")).toBe("dishes");
    expect(deepText(dlg!)).toContain("Dishes");
    expect(location.search).toBe("");
  });
});

describe("chore-nag-panel: shell", () => {
  it("is read-only with a notice when me is null", async () => {
    const { el } = await mount(makeState({ me: null }));
    expect(deepText(el)).toContain(
      "You're not part of chore-nag. Ask a housemate to add you in the integration options.",
    );
    expect(deepQueryAll(el, '[data-action="open"]')).toHaveLength(0);
    expect(dueIds(el)).toEqual(["bathroom", "dishes"]);
  });

  it("shows the service error message inline and refetches", async () => {
    const hass = makeFakeHass(makeState());
    hass.services.complete = () => {
      throw new Error("This chore was deleted.");
    };
    const { el } = await mount(undefined, hass);
    const before = hass.wsCalls.filter((c) => c.type === "chore_nag/state").length;
    await openDialog(el, "bathroom");
    click(deepQuery(el, '[data-action="dialog-done"]'));
    await settle(el);
    expect(deepText(deepQuery(el, "[data-error]")!)).toContain("This chore was deleted.");
    expect(hass.wsCalls.filter((c) => c.type === "chore_nag/state").length).toBe(before + 1);
  });

  it("hides the Skips tab when skips are in the feed", async () => {
    const st = makeState();
    const { el } = await mount(st);
    const tabs = () => deepQueryAll(el, "[role=tab]").map((t) => deepText(t));
    expect(tabs()).toEqual(["Due", "Feed", "Leaderboard", "Chores", "Hall of fame", "Skips"]);
    document.body.innerHTML = "";
    const st2 = makeState();
    st2.settings.skips_in_feed = true;
    const { el: el2 } = await mount(st2);
    expect(deepQueryAll(el2, "[role=tab]").map((t) => deepText(t))).toEqual([
      "Due",
      "Feed",
      "Leaderboard",
      "Chores",
      "Hall of fame",
    ]);
  });

  it("keeps the selected tab in the URL hash", async () => {
    const { el } = await mount();
    click(byText(el, "[role=tab]", "Leaderboard"));
    await settle(el);
    expect(location.hash).toBe("#leaderboard");
    expect(deepQuery(el, "[role=tab][aria-selected=true]") && deepText(deepQuery(el, "[role=tab][aria-selected=true]")!)).toBe(
      "Leaderboard",
    );
  });

  it("shows the menu button only when narrow", async () => {
    const { el } = await mount();
    expect(deepQuery(el, "ha-menu-button")).toBeNull();
    el.narrow = true;
    await settle(el);
    expect(deepQuery(el, "ha-menu-button")).not.toBeNull();
  });

  it("shows a sentence when there are no chores at all", async () => {
    const { el } = await mount(makeState({ chores: [] }));
    expect(deepText(el)).toContain("No chores yet.");
  });

  it("shows paused chores with their return", async () => {
    const st = makeState();
    st.chores.push(
      makeChore({
        id: "bed",
        name: "Change sheets",
        status: "impossible",
        impossible: { by: "person.bob", at: "2026-11-28T08:00:00Z", reason: "no clean sheets", resume_at: null, after_parent: true },
        schedule: { type: "triggered", delay_hours: 1, parent_id: "washing" },
      }),
    );
    const { el } = await mount(st);
    expect(deepText(el)).toContain("Paused");
    expect(deepText(el)).toContain("after next Load washing machine");
  });
});
