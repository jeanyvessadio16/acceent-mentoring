import { describe, expect, it } from "vitest";
import { validateVisualImageBytes } from "./visual-upload";

describe("validateVisualImageBytes", () => {
  it("accepts JPEG, PNG, and WEBP magic bytes", () => {
    const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
    expect(validateVisualImageBytes(jpg.length, jpg)).toEqual({
      valid: true,
      mimeType: "image/jpeg",
      ext: "jpg",
    });

    const png = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);
    expect(validateVisualImageBytes(png.length, png)).toEqual({
      valid: true,
      mimeType: "image/png",
      ext: "png",
    });

    const webp = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]);
    expect(validateVisualImageBytes(webp.length, webp)).toEqual({
      valid: true,
      mimeType: "image/webp",
      ext: "webp",
    });
  });

  it("rejects non-image payloads and files exceeding 5 MB", () => {
    const svg = new TextEncoder().encode("<svg><script>alert(1)</script></svg>");
    const bad = validateVisualImageBytes(svg.length, svg);
    expect(bad.valid).toBe(false);

    const jpg = new Uint8Array([0xff, 0xd8, 0xff]);
    const tooLarge = validateVisualImageBytes(6 * 1024 * 1024, jpg);
    expect(tooLarge.valid).toBe(false);
  });
});
