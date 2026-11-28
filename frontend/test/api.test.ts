import { describe, expect, it } from "vitest";
import * as api from "../src/api";
import { feedEntry, makeFakeHass, makeState } from "./fake-hass";

describe("websocket commands", () => {
  it("getState sends chore_nag/state", async () => {
    const hass = makeFakeHass(makeState());
    const s = await api.getState(hass);
    expect(hass.wsCalls).toEqual([{ type: "chore_nag/state" }]);
    expect(s.me).toBe("person.ann");
  });

  it("getFeed sends limit/before and unwraps entries", async () => {
    const hass = makeFakeHass();
    const e = feedEntry({ kind: "chore_created" });
    hass.ws["chore_nag/feed"] = { entries: [e] };
    expect(await api.getFeed(hass)).toEqual([e]);
    await api.getFeed(hass, { limit: 20, before: "2026-11-01T00:00:00Z" });
    expect(hass.wsCalls).toEqual([
      { type: "chore_nag/feed" },
      { type: "chore_nag/feed", limit: 20, before: "2026-11-01T00:00:00Z" },
    ]);
  });

  it("getSkips sends chore_nag/skips", async () => {
    const hass = makeFakeHass();
    const e = feedEntry({ kind: "skip" });
    hass.ws["chore_nag/skips"] = { entries: [e] };
    expect(await api.getSkips(hass, { limit: 5 })).toEqual([e]);
    expect(hass.wsCalls).toEqual([{ type: "chore_nag/skips", limit: 5 }]);
  });

  it("subscribe uses subscribeMessage with chore_nag/subscribe", async () => {
    const hass = makeFakeHass();
    let n = 0;
    const unsub = await api.subscribe(hass, () => n++);
    expect(hass.subscriptions[0].msg).toEqual({ type: "chore_nag/subscribe" });
    hass.push({ event: "changed" });
    expect(n).toBe(1);
    await unsub();
    hass.push({ event: "changed" });
    expect(n).toBe(1);
  });

  it("signedPhotoUrl signs the photo path", async () => {
    const hass = makeFakeHass();
    const url = await api.signedPhotoUrl(hass, "2026-11/abc.jpg");
    expect(hass.wsCalls).toEqual([{ type: "auth/sign_path", path: "/api/chore_nag/photo/2026-11/abc.jpg" }]);
    expect(url).toBe("/api/chore_nag/photo/2026-11/abc.jpg?authSig=x");
  });
});

describe("services", () => {
  const svc = (hass: ReturnType<typeof makeFakeHass>) =>
    hass.serviceCalls.map((c) => [c.domain, c.service, c.data]);

  it("createChore", async () => {
    const hass = makeFakeHass();
    await api.createChore(hass, { name: "Bins", points: 5, schedule_type: "recurring", interval_days: 7 });
    expect(svc(hass)).toEqual([
      ["chore_nag", "create_chore", { name: "Bins", points: 5, schedule_type: "recurring", interval_days: 7 }],
    ]);
  });

  it("updateChore merges chore_id", async () => {
    const hass = makeFakeHass();
    await api.updateChore(hass, "bins", { points: 10, nag_window: null });
    expect(svc(hass)).toEqual([["chore_nag", "update_chore", { chore_id: "bins", points: 10, nag_window: null }]]);
  });

  it("deleteChore", async () => {
    const hass = makeFakeHass();
    await api.deleteChore(hass, "bins");
    expect(svc(hass)).toEqual([["chore_nag", "delete_chore", { chore_id: "bins" }]]);
  });

  it("complete with and without photo", async () => {
    const hass = makeFakeHass();
    await api.complete(hass, "bins");
    await api.complete(hass, "bins", "2026-11/abc.jpg");
    expect(svc(hass)).toEqual([
      ["chore_nag", "complete", { chore_id: "bins" }],
      ["chore_nag", "complete", { chore_id: "bins", photo_id: "2026-11/abc.jpg" }],
    ]);
  });

  it("markImpossible with and without reason", async () => {
    const hass = makeFakeHass();
    await api.markImpossible(hass, "bins", "3d", "no clean sheets");
    await api.markImpossible(hass, "bins", "after_parent");
    expect(svc(hass)).toEqual([
      ["chore_nag", "mark_impossible", { chore_id: "bins", return_after: "3d", reason: "no clean sheets" }],
      ["chore_nag", "mark_impossible", { chore_id: "bins", return_after: "after_parent" }],
    ]);
  });

  it("snooze", async () => {
    const hass = makeFakeHass();
    await api.snooze(hass);
    expect(svc(hass)).toEqual([["chore_nag", "snooze", {}]]);
  });

  it("propagates service errors", async () => {
    const hass = makeFakeHass();
    hass.services.complete = () => {
      throw new Error("Chore not found");
    };
    await expect(api.complete(hass, "gone")).rejects.toThrow("Chore not found");
  });
});

describe("uploadPhoto", () => {
  it("posts multipart field 'file' and returns photo_id", async () => {
    const hass = makeFakeHass();
    const file = new File([new Uint8Array([1, 2, 3])], "p.jpg", { type: "image/jpeg" });
    const id = await api.uploadPhoto(hass, file);
    expect(id).toBe("2026-11/abc.jpg");
    expect(hass.fetchCalls).toHaveLength(1);
    const { path, init } = hass.fetchCalls[0];
    expect(path).toBe("/api/chore_nag/photo");
    expect(init?.method).toBe("POST");
    expect(init?.body).toBeInstanceOf(FormData);
    expect((init?.body as FormData).get("file")).toBeInstanceOf(File);
  });

  it("rejects on HTTP error", async () => {
    const hass = makeFakeHass();
    hass.fetchResponse = () => new Response("too big", { status: 413 });
    const file = new File(["x"], "p.jpg", { type: "image/jpeg" });
    await expect(api.uploadPhoto(hass, file)).rejects.toThrow(/too large/i);
  });
});
