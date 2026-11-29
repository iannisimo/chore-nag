import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import * as api from "../api";
import { formatPoints, minutesLabel } from "../format";
import { define, haAlert, haButton, haIconButton, isDefined } from "../ha";
import type { ChoreNagStore } from "../store";
import { sharedStyles } from "../styles";
import type { Timer } from "../types";
import { timerPoints } from "./timer-card";

const pad = (n: number) => String(n).padStart(2, "0");

/** Local "YYYY-MM-DDTHH:MM" for <input type="datetime-local">. */
export function toLocalInput(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const sameMinute = (a: Date, b: Date) => toLocalInput(a) === toLocalInput(b);

/**
 * End-time screen for a timed chore: stop a running one (end defaults to now, can be moved
 * earlier) or correct the end of a stopped one. Points are previewed live.
 */
export class ChoreNagTimerDialog extends LitElement {
  static properties = {
    store: { attribute: false },
    timerId: { attribute: false },
    _end: { state: true },
    _busy: { state: true },
  };

  static styles = [
    sharedStyles,
    css`
      dialog {
        box-sizing: border-box;
        width: min(480px, calc(100vw - 32px));
        padding: 0;
        border: none;
        border-radius: var(--ha-dialog-border-radius, var(--ha-border-radius-3xl, 24px));
        background: var(--ha-dialog-surface-background, var(--mdc-theme-surface, var(--card-background-color)));
        color: var(--primary-text-color);
      }
      dialog::backdrop {
        background: var(--mdc-dialog-scrim-color, rgba(0, 0, 0, 0.32));
      }
      .dlg-header {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 8px 0 24px;
      }
      .dlg-title {
        flex: 1;
        margin: 0;
        font-size: var(--ha-font-size-xl, 22px);
        font-weight: var(--ha-font-weight-normal, 400);
        overflow-wrap: anywhere;
      }
      .dlg-body {
        padding: 0 24px 8px;
      }
      ha-dialog .dlg-body {
        padding: 0;
      }
      .summary {
        margin: 8px 0 0;
        color: var(--secondary-text-color);
      }
      .footer {
        display: flex;
        justify-content: flex-end;
        flex-wrap: wrap;
        gap: 8px;
        padding: 8px 16px 16px;
      }
      ha-dialog .footer {
        padding: 8px 0 0;
      }
    `,
  ];

  declare store: ChoreNagStore;
  declare timerId: string | null;
  declare _end: string; // datetime-local value
  declare _busy: boolean;

  constructor() {
    super();
    this.timerId = null;
    this._end = "";
    this._busy = false;
  }

  private get timer(): Timer | undefined {
    return this.store?.state?.timers?.find((t) => t.id === this.timerId);
  }

  protected willUpdate(changed: PropertyValues<this>): void {
    if (changed.has("timerId")) {
      const t = this.timer;
      this._end = toLocalInput(t?.ended_at ? new Date(t.ended_at) : new Date());
    }
  }

  protected updated(): void {
    const dlg = this.renderRoot.querySelector("dialog");
    if (dlg && !dlg.open) {
      try {
        dlg.showModal();
      } catch {
        dlg.setAttribute("open", "");
      }
    }
  }

  close() {
    const dlg = this.renderRoot.querySelector("dialog");
    if (dlg?.open && typeof dlg.close === "function") dlg.close();
    this.store?.clearError();
    this.dispatchEvent(new CustomEvent("dialog-closed", { bubbles: true, composed: true }));
  }

  /** The chosen end, clamped to [start, now]; minute precision from the input. */
  private chosenEnd(t: Timer, now: Date): Date {
    const start = new Date(t.started_at);
    const picked = this._end ? new Date(this._end) : now;
    if (Number.isNaN(picked.getTime()) || sameMinute(picked, now)) return now;
    if (picked < start) return start;
    if (picked > now) return now;
    return picked;
  }

  private async save(t: Timer) {
    const now = new Date();
    const end = this.chosenEnd(t, now);
    this._busy = true;
    const ok = await this.store.run(() =>
      t.ended_at === null
        ? api.stopTimer(this.store.hass, t.id, sameMinute(end, now) ? undefined : end)
        : api.setTimerEnd(this.store.hass, t.id, end),
    );
    this._busy = false;
    if (ok) this.close();
  }

  render() {
    if (!this.timerId || !this.store) return nothing;
    const t = this.timer;
    const now = new Date();
    const running = t?.ended_at === null;
    const title = !t ? "Timed chore" : running ? `Stop ${t.name}` : `Change end of ${t.name}`;
    let body;
    if (!t) {
      body = html`<p class="summary">This timed chore can't be changed any more.</p>`;
    } else {
      const end = this.chosenEnd(t, now);
      const mins = Math.max(0, (end.getTime() - new Date(t.started_at).getTime()) / 60_000);
      body = html`
        <label class="field">
          <span class="label">Finished at</span>
          <input
            type="datetime-local"
            name="ended_at"
            .value=${this._end}
            min=${toLocalInput(new Date(t.started_at))}
            max=${toLocalInput(now)}
            @input=${(e: Event) => (this._end = (e.target as HTMLInputElement).value)}
          />
        </label>
        <p class="summary" data-timer-summary>
          Started ${new Date(t.started_at).toLocaleString([], { dateStyle: "short", timeStyle: "short" })} ·
          ${minutesLabel(mins)} · +${formatPoints(timerPoints(this.store.state!, mins))} pts
        </p>
      `;
    }
    const content = html`
      <div class="dlg-body">${this.store.error ? haAlert(this.store.error, "error") : nothing} ${body}</div>
      <div class="footer">
        ${haButton("Close", () => this.close(), { action: "close" })}
        ${t
          ? haButton(running ? "Stop" : "Save", () => this.save(t), {
              action: "timer-save",
              primary: true,
              disabled: this._busy,
            })
          : nothing}
      </div>
    `;
    if (isDefined("ha-dialog")) {
      return html`<ha-dialog
        open
        .heading=${title}
        @closed=${(e: Event) => {
          if (e.target === e.currentTarget) this.close();
        }}
        >${content}</ha-dialog
      >`;
    }
    return html`<dialog
      aria-labelledby="timer-dlg-title"
      @cancel=${(e: Event) => {
        e.preventDefault();
        this.close();
      }}
    >
      <div class="dlg-header">
        <h2 class="dlg-title" id="timer-dlg-title">${title}</h2>
        ${haIconButton("mdi:close", "Close", () => this.close())}
      </div>
      ${content}
    </dialog>`;
  }
}

define("chore-nag-timer-dialog", ChoreNagTimerDialog);

declare global {
  interface HTMLElementTagNameMap {
    "chore-nag-timer-dialog": ChoreNagTimerDialog;
  }
}
