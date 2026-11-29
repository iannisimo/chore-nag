import { afterEach, beforeEach, describe, expect, it } from "vitest";
import "../src/panel";
import "../src/card";
import { toLocalInput } from "../src/components/timer-dialog";
import type { State, Timer } from "../src/types";
import { byText, click, deepQuery, deepText, setInput, settle } from "./dom";
import { feedEntry, makeFakeHass, makeState } from "./fake-hass";

type Panel = HTMLElement & { hass: unknown; narrow: boolean };

const minsAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

function timer(over: Partial<Timer> = {}): Timer {
  return { id: "t1", participant: "person.ann", name: "Clean garage", started_at: minsAgo(42), ended_at: null, points: 0, ...over };
}

async function mount(st: State) {
  const hass = makeFakeHass(st);
  const el = document.createElement("chore-nag-panel") as Panel;
  el.hass = hass;
  el.narrow = false;
  document.body.appendChild(el);
  await settle(el);
  return { el, hass };
}

beforeEach(() => history.replaceState(null, "", "/chore-nag"));
afterEach(() => (document.body.innerHTML = ""));

describe("timed chores", () => {
  it("start needs a name", async () => {
    const { el, hass } = await mount(makeState());
    const start = deepQuery(el, '[data-action="timer-start"]')!;
    expect(start.hasAttribute("disabled")).toBe(true);
    setInput(el, "input[name=timer_name]", "  Clean garage ");
    await settle(el);
    click(deepQuery(el, '[data-action="timer-start"]'));
    await settle(el);
    expect(hass.serviceCalls).toEqual([{ domain: "chore_nag", service: "start_timer", data: { name: "Clean garage" } }]);
  });

  it("shows my running timer; Stop opens the end screen and stops at now", async () => {
    const { el, hass } = await mount(makeState({ timers: [timer()] }));
    const row = deepQuery(el, "[data-timer-id=t1][data-mine]")!;
    expect(deepText(row)).toContain("Clean garage");
    expect(deepText(row)).toContain("42 min");
    expect(deepText(row)).toContain("+21 pts so far");
    click(deepQuery(el, '[data-action="timer-stop"]'));
    await settle(el);
    expect(deepQuery(el, "chore-nag-timer-dialog")?.getAttribute("data-open-timer")).toBe("t1");
    expect(deepText(deepQuery(el, "[data-timer-summary]")!)).toContain("+21 pts");
    click(deepQuery(el, '[data-action="timer-save"]'));
    await settle(el);
    expect(hass.serviceCalls).toEqual([{ domain: "chore_nag", service: "stop_timer", data: { timer_id: "t1" } }]);
  });

  it("end screen: an earlier end time is sent and previewed", async () => {
    const { el, hass } = await mount(makeState({ timers: [timer()] }));
    click(deepQuery(el, '[data-action="timer-stop"]'));
    await settle(el);
    const end = new Date(Date.now() - 22 * 60_000);
    setInput(el, "input[name=ended_at]", toLocalInput(end));
    await settle(el);
    expect(deepText(deepQuery(el, "[data-timer-summary]")!)).toMatch(/(19|20|21) min · \+(9|10)(\.\d+)? pts/); // end is minute precision
    click(deepQuery(el, '[data-action="timer-save"]'));
    await settle(el);
    const data = hass.serviceCalls[0].data as { timer_id: string; ended_at: string };
    expect(hass.serviceCalls[0].service).toBe("stop_timer");
    expect(toLocalInput(new Date(data.ended_at))).toBe(toLocalInput(end));
  });

  it("feed: own stopped timer has Edit end, which calls set_timer_end", async () => {
    const st = makeState({ timers: [timer({ ended_at: minsAgo(2), points: 20 })] });
    const hass = makeFakeHass(st);
    hass.ws["chore_nag/feed"] = () => ({
      entries: [
        feedEntry({ kind: "timed_chore", actor: "person.ann", chore_id: null, chore_name: "Clean garage", data: { timer_id: "t1", minutes: 40, points: 20 } }),
        feedEntry({ kind: "timed_chore", actor: "person.bob", chore_id: null, chore_name: "Garden", data: { timer_id: "t2", minutes: 10, points: 5 } }),
      ],
    });
    history.replaceState(null, "", "/chore-nag#feed");
    const el = document.createElement("chore-nag-panel") as Panel;
    el.hass = hass;
    document.body.appendChild(el);
    await settle(el);
    expect(deepText(el)).toContain("Ann did Clean garage for 40 min (+20 pts)");
    const edits = [deepQuery(el, '[data-action="timer-edit"]')];
    expect(edits[0]?.getAttribute("data-id")).toBe("t1");
    click(edits[0]);
    await settle(el);
    click(deepQuery(el, '[data-action="timer-save"]'));
    await settle(el);
    expect(hass.serviceCalls[0].service).toBe("set_timer_end");
  });

  it("deep link ?timer= opens the end screen", async () => {
    history.replaceState(null, "", "/chore-nag?timer=t1");
    const { el } = await mount(makeState({ timers: [timer()] }));
    expect(deepQuery(el, "chore-nag-timer-dialog")?.getAttribute("data-open-timer")).toBe("t1");
    expect(window.location.search).toBe("");
  });

  it("cancel asks first, then discards", async () => {
    const { el, hass } = await mount(makeState({ timers: [timer()] }));
    click(deepQuery(el, '[data-action="timer-cancel"]'));
    await settle(el);
    expect(hass.serviceCalls).toEqual([]);
    click(deepQuery(el, '[data-action="timer-cancel-confirm"]'));
    await settle(el);
    expect(hass.serviceCalls).toEqual([{ domain: "chore_nag", service: "cancel_timer", data: { timer_id: "t1" } }]);
  });

  it("dashboard card: start inline, Stop goes to the panel's end screen", async () => {
    const st = makeState({ timers: [timer()] });
    const card = document.createElement("chore-nag-card") as HTMLElement & { hass: unknown; setConfig(c: object): void };
    card.setConfig({});
    card.hass = makeFakeHass(st);
    document.body.appendChild(card);
    await settle(card);
    click(deepQuery(card, '[data-action="timer-stop"]'));
    await settle(card);
    expect(window.location.pathname + window.location.search).toBe("/chore-nag?timer=t1");
    expect(byText(card, "*", "Timed chore")).toBeTruthy();
  });
});
