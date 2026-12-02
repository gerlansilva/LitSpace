import type { Link } from "./tipos";
import { criarAleatorio, embaralhar } from "./aleatorio";

export interface OpcoesCluster {
  /** Resolução (>= 0): quanto maior, mais clusters. */
  resolucao: number;
  /** Tamanho mínimo de cada cluster. */
  tamanhoMinimo: number;
  /** Junta clusters pequenos aos maiores; se falso, seus itens ficam sem cluster. */
  juntarPequenos: boolean;
  /** Número de inícios aleatórios. */
  inicios: number;
  semente: number;
}

export const CLUSTER_PADRAO: OpcoesCluster = {
  resolucao: 1,
  tamanhoMinimo: 1,
  juntarPequenos: true,
  inicios: 10,
  semente: 0,
};

interface Grafo {
  n: number;
  vizinhos: Map<number, number>[]; // vizinhos[i]: j -> força (sem laços)
  laco: number[]; // força dos laços (após agregação)
  grau: number[]; // k_i = soma das forças (laço conta duas vezes)
  m2: number; // 2m
}

function construirGrafo(n: number, links: Link[]): Grafo {
  const vizinhos = Array.from({ length: n }, () => new Map<number, number>());
  for (const l of links) {
    if (l.a === l.b) continue;
    vizinhos[l.a].set(l.b, (vizinhos[l.a].get(l.b) ?? 0) + l.forca);
    vizinhos[l.b].set(l.a, (vizinhos[l.b].get(l.a) ?? 0) + l.forca);
  }
  const laco = new Array<number>(n).fill(0);
  const grau = vizinhos.map((v) => [...v.values()].reduce((s, f) => s + f, 0));
  return { n, vizinhos, laco, grau, m2: grau.reduce((s, g) => s + g, 0) };
}

/** Modularidade com resolução γ: Σ_c [ in_c/2m − γ (tot_c/2m)² ]. */
export function modularidade(links: Link[], comunidade: number[], resolucao: number): number {
  const n = comunidade.length;
  const g = construirGrafo(n, links);
  if (g.m2 === 0) return 0;
  const interno = new Map<number, number>();
  const total = new Map<number, number>();
  for (let i = 0; i < n; i++) {
    const c = comunidade[i];
    total.set(c, (total.get(c) ?? 0) + g.grau[i]);
  }
  for (const l of links) {
    if (comunidade[l.a] === comunidade[l.b]) {
      interno.set(comunidade[l.a], (interno.get(comunidade[l.a]) ?? 0) + 2 * l.forca);
    }
  }
  let q = 0;
  for (const [c, t] of total) q += (interno.get(c) ?? 0) / g.m2 - resolucao * (t / g.m2) ** 2;
  return q;
}

/** Mesma conta de `modularidade`, reaproveitando o grafo já construído e usando vetores em vez de Maps. */
function modularidadeGrafo(g: Grafo, links: Link[], comunidade: number[], resolucao: number): number {
  const n = g.n;
  if (g.m2 === 0) return 0;
  const total = new Float64Array(n);
  const interno = new Float64Array(n);
  const ordem: number[] = []; // ordem de primeira aparição (como na iteração do Map)
  const visto = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const c = comunidade[i];
    if (!visto[c]) { visto[c] = 1; ordem.push(c); }
    total[c] += g.grau[i];
  }
  for (const l of links) {
    const c = comunidade[l.a];
    if (c === comunidade[l.b]) interno[c] += 2 * l.forca;
  }
  let q = 0;
  for (const c of ordem) q += interno[c] / g.m2 - resolucao * (total[c] / g.m2) ** 2;
  return q;
}

/** Vizinhança em formato compacto (CSR), na mesma ordem de inserção dos Maps. */
function compactar(g: Grafo) {
  const off = new Int32Array(g.n + 1);
  for (let i = 0; i < g.n; i++) off[i + 1] = off[i] + g.vizinhos[i].size;
  const nb = new Int32Array(off[g.n]);
  const w = new Float64Array(off[g.n]);
  for (let i = 0; i < g.n; i++) {
    let k = off[i];
    for (const [j, f] of g.vizinhos[i]) { nb[k] = j; w[k++] = f; }
  }
  return { off, nb, w };
}

function louvain(g0: Grafo, resolucao: number, rnd: () => number): number[] {
  const n0 = g0.n;
  let membro = Array.from({ length: n0 }, (_, i) => i); // nó original -> supernó atual
  let g = g0;
  for (let nivel = 0; nivel < 50; nivel++) {
    const n = g.n;
    const com = Array.from({ length: n }, (_, i) => i);
    const tot = g.grau.slice();
    const { off, nb, w } = compactar(g);
    const acum = new Float64Array(n); // força de i para cada comunidade vizinha
    const marca = new Int32Array(n).fill(-1);
    const tocadas = new Int32Array(n);
    let melhorou = false;
    let moveu = true;
    let rodadas = 0;
    while (moveu && rodadas++ < 100) {
      moveu = false;
      const ordem = embaralhar(Array.from({ length: n }, (_, i) => i), rnd);
      for (const i of ordem) {
        const ci = com[i];
        const ki = g.grau[i];
        let nt = 0;
        for (let k = off[i]; k < off[i + 1]; k++) {
          const c = com[nb[k]];
          if (marca[c] !== i) { marca[c] = i; acum[c] = 0; tocadas[nt++] = c; }
          acum[c] += w[k];
        }
        tot[ci] -= ki;
        let melhor = ci;
        let melhorGanho = (marca[ci] === i ? acum[ci] : 0) - (resolucao * tot[ci] * ki) / g.m2;
        for (let t = 0; t < nt; t++) {
          const c = tocadas[t];
          const ganho = acum[c] - (resolucao * tot[c] * ki) / g.m2;
          if (ganho > melhorGanho + 1e-12) {
            melhorGanho = ganho;
            melhor = c;
          }
        }
        tot[melhor] += ki;
        if (melhor !== ci) {
          com[i] = melhor;
          moveu = true;
          melhorou = true;
        }
      }
      // `marca` usa o índice do nó; reinicia entre rodadas para não confundir nó i com a rodada anterior
      marca.fill(-1);
    }
    if (!melhorou) break;
    // reindexa comunidades e agrega
    const novo = new Map<number, number>();
    for (const c of com) if (!novo.has(c)) novo.set(c, novo.size);
    const idx = com.map((c) => novo.get(c)!);
    membro = membro.map((s) => idx[s]);
    const nn = novo.size;
    const viz = Array.from({ length: nn }, () => new Map<number, number>());
    const laco = new Array<number>(nn).fill(0);
    for (let i = 0; i < n; i++) {
      laco[idx[i]] += g.laco[i];
      for (const [j, f] of g.vizinhos[i]) {
        if (idx[i] === idx[j]) laco[idx[i]] += f / 2 + 0; // cada link interno é visto duas vezes
        else if (idx[i] < idx[j]) {
          viz[idx[i]].set(idx[j], (viz[idx[i]].get(idx[j]) ?? 0) + f);
          viz[idx[j]].set(idx[i], (viz[idx[j]].get(idx[i]) ?? 0) + f);
        }
      }
    }
    const grau = viz.map((v, i) => [...v.values()].reduce((s, f) => s + f, 0) + 2 * laco[i]);
    g = { n: nn, vizinhos: viz, laco, grau, m2: g.m2 };
  }
  return membro;
}

/** Agrupa os itens (clusterização por modularidade com resolução). Retorna cluster 1..K (1 = maior) ou undefined. */
export function agrupar(
  n: number,
  links: Link[],
  opcoes: Partial<OpcoesCluster> = {},
): (number | undefined)[] {
  const o = { ...CLUSTER_PADRAO, ...opcoes };
  if (n === 0) return [];
  const g = construirGrafo(n, links);
  if (g.m2 === 0) return Array.from({ length: n }, () => 1);
  const rnd = criarAleatorio(o.semente);
  let melhor: number[] | null = null;
  let melhorQ = -Infinity;
  for (let s = 0; s < Math.max(1, o.inicios); s++) {
    const r = louvain(g, o.resolucao, rnd);
    const q = modularidadeGrafo(g, links, r, o.resolucao);
    if (q > melhorQ + 1e-12) {
      melhorQ = q;
      melhor = r;
    }
  }
  return posProcessar(melhor!, n, links, o);
}

function posProcessar(com: number[], n: number, links: Link[], o: OpcoesCluster): (number | undefined)[] {
  const resultado: (number | undefined)[] = com.slice();
  const tamanho = () => {
    const t = new Map<number, number>();
    for (const c of resultado) if (c !== undefined) t.set(c, (t.get(c) ?? 0) + 1);
    return t;
  };
  if (o.tamanhoMinimo > 1) {
    // índices dos links de cada item, em ordem crescente
    const linksDe: number[][] = Array.from({ length: n }, () => []);
    links.forEach((l, k) => { linksDe[l.a].push(k); if (l.b !== l.a) linksDe[l.b].push(k); });
    for (let iter = 0; iter < n; iter++) {
      const t = tamanho();
      const pequenos = [...t].filter(([, s]) => s < o.tamanhoMinimo).sort((a, b) => a[1] - b[1]);
      if (pequenos.length === 0) break;
      const [cp] = pequenos[0];
      if (!o.juntarPequenos) {
        for (let i = 0; i < n; i++) if (resultado[i] === cp) resultado[i] = undefined;
        continue;
      }
      // junta ao cluster com maior força de ligação
      const forcaPara = new Map<number, number>();
      const idxLinks = new Set<number>();
      for (let i = 0; i < n; i++) if (resultado[i] === cp) for (const k of linksDe[i]) idxLinks.add(k);
      for (const k of [...idxLinks].sort((a, b) => a - b)) {
        const l = links[k];
        const ca = resultado[l.a];
        const cb = resultado[l.b];
        if (ca === cp && cb !== undefined && cb !== cp) forcaPara.set(cb, (forcaPara.get(cb) ?? 0) + l.forca);
        if (cb === cp && ca !== undefined && ca !== cp) forcaPara.set(ca, (forcaPara.get(ca) ?? 0) + l.forca);
      }
      const alvo = [...forcaPara].sort((a, b) => b[1] - a[1])[0]?.[0];
      if (alvo === undefined) {
        for (let i = 0; i < n; i++) if (resultado[i] === cp) resultado[i] = undefined;
      } else {
        for (let i = 0; i < n; i++) if (resultado[i] === cp) resultado[i] = alvo;
      }
    }
  }
  // renumera: 1 = maior cluster
  const t = tamanho();
  const ordem = [...t].sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([c]) => c);
  const novo = new Map(ordem.map((c, i) => [c, i + 1]));
  return resultado.map((c) => (c === undefined ? undefined : novo.get(c)));
}
