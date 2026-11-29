import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import "./components/chore-actions-dialog";
import "./components/chore-editor";
import "./components/due-list";
import "./components/feed-view";
import "./components/hall-of-fame";
import "./components/leaderboard";
import "./components/skips-view";
import "./components/timer-card";
import "./components/timer-dialog";
import "./components/debug-view"; // debug mode (temporary)
import { choreById } from "./chores";
import { define, haAlert } from "./ha";
import { ChoreNagStore } from "./store";
import { sharedStyles } from "./styles";
import type { HomeAssistant } from "./types";

type Tab = "due" | "feed" | "leaderboard" | "chores" | "hall-of-fame" | "skips" | "debug";

const TABS: { id: Tab; label: string }[] = [
  { id: "due", label: "Due" },
  { id: "feed", label: "Feed" },
  { id: "leaderboard", label: "Leaderboard" },
  { id: "chores", label: "Chores" },
  { id: "hall-of-fame", label: "Hall of fame" },
  { id: "skips", label: "Skips" },
  { id: "debug", label: "Debug" }, // debug mode (temporary)
];

export const NOT_PARTICIPANT =
  "You're not part of chore-nag. Ask a housemate to add you in the integration options.";

/** Sidebar panel <chore-nag-panel>. HA sets hass, narrow, route and panel. */
export class ChoreNagPanel extends LitElement {
  static properties = {
    narrow: { type: Boolean },
    route: { attribute: false },
    panel: { attribute: false },
    _tab: { state: true },
    _dialogId: { state: true },
    _timerId: { state: true },
    _now: { state: true },
  };

  static styles = [
    sharedStyles,
    css`
      :host {
        display: block;
        min-height: 100%;
        background: var(--primary-background-color);
        color: var(--primary-text-color);
      }
      .header {
        position: sticky;
        top: 0;
        z-index: 2;
        background: var(--app-header-background-color);
        color: var(--app-header-text-color, var(--text-primary-color));
        border-bottom: var(--app-header-border-bottom, none);
      }
      .toolbar {
        display: flex;
        align-items: center;
        height: var(--header-height, 56px);
        padding: 0 16px;
        box-sizing: border-box;
        padding-top: env(safe-area-inset-top);
      }
      :host([narrow]) .toolbar {
        padding-left: 4px;
      }
      .main-title {
        margin-left: 8px;
        flex: 1;
        font-size: var(--ha-font-size-xl, 20px);
        font-weight: var(--ha-font-weight-normal, 400);
        line-height: var(--ha-line-height-normal, 1.5);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .tabs {
        display: flex;
        overflow-x: auto;
        scrollbar-width: none;
        background: var(--primary-background-color);
        border-bottom: 1px solid var(--divider-color);
      }
      .tabs::-webkit-scrollbar {
        display: none;
      }
      .tabs-inner {
        display: flex;
        margin: 0 auto;
        padding: 0 8px;
      }
      [role="tab"] {
        flex: 0 0 auto;
        height: 48px;
        padding: 0 16px;
        font: inherit;
        font-size: var(--ha-font-size-m, 14px);
        font-weight: var(--ha-font-weight-medium, 500);
        color: var(--secondary-text-color);
        background: none;
        border: none;
        border-bottom: 2px solid transparent;
        cursor: pointer;
        white-space: nowrap;
      }
      [role="tab"][aria-selected="true"] {
        color: var(--primary-color);
        border-bottom-color: var(--primary-color);
      }
      [role="tab"]:focus-visible {
        outline: 2px solid var(--primary-color);
        outline-offset: -2px;
      }
      .content {
        box-sizing: border-box;
        max-width: 1040px;
        margin: 0 auto;
        padding: 16px;
      }
      :host([narrow]) .content {
        padding: 8px;
      }
      .loading {
        padding: 16px;
        color: var(--secondary-text-color);
      }
    `,
  ];

  declare narrow: boolean;
  declare route: unknown;
  declare panel: unknown;
  declare _tab: Tab;
  declare _dialogId: string | null;
  declare _timerId: string | null;
  declare _now: Date;

  store: ChoreNagStore | null = null;
  private _hass: HomeAssistant | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private deepLinkHandled = false;
  private readonly onStoreChange = () => {
    this.handleDeepLink();
    this.requestUpdate();
  };
  private readonly onHashChange = () => {
    this._tab = this.tabFromHash();
  };

  constructor() {
    super();
    this.narrow = false;
    this._tab = "due";
    this._dialogId = null;
    this._timerId = null;
    this._now = new Date();
  }

  get hass(): HomeAssistant | null {
    return this._hass;
  }

  /** HA sets hass on every state change; only the first one triggers a render. */
  set hass(h: HomeAssistant) {
    const first = !this._hass;
    this._hass = h;
    if (!this.store) {
      this.store = new ChoreNagStore(h);
      this.store.addEventListener("change", this.onStoreChange);
    } else {
      this.store.setHass(h);
    }
    const menu = this.renderRoot?.querySelector("ha-menu-button") as (HTMLElement & { hass?: unknown }) | null;
    if (menu) menu.hass = h;
    if (first) {
      if (this.isConnected) void this.store.connect();
      this.requestUpdate();
    }
  }

  connectedCallback(): void {
    super.connectedCallback();
    this._tab = this.tabFromHash();
    window.addEventListener("hashchange", this.onHashChange);
    this.timer = setInterval(() => (this._now = new Date()), 60_000);
    if (this.store) void this.store.connect();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener("hashchange", this.onHashChange);
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.store?.disconnect();
  }

  protected updated(changed: Map<string, unknown>): void {
    if (changed.has("narrow")) this.toggleAttribute("narrow", !!this.narrow);
  }

  private tabFromHash(): Tab {
    const h = window.location.hash.replace(/^#/, "");
    return (TABS.find((t) => t.id === h)?.id as Tab) ?? "due";
  }

  private visibleTabs() {
    const settings = this.store?.state?.settings;
    const skipsInFeed = settings?.skips_in_feed ?? false;
    const debug = settings?.debug ?? false;
    return TABS.filter((t) => (t.id !== "skips" || !skipsInFeed) && (t.id !== "debug" || debug));
  }

  private selectTab(tab: Tab) {
    this._tab = tab;
    const { pathname, search } = window.location;
    history.replaceState(history.state, "", `${pathname}${search}#${tab}`);
  }

  /** `?chore=<id>` / `?timer=<id>` (notification "Open", the card) open that dialog once. */
  private handleDeepLink() {
    if (this.deepLinkHandled || !this.store?.state) return;
    this.deepLinkHandled = true;
    const params = new URLSearchParams(window.location.search);
    const id = params.get("chore");
    const timerId = params.get("timer");
    if (!id && !timerId) return;
    params.delete("chore");
    params.delete("timer");
    const qs = params.toString();
    const { pathname, hash } = window.location;
    history.replaceState(history.state, "", `${pathname}${qs ? `?${qs}` : ""}${hash}`);
    const state = this.store.state;
    if (state.me === null) return;
    if (id && choreById(state, id)) {
      this._tab = "due";
      this._dialogId = id;
    } else if (timerId && state.timers?.some((t) => t.id === timerId && t.members.some((m) => m.participant === state.me))) {
      this._tab = "due";
      this._timerId = timerId;
    }
  }

  private renderView(tab: Tab, readOnly: boolean): TemplateResult | typeof nothing {
    const store = this.store!;
    switch (tab) {
      case "due":
        return html`<chore-nag-timer-card .store=${store} .now=${this._now} ?readOnly=${readOnly}></chore-nag-timer-card>
          <chore-nag-due-list
          .store=${store}
          .now=${this._now}
          ?readOnly=${readOnly}
          @open-chore=${(e: CustomEvent<{ id: string }>) => (this._dialogId = e.detail.id)}
        ></chore-nag-due-list>`;
      case "feed":
        return html`<chore-nag-feed-view .store=${store} .now=${this._now}></chore-nag-feed-view>`;
      case "skips":
        return html`<chore-nag-skips-view .store=${store} .now=${this._now}></chore-nag-skips-view>`;
      case "debug":
        return html`<chore-nag-debug-view .store=${store} .now=${this._now}></chore-nag-debug-view>`;
      case "leaderboard":
        return html`<chore-nag-leaderboard .store=${store}></chore-nag-leaderboard>`;
      case "chores":
        return html`<chore-nag-chore-editor .store=${store} ?readOnly=${readOnly}></chore-nag-chore-editor>`;
      case "hall-of-fame":
        return html`<chore-nag-hall-of-fame .store=${store}></chore-nag-hall-of-fame>`;
      default:
        return nothing;
    }
  }

  render() {
    const store = this.store;
    const state = store?.state ?? null;
    const readOnly = state ? state.me === null : true;
    let tab = this._tab;
    if (!this.visibleTabs().some((t) => t.id === tab)) tab = "due";

    return html`
      <div class="header">
        <div class="toolbar">
          ${this.narrow
            ? html`<ha-menu-button .hass=${this._hass} .narrow=${this.narrow}></ha-menu-button>`
            : nothing}
          <div class="main-title">Chores</div>
        </div>
      </div>
      <div class="tabs">
        <div class="tabs-inner" role="tablist" aria-label="Chores views">
          ${this.visibleTabs().map(
            (t) => html`<button
              role="tab"
              aria-selected=${t.id === tab ? "true" : "false"}
              tabindex=${t.id === tab ? "0" : "-1"}
              @click=${() => this.selectTab(t.id)}
            >
              ${t.label}
            </button>`,
          )}
        </div>
      </div>
      <div class="content" @open-timer=${(e: CustomEvent<{ id: string }>) => (this._timerId = e.detail.id)}>
        ${store?.error ? haAlert(store.error, "error", () => store.clearError()) : nothing}
        ${state && readOnly ? haAlert(NOT_PARTICIPANT, "info") : nothing}
        ${!state
          ? store?.error
            ? nothing
            : html`<div class="loading">Loading…</div>`
          : this.renderView(tab, readOnly)}
      </div>
      ${this._dialogId && !readOnly
        ? html`<chore-nag-actions-dialog
            data-open-id=${this._dialogId}
            .store=${store}
            .now=${this._now}
            .choreId=${this._dialogId}
            @dialog-closed=${() => (this._dialogId = null)}
            @open-chore=${(e: CustomEvent<{ id: string }>) => (this._dialogId = e.detail.id)}
            @open-timer=${(e: CustomEvent<{ id: string }>) => (this._timerId = e.detail.id)}
          ></chore-nag-actions-dialog>`
        : nothing}
      ${this._timerId && !readOnly
        ? html`<chore-nag-timer-dialog
            data-open-timer=${this._timerId}
            .store=${store}
            .timerId=${this._timerId}
            @dialog-closed=${() => (this._timerId = null)}
          ></chore-nag-timer-dialog>`
        : nothing}
    `;
  }
}

define("chore-nag-panel", ChoreNagPanel);

declare global {
  interface HTMLElementTagNameMap {
    "chore-nag-panel": ChoreNagPanel;
  }
}
