// Thin wrappers that render Home Assistant's own elements when the HA frontend has them
// registered, and a native element styled with HA theme variables otherwise. HA lazy-loads
// many of its components, so a custom panel cannot assume e.g. ha-dialog is defined.
import { html, nothing, type TemplateResult } from "lit";
import { html as staticHtml, unsafeStatic } from "lit/static-html.js";

export const isDefined = (tag: string): boolean => !!customElements.get(tag);

/** Define a custom element once; both bundles (panel and card) share component modules. */
export function define(tag: string, ctor: CustomElementConstructor): void {
  if (!customElements.get(tag)) customElements.define(tag, ctor);
}

export type ButtonOpts = {
  primary?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  action?: string;
  id?: string;
  label?: string; // accessible label override
};

/** An HA button: ha-button, else mwc-button, else a native <button class="btn">. */
export function haButton(
  content: string | TemplateResult,
  onClick: (ev: Event) => void,
  opts: ButtonOpts = {},
): TemplateResult {
  const tag = isDefined("ha-button") ? "ha-button" : isDefined("mwc-button") ? "mwc-button" : "button";
  const t = unsafeStatic(tag);
  const cls = ["btn", opts.primary ? "primary" : "", opts.destructive ? "destructive" : ""].filter(Boolean).join(" ");
  return staticHtml`<${t}
    class=${cls}
    data-action=${opts.action ?? nothing}
    data-id=${opts.id ?? nothing}
    aria-label=${opts.label ?? nothing}
    appearance=${tag === "ha-button" && !opts.primary ? "plain" : nothing}
    variant=${tag === "ha-button" && opts.destructive ? "danger" : nothing}
    ?unelevated=${tag === "mwc-button" && opts.primary}
    ?disabled=${!!opts.disabled}
    type=${tag === "button" ? "button" : nothing}
    @click=${(ev: Event) => {
      ev.stopPropagation();
      if (!opts.disabled) onClick(ev);
    }}
  >${content}</${t}>`;
}

/** An icon button: ha-icon-button with a slotted ha-icon, else a native button. */
export function haIconButton(
  icon: string,
  label: string,
  onClick: (ev: Event) => void,
  opts: { action?: string; id?: string } = {},
): TemplateResult {
  const handler = (ev: Event) => {
    ev.stopPropagation();
    onClick(ev);
  };
  const iconTpl = isDefined("ha-icon")
    ? html`<ha-icon icon=${icon}></ha-icon>`
    : html`<span class="icon-fallback">${label}</span>`;
  if (isDefined("ha-icon-button")) {
    return html`<ha-icon-button
      .label=${label}
      title=${label}
      data-action=${opts.action ?? nothing}
      data-id=${opts.id ?? nothing}
      @click=${handler}
      >${iconTpl}</ha-icon-button
    >`;
  }
  return html`<button
    type="button"
    class="icon-btn"
    aria-label=${label}
    title=${label}
    data-action=${opts.action ?? nothing}
    data-id=${opts.id ?? nothing}
    @click=${handler}
  >
    ${iconTpl}
  </button>`;
}

/** An inline alert: ha-alert, else a native role=alert box. */
export function haAlert(
  message: string,
  type: "error" | "info" | "warning" = "error",
  onDismiss?: () => void,
): TemplateResult {
  if (isDefined("ha-alert")) {
    return html`<ha-alert
      alert-type=${type}
      ?dismissable=${!!onDismiss}
      data-error=${type === "error" ? "" : nothing}
      @alert-dismissed-clicked=${() => onDismiss?.()}
      >${message}</ha-alert
    >`;
  }
  return html`<div class="alert ${type}" role=${type === "error" ? "alert" : "status"} data-error=${type === "error" ? "" : nothing}>
    <span class="alert-text">${message}</span>
    ${onDismiss ? haIconButton("mdi:close", "Dismiss", () => onDismiss()) : nothing}
  </div>`;
}
