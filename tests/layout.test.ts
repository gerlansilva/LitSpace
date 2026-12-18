import { describe, expect, it } from "vitest";
import { calcularLayout, LAYOUT_PADRAO } from "../src/core/layout";
import { mapaDiario } from "./util";

/** Correlação de Pearson entre as matrizes de distâncias (invariante a rotação/reflexão/escala). */
function correlacaoDistancias(ax: ArrayLike<number>, ay: ArrayLike<number>, bx: ArrayLike<number>, by: ArrayLike<number>) {
  const n = ax.length;
  const da: number[] = [];
  const db: number[] = [];
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      da.push(Math.hypot(ax[i] - ax[j], ay[i] - ay[j]));
      db.push(Math.hypot(bx[i] - bx[j], by[i] - by[j]));
    }
  const m = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length;
  const ma = m(da);
  const mb = m(db);
  let sab = 0, saa = 0, sbb = 0;
  da.forEach((v, k) => {
    sab += (v - ma) * (db[k] - mb);
    saa += (v - ma) ** 2;
    sbb += (db[k] - mb) ** 2;
  });
  return sab / Math.sqrt(saa * sbb);
}

describe("layout (comparado com as coordenadas do VOSviewer)", () => {
  it("com atração 2, repulsão 1 e força de associação, reproduz o mapa original (correlação de distâncias)", () => {
    const m = mapaDiario();
    const n = m.itens.length;
    const ox = m.itens.map((i) => i.x!);
    const oy = m.itens.map((i) => i.y!);
    const L = calcularLayout(n, m.links, { atracao: 2, repulsao: 1, inicios: 1, iteracoesMax: 800, compactar: false });
    const c = correlacaoDistancias(L.x, L.y, ox, oy);
    console.log("correlação das distâncias com o VOSviewer:", c.toFixed(4));
    expect(c).toBeGreaterThan(0.99);
  }, 60000);

  it("outros expoentes dão resultados diferentes do original", () => {
    const m = mapaDiario();
    const n = m.itens.length;
    const ox = m.itens.map((i) => i.x!);
    const oy = m.itens.map((i) => i.y!);
    const L = calcularLayout(n, m.links, { atracao: 1, repulsao: 0, iteracoesMax: 300, compactar: false });
    expect(correlacaoDistancias(L.x, L.y, ox, oy)).toBeLessThan(0.97);
  }, 60000);
});

describe("layout aproximado (mapas grandes)", () => {
  const grafo = (n: number, k: number) => {
    let s = 7;
    const r = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
    const mp = new Map<number, number>();
    for (let i = 0; i < n; i++)
      for (let t = 0; t < 8; t++) {
        let j = r() < 0.8 ? (i % k) + k * Math.floor(r() * Math.floor(n / k)) : Math.floor(r() * n);
        j %= n;
        if (j === i) continue;
        const key = Math.min(i, j) * n + Math.max(i, j);
        mp.set(key, (mp.get(key) ?? 0) + 1 + Math.floor(r() * 3));
      }
    return [...mp].map(([key, forca]) => ({ a: Math.floor(key / n), b: key % n, forca }));
  };

  it("em n=300 o resultado aproximado fica próximo do exato (correlação das distâncias > 0,95)", () => {
    const L = grafo(300, 6);
    const ex = calcularLayout(300, L, { aproximar: "nunca" });
    const ap = calcularLayout(300, L, { aproximar: "sempre" });
    expect(correlacaoDistancias(ex.x, ex.y, ap.x, ap.y)).toBeGreaterThan(0.95);
  }, 60000);

  it("modo auto usa o cálculo exato para n ≤ 400 (mesmo resultado que 'nunca')", () => {
    const m = mapaDiario();
    const a = calcularLayout(m.itens.length, m.links, { aproximar: "auto", iteracoesMax: 100 });
    const b = calcularLayout(m.itens.length, m.links, { aproximar: "nunca", iteracoesMax: 100 });
    expect(Array.from(a.x)).toEqual(Array.from(b.x));
  });

  it("n=2000 termina em poucos segundos com coordenadas finitas", () => {
    const L = grafo(2000, 10);
    const t = Date.now();
    const r = calcularLayout(2000, L, {});
    expect(Date.now() - t).toBeLessThan(30000);
    expect(Array.from(r.x).every(Number.isFinite) && Array.from(r.y).every(Number.isFinite)).toBe(true);
  }, 60000);
});

describe("componentes desconectados (como no VOSviewer)", () => {
  it("o padrão usa atração 2 e repulsão 1", () => {
    expect(LAYOUT_PADRAO.atracao).toBe(2);
    expect(LAYOUT_PADRAO.repulsao).toBe(1);
  });

  it("atrai componentes com similaridade mínima em vez de encaixá-los em prateleira", () => {
    const links = [
      { a: 0, b: 1, forca: 5 },
      { a: 1, b: 2, forca: 4 },
      { a: 3, b: 4, forca: 5 },
      { a: 4, b: 5, forca: 4 },
    ];
    const L = calcularLayout(6, links, { evitarSobreposicao: false, iteracoesMax: 500 });
    expect([...L.x, ...L.y].every(Number.isFinite)).toBe(true);
    const d = (i: number, j: number) => Math.hypot(L.x[i] - L.x[j], L.y[i] - L.y[j]);
    const dentro = (d(0, 1) + d(1, 2) + d(3, 4) + d(4, 5)) / 4;
    const entre = (d(0, 3) + d(0, 4) + d(1, 4) + d(2, 5) + d(1, 3) + d(2, 4)) / 6;
    expect(dentro).toBeGreaterThan(0);
    expect(entre).toBeGreaterThan(dentro);
    // o mapa fica compacto o bastante para caber numa figura: nada de componentes a distância arbitrária
    expect(entre / dentro).toBeLessThan(60);
  }, 60000);
});
