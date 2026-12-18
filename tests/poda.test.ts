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
