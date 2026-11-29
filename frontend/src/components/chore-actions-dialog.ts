import { LitElement, css, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import * as api from "../api";
import {
  choreById,
  choreTimer,
  currentPoints,
  dueChores,
  dueLabel,
  parentName,
  pausedLabel,
  photoBonusLabel,
  pointsLabel,
  progressLabel,
  returnOptions,
  subline,
  upcomingLabel,
} from "../chores";
import { formatPoints, returnLabel } from "../format";
import { define, haAlert, haButton, haIconButton, isDefined } from "../ha";
import type { ChoreNagStore } from "../store";
import { sharedStyles } from "../styles";
import { shrinkPhoto } from "../photo";
import type { Chore, ReturnAfter } from "../types";
import { isMember, myRunningTimer } from "./timer-card";

const formatSize = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

type Mode = "actions" | "impossible" | "after";

/**
 * Actions for one chore: Done / Done with photo (untimed), Start / Join / Stop (timed), Mark
 * impossible; after a completion it lists the other due chores ("Also due"). Stop dispatches
 * `open-timer` so the host shows the end-time screen. Uses ha-dialog when HA has it loaded, else a native
 * <dialog> styled with HA variables.
 */
export class ChoreNagActionsDialog extends LitElement {
  static properties = {
    store: { attribute: false },
    choreId: { attribute: false },
    now: { attribute: false },
    _mode: { state: true },
    _returnAfter: { state: true },
    _reason: { state: true },
    _busy: { state: true },
    _photoSize: { state: true },
    _completed: { state: true },
  };

  static styles = [
    sharedStyles,
    css`
      dialog {
        box-sizing: border-box;
        width: min(560px, calc(100vw - 32px));
        max-height: calc(100vh - 32px);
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
        line-height: 1.3;
        overflow-wrap: anywhere;
      }
      .dlg-body {
        padding: 0 24px 8px;
      }
      ha-dialog .dlg-body {
        padding: 0;
      }
      .intro {
        margin: 0 0 16px;
        color: var(--secondary-text-color);
      }
      .actions-list {
        display: flex;
        flex-direction: column;
        align-items: stretch;
        gap: 8px;
        margin-bottom: 8px;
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
      .section-title {
        margin: 16px 0 0;
        font-size: var(--ha-font-size-l, 16px);
        font-weight: var(--ha-font-weight-medium, 500);
      }
      .also .row {
        padding-left: 0;
        padding-right: 0;
      }
      .hidden-input {
        display: none;
      }
      .status {
        color: var(--secondary-text-color);
        margin: 8px 0;
      }
    `,
  ];

  declare store: ChoreNagStore;
  declare choreId: string | null;
  declare now: Date;
  declare _mode: Mode;
  declare _returnAfter: ReturnAfter | null;
  declare _reason: string;
  declare _busy: string | null;
  declare _photoSize: number | null;
  declare _completed: { id: string; name: string } | null;

  constructor() {
    super();
    this.choreId = null;
    this.now = new Date();
    this.reset();
  }

  private reset() {
    this._mode = "actions";
    this._returnAfter = null;
    this._reason = "";
    this._busy = null;
    this._photoSize = null;
    this._completed = null;
  }

  protected willUpdate(changed: PropertyValues<this>): void {
    if (changed.has("choreId")) this.reset();
  }

  protected updated(): void {
    const dlg = this.renderRoot.querySelector("dialog");
    if (dlg && !dlg.open) {
      if (typeof dlg.showModal === "function") {
        try {
          dlg.showModal();
        } catch {
          dlg.setAttribute("open", "");
        }
      } else {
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

  private async complete(chore: Chore, photo?: File) {
    this._busy = photo ? "photo-processing" : chore.id;
    this._photoSize = null;
    const ok = await this.store.run(async () => {
      let photoId: string | undefined;
      if (photo) {
        const small = await shrinkPhoto(photo);
        this._photoSize = small.size;
        this._busy = "photo-uploading";
        photoId = await api.uploadPhoto(this.store.hass, small);
      }
      await api.complete(this.store.hass, chore.id, photoId);
    });
    this._busy = null;
    this._photoSize = null;
    if (ok && this._mode !== "after") {
      this._completed = { id: chore.id, name: chore.name };
      this._mode = "after";
    }
  }

  private async start(chore: Chore) {
    this._busy = chore.id;
    const ok = await this.store.run(() => api.startChore(this.store.hass, chore.id));
    this._busy = null;
    if (ok) this.close();
  }

  private openTimer(id: string) {
    this.dispatchEvent(new CustomEvent("open-timer", { detail: { id }, bubbles: true, composed: true }));
    this.close();
  }

  private openOther(id: string) {
    this.dispatchEvent(new CustomEvent("open-chore", { detail: { id }, bubbles: true, composed: true }));
  }

  private async confirmImpossible(chore: Chore) {
    if (!this._returnAfter) return;
    this._busy = "impossible";
    const ok = await this.store.run(() =>
      api.markImpossible(this.store.hass, chore.id, this._returnAfter!, this._reason || undefined),
    );
    this._busy = null;
    if (ok) this.close();
  }

  private onPhoto(ev: Event, chore: Chore) {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (file) void this.complete(chore, file);
  }

  /**
   * Opens the system camera app: `capture` makes the Companion app (2026.11+) and browsers launch the
   * camera directly. Older Companion app versions ignore it and show their file picker.
   */
  private choosePhoto() {
    this.renderRoot.querySelector<HTMLInputElement>("input[data-photo]")?.click();
  }

  private renderActions(chore: Chore): TemplateResult {
    const state = this.store.state;
    const label =
      chore.status === "due"
        ? dueLabel(chore, this.now)
        : chore.status === "impossible"
          ? `paused, ${pausedLabel(state, chore, this.now)}`
          : upcomingLabel(state, chore, this.now);
    const pts = currentPoints(chore);
    const busy = this._busy !== null;
    const intro = html`<p class="intro">
      ${subline(chore.area, label, pointsLabel(state, chore, true), progressLabel(state, chore, this.now))}
    </p>`;
    if (chore.timed) return html`${intro}${this.renderTimedActions(chore)}`;
    return html`
      ${intro}
      <div class="actions-list">
        ${haButton(chore.status === "not_due" ? `Done early (+${formatPoints(pts)} pts)` : "Done", () => this.complete(chore), {
          primary: true,
          action: "dialog-done",
          disabled: busy,
        })}
        ${haButton(`Done with photo (${photoBonusLabel(state)})`, () => this.choosePhoto(), {
          action: "dialog-photo",
          disabled: busy,
        })}
        ${chore.status === "due"
          ? haButton("Mark impossible", () => (this._mode = "impossible"), {
              action: "dialog-impossible",
              disabled: busy,
            })
          : nothing}
      </div>
      <input
        class="hidden-input"
        type="file"
        accept="image/*"
        capture="environment"
        data-photo
        @change=${(e: Event) => this.onPhoto(e, chore)}
      />
      ${this._busy === "photo-processing"
        ? html`<p class="status" role="status" data-photo-status>Processing photo…</p>`
        : this._busy === "photo-uploading"
          ? html`<p class="status" role="status" data-photo-status>
              Uploading photo${this._photoSize ? ` (${formatSize(this._photoSize)})` : ""}…
            </p>`
          : nothing}
    `;
  }

  private renderTimedActions(chore: Chore): TemplateResult {
    const state = this.store.state;
    const busy = this._busy !== null;
    const running = choreTimer(state, chore);
    const mine = myRunningTimer(state);
    let main: TemplateResult;
    if (running && isMember(running, state?.me)) {
      main = haButton("Stop", () => this.openTimer(running.id), { primary: true, action: "dialog-stop", disabled: busy });
    } else if (running) {
      main = haButton("Join", () => this.start(chore), {
        primary: true,
        action: "dialog-join",
        disabled: busy || !!mine,
      });
    } else {
      main = haButton(chore.status === "not_due" ? "Start early" : "Start", () => this.start(chore), {
        primary: true,
        action: "dialog-start",
        disabled: busy || !!mine,
      });
    }
    return html`
      <div class="actions-list">
        ${main}
        ${chore.status === "due" && !running
          ? haButton("Mark impossible", () => (this._mode = "impossible"), {
              action: "dialog-impossible",
              disabled: busy,
            })
          : nothing}
      </div>
      ${mine && !(running && isMember(running, state?.me))
        ? html`<p class="status" data-timer-busy>Stop ${mine.name} first: you can work on one timed chore at a time.</p>`
        : nothing}
    `;
  }

  private renderImpossible(chore: Chore): TemplateResult {
    const state = this.store.state;
    const parent = parentName(state, chore);
    const opts = returnOptions(state, chore);
    return html`
      <p class="intro">Nags for this chore stop now. Choose when it comes back.</p>
      <div role="radiogroup" aria-label="Comes back after">
        ${opts.map(
          (o) => html`<label class="choice" data-return=${o}>
            <input
              type="radio"
              name="return_after"
              .value=${o}
              .checked=${this._returnAfter === o}
              @change=${(e: Event) => {
                if ((e.target as HTMLInputElement).checked) this._returnAfter = o;
              }}
            />${returnLabel(o, parent)}
          </label>`,
        )}
      </div>
      <label class="field">
        <span class="label">Reason (optional)</span>
        <input
          type="text"
          name="reason"
          maxlength="120"
          .value=${this._reason}
          @input=${(e: Event) => (this._reason = (e.target as HTMLInputElement).value)}
        />
      </label>
    `;
  }

  private renderAfter(): TemplateResult {
    const state = this.store.state;
    const others = dueChores(state).filter((c) => c.id !== this._completed?.id);
    return html`
      <p class="intro">${this._completed?.name} is done.</p>
      <h3 class="section-title">Also due</h3>
      <div class="also">
        ${others.length === 0
          ? html`<p class="status">Nothing else is due.</p>`
          : others.map(
              (c) => html`<div class="row" data-also-id=${c.id}>
                <div class="row-main">
                  <div class="line1">${c.name}</div>
                  <div class="line2">${subline(c.area, dueLabel(c, this.now), pointsLabel(state, c))}</div>
                </div>
                ${haButton("Open", () => this.openOther(c.id), {
                  action: "open",
                  id: c.id,
                  label: `Open: ${c.name}`,
                })}
              </div>`,
            )}
      </div>
    `;
  }

  private renderFooter(chore: Chore | undefined): TemplateResult {
    if (this._mode === "impossible" && chore) {
      return html`<div class="footer">
        ${haButton("Back", () => (this._mode = "actions"), { action: "impossible-back" })}
        ${haButton("Mark impossible", () => this.confirmImpossible(chore), {
          primary: true,
          action: "confirm-impossible",
          disabled: !this._returnAfter || this._busy !== null,
        })}
      </div>`;
    }
    return html`<div class="footer">${haButton("Close", () => this.close(), { action: "close" })}</div>`;
  }

  render() {
    if (!this.choreId || !this.store) return nothing;
    const chore = choreById(this.store.state, this.choreId);
    const title = this._mode === "after" ? "Nice work" : (chore?.name ?? "Chore");
    let body: TemplateResult;
    if (this._mode === "after") body = this.renderAfter();
    else if (!chore) body = html`<p class="intro">This chore no longer exists.</p>`;
    else if (this._mode === "impossible") body = this.renderImpossible(chore);
    else body = this.renderActions(chore);

    const content = html`
      <div class="dlg-body">
        ${this.store.error ? haAlert(this.store.error, "error") : nothing} ${body}
      </div>
      ${this.renderFooter(chore)}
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
      aria-labelledby="dlg-title"
      @cancel=${(e: Event) => {
        e.preventDefault();
        this.close();
      }}
    >
      <div class="dlg-header">
        <h2 class="dlg-title" id="dlg-title">${title}</h2>
        ${haIconButton("mdi:close", "Close", () => this.close())}
      </div>
      ${content}
    </dialog>`;
  }
}

define("chore-nag-actions-dialog", ChoreNagActionsDialog);

declare global {
  interface HTMLElementTagNameMap {
    "chore-nag-actions-dialog": ChoreNagActionsDialog;
  }
}
