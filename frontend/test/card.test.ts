import { afterEach, describe, expect, it } from "vitest";
import "../src/card";
import type { State } from "../src/types";
import { byText, click, deepQuery, deepQueryAll, deepText, settle } from "./dom";
import { makeChore, makeFakeHass, makeState } from "./fake-hass";

type Card = HTMLElement & {
  hass: unknown;
  setConfig(c: Record<string, unknown>): void;
  getCardSize(): number;
};

function manyDue(n: number): State {
  const st = makeState();
  st.chores = Array.from({ length: n }, (_, i) =>
    makeChore({ id: `c${i}`, name: `Chore ${i}`, due_at: new Date(Date.UTC(2026, 10, 28, i)).toISOString() }),
  );
  return st;
}

async function mount(config: Record<string, unknown> = {}, state: State = makeState()) {
  const hass = makeFakeHass(state);
  const el = document.createElement("chore-nag-card") as Card;
  el.setConfig(config);
  el.hass = hass;
  document.body.appendChild(el);
  await settle(el);
  return { el, hass };
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("chore-nag-card", () => {
  it("shows at most max_due due chores (default 5)", async () => {
    const { el } = await mount({}, manyDue(7));
    expect(deepQueryAll(el, "[data-due-id]")).toHaveLength(5);
    document.body.innerHTML = "";
    const { el: el2 } = await mount({ max_due: 2 }, manyDue(7));
    expect(deepQueryAll(el2, "[data-due-id]").map((r) => r.getAttribute("data-due-id"))).toEqual(["c0", "c1"]);
    expect(deepText(el2)).toContain("5 more due");
  });

  it("Open on a due chore deep-links to its actions in the panel, without completing", async () => {
    const { el, hass } = await mount();
    expect(deepQueryAll(el, '[data-action="done"]')).toHaveLength(0);
    click(deepQuery(el, '[data-action="open-chore"][data-id="bathroom"]'));
    expect(location.pathname + location.search).toBe("/chore-nag?chore=bathroom");
    expect(hass.serviceCalls).toEqual([]);
    history.replaceState(null, "", "/");
  });

  it("title defaults to Chores and can be overridden", async () => {
    const { el } = await mount();
    expect(deepText(deepQuery(el, ".card-header")!)).toBe("Chores");
    document.body.innerHTML = "";
    const { el: el2 } = await mount({ title: "Household" });
    expect(deepText(deepQuery(el2, ".card-header")!)).toBe("Household");
  });

  it("shows the compact leaderboard leaders", async () => {
    const { el } = await mount();
    const text = deepText(el);
    expect(text).toContain("Hardest Worker");
    expect(text).toContain("Bob");
    expect(text).toContain("40 pts");
    expect(text).toContain("Most Independent");
    expect(text).toContain("+2");
  });

  it("Open navigates to the panel", async () => {
    const { el } = await mount();
    let fired = 0;
    window.addEventListener("location-changed", () => fired++, { once: true });
    click(byText(el, "[data-action]", "Open"));
    expect(location.pathname).toBe("/chore-nag");
    expect(fired).toBe(1);
    history.replaceState(null, "", "/");
  });

  it("empty due sentence and read-only for non-participants", async () => {
    const st = makeState({ me: null });
    const { el } = await mount({}, st);
    expect(deepQueryAll(el, '[data-action="open-chore"]')).toHaveLength(0);
    document.body.innerHTML = "";
    const st2 = makeState();
    st2.chores = [];
    const { el: el2 } = await mount({}, st2);
    expect(deepText(el2)).toContain("Nothing is due.");
  });

  it("registers in window.customCards and has card helpers", async () => {
    const cards = (window as unknown as { customCards: { type: string; name: string; description: string }[] })
      .customCards;
    expect(cards.filter((c) => c.type === "chore-nag-card")).toEqual([
      expect.objectContaining({ type: "chore-nag-card", name: "chore-nag", description: "Due chores and leaderboard" }),
    ]);
    const ctor = customElements.get("chore-nag-card") as unknown as { getStubConfig(): unknown };
    expect(ctor.getStubConfig()).toEqual({});
    const { el } = await mount();
    expect(el.getCardSize()).toBe(3);
  });
});
