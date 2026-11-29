import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/panel";
import { byText, click, deepQuery, deepText, settle } from "./dom";
import { makeFakeHass, makeState } from "./fake-hass";

type Panel = HTMLElement & { hass: unknown; narrow: boolean };

/** `getUserMedia: null` = the page has no camera API (as on plain HTTP). */
async function openPhoto(getUserMedia: (() => Promise<unknown>) | null) {
  if (getUserMedia)
    Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia: vi.fn(getUserMedia) }, configurable: true });
  const el = document.createElement("chore-nag-panel") as Panel;
  el.hass = makeFakeHass(makeState());
  el.narrow = false;
  document.body.appendChild(el);
  await settle(el);
  click(deepQuery(el, '[data-action="open"][data-id="bathroom"]'));
  await settle(el);
  click(byText(el, "[data-action]", "Done with photo (+20%)"));
  await settle(el);
  await settle(el);
  return el;
}

beforeEach(() => history.replaceState(null, "", "/chore-nag"));
afterEach(() => {
  document.body.innerHTML = "";
  Reflect.deleteProperty(navigator, "mediaDevices");
});

describe("photo capture", () => {
  it("opens the in-page back camera, and stops it on cancel", async () => {
    const stop = vi.fn();
    const stream = new MediaStream();
    stream.getTracks = () => [{ stop } as unknown as MediaStreamTrack];
    const el = await openPhoto(async () => stream);
    expect(deepQuery(el, "chore-nag-camera")).not.toBeNull();
    const constraints = (navigator.mediaDevices.getUserMedia as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(constraints.video.facingMode).toEqual({ ideal: "environment" });
    expect(deepQuery(el, '[data-action="camera-shoot"]')).not.toBeNull();

    click(deepQuery(el, '[data-action="camera-cancel"]'));
    await settle(el);
    expect(deepQuery(el, "chore-nag-camera")).toBeNull();
    expect(stop).toHaveBeenCalled();
    expect(byText(el, "[data-action]", "Done with photo (+20%)")).toBeTruthy();
  });

  it("says HTTPS is needed when the page has no camera API", async () => {
    Object.defineProperty(window, "isSecureContext", { value: false, configurable: true });
    try {
      const el = await openPhoto(null);
      expect(deepText(el)).toContain("opened over HTTPS");
      expect(deepQuery(el, '[data-action="camera-shoot"]')).toBeNull();
      expect(deepQuery(el, '[data-action="camera-gallery"]')).not.toBeNull();
    } finally {
      Reflect.deleteProperty(window, "isSecureContext");
    }
  });

  it("falls back to the gallery when camera access is denied", async () => {
    const el = await openPhoto(async () => {
      throw Object.assign(new Error("denied"), { name: "NotAllowedError" });
    });
    expect(deepText(el)).toContain("Camera access was denied");
    expect(deepQuery(el, '[data-action="camera-shoot"]')).toBeNull();
    const gallery = deepQuery(el, "input[data-gallery]") as HTMLInputElement;
    const picked = vi.fn();
    gallery.addEventListener("click", picked);
    click(deepQuery(el, '[data-action="camera-gallery"]'));
    expect(picked).toHaveBeenCalled();
    expect(gallery.hasAttribute("capture")).toBe(false);
  });
});
