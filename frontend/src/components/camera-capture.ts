import { LitElement, css, html, nothing } from "lit";
import { define, haButton } from "../ha";
import { sharedStyles } from "../styles";

/** Longest side of the captured photo, in pixels. Keeps uploads well under the 10 MB limit. */
const MAX_SIDE = 1920;

/** True when the browser can show a live camera preview in the page. */
export function canUseCamera(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.mediaDevices?.getUserMedia === "function";
}

/**
 * Live back-camera preview with a shutter button. A file input's `capture` attribute is ignored
 * by some webviews (they open the gallery), so the photo is taken in the page instead.
 *
 * Events (non-bubbling): `camera-photo` (detail: { file: File }), `camera-gallery`, `camera-cancel`.
 */
export class ChoreNagCamera extends LitElement {
  static properties = {
    _error: { state: true },
    _ready: { state: true },
  };

  static styles = [
    sharedStyles,
    css`
      video {
        display: block;
        width: 100%;
        max-height: 60vh;
        border-radius: var(--ha-card-border-radius, 12px);
        background: #000;
        object-fit: contain;
      }
      .buttons {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 12px;
      }
      .status {
        color: var(--secondary-text-color);
        margin: 8px 0;
      }
    `,
  ];

  declare _error: string | null;
  declare _ready: boolean;
  private _stream: MediaStream | null = null;
  private _closed = false;

  constructor() {
    super();
    this._error = null;
    this._ready = false;
  }

  connectedCallback(): void {
    super.connectedCallback();
    this._closed = false;
    void this.start();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._closed = true;
    this.stop();
  }

  private async start() {
    if (!canUseCamera()) {
      // Browsers hide the camera API on plain-HTTP pages (except localhost).
      this._error = window.isSecureContext
        ? "This browser can't show the camera here. Choose a photo instead."
        : "The camera only works when Home Assistant is opened over HTTPS. Choose a photo instead, or switch the app's server URL to https://.";
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      if (this._closed) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      this._stream = stream;
      await this.updateComplete;
      const video = this.renderRoot.querySelector("video");
      if (video) {
        video.srcObject = stream;
        await video.play().catch(() => undefined);
      }
      this._ready = true;
    } catch (err) {
      const name = (err as { name?: string })?.name;
      this._error =
        name === "NotAllowedError"
          ? "Camera access was denied. Allow it for Home Assistant, or choose a photo instead."
          : "The camera isn't available here. Choose a photo instead.";
    }
  }

  private stop() {
    this._stream?.getTracks().forEach((t) => t.stop());
    this._stream = null;
  }

  private emit(type: string, detail?: unknown) {
    // Not bubbling: a native <dialog> ancestor treats a bubbling "cancel" as Escape and closes.
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }

  private shoot() {
    const video = this.renderRoot.querySelector("video");
    if (!video || !video.videoWidth) return;
    const scale = Math.min(1, MAX_SIDE / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          this._error = "Couldn't take the photo. Choose a photo instead.";
          return;
        }
        this.stop();
        this.emit("camera-photo", { file: new File([blob], "photo.jpg", { type: "image/jpeg" }) });
      },
      "image/jpeg",
      0.85,
    );
  }

  render() {
    return html`
      ${this._error
        ? html`<p class="status" role="alert">${this._error}</p>`
        : html`<video playsinline muted autoplay aria-label="Camera preview"></video>
            ${this._ready ? nothing : html`<p class="status" role="status">Opening camera…</p>`}`}
      <div class="buttons">
        ${haButton("Cancel", () => this.emit("camera-cancel"), { action: "camera-cancel" })}
        ${haButton("Choose from gallery", () => this.emit("camera-gallery"), { action: "camera-gallery" })}
        ${this._error
          ? nothing
          : haButton("Take photo", () => this.shoot(), {
              primary: true,
              action: "camera-shoot",
              disabled: !this._ready,
            })}
      </div>
    `;
  }
}

define("chore-nag-camera", ChoreNagCamera);

declare global {
  interface HTMLElementTagNameMap {
    "chore-nag-camera": ChoreNagCamera;
  }
}
