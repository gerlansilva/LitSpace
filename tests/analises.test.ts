import { describe, expect, it } from "vitest";
import { intermediacao, itensPonte, picosKleinberg, silhueta } from "../src/core/analises";
import type { Mapa } from "../src/core/tipos";

const it_ = (id: string, cluster: number) => ({ id, rotulo: id, cluster, pesos: {}, pontuacoes: {} });
const mapa = (n: number, clusters: number[], ls: [number, number, number][]): Mapa => ({ itens: Array.from({ length: n }, (_, i) => it_(String(i), clusters[i])), links: ls.map(([a, b, forca]) => ({ a, b, forca })), nomesPesos: [], nomesPontuacoes: [] });

describe("picos de Kleinberg", () => {
  const anos = Array.from({ length: 12 }, (_, i) => 2010 + i);
  const d = anos.map(() => 20);
  it("série constante não tem pico", () => expect(picosKleinberg(anos, anos.map(() => 2), d)).toEqual([]));
  it("detecta o intervalo de pico", () => {
    const r = anos.map((a) => (a >= 2015 && a <= 2017 ? 10 : 1));
    const p = picosKleinberg(anos, r, d);
    expect(p).toHaveLength(1);
    expect(p[0].inicio).toBeGreaterThanOrEqual(2015);
    expect(p[0].fim).toBeLessThanOrEqual(2017);
    expect(p[0].peso).toBeGreaterThan(2);
  });
  it("uma ocorrência isolada não é pico", () => {
    const r = anos.map((a) => (a === 2015 ? 1 : 0));
    expect(picosKleinberg(anos, r, d)).toEqual([]);
  });
});

describe("silhueta e pontes", () => {
  // dois triângulos ligados por uma ponte (item 2 — item 3)
  const m = mapa(6, [1, 1, 1, 2, 2, 2], [[0, 1, 5], [1, 2, 5], [0, 2, 5], [3, 4, 5], [4, 5, 5], [3, 5, 5], [2, 3, 1]]);
  it("clusters bem separados têm silhueta alta", () => expect(silhueta(m).geral).toBeGreaterThan(0.5));
  it("a ponte tem a maior intermediação", () => {
    const b = intermediacao(m);
    expect(Math.max(b[2], b[3])).toBe(1);
    expect(b[0]).toBe(0);
  });
  it("itensPonte exige ligações para outros clusters", () => {
    const m3 = mapa(7, [1, 1, 1, 2, 2, 2, 3], [[0, 1, 5], [1, 2, 5], [0, 2, 5], [3, 4, 5], [4, 5, 5], [3, 5, 5], [2, 6, 1], [6, 3, 1]]);
    const pontes = itensPonte(m3);
    expect(pontes[0].indice).toBe(6);
    expect(pontes[0].clustersLigados).toBe(2);
  });
});

import { clustersCsv, itensCsv, paraGexf, paraGraphml, paraPajek } from "../src/core/exportacao";
describe("exportações", () => {
  const m = mapa(3, [1, 1, 2], [[0, 1, 2], [1, 2, 1]]);
  m.itens[0].rotulo = 'A & "B"';
  it("CSV de itens traz cluster e cabeçalho com BOM", () => {
    const c = itensCsv(m);
    expect(c.startsWith("\ufeff")).toBe(true);
    expect(c.replace("\ufeff", "").split("\r\n")[0]).toBe("item;cluster;ligações;força total das ligações;x;y");
    expect(c).toContain('"A & ""B""";1;1;2');
  });
  it("CSV de clusters traz uma linha por cluster, com nome, itens, percentual e silhueta", () => {
    const c = clustersCsv(m, new Map([[2, "Tema B"]]));
    const l = c.replace("\ufeff", "").split("\r\n");
    expect(l[0]).toBe("cluster;nome;itens;percentual (%);silhueta");
    expect(l).toHaveLength(3);
    expect(l[1]).toBe("1;Cluster 1;2;66,67;1");
    expect(l[2]).toBe("2;Tema B;1;33,33;0");
  });
  it("GraphML escapa texto e lista nós e arestas", () => {
    const g = paraGraphml(m);
    expect(g).toContain("A &amp; &quot;B&quot;");
    expect(g.match(/<node /g)).toHaveLength(3);
    expect(g.match(/<edge /g)).toHaveLength(2);
  });
  it("Pajek traz vértices, arestas e partição", () => {
    const p = paraPajek(m);
    expect(p.net).toContain("*Vertices 3");
    expect(p.net).toContain("1 2 2");
    expect(p.clu.split("\n")).toEqual(["*Vertices 3", "1", "1", "2"]);
  });
  it("GEXF traz cluster por nó", () => expect(paraGexf(m).match(/attvalue for="0"/g)).toHaveLength(3));
});
