import type { Mapa } from "./tipos";

/* ---------- Picos de atividade (Kleinberg, 2002) ---------- */

export interface Pico {
  inicio: number;
  fim: number;
  /** soma, no intervalo, do ganho de verossimilhança do estado de pico sobre o estado basal */
  peso: number;
  /** estado mais alto atingido (1 = pico; 2+ = pico mais intenso) */
  nivel: number;
}

/**
 * Detecção de picos em lotes (um por ano): `r[t]` documentos em que o item aparece e `d[t]` documentos no ano.
 * Autômato de `estados` níveis com taxas p0·s^i; subir de nível custa γ·ln(n) por degrau; caminho de menor custo por Viterbi.
 */
export function picosKleinberg(anos: number[], r: number[], d: number[], opcoes: { s?: number; gama?: number; estados?: number; pesoMin?: number } = {}): Pico[] {
  const s = opcoes.s ?? 2, gama = opcoes.gama ?? 0.5, k = opcoes.estados ?? 2, pesoMin = opcoes.pesoMin ?? 1.5;
  const n = anos.length;
  const R = r.reduce((a, b) => a + b, 0), D = d.reduce((a, b) => a + b, 0);
  if (n < 3 || R < 2 || D <= 0) return [];
  const p0 = R / D;
  const p = Array.from({ length: k }, (_, i) => Math.min(p0 * Math.pow(s, i), 0.999));
  if (p0 >= 0.999) return [];
  const custo = (i: number, t: number) => -(r[t] * Math.log(p[i]) + (d[t] - r[t]) * Math.log(1 - p[i]));
  const sobe = gama * Math.log(n);
  const dp: number[][] = Array.from({ length: n }, () => new Array(k).fill(Infinity));
  const ant: number[][] = Array.from({ length: n }, () => new Array(k).fill(0));
  for (let i = 0; i < k; i++) dp[0][i] = i * sobe + custo(i, 0);
  for (let t = 1; t < n; t++)
    for (let j = 0; j < k; j++) {
      let melhor = Infinity, de = 0;
      for (let i = 0; i < k; i++) {
        const v = dp[t - 1][i] + (j > i ? (j - i) * sobe : 0);
        if (v < melhor) { melhor = v; de = i; }
      }
      dp[t][j] = melhor + custo(j, t);
      ant[t][j] = de;
    }
  const estado = new Array(n).fill(0);
  let q = 0;
  for (let i = 1; i < k; i++) if (dp[n - 1][i] < dp[n - 1][q]) q = i;
  for (let t = n - 1; t >= 0; t--) { estado[t] = q; q = ant[t][q]; }
  const picos: Pico[] = [];
  let t = 0;
  while (t < n) {
    if (estado[t] === 0) { t++; continue; }
    let u = t, peso = 0, nivel = 0, docs = 0;
    while (u < n && estado[u] > 0) { peso += Math.max(0, custo(0, u) - custo(estado[u], u)); nivel = Math.max(nivel, estado[u]); docs += r[u]; u++; }
    if (peso >= pesoMin && docs >= 2) picos.push({ inicio: anos[t], fim: anos[u - 1], peso, nivel });
    t = u;
  }
  return picos;
}

/* ---------- Qualidade dos clusters (silhueta) ---------- */

export interface Silhueta {
  geral: number;
  porCluster: Map<number, { media: number; itens: number }>;
  porItem: number[];
}

/** Silhueta com distância 1 − (força do link ÷ maior força); itens sem link ficam à distância 1. */
export function silhueta(m: Mapa): Silhueta {
  const n = m.itens.length;
  const fmax = Math.max(...m.links.map((l) => l.forca), 1e-12);
  const viz: [number, number][][] = Array.from({ length: n }, () => []);
  for (const l of m.links) { viz[l.a].push([l.b, l.forca / fmax]); viz[l.b].push([l.a, l.forca / fmax]); }
  const clusters = new Map<number, number>();
  for (const i of m.itens) if (i.cluster !== undefined) clusters.set(i.cluster, (clusters.get(i.cluster) ?? 0) + 1);
  const porItem = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    const ci = m.itens[i].cluster;
    if (ci === undefined) continue;
    const similares = new Map<number, number>();
    for (const [j, s] of viz[i]) { const cj = m.itens[j].cluster; if (cj !== undefined) similares.set(cj, (similares.get(cj) ?? 0) + s); }
    const tam = clusters.get(ci)!;
    if (tam < 2 || clusters.size < 2) continue;
    const a = (tam - 1 - (similares.get(ci) ?? 0)) / (tam - 1);
    let b = Infinity;
    for (const [c, t] of clusters) if (c !== ci) b = Math.min(b, (t - (similares.get(c) ?? 0)) / t);
    porItem[i] = Math.max(a, b) > 0 ? (b - a) / Math.max(a, b) : 0;
  }
  const porCluster = new Map<number, { media: number; itens: number }>();
  for (const [c, t] of clusters) {
    const v = m.itens.map((it, i) => (it.cluster === c ? porItem[i] : null)).filter((x): x is number => x !== null);
    porCluster.set(c, { media: v.reduce((x, y) => x + y, 0) / t, itens: t });
  }
  const com = porItem.filter((_, i) => m.itens[i].cluster !== undefined);
  return { geral: com.length ? com.reduce((x, y) => x + y, 0) / com.length : 0, porCluster, porItem };
}

/* ---------- Itens-ponte (intermediação) ---------- */

/** Intermediação (Brandes) com distância 1/força; devolve valores normalizados em [0,1]. */
export function intermediacao(m: Mapa): number[] {
  const n = m.itens.length;
  const adj: [number, number][][] = Array.from({ length: n }, () => []);
  for (const l of m.links) if (l.forca > 0) { const d = 1 / l.forca; adj[l.a].push([l.b, d]); adj[l.b].push([l.a, d]); }
  const cb = new Float64Array(n);
  for (let s0 = 0; s0 < n; s0++) {
    const dist = new Float64Array(n).fill(Infinity);
    const sigma = new Float64Array(n);
    const delta = new Float64Array(n);
    const pred: number[][] = Array.from({ length: n }, () => []);
    const ordem: number[] = [];
    const feito = new Uint8Array(n);
    dist[s0] = 0; sigma[s0] = 1;
    // Dijkstra simples com fila de prioridade em vetor (n pequeno a moderado)
    const heap: [number, number][] = [[0, s0]];
    const push = (x: [number, number]) => { heap.push(x); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0]; const last = heap.pop()!; if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m2 = i; if (l < heap.length && heap[l][0] < heap[m2][0]) m2 = l; if (r < heap.length && heap[r][0] < heap[m2][0]) m2 = r; if (m2 === i) break; [heap[m2], heap[i]] = [heap[i], heap[m2]]; i = m2; } } return top; };
    while (heap.length) {
      const [dv, v] = pop();
      if (feito[v]) continue;
      feito[v] = 1; ordem.push(v);
      for (const [w, c] of adj[v]) {
        const nd = dv + c;
        if (nd < dist[w] - 1e-12) { dist[w] = nd; sigma[w] = sigma[v]; pred[w] = [v]; push([nd, w]); }
        else if (Math.abs(nd - dist[w]) <= 1e-12) { sigma[w] += sigma[v]; pred[w].push(v); }
      }
    }
    for (let k = ordem.length - 1; k >= 0; k--) {
      const w = ordem[k];
      for (const v of pred[w]) delta[v] += (sigma[v] / sigma[w]) * (1 + delta[w]);
      if (w !== s0) cb[w] += delta[w];
    }
  }
  const max = Math.max(...cb, 1e-12);
  return [...cb].map((v) => v / max);
}

/** Itens que ligam clusters: intermediação alta e ligações para pelo menos dois outros clusters. */
export function itensPonte(m: Mapa, topo = 10): { indice: number; intermediacao: number; clustersLigados: number }[] {
  const b = intermediacao(m);
  const outros: Set<number>[] = m.itens.map(() => new Set<number>());
  for (const l of m.links) {
    const ca = m.itens[l.a].cluster, cb = m.itens[l.b].cluster;
    if (ca !== undefined && cb !== undefined && ca !== cb) { outros[l.a].add(cb); outros[l.b].add(ca); }
  }
  return b.map((v, i) => ({ indice: i, intermediacao: v, clustersLigados: outros[i].size })).filter((x) => x.clustersLigados >= 2 && x.intermediacao > 0).sort((x, y) => y.intermediacao - x.intermediacao).slice(0, topo);
}
