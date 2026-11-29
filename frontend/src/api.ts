// Typed calls over the chore-nag contract. This is the only module that talks to the backend.
import type { ChoreData, DebugInfo, FeedEntry, HomeAssistant, ReturnAfter, State } from "./types";

const DOMAIN = "chore_nag";
const PHOTO_URL = "/api/chore_nag/photo";

export type PageOpts = { limit?: number; before?: string };

function page(type: string, opts: PageOpts = {}): Record<string, unknown> {
  const msg: Record<string, unknown> = { type };
  if (opts.limit !== undefined) msg.limit = opts.limit;
  if (opts.before !== undefined) msg.before = opts.before;
  return msg;
}

export function getState(hass: HomeAssistant): Promise<State> {
  return hass.callWS<State>({ type: "chore_nag/state" });
}

export async function getFeed(hass: HomeAssistant, opts?: PageOpts): Promise<FeedEntry[]> {
  const r = await hass.callWS<{ entries: FeedEntry[] }>(page("chore_nag/feed", opts));
  return r.entries;
}

export async function getSkips(hass: HomeAssistant, opts?: PageOpts): Promise<FeedEntry[]> {
  const r = await hass.callWS<{ entries: FeedEntry[] }>(page("chore_nag/skips", opts));
  return r.entries;
}

export async function subscribe(hass: HomeAssistant, onChange: () => void): Promise<() => void> {
  // resubscribe: false — the store re-subscribes itself on the connection "ready" event,
  // so the websocket library must not also do it (that would double the subscriptions).
  const unsub = await hass.connection.subscribeMessage<{ event: string }>(
    () => onChange(),
    { type: "chore_nag/subscribe" },
    { resubscribe: false },
  );
  return () => {
    try {
      Promise.resolve(unsub()).catch(() => undefined);
    } catch {
      // The old connection may already be gone.
    }
  };
}

function call(hass: HomeAssistant, service: string, data: Record<string, unknown>): Promise<void> {
  // The 5th argument (notifyOnError=false) stops HA's own error toast; we show errors inline.
  const cs = hass.callService as (...args: unknown[]) => Promise<unknown>;
  return cs.call(hass, DOMAIN, service, data, undefined, false).then(() => undefined);
}

export function createChore(hass: HomeAssistant, data: ChoreData): Promise<void> {
  return call(hass, "create_chore", { ...data });
}

export function updateChore(hass: HomeAssistant, id: string, data: ChoreData): Promise<void> {
  return call(hass, "update_chore", { chore_id: id, ...data });
}

export function deleteChore(hass: HomeAssistant, id: string): Promise<void> {
  return call(hass, "delete_chore", { chore_id: id });
}

export function complete(hass: HomeAssistant, choreId: string, photoId?: string): Promise<void> {
  const data: Record<string, unknown> = { chore_id: choreId };
  if (photoId) data.photo_id = photoId;
  return call(hass, "complete", data);
}

export function markImpossible(
  hass: HomeAssistant,
  choreId: string,
  returnAfter: ReturnAfter,
  reason?: string,
): Promise<void> {
  const data: Record<string, unknown> = { chore_id: choreId, return_after: returnAfter };
  if (reason && reason.trim()) data.reason = reason.trim();
  return call(hass, "mark_impossible", data);
}

export function makeDue(hass: HomeAssistant, choreId: string): Promise<void> {
  return call(hass, "make_due", { chore_id: choreId });
}

export function snooze(hass: HomeAssistant): Promise<void> {
  return call(hass, "snooze", {});
}

export function startTimer(hass: HomeAssistant, name: string): Promise<void> {
  return call(hass, "start_timer", { name });
}

/** Start a timed chore, or join whoever is already on it. */
export function startChore(hass: HomeAssistant, choreId: string): Promise<void> {
  return call(hass, "start_chore", { chore_id: choreId });
}

export function joinTimer(hass: HomeAssistant, timerId: string): Promise<void> {
  return call(hass, "join_timer", { timer_id: timerId });
}

/** `endedAt` omitted = now. Stops it for everyone on it. */
export function stopTimer(hass: HomeAssistant, timerId: string, endedAt?: Date, photoId?: string): Promise<void> {
  const data: Record<string, unknown> = { timer_id: timerId };
  if (endedAt) data.ended_at = endedAt.toISOString();
  if (photoId) data.photo_id = photoId;
  return call(hass, "stop_timer", data);
}

export function setTimerEnd(hass: HomeAssistant, timerId: string, endedAt: Date): Promise<void> {
  return call(hass, "set_timer_end", { timer_id: timerId, ended_at: endedAt.toISOString() });
}

export function cancelTimer(hass: HomeAssistant, timerId: string): Promise<void> {
  return call(hass, "cancel_timer", { timer_id: timerId });
}

export async function uploadPhoto(hass: HomeAssistant, file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const res = await hass.fetchWithAuth(PHOTO_URL, { method: "POST", body });
  if (!res.ok) {
    if (res.status === 413) throw new Error("The photo is too large. The limit is 10 MB.");
    if (res.status === 415) throw new Error("This photo format is not supported.");
    throw new Error(`Photo upload failed (${res.status}).`);
  }
  const json = (await res.json()) as { photo_id: string };
  return json.photo_id;
}

export async function signedPhotoUrl(hass: HomeAssistant, photoId: string): Promise<string> {
  const r = await hass.callWS<{ path: string }>({ type: "auth/sign_path", path: `${PHOTO_URL}/${photoId}` });
  return r.path;
}

/** Extract a human-readable message from whatever a WS/service call rejected with. */
export function errorMessage(err: unknown): string {
  if (err && typeof err === "object" && "message" in err && typeof (err as { message: unknown }).message === "string") {
    return (err as { message: string }).message;
  }
  if (typeof err === "string") return err;
  return "Something went wrong.";
}

// --- debug mode (temporary) ---
export function debugInfo(hass: HomeAssistant): Promise<DebugInfo> {
  return hass.callWS<DebugInfo>({ type: "chore_nag/debug_info" });
}

export function debugNagNow(hass: HomeAssistant, choreId: string, participant: string): Promise<void> {
  return call(hass, "debug_nag_now", { chore_id: choreId, participant });
}

export function debugUndoCompletion(hass: HomeAssistant, choreId: string): Promise<void> {
  return call(hass, "debug_undo_completion", { chore_id: choreId });
}

export function debugRollover(hass: HomeAssistant): Promise<void> {
  return call(hass, "debug_rollover", {});
}
