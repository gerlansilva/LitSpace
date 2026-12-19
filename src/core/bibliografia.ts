import { aplicarContagemFracionada, ehAnaliseRelacao, mapaPorRelacao, type AnaliseRelacao } from "./relacoes";
import type { Item, Link, Mapa } from "./tipos";
import { lerAfiliacoes } from "./afiliacoes";
import { finalizarConjuntos } from "./componentes";
import type { Poda, Similaridade } from "./poda";
import { mapaDeTermos, type OpcoesTermos } from "./termos";
import { aplicarVocabulario, type Vocabulario } from "./vocabulario";

export interface Registro {
  titulo: string;
  resumo: string;
  autores: string[];
  palavrasAutor: string[];
  palavrasIndice: string[];
  fonte: string;
  ano?: number;
  citacoes?: number;
  doi?: string;
  /** Identificador do próprio documento (ex.: W123 no OpenAlex), usado para reconhecer referências dentro do conjunto. */
  id?: string;
  /** Referências citadas pelo documento (texto bruto, DOI ou identificador OpenAlex). */
  referencias?: string[];
  /** Países e instituições das afiliações (sem repetição). */
  paises?: string[];
  instituicoes?: string[];
  /** Tipo do documento (artigo, revisão, trabalho em evento…), em português. */
  tipo?: string;
}

export type FormatoBib = "scopus-csv" | "wos-tab" | "ris" | "corpus";

export function detectarFormato(texto: string): FormatoBib {
  const t = texto.replace(/^﻿/, "");
  const prim = t.split(/\r?\n/, 1)[0] ?? "";
  if (/^TY {2}- /m.test(t.slice(0, 2000))) return "ris";
  if (/^(PT|FN)\t/.test(prim) || /^FN /.test(prim) || (prim.includes("\t") && /\bAU\b/.test(prim) && /\bTI\b/.test(prim))) return "wos-tab";
  if (prim.includes(",") && /(Authors|Author Keywords|Source title|"Title")/i.test(prim)) return "scopus-csv";
  return "corpus";
}

/** Analisador de CSV (aspas, vírgulas e quebras de linha dentro de campos). */
export function lerCsv(texto: string, sep = ","): string[][] {
  const linhas: string[][] = [];
  let campo = "", linha: string[] = [], aspas = false;
  const t = texto.replace(/^﻿/, "");
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (aspas) {
      if (c === '"') { if (t[i + 1] === '"') { campo += '"'; i++; } else aspas = false; }
      else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === sep) { linha.push(campo); campo = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      linha.push(campo); campo = "";
      if (linha.some((x) => x !== "")) linhas.push(linha);
      linha = [];
    } else campo += c;
  }
  if (campo !== "" || linha.length) { linha.push(campo); if (linha.some((x) => x !== "")) linhas.push(linha); }
  return linhas;
}

const dividir = (s: string | undefined) => (s ?? "").split(/;\s*/).map((x) => x.trim()).filter(Boolean);
/** Autores: separados por ";" (com o identificador entre parênteses, se houver) ou, na coluna abreviada do Scopus, por vírgula depois da inicial ("Silva A., Souza B."). */
const dividirAutores = (s: string | undefined) => {
  const t = (s ?? "").trim();
  const partes = t.includes(";") ? t.split(/;\s*/) : t.split(/(?<=\.),\s+/);
  return partes.map((x) => x.replace(/\s*\(\d{6,}\)\s*$/, "").trim()).filter(Boolean);
};
const TIPOS: Record<string, string> = {
  article: "Artigo", "journal-article": "Artigo", jour: "Artigo", review: "Revisão", "conference paper": "Trabalho em evento", "proceedings paper": "Trabalho em evento", "proceedings-article": "Trabalho em evento", conf: "Trabalho em evento", cpaper: "Trabalho em evento",
  "conference review": "Revisão de evento", "book chapter": "Capítulo de livro", "book-chapter": "Capítulo de livro", chap: "Capítulo de livro", book: "Livro", editorial: "Editorial", "editorial material": "Editorial", letter: "Carta", note: "Nota", "short survey": "Breve revisão",
  erratum: "Errata", "data paper": "Artigo de dados", retracted: "Retratado", dissertation: "Tese ou dissertação", thesis: "Tese ou dissertação", thes: "Tese ou dissertação", preprint: "Preprint", dataset: "Dados", report: "Relatório", rprt: "Relatório", "early access": "Acesso antecipado",
};
/** Tipo de documento em português a partir do rótulo da base (Scopus "Conference Paper", WoS "Article; Proceedings Paper", RIS "JOUR", OpenAlex "article"…). */
export function normalizarTipo(s: string | undefined): string | undefined {
  const t = (s ?? "").split(/;/)[0].trim();
  if (!t) return undefined;
  return TIPOS[t.toLowerCase()] ?? (t.length > 1 ? t.charAt(0).toUpperCase() + t.slice(1) : t);
}
const numero = (s: string | undefined) => { const n = parseInt((s ?? "").replace(/\D/g, ""), 10); return Number.isFinite(n) ? n : undefined; };

function lerTabela(linhas: string[][], campos: Record<string, string[]>): Registro[] {
  const cab = linhas[0].map((c) => c.trim().replace(/^﻿/, ""));
  const col = (nomes: string[]) => cab.findIndex((c) => nomes.some((n) => c.toLowerCase() === n.toLowerCase()));
  const ix = Object.fromEntries(Object.entries(campos).map(([k, v]) => [k, col(v)]));
  const g = (l: string[], k: string) => (ix[k] >= 0 ? l[ix[k]] : undefined);
  return linhas.slice(1).map((l) => { const af = ix.afil >= 0 ? lerAfiliacoes(g(l, "afil")) : undefined; return {
    paises: af?.paises, instituicoes: af?.instituicoes,
    titulo: g(l, "titulo") ?? "",
    resumo: g(l, "resumo") ?? "",
    autores: dividirAutores(g(l, "autores")),
    palavrasAutor: dividir(g(l, "kwAutor")),
    palavrasIndice: dividir(g(l, "kwIndice")),
    fonte: (g(l, "fonte") ?? "").trim(),
    ano: numero(g(l, "ano")),
    citacoes: numero(g(l, "citacoes")),
    doi: (g(l, "doi") ?? "").trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, "") || undefined,
    tipo: normalizarTipo(g(l, "tipo")),
    referencias: g(l, "refs") ? g(l, "refs")!.split(/;\s+/).map((x) => x.trim()).filter(Boolean) : undefined,
  }; });
}

export function lerScopusCsv(texto: string): Registro[] {
  const linhas = lerCsv(texto);
  const temNomesCompletos = linhas[0]?.some((c) => /^author full names$/i.test(c.trim().replace(/^﻿/, "")));
  return lerTabela(linhas, { titulo: ["Title"], resumo: ["Abstract"], autores: temNomesCompletos ? ["Author full names"] : ["Authors"], kwAutor: ["Author Keywords"], kwIndice: ["Index Keywords"], afil: ["Affiliations"], fonte: ["Source title"], ano: ["Year"], citacoes: ["Cited by"], doi: ["DOI"], refs: ["References"], tipo: ["Document Type"] });
}

export function lerWosTab(texto: string): Registro[] {
  const linhas = texto.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.length).map((l) => l.split("\t"));
  const i = linhas.findIndex((l) => l.includes("TI") && l.includes("AU"));
  if (i < 0) throw new Error("Cabeçalho do arquivo da Web of Science não encontrado (esperadas as colunas AU e TI).");
  return lerTabela(linhas.slice(i), { titulo: ["TI"], resumo: ["AB"], autores: ["AU", "AF"], kwAutor: ["DE"], kwIndice: ["ID"], fonte: ["SO"], ano: ["PY"], citacoes: ["TC", "Z9"], doi: ["DI"], refs: ["CR"], tipo: ["DT"] });
}

/** WoS "texto simples": linhas com tag de 2 letras; continuação começa com 3 espaços; ER fecha o registro. */
export function lerWosTags(texto: string): Registro[] {
  const regs: Registro[] = [];
  let campos: Record<string, string[]> = {};
  let tag = "";
  const fecha = () => {
    if (!Object.keys(campos).length) return;
    const j = (t: string) => (campos[t] ?? []).join(" ");
    const lista = (t: string) => (campos[t] ?? []).join("; ").split(/;\s*/).map((x) => x.trim()).filter(Boolean);
    regs.push({ titulo: j("TI"), resumo: j("AB"), autores: campos["AU"] ?? [], palavrasAutor: lista("DE"), palavrasIndice: lista("ID"), fonte: j("SO"), ano: numero(j("PY")), citacoes: numero(j("TC") || j("Z9")), tipo: normalizarTipo(j("DT")), referencias: campos["CR"]?.length ? campos["CR"].map((x) => x.trim()).filter(Boolean) : undefined });
    campos = {};
  };
  for (const lin of texto.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    if (/^ER\s*$/.test(lin)) { fecha(); tag = ""; continue; }
    const m = /^([A-Z][A-Z0-9]) (.*)$/.exec(lin);
    if (m) { tag = m[1]; (campos[tag] ??= []).push(m[2].trim()); }
    else if (/^ {3}/.test(lin) && tag) {
      const arr = (campos[tag] ??= []);
      if (tag === "AU" || tag === "AF" || tag === "DE" || tag === "ID" || tag === "CR") arr.push(lin.trim()); else arr[arr.length - 1] = ((arr[arr.length - 1] ?? "") + " " + lin.trim()).trim();
    }
  }
  fecha();
  return regs;
}

export function lerRis(texto: string): Registro[] {
  const regs: Registro[] = [];
  let r: Registro | null = null;
  for (const lin of texto.replace(/^﻿/, "").split(/\r?\n/)) {
    const m = /^([A-Z][A-Z0-9]) {2}- ?(.*)$/.exec(lin);
    if (!m) continue;
    const [, tag, v] = m;
    if (tag === "TY") r = { titulo: "", resumo: "", autores: [], palavrasAutor: [], palavrasIndice: [], fonte: "", tipo: normalizarTipo(v) };
    else if (!r) continue;
    else if (tag === "ER") { regs.push(r); r = null; }
    else if (tag === "TI" || tag === "T1") r.titulo ||= v;
    else if (tag === "AB" || tag === "N2") r.resumo ||= v;
    else if (tag === "AU" || tag === "A1") r.autores.push(v.trim());
    else if (tag === "KW") r.palavrasAutor.push(...dividir(v));
    else if (tag === "JO" || tag === "T2" || tag === "JF") r.fonte ||= v.trim();
    else if (tag === "PY" || tag === "Y1") r.ano ??= numero(v.slice(0, 4));
  }
  return regs;
}

export function lerRegistros(texto: string, formato: FormatoBib): Registro[] {
  if (formato === "scopus-csv") return lerScopusCsv(texto);
  if (formato === "wos-tab") return /^(FN|VR) /m.test(texto.slice(0, 300)) && !texto.split(/\r?\n/, 3).some((l) => l.includes("\t")) ? lerWosTags(texto) : lerWosTab(texto);
  if (formato === "ris") return lerRis(texto);
  return [];
}

export type Analise = "palavras-chave" | "palavras-chave-autor" | "coautoria" | "paises" | "instituicoes" | "termos" | "acoplamento" | "cocitacao" | AnaliseRelacao;

export interface OpcoesBib { analise: Analise; /** contagem fracionada: cada documento vale 1, dividido entre seus itens (coautoria, países, instituições, palavras-chave) */ fracionada?: boolean; /** mantém só o maior conjunto conectado (padrão: manter todos) */ soMaior?: boolean; /** poda de ligações: Pathfinder ou árvore geradora */ poda?: Poda; /** seleção por ano: em vez dos mais frequentes no total, os N mais frequentes de cada ano (0 = desligado) */ topPorAno?: number; /** medida de similaridade das ligações (coocorrência) */ similaridade?: Similaridade; minOcorrencias: number; maxItens: number; maxAutoresPorDoc?: number; termos?: Partial<OpcoesTermos>; /** Apelidos e exclusões (palavras-chave, autores e termos). */ vocabulario?: Vocabulario; /** Recorte por período: só documentos com ano entre `anoDe` e `anoAte` (inclusive); ausente = sem limite. */ anoDe?: number; anoAte?: number; /** Rótulos já resolvidos para referências (chave → texto), p. ex. buscados no OpenAlex. */ rotulosRef?: Record<string, string> }

const normPalavra = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

/**
 * Seleção por fatia de tempo (como o "Top N per slice" do CiteSpace): os N itens mais frequentes de cada ano,
 * reunidos. Evita que os itens antigos e muito citados ocupem todas as vagas. Se a união passar de `maxItens`,
 * ficam os mais frequentes no total.
 */
export function selecionarPorAno(listas: string[][], regs: Registro[], elegiveis: Set<string>, n: number, total: Map<string, number>, maxItens: number): string[] {
  const porAno = new Map<number, Map<string, number>>();
  listas.forEach((l, k) => {
    const ano = regs[k].ano;
    if (ano === undefined) return;
    const m = porAno.get(ano) ?? porAno.set(ano, new Map()).get(ano)!;
    for (const t of new Set(l)) if (elegiveis.has(t)) m.set(t, (m.get(t) ?? 0) + 1);
  });
  const uniao = new Set<string>();
  for (const m of porAno.values()) [...m.entries()].sort((a, b) => b[1] - a[1] || (total.get(b[0]) ?? 0) - (total.get(a[0]) ?? 0)).slice(0, n).forEach(([t]) => uniao.add(t));
  return [...uniao].sort((a, b) => (total.get(b) ?? 0) - (total.get(a) ?? 0)).slice(0, maxItens);
}

/** Mapa de coocorrência a partir de listas de itens por registro (contagem binária por registro). */
export function mapaDeCoocorrencia(listas: string[][], regs: Registro[], rotulos: Map<string, string>, minOcorr: number, maxItens: number, soMaior = false, poda?: Poda, sim?: Similaridade, topAno = 0): Mapa {
  const oc = new Map<string, number>();
  const soma = new Map<string, { ano: number; nAno: number; cit: number; nCit: number }>();
  listas.forEach((l, k) => {
    for (const t of new Set(l)) {
      oc.set(t, (oc.get(t) ?? 0) + 1);
      const s = soma.get(t) ?? { ano: 0, nAno: 0, cit: 0, nCit: 0 };
      if (regs[k].ano !== undefined) { s.ano += regs[k].ano!; s.nAno++; }
      if (regs[k].citacoes !== undefined) { s.cit += regs[k].citacoes!; s.nCit++; }
      soma.set(t, s);
    }
  });
  const elegiveis = [...oc.entries()].filter(([, c]) => c >= minOcorr).sort((a, b) => b[1] - a[1]);
  const escolhidos = (topAno > 0 ? selecionarPorAno(listas, regs, new Set(elegiveis.map(([t]) => t)), topAno, oc, maxItens) : elegiveis.slice(0, maxItens).map(([t]) => t));
  const idx = new Map(escolhidos.map((t, i) => [t, i]));
  const co = new Map<number, number>();
  const n = escolhidos.length;
  for (const l of listas) {
    const ids = [...new Set(l.map((t) => idx.get(t)).filter((i): i is number => i !== undefined))].sort((a, b) => a - b);
    for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) { const k = ids[a] * n + ids[b]; co.set(k, (co.get(k) ?? 0) + 1); }
  }
  const links: Link[] = [...co.entries()].map(([k, forca]) => ({ a: Math.floor(k / n), b: k % n, forca })).sort((x, y) => y.forca - x.forca);
  const temAno = regs.some((r) => r.ano !== undefined), temCit = regs.some((r) => r.citacoes !== undefined);
  const docsDe = new Map<string, number[]>();
  listas.forEach((l, k) => { for (const t of new Set(l)) (docsDe.get(t) ?? docsDe.set(t, []).get(t)!).push(k); });
  const itens: Item[] = escolhidos.map((t, i) => {
    const s = soma.get(t)!;
    const pont: Record<string, number> = {};
    if (temAno && s.nAno) pont["Ano médio de publicação"] = Math.round((s.ano / s.nAno) * 100) / 100;
    if (temCit && s.nCit) pont["Citações médias"] = Math.round((s.cit / s.nCit) * 100) / 100;
    return { id: String(i + 1), rotulo: rotulos.get(t) ?? t, pesos: { Documentos: oc.get(t)! }, pontuacoes: pont, docs: docsDe.get(t) ?? [] };
  });
  const mapa: Mapa = { itens, links, nomesPesos: ["Documentos"], nomesPontuacoes: [...new Set(itens.flatMap((i) => Object.keys(i.pontuacoes)))] };
  return finalizarConjuntos(mapa, soMaior, poda, sim);
}

export function mapaBibliografico(regs: Registro[], o: OpcoesBib): Mapa {
  const idx = indiceDoPeriodo(regs, o);
  if (!idx) return { ...mapaBibliograficoBase(regs, o), registros: regs, config: o };
  const sub = idx.map((k) => regs[k]);
  const m = mapaBibliograficoBase(sub, o);
  // os itens apontam para os documentos na lista completa, não na recortada
  for (const it of m.itens) if (it.docs) it.docs = it.docs.map((d) => idx[d]).sort((a, b) => a - b);
  return { ...m, registros: regs, config: o };
}

/** Índices dos documentos dentro do período configurado; null quando não há recorte (todos ficam). */
export function indiceDoPeriodo(regs: Registro[], o: Pick<OpcoesBib, "anoDe" | "anoAte">): number[] | null {
  const { anoDe, anoAte } = o;
  if (anoDe === undefined && anoAte === undefined) return null;
  const idx: number[] = [];
  regs.forEach((r, k) => { if (r.ano !== undefined && (anoDe === undefined || r.ano >= anoDe) && (anoAte === undefined || r.ano <= anoAte)) idx.push(k); });
  return idx;
}

/** Listas de itens por documento (e rótulos) das análises de coocorrência; null para as demais. */
export function listasDeCoocorrencia(regs: Registro[], o: OpcoesBib): { listas: string[][]; rot: Map<string, string> } | null {
  if (o.analise === "acoplamento" || o.analise === "cocitacao" || o.analise === "termos" || ehAnaliseRelacao(o.analise)) return null;
  const rot = new Map<string, string>();
  const porPalavra = (f: (r: Registro) => string[]) => regs.map((r) => f(r).flatMap((p) => { const a = aplicarVocabulario(o.vocabulario, p); if (a === null) return []; const k = normPalavra(a); if (!rot.has(k)) rot.set(k, k); return [k]; }));
  let listas: string[][];
  if (o.analise === "palavras-chave") listas = porPalavra((r) => [...r.palavrasAutor, ...r.palavrasIndice]);
  else if (o.analise === "palavras-chave-autor") listas = porPalavra((r) => r.palavrasAutor);
  else if (o.analise === "paises" || o.analise === "instituicoes") listas = regs.map((r) => { const l = (o.analise === "paises" ? r.paises : r.instituicoes) ?? []; l.forEach((a) => rot.set(a, a)); return l; });
  else listas = regs.map((r) => { const l = (r.autores.length > (o.maxAutoresPorDoc ?? 25) ? [] : r.autores).flatMap((a) => { const x = aplicarVocabulario(o.vocabulario, a); return x === null ? [] : [x]; }); l.forEach((a) => rot.set(a, a)); return l; });
  return { listas, rot };
}

/** Opções do passo de termos (título e resumo) a partir das opções gerais. */
export const opcoesDeTermos = (o: OpcoesBib): Partial<OpcoesTermos> => ({ ...o.termos, soMaior: o.soMaior, poda: o.poda, similaridade: o.similaridade, vocabulario: o.vocabulario, minOcorrencias: o.termos?.minOcorrencias ?? o.minOcorrencias, maxItens: o.termos?.maxItens ?? o.maxItens });

function mapaBibliograficoBase(regs: Registro[], o: OpcoesBib): Mapa {
  if (ehAnaliseRelacao(o.analise)) return mapaPorRelacao(regs, o, o.analise);
  if (o.analise === "acoplamento") return mapaAcoplamento(regs, o);
  if (o.analise === "cocitacao") return mapaCocitacao(regs, o);
  if (o.analise === "termos") return mapaDeTermos(regs.map((r) => `${r.titulo}. ${r.resumo}`), opcoesDeTermos(o), { anos: regs.map((r) => r.ano), citacoes: regs.map((r) => r.citacoes) });
  const { listas, rot } = listasDeCoocorrencia(regs, o)!;
  const m = mapaDeCoocorrencia(listas, regs, rot, o.minOcorrencias, o.maxItens, o.soMaior, o.poda, o.similaridade, o.topPorAno);
  return o.fracionada ? aplicarContagemFracionada(m, listas, rot) : m;
}

// ---------- Referências: acoplamento bibliográfico e cocitação ----------

const DOI_RE = /10\.\d{4,9}\/[^\s"<>;,]+/i;

/** Chave estável de uma referência: identificador OpenAlex, DOI ou texto normalizado. */
export function chaveReferencia(s: string): string {
  const t = s.trim();
  const oa = /openalex\.org\/(W\d+)/i.exec(t) ?? /^(W\d+)$/i.exec(t);
  if (oa) return oa[1].toUpperCase();
  const d = DOI_RE.exec(t)?.[0];
  if (d) return "doi:" + d.replace(/[.)\]]+$/, "").toLowerCase();
  return t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim().slice(0, 160);
}

/** Rótulo curto legível para uma referência em texto (Scopus: "Autor, Título, Revista (ano)"; WoS: "Autor, ano, REVISTA, V1, P1"). */
export function rotuloReferencia(s: string): string {
  const t = s.trim();
  if (/^W\d+$/i.test(t) || /openalex\.org\/W\d+/i.test(t)) return t.replace(/^.*\//, "").toUpperCase();
  const seg = t.split(/,\s*/).map((x) => x.trim()).filter(Boolean);
  if (seg.length < 2) return t.slice(0, 40);
  const ano = /\b(1[5-9]\d{2}|20\d{2})\b/.exec(t)?.[1];
  const primeiro = seg[0].replace(/\.$/, "");
  if (/^\d{4}$/.test(seg[1])) return [`${primeiro} ${seg[1]}`, seg[2]].filter(Boolean).join(", ").slice(0, 60);
  const titulo = seg.slice(1).filter((x) => !/^\(?\d{4}\)?$/.test(x) && !/^(pp?\.|\d+$)/i.test(x)).sort((a, b) => b.length - a.length)[0] ?? "";
  return `${primeiro}${ano ? ` (${ano})` : ""}${titulo ? ` ${titulo.slice(0, 28)}` : ""}`.slice(0, 60);
}

function sobrenome(autor: string | undefined): string {
  if (!autor) return "";
  if (autor.includes(",")) return autor.split(",")[0].trim();
  const p = autor.trim().split(/\s+/);
  return p[p.length - 1] ?? "";
}

export function rotuloDocumento(r: Registro): string {
  const base = sobrenome(r.autores[0]);
  const a = r.ano !== undefined ? ` (${r.ano})` : "";
  return base ? `${base}${a}` : (r.titulo.slice(0, 30) || "sem título") + a;
}

/** Acoplamento bibliográfico: documentos como itens; a força do link é o número de referências em comum. */
export function mapaAcoplamento(regs: Registro[], o: OpcoesBib): Mapa {
  const temCit = regs.some((r) => r.citacoes !== undefined);
  const minCit = temCit ? o.minOcorrencias : 0;
  const cand = regs.map((r, k) => ({ r, k })).filter(({ r }) => (r.referencias?.length ?? 0) > 0 && (r.citacoes ?? 0) >= minCit);
  cand.sort((a, b) => (b.r.citacoes ?? 0) - (a.r.citacoes ?? 0));
  const sel = cand.slice(0, o.maxItens);
  const conjuntos = sel.map(({ r }) => new Set((r.referencias ?? []).map(chaveReferencia)));
  const porRef = new Map<string, number[]>();
  conjuntos.forEach((s, i) => { for (const c of s) (porRef.get(c) ?? porRef.set(c, []).get(c)!).push(i); });
  const n = sel.length;
  const co = new Map<number, number>();
  for (const lista of porRef.values()) for (let a = 0; a < lista.length; a++) for (let b = a + 1; b < lista.length; b++) { const k = lista[a] * n + lista[b]; co.set(k, (co.get(k) ?? 0) + 1); }
  const links: Link[] = [...co.entries()].map(([k, forca]) => ({ a: Math.floor(k / n), b: k % n, forca })).sort((x, y) => y.forca - x.forca);
  const rotulos = sel.map(({ r }) => rotuloDocumento(r));
  const cont = new Map<string, number>();
  rotulos.forEach((t) => cont.set(t, (cont.get(t) ?? 0) + 1));
  const itens: Item[] = sel.map(({ r, k }, i) => {
    const pont: Record<string, number> = {};
    if (r.ano !== undefined) pont["Ano de publicação"] = r.ano;
    if (r.citacoes !== undefined) pont["Citações"] = r.citacoes;
    const rot = cont.get(rotulos[i])! > 1 && r.titulo ? `${rotulos[i]} ${r.titulo.slice(0, 24)}` : rotulos[i];
    return { id: String(i + 1), rotulo: rot, pesos: { Citações: r.citacoes ?? 0, Referências: conjuntos[i].size }, pontuacoes: pont, docs: [k] };
  });
  const mapa: Mapa = { itens, links, nomesPesos: ["Citações", "Referências"], nomesPontuacoes: [...new Set(itens.flatMap((i) => Object.keys(i.pontuacoes)))] };
  return finalizarConjuntos(mapa, o.soMaior, o.poda, o.similaridade);
}

/** Cocitação: referências citadas como itens; a força do link é o número de documentos que citam as duas. */
export function mapaCocitacao(regs: Registro[], o: OpcoesBib): Mapa {
  const conhecidos = new Map<string, string>();
  for (const r of regs) {
    const rot = rotuloDocumento(r);
    if (r.id) conhecidos.set(chaveReferencia(r.id), rot);
    if (r.doi) conhecidos.set("doi:" + r.doi.toLowerCase(), rot);
  }
  const rot = new Map<string, string>();
  const completo = new Map<string, string>();
  const listas = regs.map((r) => (r.referencias ?? []).map((ref) => {
    const k = chaveReferencia(ref);
    if (!rot.has(k)) { rot.set(k, conhecidos.get(k) ?? o.rotulosRef?.[k] ?? rotuloReferencia(ref)); completo.set(rot.get(k)!, ref.trim()); }
    return k;
  }));
  const m = mapaDeCoocorrencia(listas, regs, rot, o.minOcorrencias, o.maxItens, o.soMaior, o.poda, o.similaridade, o.topPorAno);
  return {
    ...m,
    nomesPesos: ["Citações"],
    nomesPontuacoes: m.nomesPontuacoes.includes("Ano médio de publicação") ? ["Ano médio dos documentos citantes"] : [],
    itens: m.itens.map((it): Item => {
      const pont: Record<string, number> = {};
      const ano = it.pontuacoes["Ano médio de publicação"];
      if (ano !== undefined) pont["Ano médio dos documentos citantes"] = ano;
      const texto = completo.get(it.rotulo);
      const doi = texto ? DOI_RE.exec(texto)?.[0].replace(/[.)\]]+$/, "") : undefined;
      return { ...it, pesos: { Citações: it.pesos["Documentos"] }, pontuacoes: pont, ...(texto && !/^W\d+$/i.test(texto) ? { descricao: texto } : {}), ...(doi ? { url: "https://doi.org/" + doi } : {}) };
    }),
  };
}
