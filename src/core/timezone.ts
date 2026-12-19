/** Layout puro da vista "zonas de tempo" (uma coluna por ano; itens no ano de origem; ligações entre colunas). */
import type { EntradaTL, RotuloTL } from "./timeline";

export interface OpcoesTZ { W: number; H: number; ml: number; mr: number; topo: number; maxLinks: number; rotulosPorZona: number; }
export interface NoTZ { i: number; x: number; y: number; r: number; ano: number; cluster: number; burst: number; }
export interface LinkTZ { a: number; b: number; d: string; cor: number; op: number; larg: number; entre: boolean; }
export interface LayoutTZ { H: number; anos: number[]; xAno: (a: number) => number; larguraZona: number; nos: NoTZ[]; links: LinkTZ[]; rotulos: RotuloTL[]; }

export function layoutTimezone(ent: EntradaTL, o: OpcoesTZ): LayoutTZ | null {
  const { itens } = ent;
  const validos = itens.map((it, i) => (it.ano !== null && it.cluster !== undefined ? i : -1)).filter((i) => i >= 0);
  if (!validos.length) return null;
  const anosV = validos.map((i) => itens[i].ano as number);
  const a0 = Math.min(...anosV), a1 = Math.max(...anosV);
  const anos = Array.from({ length: a1 - a0 + 1 }, (_, k) => a0 + k);
  const larguraZona = (o.W - o.ml - o.mr) / anos.length;
  const xAno = (a: number) => o.ml + (a - a0 + 0.5) * larguraZona;
  const maxPeso = Math.max(1e-9, ...validos.map((i) => itens[i].peso));
  const raio = (i: number) => 2.6 + 5.6 * Math.sqrt(Math.max(0, itens[i].peso) / maxPeso);
  const colunas = new Map<number, number[]>();
  for (const i of validos) { const a = itens[i].ano as number; (colunas.get(a) ?? colunas.set(a, []).get(a)!).push(i); }
  const yMin = o.topo + 12, yMax = o.H - 12, alt = yMax - yMin;
  // vizinhos
  const viz = new Map<number, { j: number; f: number }[]>();
  for (const l of ent.links) {
    if (l.a === l.b || itens[l.a]?.ano == null || itens[l.b]?.ano == null) continue;
    (viz.get(l.a) ?? viz.set(l.a, []).get(l.a)!).push({ j: l.b, f: l.forca });
    (viz.get(l.b) ?? viz.set(l.b, []).get(l.b)!).push({ j: l.a, f: l.forca });
  }
  // posição inicial: por cluster, depois peso, distribuída na altura
  const y = new Map<number, number>(), lane = new Map<number, number>();
  const gap = (i: number, j: number) => raio(i) + raio(j) + 1.5;
  const lanesDe = (col: number[]) => {
    const soma = col.reduce((s, i) => s + 2 * raio(i) + 1.5, 0);
    return Math.max(1, Math.min(4, Math.ceil(soma / alt)));
  };
  for (const [, col] of colunas) {
    col.sort((p, q) => (itens[p].cluster as number) - (itens[q].cluster as number) || itens[q].peso - itens[p].peso || p - q);
    col.forEach((i, k) => y.set(i, yMin + ((k + 0.5) / col.length) * alt));
  }
  const ordemCols = [...colunas.keys()].sort((p, q) => p - q);
  for (let it = 0; it < 12; it++) {
    for (const a of it % 2 ? [...ordemCols].reverse() : ordemCols) {
      const col = colunas.get(a)!;
      const alvo = new Map<number, number>();
      for (const i of col) {
        const v = viz.get(i) ?? [];
        let s = 0, w = 0;
        for (const { j, f } of v) { if (itens[j].ano === a || !y.has(j)) continue; s += f * (y.get(j) as number); w += f; }
        alvo.set(i, w > 0 ? 0.7 * (y.get(i) as number) + 0.3 * (s / w) : (y.get(i) as number));
      }
      const nl = lanesDe(col);
      const ord = [...col].sort((p, q) => (alvo.get(p) as number) - (alvo.get(q) as number) || p - q);
      // espalha por posto: espaçamento uniforme (até 44 px por item por raia), centrado na média dos alvos
      const n = ord.length, passoY = Math.min(44, alt / Math.max(1, Math.ceil(n / nl)));
      const centro = ord.reduce((sm, i) => sm + (alvo.get(i) as number), 0) / n;
      const meio = Math.min(yMax - (passoY * Math.ceil(n / nl)) / 2, Math.max(yMin + (passoY * Math.ceil(n / nl)) / 2, centro));
      const porRaia: number[][] = Array.from({ length: nl }, () => []);
      ord.forEach((i, k) => { porRaia[k % nl].push(i); lane.set(i, k % nl); alvo.set(i, 0.5 * (alvo.get(i) as number) + 0.5 * (meio + ((Math.floor(k / nl) + 0.5) / Math.ceil(n / nl) - 0.5) * passoY * Math.ceil(n / nl))); });
      for (const r of porRaia) {
        const ys = r.map((i) => alvo.get(i) as number);
        for (let k = 0; k < r.length; k++) {
          const min = k ? ys[k - 1] + gap(r[k - 1], r[k]) : yMin;
          if (ys[k] < min) ys[k] = min;
        }
        const excesso = r.length ? ys[r.length - 1] - yMax : 0;
        if (excesso > 0) { for (let k = r.length - 1; k >= 0; k--) { const max = k < r.length - 1 ? ys[k + 1] - gap(r[k], r[k + 1]) : yMax; ys[k] = Math.min(ys[k] - (k === r.length - 1 ? excesso : 0), max); } }
        r.forEach((i, k) => y.set(i, Math.max(yMin, ys[k])));
      }
    }
  }
  const nos: NoTZ[] = [], pos = new Map<number, NoTZ>();
  for (const [a, col] of colunas) {
    const nl = lanesDe(col);
    for (const i of col) {
      const l = lane.get(i) ?? 0;
      const dx = nl === 1 ? 0 : ((l + 0.5) / nl - 0.5) * larguraZona * 0.78;
      const n: NoTZ = { i, x: xAno(a) + dx, y: y.get(i) as number, r: raio(i), ano: a, cluster: itens[i].cluster as number, burst: itens[i].burst };
      nos.push(n); pos.set(i, n);
    }
  }
  const cand = ent.links.filter((l) => pos.has(l.a) && pos.has(l.b) && l.a !== l.b).sort((p, q) => q.forca - p.forca).slice(0, o.maxLinks);
  const fMax = Math.max(1e-9, ...cand.map((l) => l.forca));
  const links: LinkTZ[] = cand.map((l) => {
    let A = pos.get(l.a)!, B = pos.get(l.b)!;
    if (B.ano < A.ano || (B.ano === A.ano && B.i < A.i)) [A, B] = [B, A];
    const rel = l.forca / fMax, dx = B.x - A.x, dy = B.y - A.y;
    const c1 = A.x + dx * 0.5, entre = A.cluster !== B.cluster;
    const d = A.ano === B.ano
      ? `M${A.x.toFixed(1)} ${A.y.toFixed(1)} Q${(Math.max(A.x, B.x) + 16).toFixed(1)} ${((A.y + B.y) / 2).toFixed(1)} ${B.x.toFixed(1)} ${B.y.toFixed(1)}`
      : `M${A.x.toFixed(1)} ${A.y.toFixed(1)} C${c1.toFixed(1)} ${A.y.toFixed(1)} ${c1.toFixed(1)} ${(A.y + dy).toFixed(1)} ${B.x.toFixed(1)} ${B.y.toFixed(1)}`;
    return { a: A.i, b: B.i, d, cor: A.cluster, op: (entre ? 0.1 : 0.16) + 0.45 * rel, larg: 0.4 + 1.0 * rel, entre };
  });
  // rótulos: principais por zona, sem colisão
  const rotulos: RotuloTL[] = [], caixas: [number, number, number, number][] = [];
  const tam = 10.5;
  const porPeso = [...nos].sort((p, q) => itens[q.i].peso - itens[p.i].peso);
  const feitosPorAno = new Map<number, number>();
  for (const n of porPeso) {
    const f = feitosPorAno.get(n.ano) ?? 0;
    if (f >= o.rotulosPorZona) continue;
    const forte = f === 0;
    const t0 = itens[n.i].rotulo, texto = t0.length > 24 ? t0.slice(0, 23) + "…" : t0;
    const w = texto.length * tam * (forte ? 0.62 : 0.56), h = tam + 2;
    const cx = Math.min(o.W - o.mr - w / 2, Math.max(o.ml + w / 2 - 10, n.x)), ty = n.y - n.r - 3;
    const b: [number, number, number, number] = [cx - w / 2, ty - h, cx + w / 2, ty];
    const colide = caixas.some((c) => b[0] < c[2] && b[2] > c[0] && b[1] < c[3] && b[3] > c[1]) || nos.some((m) => m !== n && m.x + m.r > b[0] && m.x - m.r < b[2] && m.y + m.r > b[1] && m.y - m.r < b[3]);
    if (colide) continue;
    caixas.push(b);
    rotulos.push({ i: n.i, x: cx, y: ty - 1, texto, forte, ancora: "middle" });
    feitosPorAno.set(n.ano, f + 1);
  }
  return { H: o.H, anos, xAno, larguraZona, nos, links, rotulos };
}
