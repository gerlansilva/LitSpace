import type { Mapa } from "../core/tipos";
import { corCluster, corNoEsquema, css, type RGB } from "./paletas";
import { nomeDoCluster, type Estado, type OpcoesVisuais, type Vista } from "./estado";

export interface Geometria {
  largura: number;
  altura: number;
  /** pixels por unidade do mapa */
  px: number;
  ox: number;
  oy: number;
}

export function limites(mapa: Mapa) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const it of mapa.itens) {
    if (it.x === undefined || it.y === undefined) continue;
    x0 = Math.min(x0, it.x); x1 = Math.max(x1, it.x);
    y0 = Math.min(y0, it.y); y1 = Math.max(y1, it.y);
  }
  if (!isFinite(x0)) return { x0: -1, y0: -1, x1: 1, y1: 1 };
  if (x1 - x0 < 1e-9) { x0 -= 0.5; x1 += 0.5; }
  if (y1 - y0 < 1e-9) { y0 -= 0.5; y1 += 0.5; }
  return { x0, y0, x1, y1 };
}

export function geometria(mapa: Mapa, vista: Vista, largura: number, altura: number): Geometria {
  const b = limites(mapa);
  const margem = 90;
  const base = Math.min((largura - 2 * margem) / (b.x1 - b.x0), (altura - 2 * margem) / (b.y1 - b.y0));
  const px = Math.max(1e-6, base * vista.zoom);
  return { largura, altura, px, ox: largura / 2 - vista.cx * px, oy: altura / 2 + vista.cy * px };
}

export const paraTela = (g: Geometria, x: number, y: number): [number, number] => [g.ox + x * g.px, g.oy - y * g.px];
export const paraMapa = (g: Geometria, sx: number, sy: number): [number, number] => [(sx - g.ox) / g.px, (g.oy - sy) / g.px];

export function pesoDe(mapa: Mapa, o: OpcoesVisuais): number[] {
  const nome = o.peso && mapa.nomesPesos.includes(o.peso) ? o.peso : mapa.nomesPesos[0];
  const w = mapa.itens.map((it) => (nome ? (it.pesos[nome] ?? 0) : 1));
  return w;
}

/** Fonte única do app: Inter (embutida) também no canvas, como o Roboto no VOSviewer. */
export const FONTE_MAPA = '"Inter", system-ui, -apple-system, "Segoe UI", sans-serif';
export const ESPACO_LETRA = "0.05em";

/** Peso relativo à média (1 = item médio), como no VOSviewer Online — sem esticar mínimo–máximo. */
export function pesosRelativos(w: number[]): number[] {
  if (!w.length) return [];
  const media = w.reduce((s, v) => s + v, 0) / w.length;
  return w.map((v) => (media > 0 ? Math.max(0, v) / media : 1));
}

/** Raio do círculo em px: (16 · pesoRelativo^variação) / 2, mínimo 2,5 — como no VOSviewer Online. */
export function raioItem(rel: number, variacao: number, escala = 1, tamanho = 1): number {
  return Math.max(2.5, 8 * Math.pow(Math.max(0, rel), variacao)) * escala * tamanho;
}

/** Tamanho do rótulo em px: 9 + 4 · pesoRelativo^variação — como no VOSviewer Online. */
export function tamanhoRotulo(rel: number, variacao: number, escala = 1): number {
  return (9 + 4 * Math.pow(Math.max(0, rel), variacao)) * escala;
}

/** Mistura uma cor com o fundo (esmaecimento suave do VOSviewer, em vez de sumir). */
const fundir = (cor: RGB, fundo: RGB, t: number): RGB => [
  cor[0] + (fundo[0] - cor[0]) * t,
  cor[1] + (fundo[1] - cor[1]) * t,
  cor[2] + (fundo[2] - cor[2]) * t,
];

export function corItem(mapa: Mapa, i: number, aba: Estado["aba"], o: OpcoesVisuais, faixa: { min: number; max: number } | null): RGB {
  const it = mapa.itens[i];
  if (aba === "sobreposicao") {
    if (it.rgb) return it.rgb;
    const nome = o.pontuacao && mapa.nomesPontuacoes.includes(o.pontuacao) ? o.pontuacao : mapa.nomesPontuacoes[0];
    const v = nome ? it.pontuacoes[nome] : undefined;
    if (v === undefined || !faixa) return [128, 128, 128];
    const t = faixa.max > faixa.min ? (v - faixa.min) / (faixa.max - faixa.min) : 0.5;
    return corNoEsquema(o.esquemaSobreposicao, t);
  }
  return corCluster(it.cluster, o.coresCluster);
}

export function faixaPontuacao(mapa: Mapa, o: OpcoesVisuais): { min: number; max: number } | null {
  const nome = o.pontuacao && mapa.nomesPontuacoes.includes(o.pontuacao) ? o.pontuacao : mapa.nomesPontuacoes[0];
  if (!nome) return null;
  const vs = mapa.itens.map((i) => i.pontuacoes[nome]).filter((v): v is number => v !== undefined);
  if (vs.length === 0) return null;
  return { min: o.sobreposicaoMin ?? Math.min(...vs), max: o.sobreposicaoMax ?? Math.max(...vs) };
}

function truncar(txt: string, max: number) {
  return txt.length > max ? txt.slice(0, Math.max(1, max - 1)) + "…" : txt;
}

function pilula(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
}

/** Vizinhos diretos de um item (por links), para destacar a seleção. */
export function vizinhos(mapa: Mapa, i: number): Set<number> {
  const s = new Set<number>([i]);
  for (const l of mapa.links) {
    if (l.a === i) s.add(l.b);
    else if (l.b === i) s.add(l.a);
  }
  return s;
}


type Pt = [number, number];

/** Envoltória convexa (monotone chain). */
function casco(pts: Pt[]): Pt[] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cruz = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const baixo: Pt[] = [];
  for (const q of p) { while (baixo.length >= 2 && cruz(baixo[baixo.length - 2], baixo[baixo.length - 1], q) <= 0) baixo.pop(); baixo.push(q); }
  const cima: Pt[] = [];
  for (const q of [...p].reverse()) { while (cima.length >= 2 && cruz(cima[cima.length - 2], cima[cima.length - 1], q) <= 0) cima.pop(); cima.push(q); }
  return baixo.slice(0, -1).concat(cima.slice(0, -1));
}

/** Uma única área suave por cluster (contorno arredondado ao redor dos itens), em vez de um disco por item. */
function desenharAreaCluster(ctx: CanvasRenderingContext2D, pts: Pt[], folga: number, cor: RGB, escuro: boolean) {
  const anel: Pt[] = [];
  for (const [x, y] of pts) for (let k = 0; k < 10; k++) { const t = (k / 10) * 2 * Math.PI; anel.push([x + folga * Math.cos(t), y + folga * Math.sin(t)]); }
  const h = casco(anel);
  if (h.length < 3) return;
  ctx.beginPath();
  const m = (i: number): Pt => { const a = h[i % h.length], b = h[(i + 1) % h.length]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  const ini = m(h.length - 1);
  ctx.moveTo(ini[0], ini[1]);
  for (let i = 0; i < h.length; i++) { const f = m(i); ctx.quadraticCurveTo(h[i][0], h[i][1], f[0], f[1]); }
  ctx.closePath();
  ctx.fillStyle = css(cor, escuro ? 0.16 : 0.12);
  ctx.fill();
  ctx.strokeStyle = css(cor, escuro ? 0.45 : 0.35);
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

export function desenharRede(ctx: CanvasRenderingContext2D, e: Estado, g: Geometria) {
  const { mapa, opcoes: o, aba } = e;
  if (!mapa) return;
  const fundo = o.fundoPreto ? "#000" : "#fff";
  ctx.fillStyle = fundo;
  ctx.fillRect(0, 0, g.largura, g.altura);

  const bg: RGB = o.fundoPreto ? [0, 0, 0] : [255, 255, 255];
  const pesos = pesoDe(mapa, o);
  const nrm = pesosRelativos(pesos);
  const faixa = aba === "sobreposicao" ? faixaPontuacao(mapa, o) : null;
  const cores = mapa.itens.map((_, i) => corItem(mapa, i, aba, o, faixa));
  const pos = mapa.itens.map((it) => (it.x === undefined || it.y === undefined ? null : paraTela(g, it.x, it.y)));
  const foco = e.selecionado ?? e.hover;
  const viz = foco !== null && foco !== undefined ? vizinhos(mapa, foco) : null;
  const cf = e.clusterFoco;
  const visivel = (i: number) => (!viz || viz.has(i)) && (cf === null || cf === undefined || mapa.itens[i].cluster === cf);
  const esmaecer = o.fundoPreto ? 0.7 : 0.75;

  // áreas suaves por cluster (união de discos translúcidos) e nome do cluster
  if (o.halos && aba === "rede") {
    const raioH = 26 * o.escala * Math.min(1.6, Math.max(1, Math.sqrt(e.vista.zoom)));
    for (const c of new Set(mapa.itens.map((it) => it.cluster))) {
      if (c === undefined) continue;
      if (cf !== null && cf !== undefined && c !== cf) continue;
      const idx = mapa.itens.map((_, i) => i).filter((i) => mapa.itens[i].cluster === c && pos[i]);
      if (idx.length < 2) continue;
      const cor = corCluster(c, o.coresCluster);
      desenharAreaCluster(ctx, idx.map((i) => pos[i]!), raioH * 0.62, cor, o.fundoPreto);
    }
  }

  // linhas
  const forcaMax = Math.max(...mapa.links.map((l) => l.forca), 1e-12);
  let visiveis = mapa.links.filter((l) => l.forca >= o.forcaMinima);
  const noFoco = (i: number) => cf === null || cf === undefined || mapa.itens[i].cluster === cf;
  if (cf !== null && cf !== undefined) visiveis = visiveis.filter((l) => noFoco(l.a) && noFoco(l.b));
  if (o.linhasModo === "dentro") visiveis = visiveis.filter((l) => mapa.itens[l.a].cluster === mapa.itens[l.b].cluster);
  else if (o.linhasModo === "fortes" || (o.linhasModo === "todas" && o.linhasMax === 1000 && visiveis.length > mapa.itens.length * 6)) {
    const cont = new Map<number, number>();
    visiveis = visiveis.filter((l) => {
      const ca = cont.get(l.a) ?? 0, cb = cont.get(l.b) ?? 0;
      if (ca >= 3 && cb >= 3) return false;
      cont.set(l.a, ca + 1); cont.set(l.b, cb + 1);
      return true;
    });
  }
  // já ordenados por força; no limite padrão, redes densas mostram só as ligações mais fortes (cerca de 4 por item)
  visiveis = visiveis.slice(0, o.linhasMax === 1000 ? Math.min(1000, Math.max(150, mapa.itens.length * 4)) : o.linhasMax);
  // linhas: opacidade 0,4 e largura média 1,5 px, como no VOSviewer Online; quem não é vizinho esmaece no fundo
  ctx.lineCap = "round";
  const espessuraBase = 1.5 * (0.4 + 1.2 * o.variacaoLinha);
  const expoenteEspessura = 0.5 + o.variacaoLinha;
  for (const l of [...visiveis].reverse()) {
    const pa = pos[l.a];
    const pb = pos[l.b];
    if (!pa || !pb) continue;
    const dentro = !viz || (viz.has(l.a) && viz.has(l.b) && (l.a === foco || l.b === foco));
    const mesmo = mapa.itens[l.a].cluster === mapa.itens[l.b].cluster;
    const corBase: RGB = o.linhasColoridas
      ? mesmo ? cores[l.a] : ([0, 1, 2].map((k) => Math.round((cores[l.a][k] + cores[l.b][k]) / 2)) as unknown as RGB)
      : o.fundoPreto ? [200, 200, 200] : [120, 120, 120];
    const cor = dentro ? corBase : fundir(corBase, bg, esmaecer);
    const rel = Math.min(1, l.forca / forcaMax);
    ctx.strokeStyle = css(cor, dentro && viz ? 0.8 : 0.4);
    ctx.lineWidth = Math.max(0.1, espessuraBase * Math.pow(rel, expoenteEspessura)) * Math.max(0.6, o.escala);
    ctx.beginPath();
    ctx.moveTo(pa[0], pa[1]);
    if (o.linhasCurvas) {
      const mx = (pa[0] + pb[0]) / 2;
      const my = (pa[1] + pb[1]) / 2;
      const dx = pb[0] - pa[0];
      const dy = pb[1] - pa[1];
      ctx.quadraticCurveTo(mx - dy * 0.28, my + dx * 0.28, pb[0], pb[1]);
    } else ctx.lineTo(pb[0], pb[1]);
    ctx.stroke();
  }

  // itens: círculos com raio 2,5–8 px (peso relativo, como no VOSviewer), preenchimento 0,7
  const ordem = mapa.itens.map((_, i) => i).filter((i) => pos[i] && noFoco(i)).sort((a, b) => nrm[b] - nrm[a]);
  const selecionado = e.selecionado;
  const hover = e.hover;
  for (const i of [...ordem].reverse()) {
    const p = pos[i]!;
    const r = raioItem(nrm[i], o.variacaoRotulo, o.escala, o.tamanhoItem);
    if (o.formaItem === "circulos") {
      const ativo = selecionado === i || hover === i;
      const emFoco = foco !== null && foco !== undefined;
      const cor = visivel(i) ? cores[i] : fundir(cores[i], bg, esmaecer);
      const raio = hover === i ? r + 1.5 : r;
      ctx.fillStyle = css(cor, ativo || (emFoco && visivel(i)) ? 1 : 0.7);
      ctx.beginPath();
      ctx.arc(p[0], p[1], raio, 0, Math.PI * 2);
      ctx.fill();
      if (selecionado === i) {
        ctx.beginPath();
        ctx.arc(p[0], p[1], raio + 5, 0, Math.PI * 2);
        ctx.strokeStyle = css(fundir(cor, [0, 0, 0], 0.45), 0.85);
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }
  // rótulos: 9 + 4·pesoRelativo^variação px, peso 400, Inter, preto 0,8 (como no VOSviewer Online).
  // Com o tamanho fixo em px e as posições crescendo com o zoom, o teste de caixas revela mais rótulos ao aproximar.
  const caixas: { x0: number; y0: number; x1: number; y1: number }[] = [];
  const fonte = (i: number) => tamanhoRotulo(nrm[i], o.variacaoRotulo, o.escala);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if ("letterSpacing" in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = ESPACO_LETRA;
  const destaque = foco ?? null;
  const desenharRotulo = (i: number, forcar: boolean) => {
    const it = mapa.itens[i];
    const p = pos[i]!;
    const txt = truncar(it.rotulo, o.comprimentoMax);
    const tam = fonte(i);
    ctx.font = `400 ${tam}px ${FONTE_MAPA}`;
    const larg = ctx.measureText(txt).width;
    // rótulo centralizado no item, como no VOSviewer (sem deslocar para o lado e ocupar mais espaço)
    const tx = p[0];
    const caixa = { x0: tx - larg / 2 - 3, x1: tx + larg / 2 + 3, y0: p[1] - tam / 2 - 2, y1: p[1] + tam / 2 + 2 };
    if (p[0] < -50 || p[1] < -20 || p[0] > g.largura + 50 || p[1] > g.altura + 20) return;
    const colide = caixas.some((c) => caixa.x0 < c.x1 && caixa.x1 > c.x0 && caixa.y0 < c.y1 && caixa.y1 > c.y0);
    if ((colide && !forcar) || (!visivel(i) && !forcar)) return;
    caixas.push(caixa);
    if (o.formaItem === "molduras") {
      ctx.fillStyle = css(cores[i], 0.88);
      pilula(ctx, caixa.x0 - 2, caixa.y0 - 1, larg + 8, tam + 4);
      ctx.fill();
      const lum = (0.299 * cores[i][0] + 0.587 * cores[i][1] + 0.114 * cores[i][2]) / 255;
      ctx.fillStyle = lum > 0.6 ? "#111" : "#fff";
    } else {
      const base: RGB = o.fundoPreto ? [255, 255, 255] : [0, 0, 0];
      const corTexto = visivel(i) ? base : fundir(base, bg, 0.7);
      const alfa = forcar ? 0.95 : !visivel(i) ? 0.3 : foco !== null && foco !== undefined ? 0.9 : 0.8;
      ctx.fillStyle = css(corTexto, alfa);
      if (o.contornoRotulo[aba] && (aba === "sobreposicao" || aba === "rede")) {
        ctx.lineJoin = "round";
        ctx.lineWidth = aba === "sobreposicao" ? 3 : 2;
        ctx.strokeStyle = o.fundoPreto ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.85)";
        ctx.strokeText(txt, tx, p[1]);
      }
    }
    if (forcar && o.formaItem === "circulos") {
      ctx.fillStyle = o.fundoPreto ? "rgba(0,0,0,.75)" : "rgba(255,255,255,.92)";
      pilula(ctx, caixa.x0, caixa.y0 - 2, larg + 4, tam + 5);
      ctx.fill();
      ctx.fillStyle = o.fundoPreto ? "#fff" : "#000";
    }
    ctx.fillText(txt, tx, p[1]);
    ctx.textAlign = "center";
  };
  if (o.rotulos) {
    if (destaque !== null && pos[destaque]) desenharRotulo(destaque, true);
    for (const i of ordem) if (i !== destaque) desenharRotulo(i, false);
  }

  if (o.nomesCluster && o.halos && aba === "rede") {
    for (const c of new Set(mapa.itens.map((it) => it.cluster))) {
      if (c === undefined || (cf !== null && cf !== undefined && c !== cf)) continue;
      const idx = mapa.itens.map((_, i) => i).filter((i) => mapa.itens[i].cluster === c && pos[i]);
      if (idx.length < 3) continue;
      const w = idx.reduce((a, i) => a + nrm[i] + 0.05, 0);
      const cx = idx.reduce((a, i) => a + pos[i]![0] * (nrm[i] + 0.05), 0) / w;
      const top = idx.reduce((m, i) => (nrm[i] > nrm[m] ? i : m), idx[0]);
      const cor = corCluster(c, o.coresCluster);
      const ys = idx.map((i) => pos[i]![1]);
      const cy = Math.min(...ys) - 22 * o.escala;
      const nomeC = e.nomesCluster.get(c);
      const t = nomeC ? truncar(nomeC, 28) : `${c} · ${truncar(mapa.itens[top].rotulo, 24)}`;
      ctx.font = `500 ${10.5 * o.escala}px ${FONTE_MAPA}`;
      ctx.textAlign = "center";
      ctx.fillStyle = css([Math.round(cor[0] * 0.6), Math.round(cor[1] * 0.6), Math.round(cor[2] * 0.6)] as RGB, 0.85);
      if (o.fundoPreto) ctx.fillStyle = css(cor, 0.9);
      ctx.fillText(t, cx, cy);
    }
  }

  // barra de cores da sobreposição
  if (aba === "sobreposicao" && faixa && !mapa.itens.some((i) => i.rgb)) {
    const w = 200, h = 10, x = g.largura - w - 80, y = g.altura - 40;
    ctx.fillStyle = o.fundoPreto ? "rgba(0,0,0,.75)" : "rgba(255,255,255,.88)";
    pilula(ctx, x - 12, y - 22, w + 24, 52);
    ctx.fill();
    for (let k = 0; k < w; k++) {
      ctx.fillStyle = css(corNoEsquema(o.esquemaSobreposicao, k / (w - 1)));
      ctx.fillRect(x + k, y, 1, h);
    }
    ctx.fillStyle = o.fundoPreto ? "#eee" : "#222";
    ctx.font = `400 11px ${FONTE_MAPA}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    const fmtv = (v: number) => (Number.isInteger(v) || Math.abs(v) >= 100 ? String(Math.round(v)) : v.toFixed(2).replace(/\.?0+$/, ""));
    ctx.fillText(o.pontuacao || mapa.nomesPontuacoes[0] || "", x, y - 6);
    ctx.fillText(fmtv(faixa.min), x, y + h + 13);
    ctx.textAlign = "right";
    ctx.fillText(fmtv(faixa.max), x + w, y + h + 13);
  }
}

/** Densidade: soma gaussiana dos pesos; pinta numa grade de baixa resolução e amplia. */
export function desenharDensidade(ctx: CanvasRenderingContext2D, e: Estado, g: Geometria) {
  const { mapa, opcoes: o } = e;
  if (!mapa) return;
  const celula = 4;
  const gw = Math.ceil(g.largura / celula);
  const gh = Math.ceil(g.altura / celula);
  const pesos = pesoDe(mapa, o);
  const wmax = Math.max(...pesos, 1e-12);
  const sigmaMapa = o.larguraKernel * 0.5; // unidades do mapa (distância média entre itens = 1)
  const sigma = Math.max(2, (sigmaMapa * g.px) / celula);
  const clusters = [...new Set(mapa.itens.map((i) => i.cluster).filter((c): c is number => c !== undefined))];
  const modoCluster = o.densidadeClusters && clusters.length > 0;
  const camadas = modoCluster ? clusters : [0];
  const dens = camadas.map(() => new Float32Array(gw * gh));
  const raio = Math.ceil(sigma * 3);
  mapa.itens.forEach((it, idx) => {
    if (it.x === undefined || it.y === undefined) return;
    const k = modoCluster ? clusters.indexOf(it.cluster ?? -1) : 0;
    if (k < 0) return;
    const [sx, sy] = paraTela(g, it.x, it.y);
    const cx = sx / celula, cy = sy / celula;
    const w = pesos[idx] / wmax;
    const x0 = Math.max(0, Math.floor(cx - raio)), x1 = Math.min(gw - 1, Math.ceil(cx + raio));
    const y0 = Math.max(0, Math.floor(cy - raio)), y1 = Math.min(gh - 1, Math.ceil(cy + raio));
    for (let yy = y0; yy <= y1; yy++)
      for (let xx = x0; xx <= x1; xx++) {
        const d2 = (xx - cx) ** 2 + (yy - cy) ** 2;
        dens[k][yy * gw + xx] += w * Math.exp(-d2 / (2 * sigma * sigma));
      }
  });
  const total = new Float32Array(gw * gh);
  for (const d of dens) for (let i = 0; i < total.length; i++) total[i] += d[i];
  // normalização independente da janela e do zoom: pico medido nas posições dos itens, em unidades do mapa
  let max = 0;
  const sm2 = 2 * sigmaMapa * sigmaMapa;
  const com = mapa.itens.map((it, i) => ({ x: it.x, y: it.y, w: pesos[i] / wmax })).filter((v): v is { x: number; y: number; w: number } => v.x !== undefined && v.y !== undefined);
  for (const a of com) {
    let d = 0;
    for (const b of com) d += b.w * Math.exp(-((a.x - b.x) ** 2 + (a.y - b.y) ** 2) / sm2);
    if (d > max) max = d;
  }
  max = max || 1;

  const img = ctx.createImageData(gw, gh);
  const bg: RGB = o.fundoPreto ? [0, 0, 0] : [255, 255, 255];
  for (let i = 0; i < total.length; i++) {
    const t = total[i] / max;
    let c: RGB;
    if (!modoCluster) c = corNoEsquema(o.esquemaDensidade, Math.pow(t, 0.8));
    else {
      let r = 0, gg = 0, b = 0, s = 0;
      camadas.forEach((cl, k) => {
        const cc = corCluster(cl, o.coresCluster);
        const w = dens[k][i];
        r += cc[0] * w; gg += cc[1] * w; b += cc[2] * w; s += w;
      });
      const m: RGB = s > 0 ? [r / s, gg / s, b / s] : bg;
      const a = Math.min(1, Math.pow(t, 0.6) * 1.4);
      c = [bg[0] + (m[0] - bg[0]) * a, bg[1] + (m[1] - bg[1]) * a, bg[2] + (m[2] - bg[2]) * a];
    }
    img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2]; img.data[i * 4 + 3] = 255;
  }
  const tmp = document.createElement("canvas");
  tmp.width = gw; tmp.height = gh;
  tmp.getContext("2d")!.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(tmp, 0, 0, gw * celula, gh * celula);

  // rótulos: mesma fonte e escala do mapa de rede; sem contorno em fundo claro
  const nrm = pesosRelativos(pesos);
  const ordem = mapa.itens.map((_, i) => i).sort((a, b) => nrm[b] - nrm[a]);
  const caixas: { x0: number; y0: number; x1: number; y1: number }[] = [];
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if ("letterSpacing" in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = ESPACO_LETRA;
  for (const i of o.rotulos ? ordem : []) {
    const it = mapa.itens[i];
    if (it.x === undefined || it.y === undefined) continue;
    const [sx, sy] = paraTela(g, it.x, it.y);
    const txt = truncar(it.rotulo, o.comprimentoMax);
    const tam = tamanhoRotulo(nrm[i], o.variacaoRotulo, o.escala);
    ctx.font = `400 ${tam}px ${FONTE_MAPA}`;
    const larg = ctx.measureText(txt).width;
    const caixa = { x0: sx - larg / 2 - 3, x1: sx + larg / 2 + 3, y0: sy - tam / 2 - 2, y1: sy + tam / 2 + 2 };
    if (sx < -50 || sy < -20 || sx > g.largura + 50 || sy > g.altura + 20) continue;
    if (caixas.some((c) => caixa.x0 < c.x1 && caixa.x1 > c.x0 && caixa.y0 < c.y1 && caixa.y1 > c.y0)) continue;
    caixas.push(caixa);
    const gx = Math.min(gw - 1, Math.max(0, Math.floor(sx / celula)));
    const gy = Math.min(gh - 1, Math.max(0, Math.floor(sy / celula)));
    const k = (gy * gw + gx) * 4;
    const lum = (0.299 * img.data[k] + 0.587 * img.data[k + 1] + 0.114 * img.data[k + 2]) / 255;
    const escuro = lum < 0.5;
    if (escuro) {
      ctx.lineJoin = "round";
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "rgba(8,12,30,0.45)";
      ctx.strokeText(txt, sx, sy);
      ctx.fillStyle = "rgba(255,255,255,0.92)";
    } else {
      ctx.fillStyle = "rgba(0,0,0,0.82)";
    }
    ctx.fillText(txt, sx, sy);
  }
  if (!modoCluster) {
    const w = 200, hh = 10, x = g.largura - w - 80, y = g.altura - 40;
    ctx.fillStyle = "rgba(255,255,255,.88)";
    pilula(ctx, x - 12, y - 22, w + 24, 52);
    ctx.fill();
    for (let k = 0; k < w; k++) {
      ctx.fillStyle = css(corNoEsquema(o.esquemaDensidade, k / (w - 1)));
      ctx.fillRect(x + k, y, 1, hh);
    }
    ctx.fillStyle = "#222";
    ctx.font = `500 11px ${FONTE_MAPA}`;
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.fillText("Densidade de itens", x, y - 6);
    ctx.fillText("baixa", x, y + hh + 13);
    ctx.textAlign = "right";
    ctx.fillText("alta", x + w, y + hh + 13);
  }
}

/** Item sob o ponto (coordenadas de tela), ou null. */
export function itemEm(e: Estado, g: Geometria, sx: number, sy: number): number | null {
  const { mapa, opcoes: o } = e;
  if (!mapa) return null;
  const nrm = pesosRelativos(pesoDe(mapa, o));
  let melhor: number | null = null;
  let melhorD = Infinity;
  mapa.itens.forEach((it, i) => {
    if (it.x === undefined || it.y === undefined) return;
    const [x, y] = paraTela(g, it.x, it.y);
    const d = Math.hypot(sx - x, sy - y);
    const r = raioItem(nrm[i], o.variacaoRotulo, o.escala, o.tamanhoItem) + 4;
    if (d <= r && d < melhorD) {
      melhor = i;
      melhorD = d;
    }
  });
  return melhor;
}


/** Legenda dos clusters desenhada no próprio canvas/SVG (para exportar imagens). */
export function desenharLegendaClusters(ctx: CanvasRenderingContext2D, e: Estado, largura: number) {
  const m = e.mapa;
  if (!m) return;
  const cs = new Map<number, number>();
  m.itens.forEach((i) => i.cluster !== undefined && cs.set(i.cluster, (cs.get(i.cluster) ?? 0) + 1));
  const lista = [...cs.entries()].sort((a, b) => a[0] - b[0]);
  if (!lista.length) return;
  const mostrar = lista.slice(0, 16);
  const o = e.opcoes;
  ctx.font = '12px "Inter", system-ui, sans-serif';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  const linhas = mostrar.map(([c, n]) => `${nomeDoCluster(e, c)} (${n})`);
  if (lista.length > mostrar.length) linhas.push(`… +${lista.length - mostrar.length} clusters`);
  const wMax = Math.max(...linhas.map((t) => ctx.measureText(t).width));
  const bw = wMax + 38, bh = linhas.length * 19 + 14;
  const x = largura - bw - 14, y = 14;
  ctx.fillStyle = o.fundoPreto ? "rgba(20,20,20,0.92)" : "rgba(255,255,255,0.95)";
  ctx.beginPath();
  ctx.roundRect(x, y, bw, bh, 10);
  ctx.fill();
  ctx.strokeStyle = o.fundoPreto ? "#444" : "#d0d5dd";
  ctx.lineWidth = 1;
  ctx.stroke();
  linhas.forEach((t, k) => {
    const cy = y + 7 + 9.5 + k * 19;
    if (k < mostrar.length) {
      ctx.fillStyle = css(corCluster(mostrar[k][0], o.coresCluster), 1);
      ctx.beginPath();
      ctx.arc(x + 15, cy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = o.fundoPreto ? "#f2f2f2" : "#222";
    ctx.fillText(t, x + 28, cy);
  });
}
