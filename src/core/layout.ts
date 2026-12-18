import type { Link } from "./tipos";
import { criarAleatorio } from "./aleatorio";

export type Normalizacao = "nenhuma" | "forca-associacao" | "fracionamento";

export interface OpcoesLayout {
  /** Expoente de atração (−9…10). */
  atracao: number;
  /** Expoente de repulsão (−10…9); precisa ser menor que a atração. */
  repulsao: number;
  normalizacao: Normalizacao;
  inicios: number;
  iteracoesMax: number;
  passoInicial: number;
  reducaoPasso: number;
  convergenciaPasso: number;
  semente: number;
  /** "auto": usa a versão aproximada (Barnes-Hut + atração esparsa) quando n > 400; "sempre"/"nunca" forçam. */
  aproximar: "auto" | "sempre" | "nunca";
  /** Traz para perto os grupos ligados por links fracos e encaixa os conjuntos desconectados lado a lado. */
  compactar: boolean;
  /** Afasta levemente itens que ficariam desenhados um sobre o outro (não muda a estrutura do mapa). */
  evitarSobreposicao: boolean;
}

export const LAYOUT_PADRAO: OpcoesLayout = {
  atracao: 2,
  repulsao: 1,
  normalizacao: "forca-associacao",
  inicios: 1,
  iteracoesMax: 1000,
  passoInicial: 1,
  reducaoPasso: 0.75,
  convergenciaPasso: 0.001,
  semente: 0,
  aproximar: "auto",
  compactar: true,
  evitarSobreposicao: true,
};

/** Acima deste número de itens o modo "auto" usa a versão aproximada. */
export const LIMITE_EXATO = 400;

/** Normaliza as forças dos links. Retorna matriz densa n×n (simétrica). */
export function normalizarForcas(n: number, links: Link[], tipo: Normalizacao): Float64Array {
  const s = new Float64Array(n * n);
  const grau = new Float64Array(n);
  let total = 0;
  for (const l of links) {
    grau[l.a] += l.forca;
    grau[l.b] += l.forca;
    total += l.forca;
  }
  const m2 = 2 * total;
  for (const l of links) {
    let v = l.forca;
    if (tipo === "forca-associacao") v = (m2 * l.forca) / (grau[l.a] * grau[l.b]);
    else if (tipo === "fracionamento") v = l.forca * (1 / grau[l.a] + 1 / grau[l.b]);
    s[l.a * n + l.b] += v;
    s[l.b * n + l.a] += v;
  }
  return s;
}

function termoRepulsao(d: number, r: number): number {
  return r === 0 ? Math.log(d) : (d ** r) / r;
}

/** Energia total: Σ_{i<j} [ s_ij d^a / a − d^r / r ] (ln d quando r = 0). */
export function energia(x: Float64Array, y: Float64Array, s: Float64Array, a: number, r: number): number {
  const n = x.length;
  let e = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const d = Math.max(1e-9, Math.hypot(x[i] - x[j], y[i] - y[j]));
      e += (s[i * n + j] * d ** a) / a - termoRepulsao(d, r);
    }
  }
  return e;
}

function gradiente(x: Float64Array, y: Float64Array, s: Float64Array, a: number, r: number, gx: Float64Array, gy: Float64Array) {
  const n = x.length;
  gx.fill(0);
  gy.fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const dx = x[i] - x[j];
      const dy = y[i] - y[j];
      const d = Math.max(1e-9, Math.hypot(dx, dy));
      const k = s[i * n + j] * d ** (a - 2) - d ** (r - 2);
      gx[i] += k * dx;
      gy[i] += k * dy;
      gx[j] -= k * dx;
      gy[j] -= k * dy;
    }
  }
}


// ---------- versão aproximada para mapas grandes ----------

/** Forças normalizadas por link (mesmas fórmulas de normalizarForcas, sem matriz densa). */
function forcasEsparsas(n: number, links: Link[], tipo: Normalizacao): Float64Array {
  const grau = new Float64Array(n);
  let total = 0;
  for (const l of links) { grau[l.a] += l.forca; grau[l.b] += l.forca; total += l.forca; }
  const m2 = 2 * total;
  const v = new Float64Array(links.length);
  links.forEach((l, k) => {
    v[k] = tipo === "forca-associacao" ? (m2 * l.forca) / (grau[l.a] * grau[l.b]) : tipo === "fracionamento" ? l.forca * (1 / grau[l.a] + 1 / grau[l.b]) : l.forca;
  });
  return v;
}

/** Quadtree de Barnes-Hut em arrays tipados (reutilizável entre iterações). */
class Arvore {
  cap: number;
  filho: Int32Array; // 4 por nó, -1 = vazio
  corpo: Int32Array; // índice do corpo se folha com 1 corpo, -1 vazio/interno
  massa: Float64Array;
  sx: Float64Array;
  sy: Float64Array;
  x0: Float64Array;
  y0: Float64Array;
  lado: Float64Array;
  nos = 0;
  pilha = new Int32Array(256);
  constructor(n: number) {
    this.cap = Math.max(16, 8 * n);
    this.filho = new Int32Array(4 * this.cap);
    this.corpo = new Int32Array(this.cap);
    this.massa = new Float64Array(this.cap);
    this.sx = new Float64Array(this.cap);
    this.sy = new Float64Array(this.cap);
    this.x0 = new Float64Array(this.cap);
    this.y0 = new Float64Array(this.cap);
    this.lado = new Float64Array(this.cap);
  }
  private novo(x0: number, y0: number, lado: number): number {
    const k = this.nos++;
    this.filho.fill(-1, 4 * k, 4 * k + 4);
    this.corpo[k] = -1;
    this.massa[k] = 0;
    this.sx[k] = 0;
    this.sy[k] = 0;
    this.x0[k] = x0;
    this.y0[k] = y0;
    this.lado[k] = lado;
    return k;
  }
  construir(x: Float64Array, y: Float64Array) {
    const n = x.length;
    let minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity;
    for (let i = 0; i < n; i++) {
      if (x[i] < minx) minx = x[i];
      if (x[i] > maxx) maxx = x[i];
      if (y[i] < miny) miny = y[i];
      if (y[i] > maxy) maxy = y[i];
    }
    const lado = Math.max(maxx - minx, maxy - miny, 1e-9) * 1.0001;
    this.nos = 0;
    const raiz = this.novo(minx, miny, lado);
    for (let i = 0; i < n; i++) this.inserir(raiz, i, x, y);
  }
  private inserir(raiz: number, i: number, x: Float64Array, y: Float64Array) {
    let k = raiz;
    for (let prof = 0; prof < 48; prof++) {
      this.massa[k] += 1;
      this.sx[k] += x[i];
      this.sy[k] += y[i];
      const eFolhaVazia = this.massa[k] === 1;
      if (eFolhaVazia) { this.corpo[k] = i; return; }
      // nó já tinha corpo(s): se era folha com um corpo, empurra-o para um filho
      const j = this.corpo[k];
      if (j >= 0) {
        this.corpo[k] = -1;
        const q = this.quadrante(k, x[j], y[j]);
        const c = this.filhoDe(k, q);
        this.massa[c] += 1; this.sx[c] += x[j]; this.sy[c] += y[j]; this.corpo[c] = j;
      }
      k = this.filhoDe(k, this.quadrante(k, x[i], y[i]));
    }
  }
  private quadrante(k: number, px: number, py: number) {
    const m = this.lado[k] / 2;
    return (px >= this.x0[k] + m ? 1 : 0) + (py >= this.y0[k] + m ? 2 : 0);
  }
  private filhoDe(k: number, q: number): number {
    let c = this.filho[4 * k + q];
    if (c < 0) {
      const m = this.lado[k] / 2;
      c = this.novo(this.x0[k] + (q & 1 ? m : 0), this.y0[k] + (q & 2 ? m : 0), m);
      this.filho[4 * k + q] = c;
    }
    return c;
  }
}

const THETA = 0.7;

/** Repulsão aproximada: soma o gradiente (em g) e devolve o termo de energia −Σ_{i<j} d^r/r. */
function repulsaoAprox(arv: Arvore, x: Float64Array, y: Float64Array, r: number, gx: Float64Array, gy: Float64Array, comEnergia: boolean): number {
  const n = x.length;
  let en = 0;
  let pilha = arv.pilha;
  for (let i = 0; i < n; i++) {
    let sp = 0;
    pilha[sp++] = 0;
    const xi = x[i], yi = y[i];
    while (sp > 0) {
      const k = pilha[--sp];
      const m = arv.massa[k];
      if (m === 0) continue;
      const folha = arv.corpo[k] >= 0;
      let mx: number, my: number, mm = m;
      if (folha) {
        if (arv.corpo[k] === i) continue;
        mx = arv.sx[k]; my = arv.sy[k];
      } else {
        mx = arv.sx[k] / m; my = arv.sy[k] / m;
        const dx0 = xi - mx, dy0 = yi - my;
        const d0 = Math.hypot(dx0, dy0);
        if (arv.lado[k] > THETA * d0 || (xi >= arv.x0[k] && xi <= arv.x0[k] + arv.lado[k] && yi >= arv.y0[k] && yi <= arv.y0[k] + arv.lado[k])) {
          if (sp + 4 > pilha.length) { const np = new Int32Array(pilha.length * 2); np.set(pilha); pilha = np; arv.pilha = np; }
          for (let q = 0; q < 4; q++) { const c = arv.filho[4 * k + q]; if (c >= 0) pilha[sp++] = c; }
          continue;
        }
      }
      if (folha) { mx = arv.sx[k]; my = arv.sy[k]; mm = m; }
      const dx = xi - mx, dy = yi - my;
      const d = Math.max(1e-9, Math.hypot(dx, dy));
      const kk = -(d ** (r - 2)) * mm;
      gx[i] += kk * dx;
      gy[i] += kk * dy;
      if (comEnergia) en -= mm * termoRepulsao(d, r);
    }
  }
  return en / 2;
}

function gradienteAprox(arv: Arvore, x: Float64Array, y: Float64Array, links: Link[], sv: Float64Array, a: number, r: number, gx: Float64Array, gy: Float64Array) {
  gx.fill(0);
  gy.fill(0);
  arv.construir(x, y);
  repulsaoAprox(arv, x, y, r, gx, gy, false);
  // atração: só pares com link (s_ij = 0 nos demais); a repulsão acima já deu a cada corpo a sua parte
  for (let k = 0; k < links.length; k++) {
    const i = links[k].a, j = links[k].b;
    const dx = x[i] - x[j], dy = y[i] - y[j];
    const d = Math.max(1e-9, Math.hypot(dx, dy));
    const c = sv[k] * d ** (a - 2);
    gx[i] += c * dx; gy[i] += c * dy;
    gx[j] -= c * dx; gy[j] -= c * dy;
  }
}

function energiaAprox(arv: Arvore, x: Float64Array, y: Float64Array, links: Link[], sv: Float64Array, a: number, r: number): number {
  arv.construir(x, y);
  const dummyx = new Float64Array(x.length), dummyy = new Float64Array(x.length);
  let e = repulsaoAprox(arv, x, y, r, dummyx, dummyy, true);
  for (let k = 0; k < links.length; k++) {
    const d = Math.max(1e-9, Math.hypot(x[links[k].a] - x[links[k].b], y[links[k].a] - y[links[k].b]));
    e += (sv[k] * d ** a) / a;
  }
  return e;
}

/** Centraliza e escala para que a distância média entre os itens seja 1. */
export function normalizarCoordenadas(x: Float64Array, y: Float64Array): void {
  const n = x.length;
  if (n < 2) return;
  const cx = x.reduce((s, v) => s + v, 0) / n;
  const cy = y.reduce((s, v) => s + v, 0) / n;
  let soma = 0;
  let pares = 0;
  for (let i = 0; i < n; i++) {
    x[i] -= cx;
    y[i] -= cy;
  }
  if (n <= 3000) {
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++, pares++) soma += Math.hypot(x[i] - x[j], y[i] - y[j]);
  } else {
    // amostra determinística de pares (a média exata custaria O(n²))
    const rnd = criarAleatorio(12345);
    for (; pares < 1_000_000; pares++) {
      const i = Math.floor(rnd() * n);
      let j = Math.floor(rnd() * n);
      if (j === i) j = (j + 1) % n;
      soma += Math.hypot(x[i] - x[j], y[i] - y[j]);
    }
  }
  const f = soma / pares;
  if (f > 0) for (let i = 0; i < n; i++) (x[i] /= f), (y[i] /= f);
}

/** Similaridade mínima entre componentes desconectados (1% da ligação mais forte), como no VOSviewer. */
function conectarComponentes(s: Float64Array, n: number): void {
  let max = 0;
  for (let k = 0; k < s.length; k++) if (s[k] > max) max = s[k];
  if (!(max > 0)) return;
  const piso = 0.01 * max;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const k = i * n + j;
      if (s[k] === 0) {
        s[k] = piso;
        s[j * n + i] = piso;
      }
    }
}

/** Posicionamento de um único conjunto conectado, pela técnica de minimização de energia. */
function layoutBase(n: number, links: Link[], opcoes: Partial<OpcoesLayout> = {}, ligarComponentes = false) {
  const o = { ...LAYOUT_PADRAO, ...opcoes };
  if (o.repulsao >= o.atracao) throw new Error("A repulsão deve ser menor que a atração.");
  const aprox = o.aproximar === "sempre" || (o.aproximar === "auto" && n > LIMITE_EXATO);
  const s = aprox ? new Float64Array(0) : normalizarForcas(n, links, o.normalizacao);
  if (!aprox && ligarComponentes) conectarComponentes(s, n);
  const sv = aprox ? forcasEsparsas(n, links, o.normalizacao) : new Float64Array(0);
  const arv = aprox ? new Arvore(n) : null;
  const fEnergia = (px: Float64Array, py: Float64Array) => (aprox ? energiaAprox(arv!, px, py, links, sv, o.atracao, o.repulsao) : energia(px, py, s, o.atracao, o.repulsao));
  const fGrad = (px: Float64Array, py: Float64Array, gx: Float64Array, gy: Float64Array) => (aprox ? gradienteAprox(arv!, px, py, links, sv, o.atracao, o.repulsao, gx, gy) : gradiente(px, py, s, o.atracao, o.repulsao, gx, gy));
  const rnd = criarAleatorio(o.semente);
  let melhor: { x: Float64Array; y: Float64Array; e: number } | null = null;
  // mapas pequenos são baratos: várias partidas aleatórias e fica a de menor energia (o VOSviewer desktop usa 10)
  const nInicios = o.inicios === 1 && n <= 120 ? 5 : o.inicios;
  for (let ini = 0; ini < Math.max(1, nInicios); ini++) {
    const x = new Float64Array(n);
    const y = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const ang = rnd() * 2 * Math.PI;
      const rad = Math.sqrt(rnd());
      x[i] = rad * Math.cos(ang);
      y[i] = rad * Math.sin(ang);
    }
    const gx = new Float64Array(n);
    const gy = new Float64Array(n);
    const nx = new Float64Array(n);
    const ny = new Float64Array(n);
    let e = fEnergia(x, y);
    let passo = o.passoInicial;
    for (let it = 0; it < o.iteracoesMax && passo > o.convergenciaPasso; it++) {
      fGrad(x, y, gx, gy);
      let norma = 0;
      for (let i = 0; i < n; i++) norma = Math.max(norma, Math.hypot(gx[i], gy[i]));
      if (norma === 0) break;
      // passo máximo = `passo` (distância máxima percorrida por um item)
      const f = passo / norma;
      for (let i = 0; i < n; i++) {
        nx[i] = x[i] - f * gx[i];
        ny[i] = y[i] - f * gy[i];
      }
      const en = fEnergia(nx, ny);
      if (en < e) {
        x.set(nx);
        y.set(ny);
        e = en;
      } else passo *= o.reducaoPasso;
    }
    if (!melhor || e < melhor.e) melhor = { x, y, e };
  }
  normalizarCoordenadas(melhor!.x, melhor!.y);
  return { x: melhor!.x, y: melhor!.y, energia: melhor!.e };
}

/** Rotaciona (graus) em torno da origem. */
export function rotacionar(x: Float64Array, y: Float64Array, graus: number): void {
  const t = (graus * Math.PI) / 180;
  const c = Math.cos(t);
  const sn = Math.sin(t);
  for (let i = 0; i < x.length; i++) {
    const nx = x[i] * c - y[i] * sn;
    y[i] = x[i] * sn + y[i] * c;
    x[i] = nx;
  }
}


/** Traz para perto os itens muito afastados do centro (grupos ligados por links fracos), sem mudar a direção em que estão. */
export function comprimirDistantes(x: Float64Array, y: Float64Array, fator = 0.3): void {
  const n = x.length;
  if (n < 12) return;
  const med = (v: Float64Array) => { const o = [...v].sort((a, b) => a - b); return o[Math.floor(o.length / 2)]; };
  const cx = med(x), cy = med(y);
  const r = Array.from({ length: n }, (_, i) => Math.hypot(x[i] - cx, y[i] - cy));
  const R = [...r].sort((a, b) => a - b)[Math.floor(n * 0.65)];
  if (R <= 0) return;
  for (let i = 0; i < n; i++) {
    if (r[i] <= R) continue;
    const novo = R + (r[i] - R) * fator;
    const k = novo / r[i];
    x[i] = cx + (x[i] - cx) * k;
    y[i] = cy + (y[i] - cy) * k;
  }
}

/**
 * Calcula o posicionamento (layout). Com componentes desconectados, o padrão ("Compactar") os atrai com
 * similaridade mínima para um mapa único, como no VOSviewer. Em mapas grandes (cálculo aproximado), os
 * componentes ainda são posicionados à parte e encaixados lado a lado.
 */
function calcularLayoutBase(n: number, links: Link[], opcoes: Partial<OpcoesLayout> = {}) {
  const o = { ...LAYOUT_PADRAO, ...opcoes };
  if (o.repulsao >= o.atracao) throw new Error("A repulsão deve ser menor que a atração.");
  if (!o.compactar) { const r = layoutBase(n, links, o); return { x: r.x, y: r.y, energia: r.energia }; }
  const pai = Array.from({ length: n }, (_, i) => i);
  const raiz = (a: number): number => (pai[a] === a ? a : (pai[a] = raiz(pai[a])));
  for (const l of links) if (l.forca > 0) pai[raiz(l.a)] = raiz(l.b);
  const grupos = new Map<number, number[]>();
  for (let i = 0; i < n; i++) { const r = raiz(i); (grupos.get(r) ?? grupos.set(r, []).get(r)!).push(i); }
  const x = new Float64Array(n), y = new Float64Array(n);
  if (grupos.size <= 1) {
    const r = layoutBase(n, links, o);
    comprimirDistantes(r.x, r.y);
    normalizarCoordenadas(r.x, r.y);
    return { x: r.x, y: r.y, energia: r.energia };
  }
  const aprox = o.aproximar === "sempre" || (o.aproximar === "auto" && n > LIMITE_EXATO);
  if (!aprox) {
    const r = layoutBase(n, links, o, true);
    comprimirDistantes(r.x, r.y);
    normalizarCoordenadas(r.x, r.y);
    return { x: r.x, y: r.y, energia: r.energia };
  }
  type Comp = { idx: number[]; px: Float64Array; py: Float64Array; w: number; h: number; ox: number; oy: number };
  const comps: Comp[] = [];
  let energiaTotal = 0;
  const folga = 0.25;
  const unicos: number[] = [];
  for (const idx of [...grupos.values()].sort((a, b) => b.length - a.length)) {
    if (idx.length === 1) { unicos.push(idx[0]); continue; }
    const local = new Map(idx.map((g, k) => [g, k]));
    const ls = links.filter((l) => local.has(l.a)).map((l) => ({ ...l, a: local.get(l.a)!, b: local.get(l.b)! }));
    const r = layoutBase(idx.length, ls, o);
    energiaTotal += r.energia;
    comprimirDistantes(r.x, r.y);
    const x0 = Math.min(...r.x), x1 = Math.max(...r.x), y0 = Math.min(...r.y), y1 = Math.max(...r.y);
    comps.push({ idx, px: r.x.map((v) => v - x0), py: r.y.map((v) => v - y0), w: x1 - x0 + folga, h: y1 - y0 + folga, ox: 0, oy: 0 });
  }
  // itens sem ligações: um bloco compacto em grade
  if (unicos.length) {
    const cols = Math.max(1, Math.ceil(Math.sqrt(unicos.length * 1.6)));
    const passo = 0.38;
    const linhas = Math.ceil(unicos.length / cols);
    comps.push({ idx: unicos, px: Float64Array.from(unicos, (_, k) => (k % cols) * passo), py: Float64Array.from(unicos, (_, k) => Math.floor(k / cols) * passo), w: (Math.min(cols, unicos.length) - 1) * passo + folga, h: (linhas - 1) * passo + folga, ox: 0, oy: 0 });
  }
  // encaixe em prateleiras (linhas), do mais alto ao mais baixo, buscando um conjunto de proporção próxima de 3:2
  const ordem = [...comps].sort((a, b) => b.h - a.h);
  const area = ordem.reduce((t, c) => t + c.w * c.h, 0);
  const largMax = Math.max(Math.sqrt(area * 2.2), ...ordem.map((c) => c.w * 1.3));
  let cx = 0, cy = 0, alturaLinha = 0;
  for (const c of ordem) {
    if (cx > 0 && cx + c.w > largMax) { cx = 0; cy += alturaLinha; alturaLinha = 0; }
    c.ox = cx; c.oy = cy;
    cx += c.w;
    alturaLinha = Math.max(alturaLinha, c.h);
  }
  for (const c of comps) c.idx.forEach((g, k) => { x[g] = c.ox + c.px[k] + folga / 2; y[g] = c.oy + c.py[k] + folga / 2; });
  normalizarCoordenadas(x, y);
  return { x, y, energia: energiaTotal };
}

/** Afasta pares de itens mais próximos que `dmin` (fração da maior dimensão do mapa), em poucas passadas, mantendo o centro de cada par. */
export function separarSobrepostos(x: Float64Array, y: Float64Array, fracao = 0.032, passadas = 40): void {
  const n = x.length;
  if (n < 2) return;
  const ext = Math.max(Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y));
  const dmin = fracao * ext;
  if (!(dmin > 0)) return;
  for (let p = 0; p < passadas; p++) {
    let mexeu = false;
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        let dx = x[j] - x[i], dy = y[j] - y[i];
        let d = Math.hypot(dx, dy);
        if (d >= dmin) continue;
        if (d < 1e-9) { const t = (i * 2.399963) % (2 * Math.PI); dx = Math.cos(t); dy = Math.sin(t); d = 1; }
        const f = ((dmin - Math.hypot(x[j] - x[i], y[j] - y[i])) / 2 + 1e-9) / d;
        x[i] -= dx * f; y[i] -= dy * f; x[j] += dx * f; y[j] += dy * f;
        mexeu = true;
      }
    if (!mexeu) break;
  }
}

export function calcularLayout(n: number, links: Link[], opcoes: Partial<OpcoesLayout> = {}) {
  const r = calcularLayoutBase(n, links, opcoes);
  if ({ ...LAYOUT_PADRAO, ...opcoes }.evitarSobreposicao && n <= 1500) separarSobrepostos(r.x, r.y);
  return r;
}
