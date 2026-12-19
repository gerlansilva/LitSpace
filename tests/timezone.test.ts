import { describe, it, expect } from "vitest";
import { layoutTimezone } from "../src/core/timezone";

const op = { W: 1000, H: 500, ml: 20, mr: 100, topo: 30, maxLinks: 50, rotulosPorZona: 2 };
describe("layoutTimezone", () => {
  it("vazio sem anos", () => {
    expect(layoutTimezone({ itens: [{ ano: null, cluster: 0, peso: 1, rotulo: "a", burst: 0 }], links: [] }, op)).toBeNull();
  });
  it("coloca cada item na zona do seu ano, sem sobreposição na mesma coluna", () => {
    const itens = Array.from({ length: 60 }, (_, i) => ({ ano: 2000 + (i % 3), cluster: i % 4, peso: 1 + (i % 5), rotulo: "item " + i, burst: i === 3 ? 2 : 0 }));
    const links = Array.from({ length: 40 }, (_, i) => ({ a: i, b: (i * 7 + 1) % 60, forca: 1 + (i % 4) }));
    const L = layoutTimezone({ itens, links }, op)!;
    expect(L.anos).toEqual([2000, 2001, 2002]);
    expect(L.nos).toHaveLength(60);
    for (const n of L.nos) {
      expect(Math.abs(n.x - L.xAno(n.ano))).toBeLessThan(L.larguraZona / 2);
      expect(n.y).toBeGreaterThanOrEqual(30);
      expect(n.y).toBeLessThanOrEqual(500);
    }
    for (const a of L.nos) for (const b of L.nos) if (a.i < b.i && a.ano === b.ano) expect(Math.hypot(a.x - b.x, a.y - b.y) + 0.6).toBeGreaterThan(Math.min(a.r, b.r));
    expect(L.links.length).toBeLessThanOrEqual(50);
    expect(L.rotulos.length).toBeLessThanOrEqual(6);
  });
  it("é determinístico", () => {
    const itens = Array.from({ length: 20 }, (_, i) => ({ ano: 2010 + (i % 2), cluster: i % 2, peso: 1, rotulo: "x" + i, burst: 0 }));
    const links = [{ a: 0, b: 1, forca: 2 }];
    expect(JSON.stringify(layoutTimezone({ itens, links }, op))).toBe(JSON.stringify(layoutTimezone({ itens, links }, op)));
  });
});
