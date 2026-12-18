import { describe, expect, it } from "vitest";
import { separarSobrepostos } from "../src/core/layout";

describe("separarSobrepostos", () => {
  it("afasta itens coincidentes e mantém os distantes", () => {
    const x = Float64Array.from([0, 0, 0, 10]);
    const y = Float64Array.from([0, 0, 0, 10]);
    separarSobrepostos(x, y);
    const dmin = 0.032 * 10 * 0.95;
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) expect(Math.hypot(x[i] - x[j], y[i] - y[j])).toBeGreaterThan(dmin);
    expect(Math.hypot(x[3] - 10, y[3] - 10)).toBeLessThan(0.2);
  });
});
