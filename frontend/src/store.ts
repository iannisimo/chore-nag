import * as api from "./api";
import type { FeedEntry, HomeAssistant, State } from "./types";

const PAGE = 50;
const MAX_PAGE = 200;

/**
 * Holds chore-nag state for one view. Fetches `chore_nag/state` (+ feed, skips) and refetches
 * whenever `chore_nag/subscribe` reports a change or the websocket reconnects.
 * Dispatches "change" whenever any public field changes.
 */
export class ChoreNagStore extends EventTarget {
  state: State | null = null;
  feed: FeedEntry[] = [];
  skips: FeedEntry[] = [];
  error: string | null = null;
  loading = false;
  feedHasMore = false;
  skipsHasMore = false;

  private _hass: HomeAssistant;
  private unsub: (() => void) | null = null;
  private connected = false;
  private inflight: Promise<void> | null = null;
  private again = false;
  private readonly onReady = () => {
    void this.resubscribe();
  };

  constructor(hass: HomeAssistant) {
    super();
    this._hass = hass;
  }

  /** The latest hass object (use for API calls). */
  get hass(): HomeAssistant {
    return this._hass;
  }

  setHass(hass: HomeAssistant): void {
    const connChanged = hass.connection !== this._hass.connection;
    if (connChanged) this._hass.connection.removeEventListener("ready", this.onReady);
    this._hass = hass;
    if (connChanged && this.connected) hass.connection.addEventListener("ready", this.onReady);
    if (connChanged && this.connected) {
      // Rare (HA swapped the connection object): move our listener and subscription over.
      void this.resubscribe();
    }
  }

  async connect(): Promise<void> {
    if (this.connected) return;
    this.connected = true;
    this._hass.connection.addEventListener("ready", this.onReady);
    await Promise.all([this.refresh(), this.doSubscribe()]);
  }

  disconnect(): void {
    this.connected = false;
    this._hass.connection.removeEventListener("ready", this.onReady);
    this.unsub?.();
    this.unsub = null;
  }

  /** Refetch everything. Concurrent calls coalesce into at most one extra fetch. */
  refresh(): Promise<void> {
    if (this.inflight) {
      this.again = true;
      return this.inflight;
    }
    this.inflight = (async () => {
      try {
        do {
          this.again = false;
          await this.fetchAll();
        } while (this.again && this.connected);
      } finally {
        this.inflight = null;
      }
    })();
    return this.inflight;
  }

  async run(action: () => Promise<void>): Promise<boolean> {
    this.error = null;
    this.emit();
    let ok = true;
    try {
      await action();
    } catch (err) {
      ok = false;
      this.error = api.errorMessage(err);
    }
    await this.refresh();
    if (!ok) this.emit();
    return ok;
  }

  clearError(): void {
    this.error = null;
    this.emit();
  }

  async loadMoreFeed(): Promise<void> {
    const last = this.feed.at(-1);
    if (!last) return;
    try {
      const more = await api.getFeed(this.hass, { limit: PAGE, before: last.at });
      this.feed = [...this.feed, ...more];
      this.feedHasMore = more.length >= PAGE;
    } catch (err) {
      this.error = api.errorMessage(err);
    }
    this.emit();
  }

  async loadMoreSkips(): Promise<void> {
    const last = this.skips.at(-1);
    if (!last) return;
    try {
      const more = await api.getSkips(this.hass, { limit: PAGE, before: last.at });
      this.skips = [...this.skips, ...more];
      this.skipsHasMore = more.length >= PAGE;
    } catch (err) {
      this.error = api.errorMessage(err);
    }
    this.emit();
  }

  private async fetchAll(): Promise<void> {
    const hass = this.hass;
    this.loading = true;
    try {
      const state = await api.getState(hass);
      // Keep however many entries the user already paged in.
      const feedLimit = Math.min(MAX_PAGE, Math.max(PAGE, this.feed.length));
      const skipLimit = Math.min(MAX_PAGE, Math.max(PAGE, this.skips.length));
      const [feed, skips] = await Promise.all([
        api.getFeed(hass, { limit: feedLimit }),
        state.settings.skips_in_feed ? Promise.resolve([]) : api.getSkips(hass, { limit: skipLimit }),
      ]);
      this.state = state;
      this.feed = feed;
      this.skips = skips;
      this.feedHasMore = feed.length >= feedLimit;
      this.skipsHasMore = skips.length >= skipLimit;
    } catch (err) {
      this.error = api.errorMessage(err);
    } finally {
      this.loading = false;
      this.emit();
    }
  }

  private async doSubscribe(): Promise<void> {
    try {
      const unsub = await api.subscribe(this.hass, () => {
        if (this.connected) void this.refresh();
      });
      if (!this.connected) {
        unsub();
        return;
      }
      this.unsub = unsub;
    } catch (err) {
      this.error = api.errorMessage(err);
      this.emit();
    }
  }

  private async resubscribe(): Promise<void> {
    if (!this.connected) return;
    this.unsub?.();
    this.unsub = null;
    await Promise.all([this.doSubscribe(), this.refresh()]);
  }

  private emit(): void {
    this.dispatchEvent(new Event("change"));
  }
}
