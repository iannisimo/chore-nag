// Debug mode (temporary). Remove this file and the "debug" lines in panel.ts, api.ts and types.ts.
import { LitElement, css, html, nothing } from "lit";
import * as api from "../api";
import { relativeTime } from "../format";
import { define, haAlert, haButton } from "../ha";
import type { ChoreNagStore } from "../store";
import { sharedStyles } from "../styles";
import type { DebugInfo } from "../types";

export class ChoreNagDebugView extends LitElement {
  static properties = {
    store: { attribute: false },
    now: { attribute: false },
    _info: { state: true },
    _target: { state: true },
    _confirmRollover: { state: true },
    _busy: { state: true },
  };
  static styles = [
    sharedStyles,
    css`
      .toolbar {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 8px 16px;
      }
      .toolbar select {
        width: auto;
        min-width: 160px;
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 4px;
      }
      .pad {
        padding: 0 16px 16px;
      }
    `,
  ];

  declare store: ChoreNagStore;
  declare now: Date;
  declare _info: DebugInfo | null;
  declare _target: string | null;
  declare _confirmRollover: boolean;
  declare _busy: boolean;

  private _onChange = () => void this.load();

  constructor() {
    super();
    this.now = new Date();
    this._info = null;
    this._target = null;
    this._confirmRollover = false;
    this._busy = false;
  }

  connectedCallback(): void {
    super.connectedCallback();
    this.store?.addEventListener("change", this._onChange);
    void this.load();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.store?.removeEventListener("change", this._onChange);
  }

  async load(): Promise<void> {
    if (!this.store) return;
    try {
      this._info = await api.debugInfo(this.store.hass);
    } catch {
      this._info = null;
    }
  }

  private async act(action: () => Promise<void>) {
    this._busy = true;
    await this.store.run(action);
    this._busy = false;
    await this.load();
  }

  private when(iso: string | null): string {
    return iso ? relativeTime(iso, this.now) : "never";
  }

  render() {
    const info = this._info;
    const state = this.store?.state;
    if (!state) return nothing;
    if (!info) return html`<ha-card><div class="empty">Loading debug info…</div></ha-card>`;
    const names = Object.fromEntries(info.participants.map((p) => [p.id, p.name]));
    const target = this._target ?? info.participants[0]?.id ?? null;
    const hass = this.store.hass;

    return html`
      ${haAlert("Debug mode is on. These actions change the game for real: forced nags can be skipped, and the rollover awards titles.", "warning")}

      <ha-card>
        <h2 class="card-header">Who can be nagged now</h2>
        <div class="card-subheader">Next wakeup ${this.when(info.next_wakeup)}</div>
        ${info.participants.map(
          (p) => html`<div class="row" data-debug-participant=${p.id}>
            <div class="row-main">
              <div class="line1">${p.name}</div>
              <div class="line2">${p.eligible ? "Eligible" : p.reasons.join("; ")}</div>
            </div>
            <span class="meta">last nag ${this.when(p.last_nagged_at)}</span>
          </div>`,
        )}
      </ha-card>

      <ha-card>
        <h2 class="card-header">Chores</h2>
        <div class="toolbar">
          <label for="target">Nag</label>
          <select
            id="target"
            data-debug-target
            .value=${target ?? ""}
            @change=${(e: Event) => (this._target = (e.target as HTMLSelectElement).value)}
          >
            ${info.participants.map((p) => html`<option value=${p.id} ?selected=${p.id === target}>${p.name}</option>`)}
          </select>
        </div>
        ${info.chores.length === 0
          ? html`<div class="empty">No chores yet.</div>`
          : info.chores.map((c) => {
              const parts = [c.status === "not_due" ? "not due" : c.status];
              if (c.status === "not_due" && c.due_at) parts.push(`due ${this.when(c.due_at)}`);
              if (c.status === "due") parts.push(`next nag ${c.next_nag_at ? this.when(c.next_nag_at) : "waiting for someone eligible"}`);
              if (c.last_recipient) parts.push(`last nagged ${names[c.last_recipient] ?? c.last_recipient}`);
              for (const p of c.pending ?? [])
                parts.push(`${names[p.participant] ?? p.participant} has until ${this.when(p.deadline)}${p.remind_at ? `, reminder ${this.when(p.remind_at)}` : ""}`);
              return html`<div class="row" data-debug-chore=${c.id}>
                <div class="row-main">
                  <div class="line1">${c.name}</div>
                  <div class="line2">${parts.join(" · ")}</div>
                </div>
                <div class="actions">
                  ${target
                    ? haButton("Nag now", () => this.act(() => api.debugNagNow(hass, c.id, target)), {
                        action: "debug-nag",
                        id: c.id,
                        disabled: this._busy,
                      })
                    : nothing}
                  ${c.status !== "due"
                    ? haButton("Make due", () => this.act(() => api.makeDue(hass, c.id)), {
                        action: "debug-make-due",
                        id: c.id,
                        disabled: this._busy,
                      })
                    : nothing}
                  ${info.undoable.includes(c.id)
                    ? haButton("Undo completion", () => this.act(() => api.debugUndoCompletion(hass, c.id)), {
                        action: "debug-undo",
                        id: c.id,
                        disabled: this._busy,
                      })
                    : nothing}
                </div>
              </div>`;
            })}
        <div class="card-subheader">Undo is available for the latest completion of a chore made while debug mode was on, until Home Assistant restarts.</div>
      </ha-card>

      <ha-card>
        <h2 class="card-header">Month</h2>
        <div class="pad">
          ${this._confirmRollover
            ? html`${haButton("Award titles and reset scores", () => {
                this._confirmRollover = false;
                return this.act(() => api.debugRollover(hass));
              }, { action: "debug-rollover-confirm", destructive: true, disabled: this._busy })}
              ${haButton("Cancel", () => (this._confirmRollover = false), { action: "debug-rollover-cancel" })}`
            : haButton("Run month rollover now", () => (this._confirmRollover = true), { action: "debug-rollover" })}
        </div>
      </ha-card>
    `;
  }
}

define("chore-nag-debug-view", ChoreNagDebugView);

declare global {
  interface HTMLElementTagNameMap {
    "chore-nag-debug-view": ChoreNagDebugView;
  }
}
