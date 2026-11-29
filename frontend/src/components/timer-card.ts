import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import * as api from "../api";
import { formatPoints, minutesLabel } from "../format";
import { define, haButton } from "../ha";
import type { ChoreNagStore } from "../store";
import { sharedStyles } from "../styles";
import { choreById, choreRate } from "../chores";
import type { State, Timer } from "../types";

const minutesBetween = (from: string, to: Date) => Math.max(0, (to.getTime() - new Date(from).getTime()) / 60_000);

export function elapsedMinutes(t: Timer, now: Date): number {
  return minutesBetween(t.started_at, t.ended_at ? new Date(t.ended_at) : now);
}

export const isMember = (t: Timer, pid: string | null | undefined) => !!pid && t.members.some((m) => m.participant === pid);

/**
 * Points `pid` gets if the timer ends at `end`: their own minutes × rate, plus an equal share of
 * the chore's bonus (only the bonus is scaled for early completion; photo bonus not included). Mirrors the backend.
 */
export function memberPoints(state: State, t: Timer, pid: string, end: Date): number {
  const m = t.members.find((x) => x.participant === pid);
  if (!m) return 0;
  const chore = choreById(state, t.chore_id);
  const rate = chore ? choreRate(state, chore) : (state.settings.timer_points_per_minute ?? 0);
  const share = chore ? chore.points / t.members.length : 0;
  const fraction = chore && chore.status === "not_due" ? chore.early_fraction : 1;
  return Math.round((minutesBetween(m.joined_at, end) * rate + share * fraction) * 100) / 100;
}

export function myRunningTimer(state: State | null): Timer | undefined {
  return state?.timers?.find((t) => t.ended_at === null && isMember(t, state.me));
}

/** Past timed-chore names for the start field's suggestions, most recent first. */
export function timerNameSuggestions(store: ChoreNagStore): string[] {
  const names = [
    ...[...(store.state?.timers ?? [])].reverse().map((t) => t.name),
    ...store.feed.filter((e) => e.kind === "timed_chore" && e.chore_name).map((e) => e.chore_name as string),
  ];
  return [...new Set(names)].slice(0, 20);
}

const hhmm = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

/**
 * Start an ad-hoc timed chore (name required), see/stop/leave the running one, or join someone else's.
 * Stop dispatches `open-timer` ({ id }) so the host can show the end-time screen.
 */
export class ChoreNagTimerCard extends LitElement {
  static properties = {
    store: { attribute: false },
    now: { attribute: false },
    readOnly: { type: Boolean },
    bare: { type: Boolean }, // inside another card: no ha-card wrapper
    _name: { state: true },
    _busy: { state: true },
    _confirmCancel: { state: true },
  };

  static styles = [
    sharedStyles,
    css`
      .start {
        display: flex;
        gap: 8px;
        align-items: center;
        padding: 0 16px 12px;
      }
      .start input {
        flex: 1;
        min-width: 0;
      }
      .section-title {
        padding: 8px 16px 4px;
        font-size: var(--ha-font-size-s, 12px);
        font-weight: var(--ha-font-weight-medium, 500);
        color: var(--secondary-text-color);
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 4px;
      }
    `,
  ];

  declare store: ChoreNagStore;
  declare now: Date;
  declare readOnly: boolean;
  declare bare: boolean;
  declare _name: string;
  declare _busy: boolean;
  declare _confirmCancel: boolean;

  constructor() {
    super();
    this.now = new Date();
    this.readOnly = false;
    this.bare = false;
    this._name = "";
    this._busy = false;
    this._confirmCancel = false;
  }

  private async start() {
    const name = this._name.trim();
    if (!name || this._busy) return;
    this._busy = true;
    const ok = await this.store.run(() => api.startTimer(this.store.hass, name));
    this._busy = false;
    if (ok) this._name = "";
  }

  private async join(t: Timer) {
    this._busy = true;
    await this.store.run(() => api.joinTimer(this.store.hass, t.id));
    this._busy = false;
  }

  private async cancel(t: Timer) {
    this._confirmCancel = false;
    this._busy = true;
    await this.store.run(() => api.cancelTimer(this.store.hass, t.id));
    this._busy = false;
  }

  private openTimer(id: string) {
    this.dispatchEvent(new CustomEvent("open-timer", { detail: { id }, bubbles: true, composed: true }));
  }

  private renderMine(state: State, t: Timer, names: Record<string, string>): TemplateResult {
    const mins = elapsedMinutes(t, this.now);
    const others = t.members.filter((m) => m.participant !== state.me).map((m) => names[m.participant] ?? m.participant);
    const leaves = t.members.length > 1;
    return html`<div class="row" data-timer-id=${t.id} data-mine>
      <div class="row-main">
        <div class="line1">${t.name}</div>
        <div class="line2">
          started ${hhmm(t.started_at)} · ${minutesLabel(mins)}${others.length ? ` · with ${others.join(" & ")}` : ""} ·
          +${formatPoints(memberPoints(state, t, state.me!, this.now))} pts so far
        </div>
      </div>
      <div class="actions">
        ${this._confirmCancel
          ? html`${haButton(leaves ? "Leave" : "Discard", () => this.cancel(t), { action: "timer-cancel-confirm", destructive: true, disabled: this._busy })}
            ${haButton("Keep", () => (this._confirmCancel = false), { action: "timer-cancel-keep" })}`
          : html`${haButton(leaves ? "Leave" : "Cancel", () => (this._confirmCancel = true), { action: "timer-cancel", disabled: this._busy })}
            ${haButton("Stop", () => this.openTimer(t.id), { action: "timer-stop", id: t.id, primary: true, disabled: this._busy })}`}
      </div>
    </div>`;
  }

  private renderStart(): TemplateResult {
    const suggestions = timerNameSuggestions(this.store);
    return html`<div class="start">
      <input
        type="text"
        name="timer_name"
        maxlength="80"
        placeholder="What are you doing?"
        aria-label="Timed chore name"
        list="timer-names"
        .value=${this._name}
        @input=${(e: Event) => (this._name = (e.target as HTMLInputElement).value)}
        @keydown=${(e: KeyboardEvent) => {
          if (e.key === "Enter") void this.start();
        }}
      />
      <datalist id="timer-names">${suggestions.map((n) => html`<option value=${n}></option>`)}</datalist>
      ${haButton("Start", () => this.start(), {
        action: "timer-start",
        primary: true,
        disabled: this._busy || !this._name.trim(),
      })}
    </div>`;
  }

  render() {
    const state = this.store?.state;
    if (!state) return nothing;
    const names = Object.fromEntries(state.participants.map((p) => [p.id, p.name]));
    const mine = myRunningTimer(state);
    const others = (state.timers ?? []).filter((t) => t.ended_at === null && !isMember(t, state.me));
    if (this.readOnly && others.length === 0) return nothing;
    const canJoin = !this.readOnly && !!state.me && !mine;

    const body = html`
      ${this.bare
        ? html`<div class="section-title">Timed chore</div>`
        : html`<h2 class="card-header">Timed chore</h2>`}
      ${this.readOnly ? nothing : mine ? this.renderMine(state, mine, names) : this.renderStart()}
      ${others.map(
        (t) => html`<div class="row" data-timer-id=${t.id}>
          <div class="row-main">
            <div class="line1">${t.members.map((m) => names[m.participant] ?? m.participant).join(" & ")}: ${t.name}</div>
            <div class="line2">started ${hhmm(t.started_at)} · ${minutesLabel(elapsedMinutes(t, this.now))}</div>
          </div>
          ${canJoin
            ? haButton("Join", () => this.join(t), {
                action: "timer-join",
                id: t.id,
                label: `Join: ${t.name}`,
                disabled: this._busy,
              })
            : nothing}
        </div>`,
      )}
    `;
    return this.bare ? body : html`<ha-card>${body}</ha-card>`;
  }
}

define("chore-nag-timer-card", ChoreNagTimerCard);

declare global {
  interface HTMLElementTagNameMap {
    "chore-nag-timer-card": ChoreNagTimerCard;
  }
}
