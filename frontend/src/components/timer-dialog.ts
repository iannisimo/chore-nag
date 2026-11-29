import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import * as api from "../api";
import { photoBonusLabel } from "../chores";
import { formatPoints, minutesLabel, namesOf } from "../format";
import { define, haAlert, haButton, haIconButton, isDefined } from "../ha";
import { shrinkPhoto } from "../photo";
import type { ChoreNagStore } from "../store";
import { sharedStyles } from "../styles";
import type { Timer } from "../types";
import { memberPoints } from "./timer-card";

const pad = (n: number) => String(n).padStart(2, "0");

/** Local "YYYY-MM-DDTHH:MM" for <input type="datetime-local">. */
export function toLocalInput(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const sameMinute = (a: Date, b: Date) => toLocalInput(a) === toLocalInput(b);

/**
 * End-time screen for a timed chore: stop a running one for everyone on it (end defaults to now,
 * can be moved earlier; a chore's timer can carry photo proof) or correct the end of a stopped
 * one. Everyone's points are previewed live.
 */
export class ChoreNagTimerDialog extends LitElement {
  static properties = {
    store: { attribute: false },
    timerId: { attribute: false },
    _end: { state: true },
    _busy: { state: true },
    _status: { state: true },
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
      .hidden-input {
        display: none;
      }
    `,
  ];

  declare store: ChoreNagStore;
  declare timerId: string | null;
  declare _end: string; // datetime-local value
  declare _busy: boolean;
  declare _status: string | null;

  constructor() {
    super();
    this.timerId = null;
    this._end = "";
    this._busy = false;
    this._status = null;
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

  /** Earliest allowed end: when the last person joined. */
  private static minEnd(t: Timer): Date {
    return new Date(Math.max(new Date(t.started_at).getTime(), ...t.members.map((m) => new Date(m.joined_at).getTime())));
  }

  /** The chosen end, clamped to [last join, now]; minute precision from the input. */
  private chosenEnd(t: Timer, now: Date): Date {
    const start = ChoreNagTimerDialog.minEnd(t);
    const picked = this._end ? new Date(this._end) : now;
    if (Number.isNaN(picked.getTime()) || sameMinute(picked, now)) return now;
    if (picked < start) return start;
    if (picked > now) return now;
    return picked;
  }

  private async save(t: Timer, photo?: File) {
    const now = new Date();
    const end = this.chosenEnd(t, now);
    this._busy = true;
    const ok = await this.store.run(async () => {
      if (t.ended_at !== null) return api.setTimerEnd(this.store.hass, t.id, end);
      let photoId: string | undefined;
      if (photo) {
        this._status = "Processing photo…";
        const small = await shrinkPhoto(photo);
        this._status = "Uploading photo…";
        photoId = await api.uploadPhoto(this.store.hass, small);
      }
      await api.stopTimer(this.store.hass, t.id, sameMinute(end, now) ? undefined : end, photoId);
    });
    this._busy = false;
    this._status = null;
    if (ok) this.close();
  }

  private onPhoto(ev: Event, t: Timer) {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (file) void this.save(t, file);
  }

  render() {
    if (!this.timerId || !this.store) return nothing;
    const t = this.timer;
    const now = new Date();
    const running = t?.ended_at === null;
    const title = !t ? "Timed chore" : running ? `Stop ${t.name}` : `Change end of ${t.name}`;
    const state = this.store.state!;
    const names = namesOf(state);
    let body;
    if (!t) {
      body = html`<p class="summary">This timed chore can't be changed any more.</p>`;
    } else {
      const end = this.chosenEnd(t, now);
      const mins = Math.max(0, (end.getTime() - new Date(t.started_at).getTime()) / 60_000);
      const shared = t.members.length > 1;
      const each = t.members.map(
        (m) => `${m.participant === state.me ? "you" : (names[m.participant] ?? m.participant)} +${formatPoints(memberPoints(state, t, m.participant, end))}`,
      );
      body = html`
        <label class="field">
          <span class="label">Finished at</span>
          <input
            type="datetime-local"
            name="ended_at"
            .value=${this._end}
            min=${toLocalInput(ChoreNagTimerDialog.minEnd(t))}
            max=${toLocalInput(now)}
            @input=${(e: Event) => (this._end = (e.target as HTMLInputElement).value)}
          />
        </label>
        <p class="summary" data-timer-summary>
          Started ${new Date(t.started_at).toLocaleString([], { dateStyle: "short", timeStyle: "short" })} ·
          ${minutesLabel(mins)} · ${shared ? each.join(", ") : `+${formatPoints(memberPoints(state, t, t.members[0]?.participant ?? "", end))}`} pts
        </p>
        ${running && shared ? html`<p class="summary">Stops it for everyone.</p>` : nothing}
        ${this._status ? html`<p class="summary" role="status" data-photo-status>${this._status}</p>` : nothing}
        <input
          class="hidden-input"
          type="file"
          accept="image/*"
          capture="environment"
          data-photo
          @change=${(e: Event) => this.onPhoto(e, t)}
        />
      `;
    }
    const content = html`
      <div class="dlg-body">${this.store.error ? haAlert(this.store.error, "error") : nothing} ${body}</div>
      <div class="footer">
        ${haButton("Close", () => this.close(), { action: "close" })}
        ${t && running && t.chore_id
          ? haButton(`Stop with photo (${photoBonusLabel(state)})`, () => this.renderRoot.querySelector<HTMLInputElement>("input[data-photo]")?.click(), {
              action: "timer-photo",
              disabled: this._busy,
            })
          : nothing}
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
