import { LitElement, css, html, nothing, type TemplateResult } from "lit";
import * as api from "../api";
import { pointsLabel, scheduleLabel, subline } from "../chores";
import { durationLabel, formatPoints, meanNagGapHours } from "../format";
import { define, haButton, haIconButton } from "../ha";
import type { ChoreNagStore } from "../store";
import { sharedStyles } from "../styles";
import type { Chore, ChoreData, NagWindow } from "../types";

const SCHEDULE_CHOICES = {
  recurring: "Repeats after it was last done",
  triggered: "Follows another chore or an automation",
  manual: "No schedule: log it when you do it",
} as const;

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]; // 0 = Monday

type Form = {
  name: string;
  area: string;
  points: string; // bonus
  points_per_minute: string; // "" = the house default, "0" = not timed
  schedule_type: "recurring" | "triggered" | "manual";
  interval_days: string;
  delay_hours: string;
  parent_id: string; // "" = only via automation
  leeway: string;
  leeway_unit: LeewayUnit;
  nag_enabled: boolean;
  weekdays: number[];
  start: string;
  end: string;
};

type Errors = Partial<Record<"name" | "points" | "points_per_minute" | "interval_days" | "delay_hours" | "leeway" | "weekdays" | "times", string>>;

type LeewayUnit = "hours" | "days" | "weeks";
const UNIT_HOURS: Record<LeewayUnit, number> = { hours: 1, days: 24, weeks: 168 };

function leewayFields(hours: number): { leeway: string; leeway_unit: LeewayUnit } {
  for (const unit of ["weeks", "days"] as const) {
    if (hours % UNIT_HOURS[unit] === 0) return { leeway: String(hours / UNIT_HOURS[unit]), leeway_unit: unit };
  }
  return { leeway: String(hours), leeway_unit: "hours" };
}

const leewayHours = (f: Form) => Number(f.leeway) * UNIT_HOURS[f.leeway_unit];

function emptyForm(): Form {
  return {
    name: "",
    area: "",
    points: "",
    points_per_minute: "",
    schedule_type: "recurring",
    interval_days: "",
    delay_hours: "",
    parent_id: "",
    leeway: "1",
    leeway_unit: "days",
    nag_enabled: false,
    weekdays: [],
    start: "",
    end: "",
  };
}

function formFromChore(c: Chore): Form {
  const f = emptyForm();
  f.name = c.name;
  f.area = c.area ?? "";
  f.points = String(c.points);
  f.points_per_minute = c.points_per_minute === null || c.points_per_minute === undefined ? "" : String(c.points_per_minute);
  Object.assign(f, leewayFields(c.leeway_hours ?? 24));
  f.schedule_type = c.schedule.type;
  if (c.schedule.type === "recurring") f.interval_days = String(c.schedule.interval_days);
  else if (c.schedule.type === "triggered") {
    f.delay_hours = String(c.schedule.delay_hours);
    f.parent_id = c.schedule.parent_id ?? "";
  }
  if (c.nag_window) {
    f.nag_enabled = true;
    f.weekdays = [...c.nag_window.weekdays];
    f.start = c.nag_window.start;
    f.end = c.nag_window.end;
  }
  return f;
}

/** Mirrors the backend's validation: name required, bonus >= 0, rate empty or >= 0, interval/delay > 0. */
export function validate(f: Form): Errors {
  const e: Errors = {};
  if (!f.name.trim()) e.name = "Enter a name.";
  const pts = Number(f.points);
  if (f.points.trim() === "" || !Number.isInteger(pts) || pts < 0) e.points = "Must be a whole number, 0 or more.";
  const rate = Number(f.points_per_minute);
  if (f.points_per_minute.trim() !== "" && (!Number.isFinite(rate) || rate < 0)) e.points_per_minute = "Must be 0 or more, or empty.";
  if (f.schedule_type === "recurring") {
    const n = Number(f.interval_days);
    if (f.interval_days.trim() === "" || !Number.isFinite(n) || n <= 0) e.interval_days = "Must be more than 0.";
  } else if (f.schedule_type === "triggered") {
    const n = Number(f.delay_hours);
    if (f.delay_hours.trim() === "" || !Number.isFinite(n) || n <= 0) e.delay_hours = "Must be more than 0.";
  }
  const lw = Number(f.leeway);
  if (f.leeway.trim() === "" || !Number.isFinite(lw) || lw <= 0) e.leeway = "Must be more than 0.";
  if (f.nag_enabled) {
    if (f.weekdays.length === 0) e.weekdays = "Pick at least one day.";
    if (!/^\d{2}:\d{2}$/.test(f.start) || !/^\d{2}:\d{2}$/.test(f.end)) e.times = "Enter a start and end time.";
  }
  return e;
}

function nagWindowOf(f: Form): NagWindow | null {
  if (!f.nag_enabled) return null;
  return { weekdays: [...f.weekdays].sort((a, b) => a - b), start: f.start, end: f.end };
}

/** Payload for create_chore: only the fields that apply. */
export function createPayload(f: Form): ChoreData {
  const d: ChoreData = { name: f.name.trim(), points: Number(f.points), schedule_type: f.schedule_type };
  if (f.area.trim()) d.area = f.area.trim();
  if (f.schedule_type === "recurring") d.interval_days = Number(f.interval_days);
  else if (f.schedule_type === "triggered") {
    d.delay_hours = Number(f.delay_hours);
    if (f.parent_id) d.parent_id = f.parent_id;
  }
  d.leeway_hours = leewayHours(f);
  const rate = rateOf(f);
  if (rate !== null) d.points_per_minute = rate;
  const w = nagWindowOf(f);
  if (w) d.nag_window = w;
  return d;
}

const rateOf = (f: Form): number | null => (f.points_per_minute.trim() === "" ? null : Number(f.points_per_minute));

const sameWindow = (a: NagWindow | null, b: NagWindow | null) => JSON.stringify(a) === JSON.stringify(b);

/** Payload for update_chore: only changed fields. */
export function updatePayload(c: Chore, f: Form): ChoreData {
  const d: ChoreData = {};
  const name = f.name.trim();
  if (name !== c.name) d.name = name;
  const area = f.area.trim() || null;
  if (area !== (c.area ?? null)) d.area = area;
  const pts = Number(f.points);
  if (pts !== c.points) d.points = pts;
  const rate = rateOf(f);
  if (rate !== (c.points_per_minute ?? null)) d.points_per_minute = rate;
  const s = c.schedule;
  if (f.schedule_type !== s.type) {
    d.schedule_type = f.schedule_type;
    if (f.schedule_type === "recurring") d.interval_days = Number(f.interval_days);
    else if (f.schedule_type === "triggered") {
      d.delay_hours = Number(f.delay_hours);
      if (f.parent_id) d.parent_id = f.parent_id;
    }
  } else if (s.type === "recurring") {
    if (Number(f.interval_days) !== s.interval_days) d.interval_days = Number(f.interval_days);
  } else if (s.type === "triggered") {
    if (Number(f.delay_hours) !== s.delay_hours) d.delay_hours = Number(f.delay_hours);
    const parent = f.parent_id || null;
    if (parent !== s.parent_id) d.parent_id = parent;
  }
  if (leewayHours(f) !== (c.leeway_hours ?? 24)) d.leeway_hours = leewayHours(f);
  const w = nagWindowOf(f);
  const old = c.nag_window
    ? { weekdays: [...c.nag_window.weekdays].sort((a, b) => a - b), start: c.nag_window.start, end: c.nag_window.end }
    : null;
  if (!sameWindow(w, old)) d.nag_window = w;
  return d;
}

export class ChoreNagChoreEditor extends LitElement {
  static properties = {
    store: { attribute: false },
    readOnly: { type: Boolean },
    _editing: { state: true },
    _form: { state: true },
    _errors: { state: true },
    _confirmDelete: { state: true },
    _busy: { state: true },
  };

  static styles = [
    sharedStyles,
    css`
      .form {
        padding: 0 16px 8px;
      }
      .hint {
        margin: 0 0 16px;
        color: var(--secondary-text-color);
      }
      fieldset {
        border: none;
        margin: 0 0 16px;
        padding: 0;
        min-width: 0;
      }
      legend {
        padding: 0;
        margin-bottom: 4px;
        font-size: var(--ha-font-size-s, 12px);
        color: var(--secondary-text-color);
      }
      .two {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
        gap: 0 16px;
      }
      .days {
        display: flex;
        flex-wrap: wrap;
        gap: 0 16px;
      }
      .days .choice {
        gap: 8px;
      }
      .confirm {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
        padding: 8px 8px 8px 16px;
        border-top: 1px solid var(--divider-color);
      }
      .confirm .line1 {
        flex: 1 1 160px;
        white-space: normal;
      }
      .header-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding-right: 8px;
      }
    `,
  ];

  declare store: ChoreNagStore;
  declare readOnly: boolean;
  declare _editing: string | "new" | null;
  declare _form: Form;
  declare _errors: Errors;
  declare _confirmDelete: string | null;
  declare _busy: boolean;

  constructor() {
    super();
    this.readOnly = false;
    this._editing = null;
    this._form = emptyForm();
    this._errors = {};
    this._confirmDelete = null;
    this._busy = false;
  }

  private startNew() {
    this._editing = "new";
    this._form = emptyForm();
    this._errors = {};
    this._confirmDelete = null;
  }

  private startEdit(c: Chore) {
    this._editing = c.id;
    this._form = formFromChore(c);
    this._errors = {};
    this._confirmDelete = null;
  }

  private cancel() {
    this._editing = null;
    this._errors = {};
  }

  private set<K extends keyof Form>(key: K, value: Form[K]) {
    this._form = { ...this._form, [key]: value };
    if (Object.keys(this._errors).length) this._errors = validate(this._form);
  }

  private async save() {
    const errors = validate(this._form);
    this._errors = errors;
    if (Object.keys(errors).length) return;
    const store = this.store;
    let action: () => Promise<void>;
    if (this._editing === "new") {
      const data = createPayload(this._form);
      action = () => api.createChore(store.hass, data);
    } else {
      const chore = store.state?.chores.find((c) => c.id === this._editing);
      if (!chore) {
        this._editing = null;
        return;
      }
      const data = updatePayload(chore, this._form);
      if (Object.keys(data).length === 0) {
        this._editing = null;
        return;
      }
      action = () => api.updateChore(store.hass, chore.id, data);
    }
    this._busy = true;
    const ok = await store.run(action);
    this._busy = false;
    if (ok) this._editing = null;
  }

  private async doDelete(id: string) {
    this._busy = true;
    await this.store.run(() => api.deleteChore(this.store.hass, id));
    this._busy = false;
    this._confirmDelete = null;
  }

  private err(key: keyof Errors) {
    return this._errors[key] ? html`<div class="invalid">${this._errors[key]}</div>` : nothing;
  }

  private textField(name: keyof Form, label: string, type = "text", extra: Record<string, string> = {}) {
    const key = name as "name";
    return html`<label class="field">
      <span class="label">${label}</span>
      <input
        type=${type}
        name=${name}
        inputmode=${extra.inputmode ?? nothing}
        min=${extra.min ?? nothing}
        step=${extra.step ?? nothing}
        maxlength=${extra.maxlength ?? nothing}
        placeholder=${extra.placeholder ?? nothing}
        .value=${this._form[key]}
        @input=${(e: Event) => this.set(key, (e.target as HTMLInputElement).value)}
      />
      ${this.err(name as keyof Errors)}
    </label>`;
  }

  private renderLeeway(chance: number): TemplateResult {
    const f = this._form;
    const hours = leewayHours(f);
    const valid = Number.isFinite(hours) && hours > 0;
    return html`<div class="two">
        ${this.textField("leeway", "Leeway", "number", { min: "0", step: "any", inputmode: "decimal" })}
        <label class="field">
          <span class="label">Unit</span>
          <select
            name="leeway_unit"
            @change=${(e: Event) => this.set("leeway_unit", (e.target as HTMLSelectElement).value as LeewayUnit)}
          >
            ${(["hours", "days", "weeks"] as const).map(
              (u) => html`<option value=${u} ?selected=${f.leeway_unit === u}>${u}</option>`,
            )}
          </select>
        </label>
      </div>
      <p class="hint" data-leeway-hint>
        How long after it's due it's still fine.${valid
          ? html` While due, about one nag every ${durationLabel(meanNagGapHours(hours, chance))}
              (${Math.round(chance * 100)}% chance of one within the leeway).`
          : nothing}
      </p>`;
  }

  private renderPoints(defaultRate: number): TemplateResult {
    const f = this._form;
    const rate = f.points_per_minute.trim() === "" ? defaultRate : Number(f.points_per_minute);
    return html`<div class="two">
        ${this.textField("points_per_minute", "Points per minute", "number", {
          min: "0",
          step: "any",
          inputmode: "decimal",
          placeholder: `default (${formatPoints(defaultRate)})`,
        })}
        ${this.textField("points", "Bonus", "number", { min: "0", step: "1", inputmode: "numeric" })}
      </div>
      <p class="hint" data-points-hint>
        ${Number.isFinite(rate) && rate > 0
          ? html`Timed: start it and stop it when you're done. Everyone on it gets ${formatPoints(rate)} pts per
              minute they worked; the bonus is split between them. 0 per minute: not timed, just mark it done.`
          : html`Not timed: just mark it done for the bonus. Leave points per minute empty for the house default.`}
      </p>`;
  }

  private renderForm(): TemplateResult {
    const f = this._form;
    const state = this.store.state!;
    const parents = state.chores.filter((c) => c.id !== this._editing).sort((a, b) => a.name.localeCompare(b.name));
    return html`<ha-card>
      <h2 class="card-header">${this._editing === "new" ? "New chore" : "Edit chore"}</h2>
      <div class="form">
        ${this.textField("name", "Name", "text", { maxlength: "80" })}
        ${this.textField("area", "Area (optional)", "text", { maxlength: "80" })}
        ${this.renderPoints(state.settings.timer_points_per_minute ?? 0)}

        <fieldset>
          <legend>Schedule</legend>
          ${(["recurring", "triggered", "manual"] as const).map(
            (t) => html`<label class="choice">
              <input
                type="radio"
                name="schedule_type"
                .value=${t}
                value=${t}
                .checked=${f.schedule_type === t}
                @change=${(e: Event) => {
                  if ((e.target as HTMLInputElement).checked) this.set("schedule_type", t);
                }}
              />${SCHEDULE_CHOICES[t]}
            </label>`,
          )}
        </fieldset>

        ${f.schedule_type === "manual"
          ? html`<p class="hint">Never nagged on its own. Use it as the starting point for other chores, like <em>Load dishwasher</em> before <em>Unload dishwasher</em>.</p>`
          : f.schedule_type === "recurring"
          ? this.textField("interval_days", "Every ~N days", "number", { min: "0", step: "any", inputmode: "decimal" })
          : html`<div class="two">
              ${this.textField("delay_hours", "~N hours after", "number", { min: "0", step: "any", inputmode: "decimal" })}
              <label class="field">
                <span class="label">After</span>
                <select
                  name="parent_id"
                  @change=${(e: Event) => this.set("parent_id", (e.target as HTMLSelectElement).value)}
                >
                  <option value="" ?selected=${f.parent_id === ""}>Only via automation</option>
                  ${parents.map(
                    (p) => html`<option value=${p.id} ?selected=${f.parent_id === p.id}>${p.name}</option>`,
                  )}
                </select>
              </label>
            </div>`}

        ${this.renderLeeway(state.settings.nag_chance ?? 0.75)}

        <label class="choice">
          <input
            type="checkbox"
            name="nag_enabled"
            .checked=${f.nag_enabled}
            @change=${(e: Event) => this.set("nag_enabled", (e.target as HTMLInputElement).checked)}
          />Only nag at certain times
        </label>
        ${f.nag_enabled
          ? html`<fieldset>
                <legend>Days</legend>
                <div class="days">
                  ${WEEKDAYS.map(
                    (d, i) => html`<label class="choice">
                      <input
                        type="checkbox"
                        name="weekday"
                        value=${String(i)}
                        .checked=${f.weekdays.includes(i)}
                        @change=${(e: Event) => {
                          const on = (e.target as HTMLInputElement).checked;
                          const days = f.weekdays.filter((x) => x !== i);
                          this.set("weekdays", on ? [...days, i] : days);
                        }}
                      />${d}
                    </label>`,
                  )}
                </div>
                ${this.err("weekdays")}
              </fieldset>
              <div class="two">
                ${this.textField("start", "From", "time")} ${this.textField("end", "Until", "time")}
              </div>
              ${this.err("times")}`
          : nothing}
      </div>
      <div class="card-actions">
        ${haButton("Cancel", () => this.cancel(), { action: "cancel" })}
        ${haButton("Save", () => this.save(), { primary: true, action: "save", disabled: this._busy })}
      </div>
    </ha-card>`;
  }

  private renderList(): TemplateResult {
    const state = this.store.state!;
    const chores = [...state.chores].sort((a, b) => a.name.localeCompare(b.name));
    return html`<ha-card>
      <div class="header-row">
        <h2 class="card-header">Chores</h2>
        ${this.readOnly ? nothing : haButton("Add chore", () => this.startNew(), { action: "add" })}
      </div>
      ${chores.length === 0
        ? html`<div class="empty">No chores yet.${this.readOnly ? "" : " Add the first one."}</div>`
        : chores.map((c) =>
            this._confirmDelete === c.id
              ? html`<div class="confirm" role="alertdialog" aria-label="Confirm delete">
                  <span class="line1">Delete ${c.name}? Its history stays in the feed.</span>
                  ${haButton("Cancel", () => (this._confirmDelete = null), { action: "cancel-delete" })}
                  ${haButton("Delete", () => this.doDelete(c.id), {
                    primary: true,
                    destructive: true,
                    action: "confirm-delete",
                    disabled: this._busy,
                  })}
                </div>`
              : html`<div class="row" data-chore-id=${c.id}>
                  <div class="row-main">
                    <div class="line1">${c.name}</div>
                    <div class="line2">
                      ${subline(
                        c.area,
                        scheduleLabel(state, c),
                        pointsLabel(state, c),
                        `leeway ${durationLabel(c.leeway_hours ?? 24)}`,
                        c.nag_window ? "nag window" : null,
                      )}
                    </div>
                  </div>
                  ${this.readOnly
                    ? nothing
                    : html`${haIconButton("mdi:pencil", `Edit ${c.name}`, () => this.startEdit(c), {
                        action: "edit",
                        id: c.id,
                      })}
                      ${haIconButton("mdi:delete", `Delete ${c.name}`, () => (this._confirmDelete = c.id), {
                        action: "delete",
                        id: c.id,
                      })}`}
                </div>`,
          )}
    </ha-card>`;
  }

  render() {
    if (!this.store?.state) return nothing;
    if (this._editing && !this.readOnly) return this.renderForm();
    return this.renderList();
  }
}
define("chore-nag-chore-editor", ChoreNagChoreEditor);

declare global {
  interface HTMLElementTagNameMap {
    "chore-nag-chore-editor": ChoreNagChoreEditor;
  }
}
