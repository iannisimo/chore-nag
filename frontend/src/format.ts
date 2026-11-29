// Pure formatting helpers. No DOM, no hass.
import type { FeedEntry, ReturnAfter, State } from "./types";

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
];

export function relativeTime(iso: string, now: Date): string {
  const diff = (new Date(iso).getTime() - now.getTime()) / 1000;
  const abs = Math.abs(diff);
  if (abs < 45) return "just now";
  for (const [unit, secs] of UNITS) {
    // Switch to a unit once we are close to one full unit (e.g. 23.5 h -> "1 day").
    if (abs >= secs * 0.95 || unit === "minute") {
      const v = Math.round(diff / secs);
      return rtf.format(v === 0 ? Math.sign(diff) : v, unit);
    }
  }
  return "just now";
}

function round2(n: number): number {
  const r = Math.round(n * 100) / 100;
  return r === 0 ? 0 : r; // normalise -0
}

export function formatPoints(n: number): string {
  return String(round2(n));
}

export function formatInitiative(n: number): string {
  const r = round2(n);
  if (r > 0) return `+${r}`;
  if (r < 0) return `−${Math.abs(r)}`;
  return "0";
}

export type Ranked = { id: string; name: string; value: number };

export function leaderboard(state: State, key: "points" | "initiative"): Ranked[] {
  const values = state.scores[key] ?? {};
  return state.participants
    .map((p) => ({ id: p.id, name: p.name, value: values[p.id] ?? 0 }))
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
}

const monthFmt = new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" });

export function monthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  if (!y || !m) return month;
  return monthFmt.format(new Date(Date.UTC(y, m - 1, 1)));
}

export function returnLabel(opt: ReturnAfter, parentName?: string): string {
  switch (opt) {
    case "1d":
      return "1 day";
    case "3d":
      return "3 days";
    case "1w":
      return "1 week";
    case "after_parent":
      return `After next ${parentName ?? "parent chore"}`;
  }
}

export const TITLE_LABELS: Record<string, string> = {
  hardest_worker: "Hardest Worker",
  most_independent: "Most Independent",
};

function nameOf(id: string | null | undefined, names: Record<string, string>): string {
  if (!id) return "Someone";
  return names[id] ?? id;
}

export function joinNames(ids: string[], names: Record<string, string>): string {
  return ids.map((id) => nameOf(id, names)).join(" & ");
}

/** "42 min", "1 h 5 min". */
export function minutesLabel(minutes: number): string {
  const m = Math.round(minutes);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return m % 60 ? `${h} h ${m % 60} min` : `${h} h`;
}

/** "12 h", "1 day", "2 weeks". */
export function durationLabel(hours: number): string {
  const plural = (n: number, unit: string) => `${formatPoints(n)} ${unit}${n === 1 ? "" : "s"}`;
  if (hours >= 168 && hours % 168 === 0) return plural(hours / 168, "week");
  if (hours >= 24 && hours % 24 === 0) return plural(hours / 24, "day");
  if (hours >= 48) return plural(Math.round((hours / 24) * 10) / 10, "day");
  return `${formatPoints(Math.round(hours * 10) / 10)} h`;
}

/** Average time between nags for a leeway: leeway / -ln(1 - chance). */
export function meanNagGapHours(leewayHours: number, chance: number): number {
  return leewayHours / -Math.log(1 - chance);
}

function changeValue(v: unknown): string | null {
  if (v === null || v === undefined || v === "") return "none";
  if (typeof v === "number") return formatPoints(v);
  if (typeof v === "string" || typeof v === "boolean") return String(v);
  return null; // structured value (schedule, nag window): name the field only
}

function describeChanges(changes: unknown): string {
  if (!changes || typeof changes !== "object") return "";
  const parts: string[] = [];
  for (const [field, pair] of Object.entries(changes as Record<string, unknown>)) {
    const label = field.replace(/_/g, " ");
    if (field === "leeway" && Array.isArray(pair) && pair.every((x) => typeof x === "number")) {
      parts.push(`leeway ${durationLabel(pair[0] as number)} → ${durationLabel(pair[1] as number)}`);
    } else if (Array.isArray(pair) && pair.length === 2) {
      const a = changeValue(pair[0]);
      const b = changeValue(pair[1]);
      parts.push(a !== null && b !== null ? `${label} ${a} → ${b}` : label);
    } else {
      parts.push(label);
    }
  }
  return parts.join(", ");
}

/** The actor, or everyone on a shared timer ("Ann & Bob"). */
function doers(e: FeedEntry, names: Record<string, string>): string {
  const members = e.data?.members;
  if (members && typeof members === "object" && Object.keys(members).length > 1) {
    return joinNames(Object.keys(members), names);
  }
  return nameOf(e.actor, names);
}

export function feedLine(e: FeedEntry, names: Record<string, string>): string {
  const who = nameOf(e.actor, names);
  const what = e.chore_name ?? "a chore";
  const d = e.data ?? {};
  switch (e.kind) {
    case "chore_completed": {
      const pts = typeof d.points === "number" ? ` (+${formatPoints(d.points)} pts)` : "";
      const mins = typeof d.minutes === "number" ? ` in ${minutesLabel(d.minutes)}` : "";
      return `${doers(e, names)} completed ${what}${mins}${pts}`;
    }
    case "chore_impossible": {
      const reason = typeof d.reason === "string" && d.reason ? `: ${d.reason}` : "";
      return `${who} marked ${what} as impossible${reason}`;
    }
    case "chore_updated": {
      const c = describeChanges(d.changes);
      return c ? `${who} changed ${what}: ${c}` : `${who} changed ${what}`;
    }
    case "chore_created":
      return `${who} created ${what}`;
    case "chore_deleted":
      return `${who} deleted ${what}`;
    case "skip":
      return `${who} skipped ${what}`;
    case "timed_chore": {
      const mins = typeof d.minutes === "number" ? ` for ${minutesLabel(d.minutes)}` : "";
      const pts = typeof d.points === "number" ? ` (+${formatPoints(d.points)} pts)` : "";
      return `${doers(e, names)} did ${what}${mins}${pts}`;
    }
    case "title_awarded": {
      const winners = Array.isArray(d.winners) ? (d.winners as string[]) : [];
      const title = TITLE_LABELS[String(d.title)] ?? String(d.title);
      const month = typeof d.month === "string" ? ` of ${monthLabel(d.month)}` : "";
      const verb = winners.length > 1 ? "are" : "is";
      return `${joinNames(winners, names) || "Nobody"} ${verb} ${title}${month}`;
    }
    default:
      return `${who}: ${String((e as FeedEntry).kind)}`;
  }
}

export function namesOf(state: State | null): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of state?.participants ?? []) out[p.id] = p.name;
  return out;
}
