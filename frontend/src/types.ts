// Contract types, verbatim from docs/plans/2026-11-28-chore-nag-api-contract.md.

export type Participant = { id: string; name: string; user_id: string | null; home: boolean; availability: string };

export type Schedule =
  | { type: "recurring"; interval_days: number }
  | { type: "triggered"; delay_hours: number; parent_id: string | null }
  | { type: "manual" };

export type NagWindow = { weekdays: number[]; start: string; end: string }; // 0=Mon, "HH:MM" local

export type Chore = {
  id: string; name: string; area: string | null;
  points: number; // bonus: on top of time points for timed chores, split between everyone on it
  schedule: Schedule; nag_window: NagWindow | null;
  status: "not_due" | "due" | "impossible";
  due_at: string | null; last_completed_at: string | null;
  impossible: { by: string; at: string; reason: string | null; resume_at: string | null; after_parent: boolean } | null;
  last_recipient: string | null;
  early_fraction: number; // fraction of points a completion would earn right now
  leeway_hours: number; // how long after due it's still fine; sets the nag rate
  points_per_minute: number | null; // null = settings.timer_points_per_minute, 0 = not timed
  timed: boolean; // started and stopped (time points) rather than just marked done
  timer_id: string | null; // running timer: someone is working on it
  pending_nags: PendingNag[]; // unanswered nags, soonest deadline first
};

/** Not started (or done, if untimed) by `deadline` = a skip. */
export type PendingNag = { participant: string; sent_at: string; deadline: string };

export type TimerMember = { participant: string; joined_at: string; points: number };

/**
 * A timed chore: a configured one (chore_id) or ad-hoc. Others can join a running one; stopping
 * ends it for everyone. Stopped ones stay (end time editable) until the month rolls over.
 */
export type Timer = {
  id: string; participant: string; // who started it
  chore_id: string | null; name: string;
  started_at: string; ended_at: string | null;
  points: number; // total for everyone
  members: TimerMember[]; // by join time
};

export type Scores = { month: string; points: Record<string, number>; initiative: Record<string, number> };
export type HallOfFameEntry = { month: string; title: "hardest_worker" | "most_independent"; winners: string[]; score: number };

export type FeedEntry = {
  at: string;
  kind: "chore_created" | "chore_updated" | "chore_deleted" | "chore_completed" | "chore_impossible" | "title_awarded" | "skip" | "timed_chore";
  actor: string | null; chore_id: string | null; chore_name: string | null;
  data: Record<string, unknown>; // chore_completed.data.photo_id may be set
};

export type ReturnAfter = "1d" | "3d" | "1w" | "after_parent";

export type State = {
  me: string | null; // participant id of the connected HA user, null if not a participant
  participants: Participant[];
  chores: Chore[];
  scores: Scores;
  hall_of_fame: HallOfFameEntry[];
  timers: Timer[];
  settings: {
    skips_in_feed: boolean;
    photo_bonus: number;
    nag_chance: number; // chance of at least one nag within a chore's leeway (0..1)
    timer_points_per_minute: number;
    return_options: ReturnAfter[];
    debug?: boolean;
  };
};

// Service payloads (contract "Mutations").
export type ChoreData = {
  name?: string;
  points?: number;
  area?: string | null;
  schedule_type?: "recurring" | "triggered" | "manual";
  interval_days?: number;
  delay_hours?: number;
  parent_id?: string | null;
  nag_window?: NagWindow | null;
  leeway_hours?: number;
  points_per_minute?: number | null;
};

// The subset of Home Assistant's frontend `hass` object we rely on.
export interface HassConnection {
  subscribeMessage<T>(
    callback: (msg: T) => void,
    msg: Record<string, unknown>,
    options?: { resubscribe?: boolean },
  ): Promise<() => void | Promise<void>>;
  addEventListener(event: string, cb: (...args: unknown[]) => void): void;
  removeEventListener(event: string, cb: (...args: unknown[]) => void): void;
}

export interface HomeAssistant {
  callWS<T>(msg: Record<string, unknown>): Promise<T>;
  callService(domain: string, service: string, data?: Record<string, unknown>): Promise<unknown>;
  fetchWithAuth(path: string, init?: RequestInit): Promise<Response>;
  connection: HassConnection;
  user?: { id: string; name: string };
  language?: string;
}

// --- debug mode (temporary) ---
export type DebugInfo = {
  now: string;
  next_wakeup: string;
  participants: { id: string; name: string; eligible: boolean; reasons: string[]; last_nagged_at: string | null }[];
  chores: {
    id: string;
    name: string;
    status: Chore["status"];
    due_at: string | null;
    next_nag_at: string | null;
    last_recipient: string | null;
    pending: { participant: string; deadline: string; remind_at: string | null }[];
  }[];
  undoable: string[];
};
