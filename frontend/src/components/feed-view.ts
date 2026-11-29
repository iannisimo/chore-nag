import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import * as api from "../api";
import { feedLine, namesOf, relativeTime } from "../format";
import { define, haButton } from "../ha";
import type { ChoreNagStore } from "../store";
import { sharedStyles } from "../styles";
import type { FeedEntry, HomeAssistant } from "../types";

/** Lazy, authenticated photo thumbnail. Expired photos (404 after rollover) render as text. */
export class ChoreNagPhoto extends LitElement {
  static properties = {
    hass: { attribute: false },
    photoId: { attribute: false },
    _src: { state: true },
    _failed: { state: true },
  };
  static styles = css`
    :host {
      display: block;
      flex: 0 0 auto;
    }
    a,
    img,
    .ph {
      display: block;
      width: 56px;
      height: 56px;
    }
    img,
    .ph {
      object-fit: cover;
      border-radius: var(--ha-border-radius-md, 8px);
      background: var(--secondary-background-color);
    }
    .expired {
      font-size: var(--ha-font-size-s, 12px);
      color: var(--secondary-text-color);
      white-space: nowrap;
    }
  `;

  declare hass: HomeAssistant;
  declare photoId: string;
  declare _src: string | null;
  declare _failed: boolean;
  private observer: IntersectionObserver | null = null;
  private requested = false;

  constructor() {
    super();
    this._src = null;
    this._failed = false;
  }

  connectedCallback(): void {
    super.connectedCallback();
    if (typeof IntersectionObserver === "function") {
      this.observer = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) this.load();
      });
      this.observer.observe(this);
    } else {
      this.load();
    }
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.observer?.disconnect();
    this.observer = null;
  }

  protected willUpdate(changed: PropertyValues<this>): void {
    if (changed.has("photoId") && changed.get("photoId") !== undefined) {
      this.requested = false;
      this._src = null;
      this._failed = false;
      this.load();
    }
  }

  private async load() {
    if (this.requested || !this.hass || !this.photoId) return;
    this.requested = true;
    this.observer?.disconnect();
    try {
      this._src = await api.signedPhotoUrl(this.hass, this.photoId);
    } catch {
      this._failed = true;
    }
  }

  render() {
    if (this._failed) return html`<span class="expired">Photo expired</span>`;
    if (!this._src) return html`<div class="ph" aria-hidden="true"></div>`;
    return html`<a href=${this._src} target="_blank" rel="noopener" aria-label="Open photo">
      <img src=${this._src} alt="Photo proof" loading="lazy" @error=${() => (this._failed = true)} />
    </a>`;
  }
}
define("chore-nag-photo", ChoreNagPhoto);

export const feedRowStyles = css`
  .feed-row .row-main {
    padding: 8px 0;
  }
  .feed-row .line1 {
    white-space: normal;
    overflow-wrap: anywhere;
  }
  .more {
    display: flex;
    justify-content: center;
    padding: 8px;
    border-top: 1px solid var(--divider-color);
  }
`;

export function renderFeedRows(
  entries: FeedEntry[],
  names: Record<string, string>,
  now: Date,
  hass: HomeAssistant,
  trailing: (e: FeedEntry) => unknown = () => nothing,
) {
  return entries.map((e) => {
    const photo = e.kind === "chore_completed" && typeof e.data?.photo_id === "string" ? (e.data.photo_id as string) : null;
    return html`<div class="row feed-row" data-kind=${e.kind}>
      <div class="row-main">
        <div class="line1">${feedLine(e, names)}</div>
        <div class="line2" title=${new Date(e.at).toLocaleString()}>${relativeTime(e.at, now)}</div>
      </div>
      ${photo ? html`<chore-nag-photo .hass=${hass} .photoId=${photo}></chore-nag-photo>` : nothing}
      ${trailing(e)}
    </div>`;
  });
}

export class ChoreNagFeedView extends LitElement {
  static properties = {
    store: { attribute: false },
    now: { attribute: false },
    _loadingMore: { state: true },
  };
  static styles = [sharedStyles, feedRowStyles];

  declare store: ChoreNagStore;
  declare now: Date;
  declare _loadingMore: boolean;

  constructor() {
    super();
    this.now = new Date();
    this._loadingMore = false;
  }

  /** Timed chores I was on, this month: the end time can still be corrected. */
  private editTimer(e: FeedEntry) {
    const state = this.store.state;
    const timed = e.kind === "timed_chore" || e.kind === "chore_completed";
    const id = timed ? (e.data?.timer_id as string | undefined) : undefined;
    if (!state || !id || !state.me) return nothing;
    const me = state.me;
    if (!state.timers?.some((t) => t.id === id && t.ended_at !== null && t.members.some((m) => m.participant === me))) {
      return nothing;
    }
    return haButton(
      "Edit end",
      () => this.dispatchEvent(new CustomEvent("open-timer", { detail: { id }, bubbles: true, composed: true })),
      { action: "timer-edit", id, label: `Edit end time: ${e.chore_name ?? "timed chore"}` },
    );
  }

  private async more() {
    this._loadingMore = true;
    await this.store.loadMoreFeed();
    this._loadingMore = false;
  }

  render() {
    const store = this.store;
    if (!store?.state) return nothing;
    const names = namesOf(store.state);
    return html`<ha-card>
      <h2 class="card-header">Feed</h2>
      ${store.feed.length === 0
        ? html`<div class="empty">Nothing has happened yet.</div>`
        : renderFeedRows(store.feed, names, this.now, store.hass, (e) => this.editTimer(e))}
      ${store.feedHasMore && store.feed.length
        ? html`<div class="more">
            ${haButton("Load more", () => this.more(), { action: "load-more", disabled: this._loadingMore })}
          </div>`
        : nothing}
    </ha-card>`;
  }
}
define("chore-nag-feed-view", ChoreNagFeedView);

declare global {
  interface HTMLElementTagNameMap {
    "chore-nag-feed-view": ChoreNagFeedView;
    "chore-nag-photo": ChoreNagPhoto;
  }
}
