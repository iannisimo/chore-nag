// Debug mode (temporary). Remove together with src/components/debug-view.ts.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import "../src/panel";
import type { DebugInfo, State } from "../src/types";
import { byText, click, deepQuery, deepQueryAll, deepText, settle } from "./dom";
import { makeFakeHass, makeState } from "./fake-hass";

type Panel = HTMLElement & { hass: unknown; narrow: boolean };

const info: DebugInfo = {
  now: "2026-11-10T18:00:00+00:00",
  next_wakeup: "2026-11-10T18:30:00+00:00",
  participants: [
    { id: "person.ann", name: "Ann", eligible: true, reasons: [], last_nagged_at: null },
    { id: "person.bob", name: "Bob", eligible: false, reasons: ["not home (not_home)"], last_nagged_at: null },
  ],
  chores: [
    { id: "bathroom", name: "Bathroom", status: "due", due_at: null, next_nag_at: null, last_recipient: null, last_acted: true },
    { id: "washing", name: "Washing", status: "not_due", due_at: null, next_nag_at: null, last_recipient: null, last_acted: true },
  ],
  undoable: ["washing"],
};

async function mount(debug: boolean) {
  const st: State = makeState();
  st.settings = { ...st.settings, debug };
  const hass = makeFakeHass(st);
  hass.ws["chore_nag/debug_info"] = () => structuredClone(info);
  const el = document.createElement("chore-nag-panel") as Panel;
  el.hass = hass;
  el.narrow = false;
  document.body.appendChild(el);
  await settle(el);
  return { el, hass };
}

async function openDebugTab(el: Element) {
  click(byText(el, "[data-tab], button, [role=tab]", "Debug"));
  await settle(el);
  await settle(el);
}

beforeEach(() => history.replaceState(null, "", "/chore-nag"));
afterEach(() => (document.body.innerHTML = ""));

describe("debug mode", () => {
  it("has no Debug tab when debug is off", async () => {
    const { el } = await mount(false);
    expect(deepText(el)).not.toContain("Debug");
  });

  it("shows eligibility and sends debug actions", async () => {
    const { el, hass } = await mount(true);
    await openDebugTab(el);
    expect(deepText(deepQuery(el, '[data-debug-participant="person.bob"]')!)).toContain("not home (not_home)");
    expect(deepText(deepQuery(el, '[data-debug-participant="person.ann"]')!)).toContain("Eligible");

    click(deepQuery(el, '[data-action="debug-nag"][data-id="bathroom"]'));
    await settle(el);
    click(deepQuery(el, '[data-action="debug-make-due"][data-id="washing"]'));
    await settle(el);
    click(deepQuery(el, '[data-action="debug-undo"][data-id="washing"]'));
    await settle(el);
    expect(deepQueryAll(el, '[data-action="debug-undo"]').map((b) => b.getAttribute("data-id"))).toEqual(["washing"]);

    click(deepQuery(el, '[data-action="debug-rollover"]'));
    await settle(el);
    click(deepQuery(el, '[data-action="debug-rollover-confirm"]'));
    await settle(el);

    expect(hass.serviceCalls.map((c) => [c.service, c.data])).toEqual([
      ["debug_nag_now", { chore_id: "bathroom", participant: "person.ann" }],
      ["make_due", { chore_id: "washing" }],
      ["debug_undo_completion", { chore_id: "washing" }],
      ["debug_rollover", {}],
    ]);
  });
});
