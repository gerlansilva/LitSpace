import { describe, expect, it } from "vitest";
import { agrupar, modularidade } from "../src/core/cluster";
import { criarAleatorio } from "../src/core/aleatorio";
import type { Link } from "../src/core/tipos";
import { iraj, mapaDiario } from "./util";

/** Grafo sintético com comunidades plantadas (i % nc) e uma fração `pin` de ligações internas. */
function sintetico(n: number, nc: number, grau: number, pin: number, seed = 1): { links: Link[]; plantado: number[] } {
  const r = criarAleatorio(seed);
  const membros: number[][] = Array.from({ length: nc }, () => []);
  for (let i = 0; i < n; i++) membros[i % nc].push(i);
  const mapa = new Map<number, Link>();
  for (let i = 0; i < n; i++)
    for (let k = 0; k < grau; k++) {
      const m = r() < pin ? membros[i % nc] : null;
      const j = m ? m[Math.floor(r() * m.length)] : Math.floor(r() * n);
      if (j === i) continue;
      const a = Math.min(i, j), b = Math.max(i, j);
      const l = mapa.get(a * n + b);
      if (l) l.forca += 1;
      else mapa.set(a * n + b, { a, b, forca: 1 + Math.floor(r() * 3) });
    }
  return { links: [...mapa.values()], plantado: Array.from({ length: n }, (_, i) => i % nc) };
}

describe("clusterização", () => {
  it("reproduz de perto os clusters do VOSviewer no mapa de periódicos", () => {
    const m = mapaDiario();
    const oraculo = m.itens.map((i) => i.cluster!);
    const meu = agrupar(m.itens.length, m.links, { resolucao: 1, inicios: 10 }) as number[];
    const tamanhos = [...new Set(meu)].map((c) => meu.filter((x) => x === c).length).sort((a, b) => b - a);
    const qOraculo = modularidade(m.links, oraculo, 1);
    const qMeu = modularidade(m.links, meu, 1);
    console.log("clusters:", tamanhos.join(","), "ARI:", iraj(oraculo, meu).toFixed(3), "Q oráculo:", qOraculo.toFixed(4), "Q meu:", qMeu.toFixed(4));
    expect(qMeu).toBeGreaterThanOrEqual(qOraculo - 0.02);
    expect(iraj(oraculo, meu)).toBeGreaterThan(0.5);
  });

  it("é determinístico para a mesma semente", () => {
    const m = mapaDiario();
    const a = agrupar(m.itens.length, m.links, { semente: 3 });
    const b = agrupar(m.itens.length, m.links, { semente: 3 });
    expect(a).toEqual(b);
  });

  it("resolução maior gera mais clusters; tamanho mínimo e junção funcionam", () => {
    const m = mapaDiario();
    const n = m.itens.length;
    const k = (r: (number | undefined)[]) => new Set(r.filter((x) => x !== undefined)).size;
    expect(k(agrupar(n, m.links, { resolucao: 2 }))).toBeGreaterThan(k(agrupar(n, m.links, { resolucao: 0.5 })));
    const grande = agrupar(n, m.links, { resolucao: 3, tamanhoMinimo: 15, juntarPequenos: true });
    const tam = new Map<number, number>();
    grande.forEach((c) => c !== undefined && tam.set(c, (tam.get(c) ?? 0) + 1));
    expect(Math.min(...tam.values())).toBeGreaterThanOrEqual(15);
    const sem = agrupar(n, m.links, { resolucao: 3, tamanhoMinimo: 15, juntarPequenos: false });
    expect(sem.some((c) => c === undefined)).toBe(true);
  });

  it("n=300: qualidade próxima da partição plantada", () => {
    const { links, plantado } = sintetico(300, 8, 6, 0.7);
    const meu = agrupar(300, links) as number[];
    expect(modularidade(links, meu, 1)).toBeGreaterThanOrEqual(modularidade(links, plantado, 1) - 0.01);
    expect(iraj(plantado, meu)).toBeGreaterThan(0.8);
  });

  it("milhares de itens: rápido e com boa modularidade", () => {
    for (const [n, nc, grau] of [[2000, 30, 20], [5000, 60, 20]] as const) {
      const { links, plantado } = sintetico(n, nc, grau, 0.5);
      const t0 = performance.now();
      const meu = agrupar(n, links) as number[];
      const ms = performance.now() - t0;
      expect(ms).toBeLessThan(15000);
      expect(meu.every((c) => c !== undefined)).toBe(true);
      expect(modularidade(links, meu, 1)).toBeGreaterThanOrEqual(modularidade(links, plantado, 1) - 0.01);
    }
  }, 60000);

  it("tamanho mínimo funciona em mapas grandes", () => {
    const n = 3000;
    const { links } = sintetico(n, 150, 8, 0.5);
    const r = agrupar(n, links, { resolucao: 10, tamanhoMinimo: 20, juntarPequenos: true });
    const tam = new Map<number, number>();
    r.forEach((c) => c !== undefined && tam.set(c, (tam.get(c) ?? 0) + 1));
    expect(Math.min(...tam.values())).toBeGreaterThanOrEqual(20);
  }, 60000);
});
