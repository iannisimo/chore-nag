import { LitElement, css, html, nothing } from "lit";
import { formatInitiative, formatPoints, leaderboard, monthLabel } from "../format";
import { define } from "../ha";
import type { ChoreNagStore } from "../store";
import { sharedStyles } from "../styles";
import type { State } from "../types";

type Key = "points" | "initiative";

export const boardStyles = css`
  .rank {
    flex: 0 0 24px;
    color: var(--secondary-text-color);
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  .value {
    flex: 0 0 auto;
    font-variant-numeric: tabular-nums;
    color: var(--primary-text-color);
  }
  .me .line1,
  .me .value {
    color: var(--primary-color);
    font-weight: var(--ha-font-weight-medium, 500);
  }
`;

export function renderBoard(state: State, key: Key, limit?: number) {
  let rows = leaderboard(state, key);
  if (limit) rows = rows.slice(0, limit);
  // Competition ranking: ties share a rank.
  let lastValue: number | null = null;
  let lastRank = 0;
  return rows.map((r, i) => {
    const rank = r.value === lastValue ? lastRank : i + 1;
    lastValue = r.value;
    lastRank = rank;
    return html`<div class="row ${r.id === state.me ? "me" : ""}" data-rank-id=${r.id}>
      <span class="rank">${rank}</span>
      <div class="row-main"><div class="line1">${r.name}</div></div>
      <span class="value">${key === "points" ? `${formatPoints(r.value)} pts` : formatInitiative(r.value)}</span>
    </div>`;
  });
}

export class ChoreNagLeaderboard extends LitElement {
  static properties = { store: { attribute: false } };
  static styles = [
    sharedStyles,
    boardStyles,
    css`
      .boards {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
        gap: 0 16px;
      }
    `,
  ];

  declare store: ChoreNagStore;

  private card(state: State, key: Key, title: string, explain: string) {
    return html`<ha-card data-board=${key}>
      <h2 class="card-header">${title}</h2>
      <div class="card-subheader">${monthLabel(state.scores.month)} · ${explain}</div>
      ${state.participants.length === 0
        ? html`<div class="empty">No participants yet.</div>`
        : renderBoard(state, key)}
    </ha-card>`;
  }

  render() {
    const state = this.store?.state;
    if (!state) return nothing;
    return html`<div class="boards">
      ${this.card(state, "points", "Hardest Worker", "points from completed chores")}
      ${this.card(state, "initiative", "Most Independent", "chores done without being nagged, minus skipped nags")}
    </div>`;
  }
}
define("chore-nag-leaderboard", ChoreNagLeaderboard);

declare global {
  interface HTMLElementTagNameMap {
    "chore-nag-leaderboard": ChoreNagLeaderboard;
  }
}
