import { LitElement, html, nothing, type TemplateResult } from "lit";
import * as api from "../api";
import {
  comingUp,
  currentPoints,
  dueChores,
  dueLabel,
  pausedChores,
  pausedLabel,
  subline,
  upcomingLabel,
} from "../chores";
import { formatPoints } from "../format";
import { define, haButton } from "../ha";
import type { ChoreNagStore } from "../store";
import { sharedStyles } from "../styles";
import type { Chore } from "../types";

export class ChoreNagDueList extends LitElement {
  static properties = {
    store: { attribute: false },
    now: { attribute: false },
    readOnly: { type: Boolean },
    _busy: { state: true },
  };
  static styles = sharedStyles;

  declare store: ChoreNagStore;
  declare now: Date;
  declare readOnly: boolean;
  declare _busy: string | null;

  constructor() {
    super();
    this.now = new Date();
    this.readOnly = false;
    this._busy = null;
  }

  private open(id: string) {
    if (this.readOnly) return;
    this.dispatchEvent(new CustomEvent("open-chore", { detail: { id }, bubbles: true, composed: true }));
  }

  private async done(id: string) {
    this._busy = id;
    await this.store.run(() => api.complete(this.store.hass, id));
    this._busy = null;
  }

  private row(c: Chore, secondary: string, trailing: TemplateResult | typeof nothing, attr: string) {
    const clickable = !this.readOnly;
    return html`<div class="row" data-due-id=${attr === "due" ? c.id : nothing} data-chore-id=${c.id}>
      <div
        class="row-main ${clickable ? "clickable" : ""}"
        role=${clickable ? "button" : nothing}
        tabindex=${clickable ? "0" : nothing}
        @click=${() => this.open(c.id)}
        @keydown=${(e: KeyboardEvent) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.open(c.id);
          }
        }}
      >
        <div class="line1">${c.name}</div>
        <div class="line2">${secondary}</div>
      </div>
      ${trailing}
    </div>`;
  }

  render() {
    const state = this.store?.state;
    if (!state) return nothing;
    if (state.chores.length === 0) {
      return html`<ha-card><div class="empty">No chores yet. Add one in the Chores tab.</div></ha-card>`;
    }
    const due = dueChores(state);
    const upcoming = comingUp(state);
    const paused = pausedChores(state);
    const ro = this.readOnly;

    return html`
      <ha-card>
        <h2 class="card-header">Due</h2>
        ${due.length === 0
          ? html`<div class="empty">Nothing is due. Enjoy it while it lasts.</div>`
          : due.map((c) =>
              this.row(
                c,
                subline(c.area, dueLabel(c, this.now)),
                html`<span class="meta">${formatPoints(c.points)} pts</span>
                  ${ro
                    ? nothing
                    : haButton("Done", () => this.done(c.id), {
                        action: "done",
                        id: c.id,
                        disabled: this._busy === c.id,
                        label: `Done: ${c.name}`,
                      })}`,
                "due",
              ),
            )}
      </ha-card>

      ${upcoming.length
        ? html`<ha-card>
            <h2 class="card-header">Coming up</h2>
            ${upcoming.map((c) =>
              this.row(
                c,
                subline(c.area, upcomingLabel(state, c, this.now)),
                ro
                  ? html`<span class="meta">${formatPoints(c.points)} pts</span>`
                  : haButton(`Done early (+${formatPoints(currentPoints(c))} pts)`, () => this.done(c.id), {
                      action: "done-early",
                      id: c.id,
                      disabled: this._busy === c.id,
                    }),
                "upcoming",
              ),
            )}
          </ha-card>`
        : nothing}

      ${paused.length
        ? html`<ha-card>
            <h2 class="card-header">Paused</h2>
            ${paused.map((c) => {
              const by = c.impossible ? state.participants.find((p) => p.id === c.impossible!.by)?.name : undefined;
              return this.row(
                c,
                subline(
                  pausedLabel(state, c, this.now),
                  by ? `marked by ${by}${c.impossible?.reason ? `: ${c.impossible.reason}` : ""}` : c.impossible?.reason,
                ),
                nothing,
                "paused",
              );
            })}
          </ha-card>`
        : nothing}
    `;
  }
}

define("chore-nag-due-list", ChoreNagDueList);

declare global {
  interface HTMLElementTagNameMap {
    "chore-nag-due-list": ChoreNagDueList;
  }
}
