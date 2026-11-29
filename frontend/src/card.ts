import { LitElement, css, html, nothing } from "lit";
import { dueChores, dueLabel, pointsLabel, subline } from "./chores";
import "./components/timer-card";
import { formatInitiative, formatPoints, leaderboard } from "./format";
import { define, haAlert, haButton } from "./ha";
import { ChoreNagStore } from "./store";
import { sharedStyles } from "./styles";
import type { HomeAssistant, State } from "./types";

export type CardConfig = { type?: string; title?: string; max_due?: number };

const PANEL_PATH = "/chore-nag";

/** Navigate inside the HA frontend without a page reload. */
export function navigate(path: string): void {
  history.pushState(null, "", path);
  window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
}

function leaders(state: State, key: "points" | "initiative") {
  const rows = leaderboard(state, key);
  const top = rows[0];
  if (!top || top.value === 0) return null;
  return { names: rows.filter((r) => r.value === top.value).map((r) => r.name), value: top.value };
}

/** Lovelace card `custom:chore-nag-card`: due chores with Open, leaders, link to the panel. */
export class ChoreNagCard extends LitElement {
  static properties = {
    _config: { state: true },
  };

  static styles = [
    sharedStyles,
    css`
      ha-card {
        margin-bottom: 0;
        height: 100%;
      }
      .section-title {
        padding: 8px 16px 0;
        font-size: var(--ha-font-size-s, 12px);
        font-weight: var(--ha-font-weight-medium, 500);
        color: var(--secondary-text-color);
      }
      .leader .line1 {
        white-space: normal;
      }
      .more-due {
        padding: 0 16px 8px;
        color: var(--secondary-text-color);
        font-size: var(--ha-font-size-s, 12px);
      }
      .alert-wrap {
        padding: 0 16px;
      }
    `,
  ];

  declare _config: CardConfig;

  private store: ChoreNagStore | null = null;
  private _hass: HomeAssistant | null = null;
  private readonly onChange = () => this.requestUpdate();

  static getStubConfig(): CardConfig {
    return {};
  }

  constructor() {
    super();
    this._config = {};
  }

  setConfig(config: CardConfig): void {
    if (!config || typeof config !== "object") throw new Error("Invalid configuration");
    if (config.max_due !== undefined && (!Number.isInteger(config.max_due) || config.max_due < 1)) {
      throw new Error("max_due must be a whole number of at least 1");
    }
    this._config = { ...config };
  }

  getCardSize(): number {
    return 3;
  }

  get hass(): HomeAssistant | null {
    return this._hass;
  }

  set hass(h: HomeAssistant) {
    const first = !this._hass;
    this._hass = h;
    if (!this.store) {
      this.store = new ChoreNagStore(h);
      this.store.addEventListener("change", this.onChange);
    } else {
      this.store.setHass(h);
    }
    if (first && this.isConnected) void this.store.connect();
  }

  connectedCallback(): void {
    super.connectedCallback();
    if (this.store) void this.store.connect();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.store?.disconnect();
  }

  render() {
    const store = this.store;
    const state = store?.state ?? null;
    const title = this._config.title ?? "Chores";
    const max = this._config.max_due ?? 5;
    const now = new Date();
    const readOnly = !state || state.me === null;
    const due = dueChores(state);
    const shown = due.slice(0, max);
    const points = state ? leaders(state, "points") : null;
    const initiative = state ? leaders(state, "initiative") : null;

    return html`<ha-card>
      <h1 class="card-header">${title}</h1>
      ${store?.error
        ? html`<div class="alert-wrap">${haAlert(store.error, "error", () => store.clearError())}</div>`
        : nothing}
      ${!state
        ? store?.error
          ? nothing
          : html`<div class="empty">Loading…</div>`
        : html`
            <chore-nag-timer-card
              bare
              .store=${store}
              .now=${now}
              ?readOnly=${readOnly}
              @open-timer=${(e: CustomEvent<{ id: string }>) =>
                navigate(`${PANEL_PATH}?timer=${encodeURIComponent(e.detail.id)}`)}
            ></chore-nag-timer-card>
            ${shown.length === 0
              ? html`<div class="empty">Nothing is due.</div>`
              : shown.map(
                  (c) => html`<div class="row" data-due-id=${c.id}>
                    <div
                      class="row-main clickable"
                      role="link"
                      tabindex="0"
                      @click=${() => navigate(`${PANEL_PATH}?chore=${encodeURIComponent(c.id)}`)}
                      @keydown=${(e: KeyboardEvent) => {
                        if (e.key === "Enter") navigate(`${PANEL_PATH}?chore=${encodeURIComponent(c.id)}`);
                      }}
                    >
                      <div class="line1">${c.name}</div>
                      <div class="line2">${subline(c.area, dueLabel(c, now), pointsLabel(state, c))}</div>
                    </div>
                    ${readOnly
                      ? nothing
                      : haButton("Open", () => navigate(`${PANEL_PATH}?chore=${encodeURIComponent(c.id)}`), {
                          action: "open-chore",
                          id: c.id,
                          label: `Open: ${c.name}`,
                        })}
                  </div>`,
                )}
            ${due.length > shown.length ? html`<div class="more-due">${due.length - shown.length} more due</div>` : nothing}
            <div class="section-title">This month</div>
            <div class="row leader">
              <div class="row-main">
                <div class="line1">${points ? points.names.join(" & ") : "Nobody yet"}</div>
                <div class="line2">Hardest Worker</div>
              </div>
              <span class="meta">${points ? `${formatPoints(points.value)} pts` : ""}</span>
            </div>
            <div class="row leader">
              <div class="row-main">
                <div class="line1">${initiative ? initiative.names.join(" & ") : "Nobody yet"}</div>
                <div class="line2">Most Independent</div>
              </div>
              <span class="meta">${initiative ? formatInitiative(initiative.value) : ""}</span>
            </div>
          `}
      <div class="card-actions">${haButton("Open", () => navigate(PANEL_PATH), { action: "open" })}</div>
    </ha-card>`;
  }
}

define("chore-nag-card", ChoreNagCard);

type CustomCardEntry = { type: string; name: string; description: string; preview?: boolean };
const w = window as unknown as { customCards?: CustomCardEntry[] };
w.customCards = w.customCards || [];
if (!w.customCards.some((c) => c.type === "chore-nag-card")) {
  w.customCards.push({
    type: "chore-nag-card",
    name: "chore-nag",
    description: "Due chores and leaderboard",
    preview: false,
  });
}

declare global {
  interface HTMLElementTagNameMap {
    "chore-nag-card": ChoreNagCard;
  }
}
