import { LitElement, html, nothing } from "lit";
import { namesOf } from "../format";
import { define, haButton } from "../ha";
import type { ChoreNagStore } from "../store";
import { sharedStyles } from "../styles";
import { feedRowStyles, renderFeedRows } from "./feed-view";

/** The separate skip log (shown only while skips are not merged into the feed). */
export class ChoreNagSkipsView extends LitElement {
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

  private async more() {
    this._loadingMore = true;
    await this.store.loadMoreSkips();
    this._loadingMore = false;
  }

  render() {
    const store = this.store;
    if (!store?.state) return nothing;
    return html`<ha-card>
      <h2 class="card-header">Skips</h2>
      <div class="card-subheader">Nags that got no reaction before the next one went out.</div>
      ${store.skips.length === 0
        ? html`<div class="empty">No skipped nags.</div>`
        : renderFeedRows(store.skips, namesOf(store.state), this.now, store.hass)}
      ${store.skipsHasMore && store.skips.length
        ? html`<div class="more">
            ${haButton("Load more", () => this.more(), { action: "load-more", disabled: this._loadingMore })}
          </div>`
        : nothing}
    </ha-card>`;
  }
}
define("chore-nag-skips-view", ChoreNagSkipsView);

declare global {
  interface HTMLElementTagNameMap {
    "chore-nag-skips-view": ChoreNagSkipsView;
  }
}
