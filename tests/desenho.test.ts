import { describe, expect, it } from "vitest";
import { pesosRelativos, raioItem, tamanhoRotulo } from "../src/ui/desenho";

describe("tamanhos do mapa (padrão do VOSviewer Online)", () => {
  it("peso relativo é a razão pela média, sem esticar mínimo–máximo", () => {
    expect(pesosRelativos([2, 4, 6])).toEqual([0.5, 1, 1.5]);
    expect(pesosRelativos([])).toEqual([]);
    expect(pesosRelativos([0, 0])).toEqual([1, 1]);
  });

  it("raio do círculo: 8·rel^variação, mínimo 2,5 px", () => {
    expect(raioItem(1, 0.5)).toBeCloseTo(8);
    expect(raioItem(4, 0.5)).toBeCloseTo(16);
    expect(raioItem(0.01, 0.5)).toBe(2.5);
    expect(raioItem(1, 0.5, 0.85)).toBeCloseTo(6.8);
    expect(raioItem(1, 0.5, 1, 2)).toBeCloseTo(16);
  });

  it("tamanho do rótulo: 9 + 4·rel^variação px", () => {
    expect(tamanhoRotulo(1, 0.5)).toBeCloseTo(13);
    expect(tamanhoRotulo(4, 0.5)).toBeCloseTo(17);
    expect(tamanhoRotulo(0, 0.5)).toBe(9);
    expect(tamanhoRotulo(1, 0.5, 0.9)).toBeCloseTo(11.7);
  });
});
