import { describe, expect, it } from "vitest";
import { podarArvore, podarPathfinder } from "../src/core/poda";

const L = (a: number, b: number, forca: number) => ({ a, b, forca });
describe("poda de links", () => {
  const tri = [L(0, 1, 5), L(1, 2, 4), L(0, 2, 1)];
  it("árvore mantém n − 1 ligações mais fortes", () => expect(podarArvore(3, tri).map((l) => l.forca).sort()).toEqual([4, 5]));
  it("Pathfinder remove a ligação superada por um caminho mais forte", () => expect(podarPathfinder(3, tri).map((l) => l.forca).sort()).toEqual([4, 5]));
  it("Pathfinder preserva empates; a árvore não", () => {
    const e = [L(0, 1, 2), L(1, 2, 2), L(0, 2, 2)];
    expect(podarPathfinder(3, e)).toHaveLength(3);
    expect(podarArvore(3, e)).toHaveLength(2);
  });
  it("mantém componentes separados", () => expect(podarPathfinder(4, [L(0, 1, 3), L(2, 3, 1)])).toHaveLength(2));
});

import { reponderarLinks } from "../src/core/poda";
describe("similaridade", () => {
  const m: any = { itens: [{ pesos: { Docs: 4 } }, { pesos: { Docs: 9 } }], links: [{ a: 0, b: 1, forca: 3 }], nomesPesos: ["Docs"], nomesPontuacoes: [] };
  it("cosseno, Jaccard e Dice", () => {
    expect(reponderarLinks(m, "cosseno").links[0].forca).toBeCloseTo(3 / 6);
    expect(reponderarLinks(m, "jaccard").links[0].forca).toBeCloseTo(3 / 10);
    expect(reponderarLinks(m, "dice").links[0].forca).toBeCloseTo(6 / 13);
    expect(reponderarLinks(m, "contagem")).toBe(m);
  });
});

import { selecionarPorAno } from "../src/core/bibliografia";
describe("seleção por ano", () => {
  it("pega os mais frequentes de cada ano, não só os globais", () => {
    const listas = [["a", "b"], ["a", "b"], ["a"], ["c"], ["c", "d"]];
    const regs: any = [{ ano: 2000 }, { ano: 2000 }, { ano: 2000 }, { ano: 2020 }, { ano: 2020 }];
    const total = new Map([["a", 3], ["b", 2], ["c", 2], ["d", 1]]);
    const r = selecionarPorAno(listas, regs, new Set(total.keys()), 1, total, 10);
    expect(r.sort()).toEqual(["a", "c"]);
  });
});
