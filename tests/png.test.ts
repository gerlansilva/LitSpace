import { describe, expect, it } from "vitest";
import { definirDpi, lerDpi } from "../src/core/png";

// PNG 1x1 mínimo
const PNG = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));
describe("dpi do PNG", () => {
  it("grava e lê 300 dpi mantendo o resto", () => {
    const out = definirDpi(PNG, 300);
    expect(lerDpi(out)).toBe(300);
    expect(out.length).toBe(PNG.length + 21);
    expect(lerDpi(definirDpi(out, 600))).toBe(600);
    expect(definirDpi(out, 600).length).toBe(out.length);
  });
});
