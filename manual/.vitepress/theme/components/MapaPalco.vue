<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useData } from "vitepress";
import type { Mapa } from "@core/tipos";
import { limites, pesosRelativos, raioItem, tamanhoRotulo } from "@ui/desenho";
import { ESQUEMAS, PALETAS, corNoEsquema, css, type RGB } from "@ui/paletas";
import { fmtNum, truncar, type VistaLab } from "../lib/lab";

const props = withDefaults(
  defineProps<{
    mapa: Mapa | null;
    vista?: VistaLab;
    rotulos?: boolean;
    nomesCluster?: boolean;
    halos?: boolean;
    linhas?: boolean;
    linhasColoridas?: boolean;
    curvas?: boolean;
    contorno?: boolean;
    pontuacao?: string;
    esquema?: string;
    larguraKernel?: number;
    densidadeClusters?: boolean;
    paleta?: string;
    altura?: number;
    selecionado?: number | null;
    clusterFoco?: number | null;
    interativo?: boolean;
    mostrarLegenda?: boolean;
    fundoPreto?: boolean;
    variacaoRotulo?: number;
    variacaoLinha?: number;
    escala?: number;
  }>(),
  {
    vista: "rede",
    rotulos: true,
    nomesCluster: false,
    halos: false,
    linhas: true,
    linhasColoridas: true,
    curvas: true,
    contorno: false,
    pontuacao: "",
    esquema: "Maré",
    larguraKernel: 0.5,
    densidadeClusters: false,
    paleta: "Tinta",
    altura: 520,
    selecionado: null,
    clusterFoco: null,
    interativo: true,
    mostrarLegenda: true,
    fundoPreto: false,
    variacaoRotulo: 0.5,
    variacaoLinha: 0.5,
    escala: 1,
  },
);

const emit = defineEmits<{ (e: "selecionar", i: number | null): void }>();

const pronto = ref(false);
const palco = ref<HTMLElement | null>(null);
const canvasEl = ref<HTMLCanvasElement | null>(null);
const L = ref(900);
const A = ref(props.altura || 520);
const hover = ref<number | null>(null);
const densLum = ref<Uint8Array | null>(null);

const { isDark } = useData();
const escuro = computed(() => props.fundoPreto || isDark.value);
const corFundo = computed(() => (props.fundoPreto ? "#000000" : isDark.value ? "#0f161b" : "#ffffff"));
const fundo = computed<RGB>(() => {
  const h = corFundo.value;
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
});

const geo = computed(() => {
  const m = props.mapa;
  if (!m || !m.itens.length) return null;
  const b = limites(m);
  const margem = Math.max(40, Math.min(L.value, A.value) * 0.12);
  const pw = Math.max(1, L.value - 2 * margem);
  const ph = Math.max(1, A.value - 2 * margem);
  const px = Math.min(pw / (b.x1 - b.x0), ph / (b.y1 - b.y0));
  return { px, ox: L.value / 2 - ((b.x0 + b.x1) / 2) * px, oy: A.value / 2 + ((b.y0 + b.y1) / 2) * px };
});

const telaCom = (g: { px: number; ox: number; oy: number }, it: { x?: number; y?: number }): [number, number] => [g.ox + (it.x ?? 0) * g.px, g.oy - (it.y ?? 0) * g.px];

const pesos = computed(() => {
  const m = props.mapa;
  if (!m) return [];
  const nome = m.nomesPesos[0];
  return m.itens.map((it) => (nome ? it.pesos[nome] ?? 0 : 1));
});
const nrm = computed(() => pesosRelativos(pesos.value));
const raioDe = (i: number) => raioItem(nrm.value[i] ?? 0, props.variacaoRotulo, props.escala, 1);
const tamDe = (i: number) => tamanhoRotulo(nrm.value[i] ?? 0, props.variacaoRotulo, props.escala);

const paleta = computed(() => PALETAS[props.paleta] ?? PALETAS.Tinta);
const corClusterDe = (c: number | undefined): RGB => (c === undefined ? [128, 128, 128] : paleta.value[(c - 1) % paleta.value.length]);

const nomePontuacao = computed(() => {
  const m = props.mapa;
  if (!m) return "";
  return props.pontuacao && m.nomesPontuacoes.includes(props.pontuacao) ? props.pontuacao : m.nomesPontuacoes[0] ?? "";
});
const valoresPont = computed(() => {
  const m = props.mapa;
  const nome = nomePontuacao.value;
  return m ? m.itens.map((it) => (nome ? it.pontuacoes[nome] : undefined)) : [];
});
const faixa = computed(() => {
  const vs = valoresPont.value.filter((v): v is number => typeof v === "number");
  if (!vs.length) return null;
  return { min: Math.min(...vs), max: Math.max(...vs) };
});
const corDoItem = (i: number): RGB => {
  const m = props.mapa!;
  if (props.vista === "sobreposicao") {
    const v = valoresPont.value[i];
    const f = faixa.value;
    if (v === undefined || !f) return [132, 132, 132];
    const t = f.max > f.min ? (v - f.min) / (f.max - f.min) : 0.5;
    return corNoEsquema(props.esquema, t);
  }
  return corClusterDe(m.itens[i].cluster);
};

const mistura = (a: RGB, b: RGB): RGB => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const escurece = (c: RGB, t = 0.35): RGB => [c[0] * (1 - t), c[1] * (1 - t), c[2] * (1 - t)];

const foco = computed(() => (props.interativo ? hover.value ?? props.selecionado ?? null : props.selecionado ?? null));
const vizinhos = computed(() => {
  const m = props.mapa;
  const f = foco.value;
  if (!m || f === null) return null;
  const s = new Set<number>([f]);
  for (const l of m.links) {
    if (l.a === f) s.add(l.b);
    if (l.b === f) s.add(l.a);
  }
  return s;
});
const noEscopo = (i: number) => {
  const m = props.mapa!;
  if (props.clusterFoco !== null && props.clusterFoco !== undefined && m.itens[i].cluster !== props.clusterFoco) return false;
  return true;
};

interface Halo { c: number; d: string; cor: string; }
const halos = computed<Halo[]>(() => {
  const m = props.mapa;
  const g = geo.value;
  if (!m || !g || !props.halos || props.vista !== "rede") return [];
  const cs = [...new Set(m.itens.map((it) => it.cluster).filter((c): c is number => c !== undefined))];
  const out: Halo[] = [];
  for (const c of cs) {
    if (props.clusterFoco !== null && props.clusterFoco !== undefined && c !== props.clusterFoco) continue;
    const pts = m.itens.map((it, i) => ({ it, i })).filter(({ it, i }) => it.cluster === c && it.x !== undefined && it.y !== undefined && noEscopo(i)).map(({ it }) => telaCom(g, it));
    if (pts.length < 2) continue;
    const hull = casco(pts);
    if (hull.length < 3) continue;
    const d = hull.map((p, k) => `${k === 0 ? "M" : "L"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ") + " Z";
    out.push({ c, d, cor: css(corClusterDe(c)) });
  }
  return out;
});

function casco(pts: [number, number][]): [number, number][] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length <= 2) return p;
  const cruz = (o: [number, number], a: [number, number], b: [number, number]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const baixo: [number, number][] = [];
  for (const q of p) {
    while (baixo.length >= 2 && cruz(baixo[baixo.length - 2], baixo[baixo.length - 1], q) <= 0) baixo.pop();
    baixo.push(q);
  }
  const cima: [number, number][] = [];
  for (const q of [...p].reverse()) {
    while (cima.length >= 2 && cruz(cima[cima.length - 2], cima[cima.length - 1], q) <= 0) cima.pop();
    cima.push(q);
  }
  return baixo.slice(0, -1).concat(cima.slice(0, -1));
}

interface Aresta { k: number; d: string; cor: string; w: number; op: number; }
const arestas = computed<Aresta[]>(() => {
  const m = props.mapa;
  const g = geo.value;
  if (!m || !g || !props.linhas || props.vista === "densidade") return [];
  const cf = props.clusterFoco;
  const fv = foco.value;
  const cores = m.itens.map((_, i) => corDoItem(i));
  let ls = [...m.links].filter((l) => l.forca > 0).sort((a, b) => b.forca - a.forca);
  const lim = Math.min(700, Math.max(160, m.itens.length * 5));
  if (ls.length > lim) ls = ls.slice(0, lim);
  const fmax = Math.max(...ls.map((l) => l.forca), 1e-9);
  const varL = props.variacaoLinha;
  const largBase = (0.7 + 2.2 * (0.4 + 1.2 * varL)) * Math.max(0.6, props.escala * 0.9);
  const expo = 0.5 + varL;
  const out: Aresta[] = [];
  ls.forEach((l, k) => {
    const ca = m.itens[l.a].cluster;
    const cb = m.itens[l.b].cluster;
    if (cf !== null && cf !== undefined && (ca !== cf || cb !== cf)) return;
    const pa = telaCom(g, m.itens[l.a]);
    const pb = telaCom(g, m.itens[l.b]);
    const mx = (pa[0] + pb[0]) / 2;
    const my = (pa[1] + pb[1]) / 2;
    const dx = pb[0] - pa[0];
    const dy = pb[1] - pa[1];
    const d = props.curvas
      ? `M${pa[0].toFixed(1)} ${pa[1].toFixed(1)} Q${(mx - dy * 0.22).toFixed(1)} ${(my + dx * 0.22).toFixed(1)} ${pb[0].toFixed(1)} ${pb[1].toFixed(1)}`
      : `M${pa[0].toFixed(1)} ${pa[1].toFixed(1)} L${pb[0].toFixed(1)} ${pb[1].toFixed(1)}`;
    let op = props.vista === "sobreposicao" ? 0.24 : 0.3;
    if (fv !== null) {
      const ligado = l.a === fv || l.b === fv;
      op = ligado ? 0.72 : 0.055;
    }
    const base: RGB = props.linhasColoridas
      ? ca === cb
        ? cores[l.a]
        : mistura(cores[l.a], cores[l.b])
      : escuro.value
        ? [190, 190, 190]
        : [110, 110, 110];
    const rel = Math.pow(l.forca / fmax, expo);
    out.push({ k, d, cor: css(base, 1), w: Math.max(0.45, largBase * rel), op });
  });
  return out;
});

interface No { i: number; x: number; y: number; r: number; cor: string; escura: string; op: number; dentro: boolean; rotulo: string; ativo: boolean; }
const nos = computed<No[]>(() => {
  const m = props.mapa;
  const g = geo.value;
  if (!m || !g) return [];
  const fv = foco.value;
  const viz = vizinhos.value;
  const arr: No[] = m.itens.map((it, i) => {
    const [x, y] = telaCom(g, it);
    const cor = corDoItem(i);
    const cf = props.clusterFoco;
    const foraCluster = cf !== null && cf !== undefined && it.cluster !== cf;
    let op = 1;
    if (foraCluster) op = 0.06;
    else if (fv !== null && viz && !viz.has(i)) op = 0.2;
    return {
      i,
      x,
      y,
      r: Math.max(2.2, raioDe(i)),
      cor: css(cor, 1),
      escura: css(escurece(cor, 0.45), 1),
      op,
      dentro: !foraCluster,
      rotulo: it.rotulo,
      ativo: props.selecionado === i || hover.value === i,
    };
  });
  return arr.sort((a, b) => Number(a.ativo) - Number(b.ativo) || nrm.value[a.i] - nrm.value[b.i]);
});

interface RotRede { i: number; txt: string; x: number; y: number; tam: number; w: number; forca: boolean; fill: string; }
const rotulosRede = computed<RotRede[]>(() => {
  const m = props.mapa;
  const g = geo.value;
  if (!m || !g || !props.rotulos || props.vista === "densidade") return [];
  const fv = foco.value;
  const viz = vizinhos.value;
  const ordem = m.itens.map((_, i) => i).sort((a, b) => nrm.value[b] - nrm.value[a]);
  const primeiro: number[] = [];
  if (props.selecionado !== null && props.selecionado !== undefined && m.itens[props.selecionado]) primeiro.push(props.selecionado);
  if (hover.value !== null && hover.value !== props.selecionado && m.itens[hover.value]) primeiro.push(hover.value);
  const resto = ordem.filter((i) => !primeiro.includes(i));
  const caixas: { x0: number; y0: number; x1: number; y1: number }[] = [];
  const out: RotRede[] = [];
  const base: RGB = escuro.value ? [255, 255, 255] : [0, 0, 0];
  const coloca = (i: number, forca: boolean) => {
    const it = m.itens[i];
    if (!noEscopo(i)) return;
    if (!forca && fv !== null && viz && !viz.has(i)) return;
    const [x, y] = telaCom(g, it);
    const tam = tamDe(i);
    const txt = truncar(it.rotulo, 30);
    const w = txt.length * tam * 0.56;
    const cx0 = x - w / 2 - 4;
    const cx1 = x + w / 2 + 4;
    const cy0 = y - tam / 2 - 2;
    const cy1 = y + tam / 2 + 2;
    if (x < -40 || x > L.value + 40 || y < -20 || y > A.value + 20) return;
    if (caixas.some((b) => cx0 < b.x1 && cx1 > b.x0 && cy0 < b.y1 && cy1 > b.y0)) return;
    caixas.push({ x0: cx0, y0: cy0, x1: cx1, y1: cy1 });
    let fill = css(base, forca ? 0.96 : 0.8);
    if (!forca) {
      if (fv !== null && viz && !viz.has(i)) fill = css(base, 0.35);
    }
    out.push({ i, txt, x, y, tam, w, forca, fill });
  };
  for (const i of primeiro) coloca(i, true);
  for (const i of resto) coloca(i, false);
  return out;
});

const nomesDosClusters = computed(() => {
  const m = props.mapa;
  const g = geo.value;
  if (!m || !g || !props.nomesCluster || !props.halos || props.vista !== "rede") return [];
  const cs = [...new Set(m.itens.map((it) => it.cluster).filter((c): c is number => c !== undefined))];
  const out: { c: number; x: number; y: number; txt: string; cor: string }[] = [];
  for (const c of cs) {
    const idx = m.itens.map((_, i) => i).filter((i) => m.itens[i].cluster === c && noEscopo(i));
    if (idx.length < 2) continue;
    const pts = idx.map((i) => telaCom(g, m.itens[i]));
    const topIdx = idx.reduce((a, b) => (nrm.value[b] > nrm.value[a] ? b : a), idx[0]);
    const w = idx.reduce((s, i) => s + nrm.value[i] + 0.05, 0);
    const cx = idx.reduce((s, i) => s + pts[idx.indexOf(i)][0] * (nrm.value[i] + 0.05), 0) / w;
    const y = Math.min(...pts.map((p) => p[1])) - 18;
    const cor = escurece(corClusterDe(c), 0.35);
    out.push({ c, x: cx, y: Math.max(14, y), txt: `Cluster ${c} · ${truncar(m.itens[topIdx].rotulo, 22)}`, cor: css(escuro.value ? corClusterDe(c) : cor, 0.9) });
  }
  return out;
});

interface RotDens { i: number; x: number; y: number; tam: number; txt: string; escura: boolean; forca: boolean; }
const rotulosDensidade = computed<RotDens[]>(() => {
  const m = props.mapa;
  const g = geo.value;
  if (!m || !g || !props.rotulos || props.vista !== "densidade") return [];
  const ordem = m.itens.map((_, i) => i).sort((a, b) => nrm.value[b] - nrm.value[a]);
  const caixas: { x0: number; y0: number; x1: number; y1: number }[] = [];
  const out: RotDens[] = [];
  for (const i of ordem) {
    const [x, y] = telaCom(g, m.itens[i]);
    const tam = tamDe(i);
    const txt = truncar(m.itens[i].rotulo, 30);
    const w = txt.length * tam * 0.56 + 8;
    const h = tam + 4;
    if (x - w / 2 < -10 || x + w / 2 > L.value + 10 || y - h / 2 < -10 || y + h / 2 > A.value + 10) continue;
    const box = { x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2 };
    if (caixas.some((b) => box.x0 < b.x1 && box.x1 > b.x0 && box.y0 < b.y1 && box.y1 > b.y0)) continue;
    caixas.push(box);
    out.push({ i, x, y, tam, txt, escura: densLum.value ? densLum.value[i] === 1 : false, forca: props.selecionado === i });
  }
  return out;
});

function drawDens() {
  const canvas = canvasEl.value;
  const m = props.mapa;
  const g = geo.value;
  if (!canvas || props.vista !== "densidade") return;
  const dpr = Math.min(2, typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1);
  const cw = Math.max(1, Math.round(L.value * dpr));
  const ch = Math.max(1, Math.round(A.value * dpr));
  if (canvas.width !== cw) canvas.width = cw;
  if (canvas.height !== ch) canvas.height = ch;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cw, ch);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const bg = fundo.value;
  ctx.fillStyle = css(bg);
  ctx.fillRect(0, 0, L.value, A.value);
  if (!m || !m.itens.length || !g) {
    densLum.value = null;
    return;
  }
  const celula = 4;
  const gw = Math.ceil(L.value / celula);
  const gh = Math.ceil(A.value / celula);
  const pesosM = pesos.value;
  const wmax = Math.max(...pesosM, 1e-12);
  const sigmaMapa = Math.max(0.05, props.larguraKernel * 0.5);
  const sigma = Math.max(2, (sigmaMapa * g.px) / celula);
  const clusters = [...new Set(m.itens.map((it) => it.cluster).filter((c): c is number => c !== undefined))];
  const modoCluster = props.densidadeClusters && clusters.length > 0;
  const camadas = modoCluster ? clusters : [0];
  const dens = camadas.map(() => new Float32Array(gw * gh));
  const raio = Math.ceil(sigma * 3);
  const posItens: [number, number][] = [];
  m.itens.forEach((it, idx) => {
    const [sx, sy] = telaCom(g, it);
    posItens.push([sx, sy]);
    const k = modoCluster ? clusters.indexOf(it.cluster ?? -1) : 0;
    if (k < 0) return;
    const cx = sx / celula;
    const cy = sy / celula;
    const w = pesosM[idx] / wmax;
    const x0 = Math.max(0, Math.floor(cx - raio));
    const x1 = Math.min(gw - 1, Math.ceil(cx + raio));
    const y0 = Math.max(0, Math.floor(cy - raio));
    const y1 = Math.min(gh - 1, Math.ceil(cy + raio));
    for (let yy = y0; yy <= y1; yy++)
      for (let xx = x0; xx <= x1; xx++) {
        const d2 = (xx - cx) ** 2 + (yy - cy) ** 2;
        dens[k][yy * gw + xx] += w * Math.exp(-d2 / (2 * sigma * sigma));
      }
  });
  const total = new Float32Array(gw * gh);
  for (const d of dens) for (let i = 0; i < total.length; i++) total[i] += d[i];
  let max = 0;
  const sm2 = 2 * sigmaMapa * sigmaMapa;
  for (let a = 0; a < m.itens.length; a++) {
    let d = 0;
    const xa = m.itens[a].x ?? 0;
    const ya = m.itens[a].y ?? 0;
    for (let b = 0; b < m.itens.length; b++) {
      const wb = pesosM[b] / wmax;
      d += wb * Math.exp(-(((xa - (m.itens[b].x ?? 0)) ** 2 + (ya - (m.itens[b].y ?? 0)) ** 2) / sm2));
    }
    if (d > max) max = d;
  }
  max = max || 1;
  const corCel = (i: number): RGB => {
    const t = Math.min(1, total[i] / max);
    if (!modoCluster) return corNoEsquema(props.esquema, Math.pow(t, 0.8));
    let r = 0;
    let gg = 0;
    let b = 0;
    let s = 0;
    camadas.forEach((cl, k) => {
      const cc = corClusterDe(cl);
      const w = dens[k][i];
      r += cc[0] * w;
      gg += cc[1] * w;
      b += cc[2] * w;
      s += w;
    });
    const mix: RGB = s > 0 ? [r / s, gg / s, b / s] : bg;
    const al = Math.min(1, Math.pow(t, 0.6) * 1.4);
    return [bg[0] + (mix[0] - bg[0]) * al, bg[1] + (mix[1] - bg[1]) * al, bg[2] + (mix[2] - bg[2]) * al];
  };
  const img = ctx.createImageData(gw, gh);
  for (let i = 0; i < total.length; i++) {
    const c = corCel(i);
    img.data[i * 4] = c[0];
    img.data[i * 4 + 1] = c[1];
    img.data[i * 4 + 2] = c[2];
    img.data[i * 4 + 3] = 255;
  }
  const tmp = document.createElement("canvas");
  tmp.width = gw;
  tmp.height = gh;
  tmp.getContext("2d")!.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(tmp, 0, 0, gw * celula, gh * celula);
  const lum = new Uint8Array(m.itens.length);
  m.itens.forEach((it, idx) => {
    const [sx, sy] = posItens[idx];
    const gx = Math.min(gw - 1, Math.max(0, Math.floor(sx / celula)));
    const gy = Math.min(gh - 1, Math.max(0, Math.floor(sy / celula)));
    const c = corCel(gy * gw + gx);
    const l = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
    lum[idx] = l < 0.5 ? 1 : 0;
  });
  densLum.value = lum;
}

const gradiente = computed(() => {
  const passos = 12;
  const paradas: string[] = [];
  for (let k = 0; k < passos; k++) {
    const t = k / (passos - 1);
    const c = corNoEsquema(props.esquema, t);
    paradas.push(`${css(c)} ${Math.round(t * 100)}%`);
  }
  return `linear-gradient(90deg, ${paradas.join(", ")})`;
});

const fmtLegenda = (v: number) => (Number.isInteger(v) || Math.abs(v) >= 100 ? String(Math.round(v)) : v.toFixed(2).replace(".", ",").replace(/,?0+$/, ""));

const tooltip = computed(() => {
  const m = props.mapa;
  const h = hover.value;
  const g = geo.value;
  if (!m || h === null || !m.itens[h] || !props.interativo || props.vista === "densidade" || !g) return null;
  const it = m.itens[h];
  const [x, y] = telaCom(g, it);
  const linhas: { k: string; v: string }[] = [];
  if (it.cluster !== undefined) linhas.push({ k: "Cluster", v: String(it.cluster) });
  for (const n of m.nomesPesos) if (it.pesos[n] !== undefined) linhas.push({ k: n, v: fmtNum(it.pesos[n]) });
  for (const n of m.nomesPontuacoes) if (it.pontuacoes[n] !== undefined) linhas.push({ k: n, v: fmtNum(it.pontuacoes[n]) });
  return { i: h, nome: it.rotulo, x, y, linhas, abaixo: y < 110, esquerda: x > L.value * 0.68 };
});

function selecionar(i: number | null) {
  if (!props.interativo) return;
  emit("selecionar", i);
}
function clicouFundo() {
  if (hover.value === null) selecionar(null);
}

const textoVazio = computed(() => {
  return "Nenhum item atende a esses critérios. Reduza o mínimo de ocorrências ou aumente o máximo de itens.";
});

let observador: ResizeObserver | null = null;
const medir = () => {
  const el = palco.value;
  if (!el) return;
  const r = el.getBoundingClientRect();
  if (r.width > 20 && r.height > 20) {
    L.value = Math.round(r.width);
    A.value = Math.round(r.height);
  }
};

function aoTeclaGlobal(ev: KeyboardEvent) {
  if (ev.key !== "Escape" || props.selecionado === null) return;
  const alvo = ev.target as HTMLElement | null;
  if (alvo && (alvo.tagName === "INPUT" || alvo.tagName === "TEXTAREA" || alvo.tagName === "SELECT" || alvo.isContentEditable)) return;
  emit("selecionar", null);
}

onMounted(() => {
  pronto.value = true;
  medir();
  if (typeof ResizeObserver !== "undefined") {
    observador = new ResizeObserver(medir);
    if (palco.value) observador.observe(palco.value);
  }
  window.addEventListener("resize", medir);
  window.addEventListener("keydown", aoTeclaGlobal);
  nextTick(() => drawDens());
});
onBeforeUnmount(() => {
  observador?.disconnect();
  window.removeEventListener("resize", medir);
  window.removeEventListener("keydown", aoTeclaGlobal);
});

watch(
  () => [props.mapa, props.vista, props.larguraKernel, props.densidadeClusters, props.paleta, props.esquema, props.fundoPreto, L.value, A.value],
  () => nextTick(() => drawDens()),
);

function obterSvg(): string {
  const svg = palco.value?.querySelector("svg");
  if (!svg) return "";
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.querySelectorAll("[data-ui]").forEach((el) => el.remove());
  clone.querySelectorAll("[tabindex]").forEach((el) => el.removeAttribute("tabindex"));
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(L.value));
  clone.setAttribute("height", String(A.value));
  clone.querySelectorAll("[data-bg]").forEach((el) => el.setAttribute("fill", corFundo.value));
  return '<?xml version="1.0" encoding="UTF-8"?>\n' + clone.outerHTML;
}

defineExpose({ obterSvg, palco });
</script>

<template>
  <div
    ref="palco"
    class="palco"
    :class="{ 'palco-dens': vista === 'densidade', 'palco-escuro': escuro }"
    :style="{ '--palco-altura': altura + 'px' }"
    @click="clicouFundo"
  >
    <div v-if="!pronto" class="palco-vazio">Preparando o mapa…</div>
    <template v-else-if="mapa && mapa.itens.length">
      <div v-if="vista === 'densidade'" class="palco-camada">
        <canvas ref="canvasEl" class="palco-canvas" aria-label="Mapa de densidade" />
        <div class="palco-rotulos">
          <button
            v-for="r in rotulosDensidade"
            :key="r.i"
            type="button"
            class="rot-dens"
            :class="{ 'rot-escura': r.escura, forca: r.forca }"
            :style="{ left: (r.x / L) * 100 + '%', top: (r.y / A) * 100 + '%', fontSize: r.tam + 'px' }"
            @click.stop="selecionar(r.i)"
          >
            {{ r.txt }}
          </button>
        </div>
      </div>

      <svg
        v-else
        class="palco-svg"
        :viewBox="`0 0 ${L} ${A}`"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="Mapa interativo de itens; passe o mouse sobre um item para ver seus dados e clique para selecioná-lo"
        @click="clicouFundo"
      >
        <rect data-bg="1" x="0" y="0" :width="L" :height="A" :fill="corFundo" />

        <g v-if="halos.length" class="palco-halos">
          <path
            v-for="h in halos"
            :key="h.c"
            :d="h.d"
            :fill="h.cor"
            fill-opacity="0.09"
            :stroke="h.cor"
            stroke-opacity="0.16"
            stroke-width="34"
            stroke-linejoin="round"
            stroke-linecap="round"
          />
        </g>

        <g v-if="arestas.length" class="palco-arestas">
          <path
            v-for="e in arestas"
            :key="e.k"
            :d="e.d"
            fill="none"
            :stroke="e.cor"
            :stroke-width="e.w"
            :stroke-opacity="e.op"
            stroke-linecap="round"
          />
        </g>

        <g v-if="nomesDosClusters.length" class="palco-nomes-cluster">
          <text
            v-for="n in nomesDosClusters"
            :key="n.c"
            :x="n.x"
            :y="n.y"
            text-anchor="middle"
            :fill="n.cor"
            font-family="Inter, system-ui, -apple-system, 'Segoe UI', sans-serif"
            font-size="10.5"
            font-weight="500"
          >
            {{ n.txt }}
          </text>
        </g>

        <g class="palco-nos">
          <g
            v-for="n in nos"
            :key="n.i"
            :transform="`translate(${n.x.toFixed(2)} ${n.y.toFixed(2)})`"
            :class="{ 'no-apagado': !n.dentro }"
            :opacity="n.op"
          >
            <circle v-if="selecionado === n.i" data-ui="1" :r="n.r + 5" fill="none" :stroke="n.escura" stroke-width="2" />
            <circle :r="n.r" :fill="n.cor" :fill-opacity="n.ativo ? 1 : 0.72" />
            <circle
              v-if="interativo"
              data-ui="1"
              :r="Math.max(12, n.r + 7)"
              fill="transparent"
              tabindex="0"
              role="button"
              :aria-label="n.rotulo"
              @pointerenter="hover = n.i"
              @pointerleave="hover === n.i && (hover = null)"
              @focus="hover = n.i"
              @blur="hover === n.i && (hover = null)"
              @click.stop="selecionar(n.i)"
              @keydown.enter.prevent="selecionar(n.i)"
              @keydown.space.prevent="selecionar(n.i)"
            />
          </g>
        </g>

        <g class="palco-rotulos-svg" style="pointer-events: none">
          <g v-for="r in rotulosRede" :key="r.i" :data-ui="r.forca ? '1' : undefined">
            <rect
              v-if="r.forca"
              :x="r.x - r.w / 2 - 5"
              :y="r.y - r.tam / 2 - 3"
              :width="r.w + 10"
              :height="r.tam + 6"
              :rx="(r.tam + 6) / 2"
              :fill="escuro ? 'rgba(18,26,33,0.82)' : 'rgba(255,255,255,0.94)'"
            />
            <text
              :x="r.x"
              :y="r.y"
              text-anchor="middle"
              dominant-baseline="central"
              font-family="Inter, system-ui, -apple-system, 'Segoe UI', sans-serif"
              :font-size="r.tam"
              :font-weight="r.forca ? 600 : 400"
              :fill="r.fill"
              letter-spacing="0.02em"
              :stroke="contorno && !r.forca ? (escuro ? 'rgba(15,22,27,0.7)' : 'rgba(255,255,255,0.88)') : undefined"
              :stroke-width="contorno && !r.forca ? 2.5 : undefined"
              :paint-order="contorno && !r.forca ? 'stroke' : undefined"
              stroke-linejoin="round"
            >
              {{ r.txt }}
            </text>
          </g>
        </g>
      </svg>

      <div v-if="mostrarLegenda && vista === 'sobreposicao' && faixa" class="palco-legenda" aria-hidden="true">
        <span class="leg-tit">{{ nomePontuacao }}</span>
        <span class="leg-barra" :style="{ background: gradiente }" />
        <span class="leg-fim"><span>{{ fmtLegenda(faixa.min) }}</span><span>{{ fmtLegenda(faixa.max) }}</span></span>
      </div>

      <div v-if="mostrarLegenda && vista === 'densidade' && !densidadeClusters" class="palco-legenda" aria-hidden="true">
        <span class="leg-tit">Densidade de itens</span>
        <span class="leg-barra" :style="{ background: gradiente }" />
        <span class="leg-fim"><span>baixa</span><span>alta</span></span>
      </div>

      <div
        v-if="tooltip"
        class="palco-dica"
        :class="{ 'dica-esquerda': tooltip.esquerda, 'dica-abaixo': tooltip.abaixo }"
        :style="{ left: tooltip.x + 'px', top: (tooltip.abaixo ? tooltip.y + 18 : tooltip.y - 16) + 'px' }"
        role="status"
      >
        <strong>{{ tooltip.nome }}</strong>
        <span v-for="l in tooltip.linhas" :key="l.k"><i>{{ l.k }}</i> {{ l.v }}</span>
      </div>
    </template>

    <div v-else class="palco-vazio">{{ textoVazio }}</div>
  </div>
</template>
