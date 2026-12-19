import { describe, expect, it } from "vitest";
import { centralidadeAutovetor, pageRank } from "../src/core/analises";
import type { Mapa } from "../src/core/tipos";

const rede = (n: number, ls: [number, number, number?][]): Mapa => ({
  itens: Array.from({ length: n }, (_, i) => ({ id: i, rotulo: "n" + i, pesos: {}, pontuacoes: {} })) as Mapa["itens"],
  links: ls.map(([a, b, forca]) => ({ a, b, forca: forca ?? 1 })),
  nomesPesos: [], nomesPontuacoes: [],
});
const perto = (a: number, b: number, tol = 1e-6) => expect(Math.abs(a - b)).toBeLessThan(tol);

describe("autovetor", () => {
  it("estrela: centro 1 e folhas 1/√k", () => {
    const x = centralidadeAutovetor(rede(5, [[0, 1], [0, 2], [0, 3], [0, 4]]));
    perto(x[0], 1); for (let i = 1; i < 5; i++) perto(x[i], 1 / 2);
  });
  it("caminho de 3: centro 1 e pontas 1/√2", () => {
    const x = centralidadeAutovetor(rede(3, [[0, 1], [1, 2]]));
    perto(x[1], 1); perto(x[0], Math.SQRT1_2); perto(x[2], Math.SQRT1_2);
  });
  it("triângulo com pendente satisfaz A·x = λ·x", () => {
    const m = rede(4, [[0, 1], [1, 2], [0, 2], [2, 3]]);
    const x = centralidadeAutovetor(m);
    perto(Math.max(...x), 1); perto(x[2], 1); perto(x[0], x[1]);
    expect(x[3]).toBeLessThan(x[0]);
    const lam = (x[0] + x[1] + x[3]) / x[2];
    perto(x[0] * lam, x[1] + x[2]); perto(x[3] * lam, x[2]);
    perto(lam, 2.170086, 1e-5);
  });
  it("componentes desconexas: o núcleo coeso vale 1 e o par isolado fica abaixo; item sozinho é 0", () => {
    const x = centralidadeAutovetor(rede(6, [[0, 1], [0, 2], [1, 2], [3, 4]]));
    perto(Math.max(...x), 1);
    expect(x[3]).toBeLessThan(x[0]); perto(x[5], 0);
  });
});

describe("PageRank", () => {
  it("estrela com 4 folhas: valor fechado", () => {
    const p = pageRank(rede(5, [[0, 1], [0, 2], [0, 3], [0, 4]]));
    const d = 0.85, c = (1 + d * 4) / (5 * (1 + d));
    perto(p[0], c); perto(p[1], (1 - c) / 4); perto(p.reduce((a, b) => a + b, 0), 1);
  });
  it("caminho de 3 é simétrico e soma 1; peso das ligações importa; isolado recebe massa base", () => {
    const p = pageRank(rede(3, [[0, 1], [1, 2]]));
    perto(p[0], p[2]); expect(p[1]).toBeGreaterThan(p[0]); perto(p.reduce((a, b) => a + b, 0), 1);
    const q = pageRank(rede(3, [[0, 1, 5], [1, 2, 1]]));
    expect(q[0]).toBeGreaterThan(q[2]);
    const r = pageRank(rede(3, [[0, 1]]));
    expect(r[2]).toBeGreaterThan(0); perto(r.reduce((a, b) => a + b, 0), 1);
  });
});

describe("integração no mapa", () => {
  it("grava como peso e pontuação, sem duplicar nomes, e recalcula ao editar", async () => {
    const { adicionarCentralidades } = await import("../src/core/analises");
    const { atualizarPesosDeLigacao } = await import("../src/core/editar");
    const m = rede(4, [[0, 1], [1, 2], [2, 3]]);
    adicionarCentralidades(m); adicionarCentralidades(m);
    expect(m.nomesPesos).toEqual(["Autovetor", "PageRank"]);
    expect(m.nomesPontuacoes).toEqual(["Autovetor", "PageRank"]);
    perto(m.itens[1].pesos["Autovetor"], m.itens[1].pontuacoes["Autovetor"]);
    const n = atualizarPesosDeLigacao({ ...m, links: [{ a: 0, b: 1, forca: 1 }] });
    expect(n.itens[2].pesos["Autovetor"]).toBe(0);
  });
});
