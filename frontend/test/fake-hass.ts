import type { Chore, FeedEntry, HomeAssistant, State } from "../src/types";

type WsHandler = unknown | ((msg: Record<string, unknown>) => unknown);
type ServiceHandler = (data: Record<string, unknown>) => unknown;

export interface FakeHass extends HomeAssistant {
  wsCalls: Record<string, unknown>[];
  serviceCalls: { domain: string; service: string; data: Record<string, unknown> }[];
  fetchCalls: { path: string; init?: RequestInit }[];
  ws: Record<string, WsHandler>;
  services: Record<string, ServiceHandler>;
  fetchResponse: () => Response | Promise<Response>;
  subscriptions: { msg: Record<string, unknown>; cb: (m: unknown) => void; active: boolean }[];
  /** Push a message to every active subscription. */
  push(msg?: unknown): void;
  /** Fire a connection event (e.g. "ready" after reconnect). */
  emit(event: string): void;
}

export function makeFakeHass(state?: State): FakeHass {
  const listeners: Record<string, Set<(...a: unknown[]) => void>> = {};
  const hass: FakeHass = {
    wsCalls: [],
    serviceCalls: [],
    fetchCalls: [],
    subscriptions: [],
    ws: {
      "chore_nag/state": () => structuredClone(state ?? makeState()),
      "chore_nag/feed": { entries: [] },
      "chore_nag/skips": { entries: [] },
      "auth/sign_path": (m: Record<string, unknown>) => ({ path: `${m.path}?authSig=x` }),
    },
    services: {},
    fetchResponse: () =>
      new Response(JSON.stringify({ photo_id: "2026-11/abc.jpg" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    async callWS<T>(msg: Record<string, unknown>): Promise<T> {
      hass.wsCalls.push(msg);
      const type = msg.type as string;
      if (!(type in hass.ws)) throw new Error(`Unknown command ${type}`);
      const h = hass.ws[type];
      const r = typeof h === "function" ? (h as (m: Record<string, unknown>) => unknown)(msg) : h;
      return (await r) as T;
    },
    async callService(domain: string, service: string, data: Record<string, unknown> = {}) {
      hass.serviceCalls.push({ domain, service, data });
      const h = hass.services[service];
      if (h) return await h(data);
      return undefined;
    },
    async fetchWithAuth(path: string, init?: RequestInit) {
      hass.fetchCalls.push({ path, init });
      return hass.fetchResponse();
    },
    connection: {
      async subscribeMessage<T>(cb: (msg: T) => void, msg: Record<string, unknown>) {
        const sub = { msg, cb: cb as (m: unknown) => void, active: true };
        hass.subscriptions.push(sub);
        return () => {
          sub.active = false;
        };
      },
      addEventListener(event: string, cb: (...a: unknown[]) => void) {
        (listeners[event] ??= new Set()).add(cb);
      },
      removeEventListener(event: string, cb: (...a: unknown[]) => void) {
        listeners[event]?.delete(cb);
      },
    },
    user: { id: "user-ann", name: "Ann" },
    push(msg: unknown = { event: "changed" }) {
      for (const s of hass.subscriptions) if (s.active) s.cb(msg);
    },
    emit(event: string) {
      for (const cb of listeners[event] ?? []) cb(hass.connection, undefined);
    },
  };
  return hass;
}

export function makeChore(over: Partial<Chore> & { id: string; name: string }): Chore {
  return {
    area: null,
    points: 30,
    schedule: { type: "recurring", interval_days: 7 },
    nag_window: null,
    status: "due",
    due_at: "2026-11-28T08:00:00Z",
    last_completed_at: null,
    impossible: null,
    last_recipient: null,
    early_fraction: 1,
    leeway_hours: 24,
    points_per_minute: 0, // untimed unless a test says otherwise
    timed: false,
    timer_id: null,
    pending_nags: [],
    ...over,
  };
}

export function makeState(over: Partial<State> = {}): State {
  return {
    me: "person.ann",
    participants: [
      { id: "person.ann", name: "Ann", user_id: "user-ann", home: true, availability: "available" },
      { id: "person.bob", name: "Bob", user_id: "user-bob", home: false, availability: "busy" },
    ],
    chores: [
      makeChore({ id: "bathroom", name: "Bathroom", area: "Upstairs", points: 30 }),
      makeChore({ id: "dishes", name: "Dishes", area: "Kitchen", points: 10 }),
      makeChore({
        id: "washing",
        name: "Load washing machine",
        points: 5,
        status: "not_due",
        due_at: "2026-12-01T08:00:00Z",
        last_completed_at: "2026-11-25T08:00:00Z",
        early_fraction: 0.5,
      }),
      makeChore({
        id: "hang",
        name: "Hang clothes",
        points: 5,
        status: "not_due",
        due_at: null,
        schedule: { type: "triggered", delay_hours: 2, parent_id: "washing" },
      }),
    ],
    scores: { month: "2026-11", points: { "person.ann": 36, "person.bob": 40 }, initiative: { "person.ann": 2 } },
    hall_of_fame: [],
    timers: [],
    settings: { skips_in_feed: false, photo_bonus: 0.2, nag_chance: 0.75, timer_points_per_minute: 0.5, return_options: ["1d", "3d", "1w", "after_parent"] },
    ...over,
  };
}

export function feedEntry(over: Partial<FeedEntry> & { kind: FeedEntry["kind"] }): FeedEntry {
  return {
    at: "2026-11-28T10:00:00Z",
    actor: "person.ann",
    chore_id: "bathroom",
    chore_name: "Bathroom",
    data: {},
    ...over,
  };
}
