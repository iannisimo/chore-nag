import { describe, expect, it } from "vitest";
import { ChoreNagStore } from "../src/store";
import { feedEntry, makeFakeHass, makeState } from "./fake-hass";

const flush = () => new Promise((r) => setTimeout(r, 0));
const count = (hass: ReturnType<typeof makeFakeHass>, type: string) =>
  hass.wsCalls.filter((c) => c.type === type).length;

describe("ChoreNagStore", () => {
  it("connect loads state, feed and skips, and subscribes", async () => {
    const hass = makeFakeHass(makeState());
    const e = feedEntry({ kind: "chore_completed", data: { points: 30 } });
    const s = feedEntry({ kind: "skip" });
    hass.ws["chore_nag/feed"] = { entries: [e] };
    hass.ws["chore_nag/skips"] = { entries: [s] };
    const store = new ChoreNagStore(hass);
    let changes = 0;
    store.addEventListener("change", () => changes++);
    await store.connect();
    expect(store.state?.me).toBe("person.ann");
    expect(store.feed).toEqual([e]);
    expect(store.skips).toEqual([s]);
    expect(hass.subscriptions).toHaveLength(1);
    expect(hass.subscriptions[0].msg).toEqual({ type: "chore_nag/subscribe" });
    expect(changes).toBeGreaterThan(0);
  });

  it("does not fetch skips separately when skips_in_feed", async () => {
    const st = makeState();
    st.settings.skips_in_feed = true;
    const hass = makeFakeHass(st);
    const store = new ChoreNagStore(hass);
    await store.connect();
    expect(count(hass, "chore_nag/skips")).toBe(0);
    expect(store.skips).toEqual([]);
  });

  it("refreshes on a subscription message", async () => {
    const hass = makeFakeHass(makeState());
    const store = new ChoreNagStore(hass);
    await store.connect();
    const before = count(hass, "chore_nag/state");
    hass.push({ event: "changed" });
    await flush();
    await flush();
    expect(count(hass, "chore_nag/state")).toBe(before + 1);
  });

  it("re-subscribes and refreshes when the connection is ready again", async () => {
    const hass = makeFakeHass(makeState());
    const store = new ChoreNagStore(hass);
    await store.connect();
    const before = count(hass, "chore_nag/state");
    hass.emit("ready");
    await flush();
    await flush();
    expect(hass.subscriptions).toHaveLength(2);
    expect(hass.subscriptions[0].active).toBe(false);
    expect(hass.subscriptions[1].active).toBe(true);
    expect(count(hass, "chore_nag/state")).toBe(before + 1);
  });

  it("run sets error on rejection and still refreshes", async () => {
    const hass = makeFakeHass(makeState());
    const store = new ChoreNagStore(hass);
    await store.connect();
    const before = count(hass, "chore_nag/state");
    const ok = await store.run(() => Promise.reject(new Error("Chore not found")));
    expect(ok).toBe(false);
    expect(store.error).toBe("Chore not found");
    expect(count(hass, "chore_nag/state")).toBe(before + 1);
    const ok2 = await store.run(() => Promise.resolve());
    expect(ok2).toBe(true);
    expect(store.error).toBeNull();
  });

  it("disconnect unsubscribes and stops listening for ready", async () => {
    const hass = makeFakeHass(makeState());
    const store = new ChoreNagStore(hass);
    await store.connect();
    store.disconnect();
    expect(hass.subscriptions[0].active).toBe(false);
    const before = hass.wsCalls.length;
    hass.emit("ready");
    hass.push();
    await flush();
    expect(hass.wsCalls.length).toBe(before);
    expect(hass.subscriptions).toHaveLength(1);
  });

  it("setHass uses the latest hass object", async () => {
    const hass1 = makeFakeHass(makeState());
    const hass2 = makeFakeHass(makeState());
    hass2.connection = hass1.connection;
    const store = new ChoreNagStore(hass1);
    await store.connect();
    store.setHass(hass2);
    await store.refresh();
    expect(count(hass2, "chore_nag/state")).toBe(1);
  });

  it("loadMoreFeed pages with before", async () => {
    const hass = makeFakeHass(makeState());
    const e1 = feedEntry({ kind: "chore_created", at: "2026-11-28T10:00:00Z" });
    const e2 = feedEntry({ kind: "chore_deleted", at: "2026-11-20T10:00:00Z" });
    hass.ws["chore_nag/feed"] = (m: Record<string, unknown>) => ({ entries: m.before ? [e2] : [e1] });
    const store = new ChoreNagStore(hass);
    await store.connect();
    await store.loadMoreFeed();
    expect(store.feed).toEqual([e1, e2]);
    expect(hass.wsCalls.at(-1)).toMatchObject({ type: "chore_nag/feed", before: "2026-11-28T10:00:00Z" });
  });
});
