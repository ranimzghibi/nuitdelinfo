import { describe, expect, it } from "vitest";
import { sniffImage, STORED_NAME } from "./images";

const bytes = (...values: number[]) => new Uint8Array([...values, ...new Array(16).fill(0)]);

describe("sniffImage", () => {
  it("recognises JPEG, PNG and WebP signatures", () => {
    expect(sniffImage(bytes(0xff, 0xd8, 0xff, 0xe0))?.ext).toBe("jpg");
    expect(sniffImage(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))?.ext).toBe("png");
    const webp = new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ");
    expect(sniffImage(webp)?.ext).toBe("webp");
  });

  it("rejects HTML/SVG/scripts renamed as images", () => {
    expect(sniffImage(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(sniffImage(new TextEncoder().encode("<!DOCTYPE html><script>"))).toBeNull();
    expect(sniffImage(new TextEncoder().encode("RIFF\0\0\0\0WAVEfmt "))).toBeNull();
  });
});

describe("STORED_NAME", () => {
  it("only accepts generated names (no traversal)", () => {
    expect(STORED_NAME.test("0123456789abcdef0123456789abcdef.png")).toBe(true);
    expect(STORED_NAME.test("../../.env")).toBe(false);
    expect(STORED_NAME.test("0123456789abcdef0123456789abcdef.png/../x")).toBe(false);
    expect(STORED_NAME.test("0123456789abcdef0123456789abcdef.svg")).toBe(false);
  });
});
