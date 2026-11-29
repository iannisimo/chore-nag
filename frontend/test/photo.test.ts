import { afterEach, describe, expect, it, vi } from "vitest";
import { fitWithin, shrinkPhoto } from "../src/photo";

afterEach(() => vi.unstubAllGlobals());

describe("fitWithin (720p)", () => {
  it("fits landscape and portrait photos in 1280x720", () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 960, height: 720 });
    expect(fitWithin(3000, 4000)).toEqual({ width: 720, height: 960 });
    expect(fitWithin(4000, 1800)).toEqual({ width: 1280, height: 576 });
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 }); // never upscales
  });
});

describe("shrinkPhoto", () => {
  it("re-encodes a large photo as a small JPEG in EXIF orientation", async () => {
    const close = vi.fn();
    const bitmapFactory = vi.fn(async () => ({ width: 4000, height: 3000, close }));
    vi.stubGlobal("createImageBitmap", bitmapFactory);
    const drawn: number[][] = [];
    const realCreate = document.createElement.bind(document);
    vi.spyOn(document, "createElement").mockImplementation((tag: string) => {
      const el = realCreate(tag);
      if (tag === "canvas") {
        const c = el as HTMLCanvasElement;
        c.getContext = (() => ({ drawImage: (_b: unknown, ...a: number[]) => drawn.push(a) })) as never;
        c.toBlob = ((cb: BlobCallback, type?: string) => cb(new Blob(["small"], { type }))) as never;
      }
      return el;
    });
    const original = new File([new Uint8Array(5_000_000)], "IMG_0001.jpg", { type: "image/jpeg" });
    const out = await shrinkPhoto(original);
    expect(bitmapFactory).toHaveBeenCalledWith(original, { imageOrientation: "from-image" });
    expect(drawn).toEqual([[0, 0, 960, 720]]);
    expect(out.type).toBe("image/jpeg");
    expect(out.size).toBeLessThan(original.size);
    expect(close).toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  it("keeps the original when the photo can't be decoded", async () => {
    vi.stubGlobal("createImageBitmap", vi.fn(async () => {
      throw new Error("HEIC not supported");
    }));
    const original = new File(["x"], "IMG.heic", { type: "image/heic" });
    expect(await shrinkPhoto(original)).toBe(original);
  });
});
