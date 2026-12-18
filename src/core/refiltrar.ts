import { ehAnaliseRelacao } from "./relacoes";
import { chaveReferencia, indiceDoPeriodo, listasDeCoocorrencia, mapaBibliografico, opcoesDeTermos, selecionarPorAno, type OpcoesBib, type Registro } from "./bibliografia";
import type { Poda, Similaridade } from "./poda";
import { candidatosDeTermos, contarTermos, TERMOS_PADRAO } from "./termos";
import type { Mapa } from "./tipos";

/** Parâmetros que dá para mudar depois da importação, sem reler os arquivos. */
export interface ParametrosDados {
  /** ocorrências mínimas (ou citações mínimas, no acoplamento e na cocitação) */
  min: number;
  maxItens: number;
  /** mais frequentes de cada ano (0 = desligado) */
  topPorAno: number;
  soMaior: boolean;
  /** contagem fracionada (coautoria, países, instituições e palavras-chave) */
  fracionada: boolean;
  poda: Poda;
  similaridade: Similaridade;
  /** só na análise de termos: fração (0–1) dos termos mantidos */
  fracao: number;
  /** recorte por período (ano de publicação, inclusive); null = sem limite */
  anoDe: number | null;
  anoAte: number | null;
}

export const ehTermos = (c: OpcoesBib) => c.analise === "termos";
export const ehReferencias = (c: OpcoesBib) => c.analise === "acoplamento" || c.analise === "cocitacao" || (ehAnaliseRelacao(c.analise) && !c.analise.startsWith("citacao-"));
/** Análises em que "mais frequentes por ano" faz sentido. */
export const aceitaTopPorAno = (c: OpcoesBib) => !ehTermos(c) && c.analise !== "acoplamento";

export function parametrosDe(c: OpcoesBib): ParametrosDados {
  return {
    min: ehTermos(c) ? c.termos?.minOcorrencias ?? c.minOcorrencias : c.minOcorrencias,
    maxItens: ehTermos(c) ? c.termos?.maxItens ?? c.maxItens : c.maxItens,
    topPorAno: c.topPorAno ?? 0,
    soMaior: !!c.soMaior,
    fracionada: !!c.fracionada,
    poda: c.poda ?? "nenhuma",
    similaridade: c.similaridade ?? "contagem",
    fracao: c.termos?.fracao ?? TERMOS_PADRAO.fracao,
    anoDe: c.anoDe ?? null,
    anoAte: c.anoAte ?? null,
  };
}

/** Novas opções de criação do mapa: copia a configuração e troca só o que o usuário mudou (os dois lugares de mínimo e máximo, nos termos). */
export function comParametros(c: OpcoesBib, p: ParametrosDados): OpcoesBib {
  const novo: OpcoesBib = { ...c, minOcorrencias: p.min, maxItens: p.maxItens, topPorAno: p.topPorAno, soMaior: p.soMaior, fracionada: p.fracionada, poda: p.poda, similaridade: p.similaridade, anoDe: p.anoDe ?? undefined, anoAte: p.anoAte ?? undefined };
  if (ehTermos(c) || c.termos) novo.termos = { ...c.termos, ...(ehTermos(c) ? { minOcorrencias: p.min, maxItens: p.maxItens, fracao: p.fracao } : {}) };
  return novo;
}

export interface Contagem {
  /** itens que atingem o mínimo de ocorrências */
  elegiveis: number;
  /** itens que ficam no mapa depois do máximo, dos isolados e (se pedido) do maior conjunto */
  mostrados: number;
  /** verdadeiro quando a conta não considera todos os passos (análise de termos) */
  aproximado?: boolean;
}
export type Contador = (p: Pick<ParametrosDados, "min" | "maxItens" | "topPorAno" | "fracao" | "soMaior">) => Contagem;

/** Quantos dos `n` itens ficam no mapa: os que têm alguma ligação, ou só o maior conjunto conectado. Percorre os documentos, sem montar ligações. */
function contarLigados(listas: string[][], escolhidos: string[], soMaior: boolean): number {
  const n = escolhidos.length;
  if (n === 0) return 0;
  const idx = new Map(escolhidos.map((t, i) => [t, i]));
  const pai = Array.from({ length: n }, (_, i) => i);
  const raiz = (x: number): number => (pai[x] === x ? x : (pai[x] = raiz(pai[x])));
  const ligado = new Uint8Array(n);
  for (const l of listas) {
    const ids = [...new Set(l.map((t) => idx.get(t)).filter((i): i is number => i !== undefined))];
    for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) { ligado[ids[a]] = 1; ligado[ids[b]] = 1; pai[raiz(ids[a])] = raiz(ids[b]); }
  }
  if (!soMaior) return ligado.reduce((s, v) => s + v, 0);
  const tam = new Map<number, number>();
  for (let i = 0; i < n; i++) tam.set(raiz(i), (tam.get(raiz(i)) ?? 0) + 1);
  return Math.max(...tam.values());
}

/**
 * Contagem barata de quantos itens passam pelos filtros, sem montar ligações com pesos, poda nem layout.
 * A parte pesada (percorrer os documentos) roda uma vez; cada chamada do contador devolvido só filtra contagens.
 * Para coocorrência, cocitação e acoplamento o número é exato; nos termos é uma estimativa (antes de tirar os isolados).
 */
export function criarContador(todos: Registro[], c: OpcoesBib): Contador {
  const idxP = indiceDoPeriodo(todos, c);
  const regs = idxP ? idxP.map((k) => todos[k]) : todos;
  if (ehTermos(c)) {
    const o = opcoesDeTermos(c);
    const { ocorr } = contarTermos(regs.map((r) => `${r.titulo}. ${r.resumo}`), o);
    return ({ min, maxItens, fracao }) => {
      const n = candidatosDeTermos(ocorr, min).length;
      const manter = n === 0 ? 0 : Math.min(Math.max(1, Math.round(n * fracao)), maxItens > 0 ? maxItens : Infinity);
      return { elegiveis: n, mostrados: manter, aproximado: true };
    };
  }
  if (ehAnaliseRelacao(c.analise)) {
    // análises por unidade: monta o mapa sem layout para contar (o custo é só o das ligações)
    return ({ min, maxItens, soMaior }) => {
      const n = mapaBibliografico(regs, comParametros(c, { ...parametrosDe(c), min, maxItens, soMaior })).itens.length;
      const el = mapaBibliografico(regs, comParametros(c, { ...parametrosDe(c), min, maxItens: 100000, soMaior: false })).itens.length;
      return { elegiveis: el, mostrados: n };
    };
  }
  if (c.analise === "acoplamento") {
    const temCit = regs.some((r) => r.citacoes !== undefined);
    const cand = regs.filter((r) => (r.referencias?.length ?? 0) > 0).sort((a, b) => (b.citacoes ?? 0) - (a.citacoes ?? 0));
    return ({ min, maxItens, soMaior }) => {
      const el = cand.filter((r) => (r.citacoes ?? 0) >= (temCit ? min : 0));
      const sel = el.slice(0, maxItens);
      // documentos que compartilham ao menos uma referência: cada documento vira "item" e cada referência, uma lista
      const porRef = new Map<string, string[]>();
      sel.forEach((r, i) => { for (const k of new Set((r.referencias ?? []).map(chaveReferencia))) (porRef.get(k) ?? porRef.set(k, []).get(k)!).push(String(i)); });
      return { elegiveis: el.length, mostrados: contarLigados([...porRef.values()], sel.map((_, i) => String(i)), soMaior) };
    };
  }
  let listas: string[][];
  if (c.analise === "cocitacao") listas = regs.map((r) => (r.referencias ?? []).map(chaveReferencia));
  else listas = listasDeCoocorrencia(regs, c)!.listas;
  const oc = new Map<string, number>();
  for (const l of listas) for (const t of new Set(l)) oc.set(t, (oc.get(t) ?? 0) + 1);
  return ({ min, maxItens, topPorAno, soMaior }) => {
    const el = [...oc.entries()].filter(([, n]) => n >= min);
    const escolhidos = topPorAno > 0 && aceitaTopPorAno(c)
      ? selecionarPorAno(listas, regs, new Set(el.map(([t]) => t)), topPorAno, oc, maxItens)
      : el.sort((a, b) => b[1] - a[1]).slice(0, maxItens).map(([t]) => t);
    return { elegiveis: el.length, mostrados: contarLigados(listas, escolhidos, soMaior) };
  };
}

/** Recria o mapa a partir dos mesmos documentos com novos parâmetros. Devolve null se o mapa não vem de documentos. */
export function refiltrar(m: Mapa, p: ParametrosDados): Mapa | null {
  if (!m.registros || !m.config) return null;
  return mapaBibliografico(m.registros, comParametros(m.config, p));
}

/**
 * Relaciona os clusters do mapa novo aos do antigo pelos itens em comum (por rótulo): cada cluster novo herda o antigo
 * com que mais se sobrepõe, desde que cubra pelo menos metade do novo; um antigo só é herdado uma vez.
 * Devolve novo → antigo, para manter nomes e cores escolhidos pelo usuário.
 */
export function herdarClusters(antigo: Mapa, novo: Mapa): Map<number, number> {
  const chave = (r: string) => r.toLowerCase();
  const velho = new Map<string, number>();
  antigo.itens.forEach((i) => i.cluster !== undefined && velho.set(chave(i.rotulo), i.cluster));
  const tam = new Map<number, number>();
  const inter = new Map<string, number>();
  for (const it of novo.itens) {
    if (it.cluster === undefined) continue;
    tam.set(it.cluster, (tam.get(it.cluster) ?? 0) + 1);
    const o = velho.get(chave(it.rotulo));
    if (o !== undefined) inter.set(`${it.cluster}|${o}`, (inter.get(`${it.cluster}|${o}`) ?? 0) + 1);
  }
  const pares = [...inter.entries()].map(([k, n]) => { const [a, b] = k.split("|").map(Number); return { novo: a, antigo: b, n }; }).sort((x, y) => y.n - x.n);
  const saida = new Map<number, number>();
  const usados = new Set<number>();
  for (const p of pares) {
    if (saida.has(p.novo) || usados.has(p.antigo) || p.n * 2 < (tam.get(p.novo) ?? 0)) continue;
    saida.set(p.novo, p.antigo);
    usados.add(p.antigo);
  }
  return saida;
}

/** Análises que aceitam contagem fracionada. */
export const aceitaFracionada = (c: OpcoesBib) => ["coautoria", "paises", "instituicoes", "palavras-chave", "palavras-chave-autor"].includes(c.analise);
