import { adicionarCentralidades, NOMES_CENTRALIDADE } from "./analises";
import type { Item, Link, Mapa } from "./tipos";

/** Normaliza o rótulo para comparação: minúsculas, sem acentos e com pontuação/espaços reduzidos a um espaço. */
export function normalizarNome(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

/** Reduz plurais comuns do português para comparar "jogo"/"jogos", "país"/"países" e "professor"/"professores". */
function baseDeToken(t: string): string {
  if (t.length > 4 && t.endsWith("oes")) return t.slice(0, -3) + "ao";
  if (t.length > 4 && t.endsWith("aes")) return t.slice(0, -3) + "ao";
  if (t.length > 4 && t.endsWith("es")) return t.slice(0, -2);
  if (t.length > 3 && t.endsWith("s") && !/(ss|is|us)$/.test(t)) return t.slice(0, -1);
  return t;
}

const chaveBase = (q: string) => q.split(" ").map(baseDeToken).join(" ");

/** Distância de edição com troca de duas letras vizinhas contando como um erro só (erro de digitação comum). */
function distanciaEdicao(a: string, b: string): number {
  const m = a.length, n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const custo = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + custo);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[m][n];
}

export type MotivoParecido = "igual" | "plural" | "contido" | "parecido";
export interface NomeParecido {
  indice: number;
  rotulo: string;
  motivo: MotivoParecido;
}

/**
 * Itens existentes com nome igual (ignorando caixa, acentos e pontuação) ou muito parecido com `rotulo`:
 * singular/plural, um nome contido no outro ou grafia com pequena diferença. Serve para avisar antes de
 * criar um nome repetido e oferecer mesclar em vez de só renomear.
 */
export function nomesParecidos(m: Mapa, i: number, rotulo: string, limite = 5): NomeParecido[] {
  const q = normalizarNome(rotulo);
  if (!q) return [];
  const tq = q.split(" ");
  const tqb = tq.map(baseDeToken);
  const kq = chaveBase(q);
  const achados: { indice: number; rotulo: string; motivo: MotivoParecido; pontos: number }[] = [];
  m.itens.forEach((it, j) => {
    if (j === i) return;
    const n = normalizarNome(it.rotulo);
    if (!n) return;
    if (n === q) return void achados.push({ indice: j, rotulo: it.rotulo, motivo: "igual", pontos: 100 });
    const tn = n.split(" ");
    const tnb = tn.map(baseDeToken);
    if (chaveBase(n) === kq) return void achados.push({ indice: j, rotulo: it.rotulo, motivo: "plural", pontos: 90 });
    const [tc, tl] = tnb.length <= tqb.length ? [tnb, tqb] : [tqb, tnb];
    const compC = tc.join("").length;
    if (compC >= 4 && tc.every((t) => tl.includes(t))) {
      return void achados.push({ indice: j, rotulo: it.rotulo, motivo: "contido", pontos: 70 + 15 * (compC / Math.max(1, tl.join("").length)) });
    }
    const min = Math.min(q.length, n.length), max = Math.max(q.length, n.length);
    if (min >= 5) {
      const sim = 1 - distanciaEdicao(q, n) / max;
      if (sim >= 0.78) achados.push({ indice: j, rotulo: it.rotulo, motivo: "parecido", pontos: 60 + 15 * sim });
    }
  });
  return achados
    .sort((a, b) => b.pontos - a.pontos || a.rotulo.localeCompare(b.rotulo, "pt-BR"))
    .slice(0, limite)
    .map(({ indice, rotulo: r, motivo }) => ({ indice, rotulo: r, motivo }));
}

/** Próximo identificador de cluster livre (0 quando o mapa ainda não tem clusters). */
export function proximoCluster(m: Mapa): number {
  const cs = m.itens.map((it) => it.cluster).filter((c): c is number => c !== undefined);
  return cs.length ? Math.max(...cs) + 1 : 0;
}

/**
 * Atualiza os pesos derivados das ligações ("Links" e "Força total dos links") quando existem no mapa.
 * É o que mantém tamanho dos nós, detalhes e ordenação coerentes depois de mesclar ou excluir itens.
 */
export function atualizarPesosDeLigacao(m: Mapa): Mapa {
  const afetaLinks = m.nomesPesos.includes("Links");
  const afetaForca = m.nomesPesos.includes("Força total dos links");
  const afetaCentr = m.nomesPesos.includes(NOMES_CENTRALIDADE[0]);
  if (!afetaLinks && !afetaForca && !afetaCentr) return m;
  const nl = new Array<number>(m.itens.length).fill(0);
  const fl = new Array<number>(m.itens.length).fill(0);
  for (const l of m.links) { nl[l.a]++; nl[l.b]++; fl[l.a] += l.forca; fl[l.b] += l.forca; }
  const novo = {
    ...m,
    itens: m.itens.map((it, i) => {
      const pesos = { ...it.pesos };
      if (afetaLinks) pesos["Links"] = nl[i];
      if (afetaForca) pesos["Força total dos links"] = Math.round(fl[i] * 1e6) / 1e6;
      return { ...it, pesos, pontuacoes: { ...it.pontuacoes } };
    }),
  };
  if (afetaCentr) adicionarCentralidades(novo);
  return novo;
}

/** Renomeia o rótulo de um item sem tocar no corpus nem nas ligações. Devolve o próprio mapa se nada mudou. */
export function renomearNoMapa(m: Mapa, i: number, rotulo: string): Mapa {
  const r = rotulo.trim();
  if (!r || !m.itens[i] || r === m.itens[i].rotulo) return m;
  return { ...m, itens: m.itens.map((it, k) => (k === i ? { ...it, rotulo: r } : it)) };
}

/** Move um ou mais itens para outro cluster (undefined = sem cluster). Não altera o mapa original. */
export function definirCluster(m: Mapa, indices: number[], cluster: number | undefined): Mapa {
  const alvo = new Set(indices.filter((i) => i >= 0 && i < m.itens.length));
  if (!alvo.size) return m;
  return { ...m, itens: m.itens.map((it, i) => (alvo.has(i) ? { ...it, cluster } : it)) };
}

/**
 * Remove itens da rede e as ligações que dependem deles. Os demais itens e ligações são reindexados e os ids, refeitos.
 * Não remove o último item e não altera o mapa original (os documentos do corpus continuam intactos).
 */
export function removerItens(m: Mapa, indices: number[]): Mapa {
  const fora = new Set(indices.filter((i) => i >= 0 && i < m.itens.length));
  if (!fora.size || fora.size >= m.itens.length) return m;
  const mapaIdx = new Map<number, number>();
  const itens: Item[] = [];
  m.itens.forEach((it, i) => {
    if (fora.has(i)) return;
    mapaIdx.set(i, itens.length);
    itens.push({ ...it, id: String(itens.length + 1) });
  });
  const links: Link[] = [];
  for (const l of m.links) {
    if (fora.has(l.a) || fora.has(l.b)) continue;
    links.push({ a: mapaIdx.get(l.a)!, b: mapaIdx.get(l.b)!, forca: l.forca });
  }
  return atualizarPesosDeLigacao({ ...m, itens, links });
}
