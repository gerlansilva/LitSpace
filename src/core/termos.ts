import type { Item, Link, Mapa } from "./tipos";
import { finalizarConjuntos } from "./componentes";
import type { Poda, Similaridade } from "./poda";
import { aplicarVocabulario, type Vocabulario } from "./vocabulario";

export interface OpcoesTermos {
  idioma: "pt" | "en";
  minOcorrencias: number;
  /** fração (0–1) dos termos com maior relevância que são mantidos */
  fracao: number;
  contagem: "binaria" | "completa";
  maxPalavras: number;
  /** teto opcional de termos mantidos (após a fração por relevância) */
  maxItens?: number;
  /** apelidos e exclusões do usuário */
  vocabulario?: Vocabulario;
  /** mantém só o maior conjunto conectado (padrão: manter todos) */
  soMaior?: boolean;
  poda?: Poda;
  similaridade?: Similaridade;
  /** critério para escolher os termos: relevância (como o VOSviewer), frequência, ou os dois combinados (padrão) */
  criterio?: "relevancia" | "frequencia" | "misto";
}

export const TERMOS_PADRAO: OpcoesTermos = { idioma: "pt", minOcorrencias: 3, fracao: 0.6, contagem: "binaria", maxPalavras: 3 };

const EN = "a about above after again all also am an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers him his how i if in into is it its just may me might more most must my no nor not of off on once only or other our out over own same shall she should so some such than that the their them then there these they this those through to too under until up us very was we were what when where which while who whom why will with within without would you your use used using based show shows shown results result study studies paper new one two three can however thus therefore way problem provide provides provided take takes taken major particular high higher low recent towards available different various several many much well well-known known unlike general extensive direct focus focuses focusing point points case cases number numbers approach approaches type types kind kinds make makes made made find finds found since among across often given given given large small first second third main important moving argue argued average amount applied developed referred introduce introduced propose proposed compare compared instance appropriate perform performed turn turns cannot comments comment aim aims article articles paper discuss discussed present presented describe described examine examined investigate investigated analyze analyzed analysis shows demonstrate demonstrated".split(" ");
const PT = "a o as os um uma uns umas de do da dos das em no na nos nas por para com sem sob sobre entre até após ante e ou mas que se como quando onde qual quais quem cujo cuja seu sua seus suas meu minha nosso nossa este esta estes estas esse essa esses essas isso isto aquele aquela aquilo ao aos à às pelo pela pelos pelas há ser são foi era é mais menos muito muitos muita muitas também já não sim só então assim ainda mesmo mesma outros outras outro outra cada todo toda todos todas sua pode podem deve devem foram sendo ter tem têm tinha partir através pois porque porém contudo entretanto neste nesta nestes nestas deste desta destes destas dele dela deles delas num numa forma maneira problema diferentes diversos vários várias muitos fim caso casos número números tipo tipos parte partes principal principais importante importantes grande grandes pequeno pequena primeiro segundo terceiro novo nova novos novas dois duas três quatro cinco além aqui ali lá mediante sobretudo apenas bem melhor pior durante conforme segundo mediante quanto quantos tanto tantos tal tais qualquer quaisquer algum alguma alguns algumas nenhum nenhuma tudo nada algo alguém ninguém outrem próprio própria próprios próprias dessa desse dessas desses nessa nesse nessas nesses disso nisso neste desta aquele aquela aqueles aquelas sendo sido estar estão está estava foram será serão seja sejam fazer faz fazem feito feita feitos feitas buscar busca busca busca visa visam visando permite permitem possibilita ocorre ocorrem apresenta apresentam apresentado apresentada trata tratam aborda abordam traz trazem enfoque fato elemento momentos momento texto textos central aspectos aspecto contexto diante longo estabelecer favorecem envolvidos fins meio meios objetivo objetivos buscou propõem".split(" ");

// bases reais misturam português e inglês: as duas listas valem nos dois idiomas
const ES = "el la los las un una unos unas del al y o u e ni que en con por para sin sobre entre desde hasta como más menos muy se su sus lo le les mi mis tu tus nos este esta estos estas ese esa esos esas aquel aquella es son fue fueron ser está están han ha hay tiene tienen también pero sino cuando donde quien cual cuales cada todo todos toda todas otro otra otros otras mismo misma así entonces porque ya aún solo sólo través durante después antes dos tres uno puede pueden partir través cómo qué mediante acerca respecto mediante resumen artículo articulo abstract relime nine seven french mexican hence today ongoing twelve rather appear resulted drawn look insight periodic incorporated convention".split(" ");
const GERAIS = "produce call either gave former little exist successful majority percentage global random classify distinguish deals product reading determine determining derived show shows shown found find finds use used using make made makes given give gives take taken takes work works need needs want include includes including included provide provides provided present presents presented describe described describes discuss discussed discusses analyse analyze analyzed analysed obtain obtained obtains consider considered considers allow allows allowed lead leads led help helps helped many several various different similar certain particular specific general common main major new old first second third one two three four five six eight ten also however therefore thus whether within without among across toward towards around via per revista latinoamericana journal paper article study studies research results result approach analysis based case cases focus focused aims aim goal goals purpose context role roles level levels type types way ways form forms kind part parts number numbers set sets order time times year years form process processes order associated identify identified identifies suggest suggests possible involved designed related aspects aspect carried sample understand".split(" ");
const TODAS = new Set([...EN, ...PT, ...ES, ...GERAIS, ..."enquanto pretende crescente segunda article articles aim paper study with that this from for and the was how can are been has have not but its their these those were which there also into our out than then when where while who why will would about between through using used both such".split(" ")]);
export const PARADAS: Record<string, Set<string>> = { en: TODAS, pt: TODAS };

/** Chave de agrupamento singular/plural (aproximada). */
export function lema(t: string, idioma: "pt" | "en"): string {
  return t.split(" ").map((p) => {
    if (idioma === "en") {
      if (/ies$/.test(p) && p.length > 4) return p.slice(0, -3) + "y";
      if (/(analyses|theses|hypotheses)$/.test(p)) return p.replace(/ses$/, "sis");
      if (/(ss|us|is)$/.test(p)) return p;
      if (/(ches|shes|xes|sses)$/.test(p)) return p.slice(0, -2);
      if (/s$/.test(p) && p.length > 3) return p.slice(0, -1);
      return p;
    }
    if (/ões$/.test(p)) return p.slice(0, -3) + "ão";
    if (/ães$/.test(p)) return p.slice(0, -3) + "ão";
    if (/ais$/.test(p)) return p.slice(0, -2) + "al";
    if (/(ss|us|is)$/.test(p)) return p;
    if (/s$/.test(p) && p.length > 3) return p.slice(0, -1);
    return p;
  }).join(" ");
}

const semAcento = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "");

/** Remove rótulos de resumo estruturado e avisos de direitos autorais. */
export function limparDoc(d: string): string {
  return d
    .replace(/©.*$/s, " ")
    .replace(/\b(all rights reserved|todos os direitos reservados|elsevier|springer|taylor & francis|emerald|wiley)\b/gi, " ")
    .replace(/\b(purpose|design\/methodology\/approach|methodology|findings|originality(?:\/value)?|background|objectives?|objetivos?|conclusions?|conclusões|conclusão|resumo|abstract|resultados?|métodos?|introdução)\s*:/gi, ". ");
}

export function tokenizar(texto: string): string[] {
  return (texto.toLowerCase().match(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*/gu) ?? []).map((t) => t);
}

/** Candidatos a termo de um documento: n-gramas contínuos sem palavras vazias nem números puros. */
export function candidatos(doc: string, o: Pick<OpcoesTermos, "idioma" | "maxPalavras">): string[] {
  const paradas = PARADAS[o.idioma];
  // aproximação de "só substantivos": descarta palavras com terminação típica de verbo/advérbio
  const naoSubst = o.idioma === "en" ? /(?:ly|ed)$/ : /(?:ando|endo|indo|mente|aram|-se|ly|ed)$/;
  const valida = (t: string) => t.length > 2 && !/^\p{N}+$/u.test(t) && !paradas.has(t) && !paradas.has(semAcento(t)) && !naoSubst.test(t) && !(o.idioma === "pt" && t.length >= 7 && /(?:[aei]r|am)$/.test(t)) && !(o.idioma === "pt" && t.length >= 9 && /(?:ados|adas|idos|idas|ada|ido|ida)$/.test(t));
  const saida: string[] = [];
  // n-gramas não atravessam pontuação (frases, vírgulas, parênteses)
  for (const seg of limparDoc(doc).split(/[.;:!?()\[\]{}"“”‘’]|,|\s[-–—]\s/)) {
    const tokens = tokenizar(seg);
    for (let i = 0; i < tokens.length; i++) {
      if (!valida(tokens[i])) continue;
      for (let n = 1; n <= o.maxPalavras && i + n <= tokens.length; n++) {
        if (!valida(tokens[i + n - 1])) break;
        saida.push(tokens.slice(i, i + n).join(" "));
      }
    }
  }
  return saida;
}

export interface ResultadoTermos {
  termos: { termo: string; ocorrencias: number; relevancia: number; docs: number[] }[];
  links: Link[];
}

/** Passo comum: extrai os termos de cada documento (com vocabulário e lematização) e conta as ocorrências. */
export function contarTermos(docs: string[], opcoes: Partial<OpcoesTermos> = {}) {
  const o = { ...TERMOS_PADRAO, ...opcoes };
  const formas = new Map<string, Map<string, number>>();
  const porDoc = docs.map((d) =>
    candidatos(d, o).flatMap((t0) => {
      const t = aplicarVocabulario(o.vocabulario, t0);
      if (t === null) return [];
      const k = lema(t, o.idioma);
      const m = formas.get(k) ?? formas.set(k, new Map()).get(k)!;
      m.set(t, (m.get(t) ?? 0) + 1);
      return [k];
    }),
  );
  const ocorr = new Map<string, number>();
  for (const lista of porDoc) {
    const vistos = new Set<string>();
    for (const t of lista) {
      if (o.contagem === "binaria") {
        if (vistos.has(t)) continue;
        vistos.add(t);
      }
      ocorr.set(t, (ocorr.get(t) ?? 0) + 1);
    }
  }
  return { formas, porDoc, ocorr };
}

/** Termos com pelo menos `min` ocorrências, sem os n-gramas contidos em outro com a mesma contagem (fica o mais específico). */
export function candidatosDeTermos(ocorr: Map<string, number>, min: number): [string, number][] {
  const base = [...ocorr.entries()].filter(([, c]) => c >= min);
  const conjunto = new Map(base);
  for (const [t, c] of base) {
    const p = t.split(" ");
    if (p.length < 2) continue;
    for (const sub of [p.slice(1).join(" "), p.slice(0, -1).join(" ")]) if (conjunto.get(sub) === c) conjunto.delete(sub);
  }
  return [...conjunto.entries()];
}

/** Extração de termos + relevância (divergência de Kullback-Leibler, Van Eck e Waltman, 2011) + coocorrência. */
export function extrairTermos(docs: string[], opcoes: Partial<OpcoesTermos> = {}): ResultadoTermos {
  const o = { ...TERMOS_PADRAO, ...opcoes };
  const { formas, porDoc, ocorr } = contarTermos(docs, o);
  const rotuloDe = (k: string) => [...(formas.get(k) ?? new Map([[k, 1]])).entries()].sort((a, b) => b[1] - a[1])[0][0];
  const candidatosOk = candidatosDeTermos(ocorr, o.minOcorrencias);
  const termos = candidatosOk.map(([t]) => t);
  const idx = new Map(termos.map((t, i) => [t, i]));
  const n = termos.length;
  // coocorrência por documento (binária)
  const co = new Map<number, number>();
  const docsComTermos = porDoc.map((l) => [...new Set(l.map((t) => idx.get(t)).filter((i): i is number => i !== undefined))].sort((a, b) => a - b));
  for (const ids of docsComTermos)
    for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) {
      const k = ids[a] * n + ids[b];
      co.set(k, (co.get(k) ?? 0) + 1);
    }
  // relevância
  const linhaTot = new Float64Array(n);
  const colTot = new Float64Array(n);
  let total = 0;
  for (const [k, c] of co) {
    const a = Math.floor(k / n), b = k % n;
    linhaTot[a] += c; linhaTot[b] += c;
    total += 2 * c;
  }
  const rel = new Float64Array(n);
  const ps = new Map<number, [number, number][]>();
  for (const [k, c] of co) {
    const a = Math.floor(k / n), b = k % n;
    (ps.get(a) ?? ps.set(a, []).get(a)!).push([b, c]);
    (ps.get(b) ?? ps.set(b, []).get(b)!).push([a, c]);
  }
  for (let i = 0; i < n; i++) colTot[i] = linhaTot[i];
  for (let i = 0; i < n; i++) {
    if (!linhaTot[i]) continue;
    let r = 0;
    for (const [j, c] of ps.get(i) ?? []) {
      const p = c / linhaTot[i];
      const q = colTot[j] / total;
      r += p * Math.log(p / q);
    }
    rel[i] = r;
  }
  const pontuacao = (i: number) => (o.criterio === "frequencia" ? ocorr.get(termos[i])! + rel[i] * 1e-6 : o.criterio === "relevancia" ? rel[i] : rel[i] * Math.log(1 + ocorr.get(termos[i])!));
  const ordem = termos.map((_, i) => i).sort((a, b) => pontuacao(b) - pontuacao(a));
  const docsDe = (i: number) => porDoc.map((_, d) => d).filter((d) => docsComTermos[d].includes(i));
  const nManter = Math.min(Math.max(1, Math.round(n * o.fracao)), o.maxItens && o.maxItens > 0 ? o.maxItens : Infinity);
  const manter = new Set(ordem.slice(0, nManter));
  const novo = new Map<number, number>();
  const final: ResultadoTermos["termos"] = [];
  termos.forEach((t, i) => {
    if (manter.has(i)) {
      novo.set(i, final.length);
      final.push({ termo: rotuloDe(t), ocorrencias: ocorr.get(t)!, relevancia: rel[i], docs: docsDe(i) });
    }
  });
  const links: Link[] = [];
  for (const [k, c] of co) {
    const a = novo.get(Math.floor(k / n)), b = novo.get(k % n);
    if (a !== undefined && b !== undefined) links.push({ a, b, forca: c });
  }
  links.sort((x, y) => y.forca - x.forca);
  return { termos: final, links };
}

/** Lê um arquivo de texto: um documento por linha (como o "corpus" do VOSviewer); ou CSV/TSV com colunas title/abstract. */
export function lerDocumentos(texto: string): string[] {
  const limpo = texto.replace(/^﻿/, "");
  const linhas = limpo.split(/\r?\n/).filter((l) => l.trim());
  const sep = linhas[0]?.includes("\t") ? "\t" : null;
  if (sep) {
    const cab = linhas[0].toLowerCase().split(sep);
    const cols = cab.map((c, i) => ({ c, i })).filter(({ c }) => /^(title|titulo|título|abstract|resumo|keywords|palavras)/.test(c.replace(/"/g, "")));
    if (cols.length) return linhas.slice(1).map((l) => { const p = l.split(sep); return cols.map(({ i }) => p[i] ?? "").join(". "); });
  }
  return linhas;
}

export interface MetaDocs { anos?: (number | undefined)[]; citacoes?: (number | undefined)[] }

export function mapaDeTermos(docs: string[], opcoes: Partial<OpcoesTermos> = {}, meta: MetaDocs = {}): Mapa {
  const r = extrairTermos(docs, opcoes);
  const nomePeso = (opcoes.contagem ?? TERMOS_PADRAO.contagem) === "binaria" ? "Documentos" : "Ocorrências";
  const media = (v: (number | undefined)[] | undefined, ds: number[]) => {
    const x = ds.map((d) => v?.[d]).filter((n): n is number => n !== undefined);
    return x.length ? Math.round((x.reduce((a, b) => a + b, 0) / x.length) * 100) / 100 : undefined;
  };
  const itens: Item[] = r.termos.map((t, i) => {
    const pont: Record<string, number> = { Relevância: t.relevancia };
    const ano = media(meta.anos, t.docs), cit = media(meta.citacoes, t.docs);
    if (ano !== undefined) pont["Ano médio de publicação"] = ano;
    if (cit !== undefined) pont["Citações médias"] = cit;
    return { id: String(i + 1), rotulo: t.termo, pesos: { [nomePeso]: t.ocorrencias }, pontuacoes: pont, docs: t.docs };
  });
  const mapa = { itens, links: r.links, nomesPesos: [nomePeso], nomesPontuacoes: [...new Set(itens.flatMap((i) => Object.keys(i.pontuacoes)))] };
  return finalizarConjuntos(mapa, opcoes.soMaior, opcoes.poda, opcoes.similaridade);
}
