import { describe, expect, it } from "vitest";
import { anoDoRotulo, layoutTimeline } from "../src/core/timeline";

const O = { W: 1000, ml: 40, mr: 150, topo: 30, maxArcos: 10, rotulosPorCluster: 2 };

describe("timeline por cluster", () => {
  const ent = {
    itens: [
      { ano: 2000, cluster: 1, peso: 5, rotulo: "A", burst: 0 },
      { ano: 2000, cluster: 1, peso: 2, rotulo: "B", burst: 3 },
      { ano: 2004, cluster: 2, peso: 3, rotulo: "C", burst: 0 },
      { ano: null, cluster: 2, peso: 3, rotulo: "D", burst: 0 },
    ],
    links: [{ a: 0, b: 2, forca: 2 }, { a: 1, b: 3, forca: 1 }, { a: 0, b: 1, forca: 1 }],
  };
  it("faixas por tamanho, empilha itens do mesmo ano e ignora itens sem ano", () => {
    const l = layoutTimeline(ent, O)!;
    expect(l.faixas.map((f) => f.cluster)).toEqual([1, 2]);
    expect(l.nos.length).toBe(3);
    const a = l.nos.find((n) => n.i === 0)!, b = l.nos.find((n) => n.i === 1)!;
    expect(a.x).toBe(b.x);
    expect(b.y).toBeGreaterThan(a.y);
    expect(l.anos).toEqual([2000, 2001, 2002, 2003, 2004]);
  });
  it("arcos só entre itens posicionados, com a cor do mais antigo", () => {
    const l = layoutTimeline(ent, O)!;
    expect(l.arcos.length).toBe(2);
    expect(l.arcos.find((x) => x.a === 0 && x.b === 2)!.cor).toBe(1);
    expect(l.arcos.find((x) => x.a === 0 && x.b === 2)!.entre).toBe(true);
  });
  it("limita arcos e escolhe rótulos sem sobrepor", () => {
    const l = layoutTimeline(ent, { ...O, maxArcos: 1 })!;
    expect(l.arcos.length).toBe(1);
    expect(l.rotulos.length).toBeGreaterThan(0);
    expect(l.rotulos.filter((r) => r.forte).length).toBe(2);
  });
  it("sem anos → null", () => {
    expect(layoutTimeline({ itens: [{ ano: null, cluster: 0, peso: 1, rotulo: "x", burst: 0 }], links: [] }, O)).toBeNull();
  });
  it("ano do rótulo", () => {
    expect(anoDoRotulo("FRANZ DR, 1997, MILIT MED")).toBe(1997);
    expect(anoDoRotulo("Silva (2007)")).toBe(2007);
    expect(anoDoRotulo("sem ano")).toBeNull();
  });
});
