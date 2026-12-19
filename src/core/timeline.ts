/** Layout puro da "timeline por cluster" (uma faixa horizontal por cluster, arcos entre itens ligados). */

export interface EntradaTL {
  itens: { ano: number | null; cluster: number | undefined; peso: number; rotulo: string; burst: number }[];
  links: { a: number; b: number; forca: number }[];
}
export interface OpcoesTL { W: number; ml: number; mr: number; topo: number; maxArcos: number; rotulosPorCluster: number; }

export interface NoTL { i: number; x: number; y: number; r: number; ano: number; cluster: number; burst: number; }
export interface FaixaTL { cluster: number; y: number; y0: number; alt: number; n: number; }
export interface ArcoTL { a: number; b: number; d: string; cor: number; op: number; larg: number; entre: boolean; }
export interface RotuloTL { i: number; x: number; y: number; texto: string; forte: boolean; ancora: "middle" | "start" | "end"; }
export interface LayoutTL { H: number; anos: number[]; xAno: (a: number) => number; faixas: FaixaTL[]; nos: NoTL[]; arcos: ArcoTL[]; rotulos: RotuloTL[]; }

const larguraTexto = (s: string, tam: number, forte: boolean) => s.length * tam * (forte ? 0.62 : 0.56);

export function layoutTimeline(ent: EntradaTL, o: OpcoesTL): LayoutTL | null {
  const { itens } = ent;
  const validos = itens.map((it, i) => (it.ano !== null && it.cluster !== undefined ? i : -1)).filter((i) => i >= 0);
  if (!validos.length) return null;
  const anosV = validos.map((i) => itens[i].ano as number);
  const a0 = Math.min(...anosV), a1 = Math.max(...anosV);
  const anos = Array.from({ length: a1 - a0 + 1 }, (_, k) => a0 + k);
  const xAno = (a: number) => o.ml + ((a - a0 + 0.5) / anos.length) * (o.W - o.ml - o.mr);
  const maxPeso = Math.max(1e-9, ...validos.map((i) => itens[i].peso));
  const raio = (i: number) => 2.6 + 6.4 * Math.sqrt(Math.max(0, itens[i].peso) / maxPeso);
  const porCluster = new Map<number, number[]>();
  for (const i of validos) { const c = itens[i].cluster as number; (porCluster.get(c) ?? porCluster.set(c, []).get(c)!).push(i); }
  const ordem = [...porCluster.keys()].sort((p, q) => porCluster.get(q)!.length - porCluster.get(p)!.length || p - q);
  const espArco = 46;
  const faixas: FaixaTL[] = [], nos: NoTL[] = [], pos = new Map<number, NoTL>();
  let y = o.topo;
  for (const c of ordem) {
    const lista = porCluster.get(c)!;
    const colunas = new Map<number, number[]>();
    for (const i of lista) { const a = itens[i].ano as number; (colunas.get(a) ?? colunas.set(a, []).get(a)!).push(i); }
    const maxPilha = Math.max(...[...colunas.values()].map((v) => v.length));
    const passo = maxPilha > 1 ? Math.min(7.5, 34 / (maxPilha - 1)) : 0;
    const yLinha = y + espArco;
    for (const [a, col] of colunas) {
      col.sort((p, q) => itens[q].peso - itens[p].peso || p - q);
      col.forEach((i, k) => { const n: NoTL = { i, x: xAno(a), y: yLinha + k * passo, r: raio(i), ano: a, cluster: c, burst: itens[i].burst }; nos.push(n); pos.set(i, n); });
    }
    const alt = espArco + (maxPilha - 1) * passo + 18;
    faixas.push({ cluster: c, y: yLinha, y0: y, alt, n: lista.length });
    y += alt + 12;
  }
  const H = y + 6;
  // arcos: os mais fortes, na cor do item mais antigo
  const cand = ent.links.filter((l) => pos.has(l.a) && pos.has(l.b) && l.a !== l.b).sort((p, q) => q.forca - p.forca).slice(0, o.maxArcos);
  const fMax = Math.max(1e-9, ...cand.map((l) => l.forca));
  const arcos: ArcoTL[] = cand.map((l) => {
    let A = pos.get(l.a)!, B = pos.get(l.b)!;
    if (B.ano < A.ano || (B.ano === A.ano && B.i < A.i)) [A, B] = [B, A];
    const dx = B.x - A.x, rel = l.forca / fMax;
    const alturaMax = espArco * 0.95;
    const alt = Math.min(alturaMax, 8 + Math.abs(dx) * 0.22);
    const my = Math.min(A.y, B.y) - alt;
    const mx = (A.x + B.x) / 2 + (dx === 0 ? 14 : 0);
    const entre = A.cluster !== B.cluster;
    return { a: A.i, b: B.i, d: `M${A.x.toFixed(1)} ${A.y.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${B.x.toFixed(1)} ${B.y.toFixed(1)}`, cor: A.cluster, op: (entre ? 0.1 : 0.16) + 0.5 * rel, larg: 0.45 + 1.1 * rel, entre };
  });
  // rótulos dos principais por cluster, sem colisão
  const rotulos: RotuloTL[] = [], caixas: [number, number, number, number][] = [];
  const tam = 10.5;
  for (const c of ordem) {
    const top = [...porCluster.get(c)!].sort((p, q) => itens[q].peso - itens[p].peso).slice(0, o.rotulosPorCluster * 3);
    let feitos = 0;
    for (const i of top) {
      if (feitos >= o.rotulosPorCluster) break;
      const n = pos.get(i)!;
      const forte = feitos === 0;
      const texto = itens[i].rotulo.length > 30 ? itens[i].rotulo.slice(0, 29) + "…" : itens[i].rotulo;
      const w = larguraTexto(texto, tam, forte), h = tam + 2;
      const ty = n.y - n.r - 5;
      const cx = Math.min(o.W - o.mr - w / 2, Math.max(o.ml + w / 2 - 20, n.x));
      const cx2: [number, number, number, number] = [cx - w / 2, ty - h, cx + w / 2, ty];
      if (caixas.some((b) => cx2[0] < b[2] && cx2[2] > b[0] && cx2[1] < b[3] && cx2[3] > b[1])) continue;
      caixas.push(cx2);
      rotulos.push({ i, x: cx, y: ty - 1, texto, forte, ancora: "middle" });
      feitos++;
    }
  }
  return { H, anos, xAno, faixas, nos, arcos, rotulos };
}

/** Ano de uma referência a partir do rótulo ("Autor, 2007, Revista" ou "Autor (2007)"). */
export function anoDoRotulo(rot: string): number | null {
  const m = /[(,\s](1[5-9]\d\d|20\d\d)[a-z]?[),\s]|[(,\s](1[5-9]\d\d|20\d\d)[a-z]?$/.exec(rot);
  const a = m ? +(m[1] ?? m[2]) : null;
  return a && a <= new Date().getFullYear() + 1 ? a : null;
}
