import { LitElement, html, nothing } from "lit";
import { TITLE_LABELS, formatInitiative, formatPoints, joinNames, monthLabel, namesOf } from "../format";
import { define } from "../ha";
import type { ChoreNagStore } from "../store";
import { sharedStyles } from "../styles";
import type { HallOfFameEntry } from "../types";

const TITLE_ORDER = ["hardest_worker", "most_independent"];

export class ChoreNagHallOfFame extends LitElement {
  static properties = { store: { attribute: false } };
  static styles = sharedStyles;

  declare store: ChoreNagStore;

  render() {
    const state = this.store?.state;
    if (!state) return nothing;
    if (state.hall_of_fame.length === 0) {
      return html`<ha-card>
        <h2 class="card-header">Hall of fame</h2>
        <div class="empty">No titles yet. The first ones are awarded on the 1st.</div>
      </ha-card>`;
    }
    const names = namesOf(state);
    const byMonth = new Map<string, HallOfFameEntry[]>();
    for (const e of state.hall_of_fame) {
      if (!byMonth.has(e.month)) byMonth.set(e.month, []);
      byMonth.get(e.month)!.push(e);
    }
    const months = [...byMonth.keys()].sort().reverse();
    return months.map(
      (m) => html`<ha-card data-month=${m}>
        <h2 class="card-header">${monthLabel(m)}</h2>
        ${byMonth
          .get(m)!
          .sort((a, b) => TITLE_ORDER.indexOf(a.title) - TITLE_ORDER.indexOf(b.title))
          .map(
            (e) => html`<div class="row">
              <div class="row-main">
                <div class="line1 wrap">${joinNames(e.winners, names)}</div>
                <div class="line2">${TITLE_LABELS[e.title] ?? e.title}</div>
              </div>
              <span class="meta"
                >${e.title === "hardest_worker" ? `${formatPoints(e.score)} pts` : formatInitiative(e.score)}</span
              >
            </div>`,
          )}
      </ha-card>`,
    );
  }
}
define("chore-nag-hall-of-fame", ChoreNagHallOfFame);

declare global {
  interface HTMLElementTagNameMap {
    "chore-nag-hall-of-fame": ChoreNagHallOfFame;
  }
}
