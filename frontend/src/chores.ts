// Pure selectors over State used by several views.
import { formatPoints, relativeTime } from "./format";
import type { Chore, PendingNag, ReturnAfter, State, Timer } from "./types";

const ts = (iso: string | null) => (iso ? new Date(iso).getTime() : Number.POSITIVE_INFINITY);

export function choreById(state: State | null, id: string | null | undefined): Chore | undefined {
  if (!state || !id) return undefined;
  return state.chores.find((c) => c.id === id);
}

/** Due chores, most overdue first. */
export function dueChores(state: State | null): Chore[] {
  return (state?.chores ?? []).filter((c) => c.status === "due").sort((a, b) => ts(a.due_at) - ts(b.due_at));
}

/** Not-due chores by due date; chores without a due date (waiting for a trigger) last. */
export function comingUp(state: State | null): Chore[] {
  return (state?.chores ?? [])
    .filter((c) => c.status === "not_due")
    .sort((a, b) => ts(a.due_at) - ts(b.due_at) || a.name.localeCompare(b.name));
}

export function pausedChores(state: State | null): Chore[] {
  return (state?.chores ?? []).filter((c) => c.status === "impossible").sort((a, b) => a.name.localeCompare(b.name));
}

export function parentName(state: State | null, chore: Chore): string | undefined {
  if (chore.schedule.type !== "triggered" || !chore.schedule.parent_id) return undefined;
  return choreById(state, chore.schedule.parent_id)?.name;
}

/** Bonus a completion would earn right now (without photo bonus or time points). */
export function currentPoints(chore: Chore): number {
  return chore.points * (chore.status === "not_due" ? chore.early_fraction : 1);
}

/** Points per minute of a timed chore (0 = not timed). */
export function choreRate(state: State | null, chore: Chore): number {
  return chore.points_per_minute ?? state?.settings.timer_points_per_minute ?? 0;
}

/** "30 pts" or, timed, "0.5 pts/min + 30" (bonus scaled for early completion when `now`). */
export function pointsLabel(state: State | null, chore: Chore, current = false): string {
  const bonus = current ? currentPoints(chore) : chore.points;
  if (!chore.timed) return `${formatPoints(bonus)} pts`;
  const rate = `${formatPoints(choreRate(state, chore))} pts/min`;
  return bonus > 0 ? `${rate} + ${formatPoints(bonus)}` : rate;
}

/** The running timer of a chore, if someone is working on it. */
export function choreTimer(state: State | null, chore: Chore): Timer | undefined {
  if (!chore.timer_id) return undefined;
  return state?.timers?.find((t) => t.id === chore.timer_id);
}

export function myPendingNag(state: State | null, chore: Chore): PendingNag | undefined {
  return state?.me ? chore.pending_nags?.find((n) => n.participant === state.me) : undefined;
}

/** "21:30" today, "Tue 09:00" another day. */
export function untilLabel(iso: string, now: Date = new Date()): string {
  const d = new Date(iso);
  const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return d.toDateString() === now.toDateString() ? time : `${d.toLocaleDateString([], { weekday: "short" })} ${time}`;
}

/** "Ann & Bob on it" / "you have until 21:30" / null. */
export function progressLabel(state: State | null, chore: Chore, now: Date = new Date()): string | null {
  const t = choreTimer(state, chore);
  if (t) {
    const names = t.members.map((m) => (m.participant === state?.me ? "you" : nameIn(state, m.participant)));
    return `${names.join(" & ")} on it`;
  }
  const mine = myPendingNag(state, chore);
  return mine ? `you have until ${untilLabel(mine.deadline, now)}` : null;
}

function nameIn(state: State | null, pid: string): string {
  return state?.participants.find((p) => p.id === pid)?.name ?? pid;
}

export function photoBonusLabel(state: State | null): string {
  const pct = Math.round((state?.settings.photo_bonus ?? 0) * 100);
  return `+${pct}%`;
}

/** Return options the impossible dialog offers. Never "never". */
export function returnOptions(state: State | null, chore: Chore): ReturnAfter[] {
  const allowed: ReturnAfter[] = state?.settings.return_options?.length
    ? state.settings.return_options
    : ["1d", "3d", "1w", "after_parent"];
  const base: ReturnAfter[] = ["1d", "3d", "1w"];
  const opts = base.filter((o) => allowed.includes(o));
  if (chore.schedule.type === "triggered" && chore.schedule.parent_id && allowed.includes("after_parent")) {
    opts.push("after_parent");
  }
  return opts;
}

export function scheduleLabel(state: State | null, chore: Chore): string {
  const s = chore.schedule;
  if (s.type === "recurring") return `Every ~${formatPoints(s.interval_days)} ${s.interval_days === 1 ? "day" : "days"}`;
  if (s.type === "manual") return "No schedule";
  const hrs = `~${formatPoints(s.delay_hours)} ${s.delay_hours === 1 ? "hour" : "hours"}`;
  const parent = s.parent_id ? choreById(state, s.parent_id)?.name : undefined;
  return parent ? `${hrs} after ${parent}` : `${hrs} after an automation triggers it`;
}

/** Secondary line for a due chore. */
export function dueLabel(chore: Chore, now: Date): string {
  return chore.due_at ? `due ${relativeTime(chore.due_at, now)}` : "due";
}

/** Secondary line for a not-due chore. */
export function upcomingLabel(state: State | null, chore: Chore, now: Date): string {
  if (chore.due_at) return `due ${relativeTime(chore.due_at, now)}`;
  if (chore.schedule.type === "triggered") {
    const parent = parentName(state, chore);
    return parent ? `after next ${parent}` : "when an automation triggers it";
  }
  if (chore.schedule.type === "manual") return "any time";
  return "not scheduled";
}

/** "back in 3 days" / "after next Load washing machine". */
export function pausedLabel(state: State | null, chore: Chore, now: Date): string {
  const imp = chore.impossible;
  if (!imp) return "paused";
  if (imp.after_parent) {
    const parent = parentName(state, chore);
    return parent ? `after next ${parent}` : "after its parent chore";
  }
  if (imp.resume_at) return `back ${relativeTime(imp.resume_at, now)}`;
  return "paused";
}

export function subline(...parts: (string | null | undefined | false)[]): string {
  return parts.filter(Boolean).join(" · ");
}
