import type { Item, Link, Mapa } from "./tipos";
import { finalizarConjuntos } from "./componentes";
import { chaveReferencia, mapaDeCoocorrencia, rotuloDocumento, type OpcoesBib, type Registro } from "./bibliografia";
import { aplicarVocabulario } from "./vocabulario";

/**
 * Relações e unidades de análise no estilo do VOSviewer: a relação diz como dois itens se ligam
 * (coautoria, coocorrência, citação, acoplamento, cocitação) e a unidade diz o que é o item.
 */
export type Unidade = "documentos" | "fontes" | "autores" | "instituicoes" | "paises";

export type AnaliseRelacao =
  | "citacao-documentos" | "citacao-fontes" | "citacao-autores" | "citacao-instituicoes" | "citacao-paises"
  | "acoplamento-fontes" | "acoplamento-autores" | "acoplamento-instituicoes" | "acoplamento-paises"
  | "cocitacao-fontes" | "cocitacao-autores";

export const ehAnaliseRelacao = (a: string): a is AnaliseRelacao => /^(citacao|acoplamento|cocitacao)-/.test(a);

const unidadeDe = (a: AnaliseRelacao): Unidade => a.split("-")[1] as Unidade;

/** Unidades do registro: o que cada documento "empresta" ao item. */
function unidadesDoDocumento(r: Registro, u: Unidade, o: OpcoesBib): string[] {
  if (u === "fontes") return r.fonte ? [r.fonte] : [];
  if (u === "instituicoes") return r.instituicoes ?? [];
  if (u === "paises") return r.paises ?? [];
  if (u === "autores") {
    if (r.autores.length > (o.maxAutoresPorDoc ?? 25)) return [];
    return r.autores.flatMap((a) => { const x = aplicarVocabulario(o.vocabulario, a); return x === null ? [] : [x]; });
  }
  return [];
}

const normaliza = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

// ---------- Referências em texto: primeiro autor e fonte ----------

const AUTOR_RE = /^[\p{Lu}][\p{L}'’\-]+(?: [\p{L}'’\-]+)* (?:\p{Lu}\.?){1,3}$/u;

/** Primeiro autor ("Duval R") e fonte (periódico) de uma referência em texto (Scopus ou Web of Science). */
export function analisarReferencia(ref: string): { autor?: string; fonte?: string; titulo?: string } {
  const seg = ref.split(/,\s*/).map((x) => x.trim()).filter(Boolean);
  if (seg.length < 2 || /^W\d+$/i.test(ref.trim())) return {};
  const a0 = seg[0].replace(/\.$/, "");
  const autor = AUTOR_RE.test(seg[0]) || AUTOR_RE.test(a0) ? a0.replace(/\./g, "") : undefined;
  if (/^\d{4}$/.test(seg[1])) return { autor, fonte: seg[2] && !/^[VP]\d/i.test(seg[2]) ? seg[2] : undefined };
  let i = 0;
  while (i < seg.length && (AUTOR_RE.test(seg[i]) || AUTOR_RE.test(seg[i].replace(/\.$/, "")))) i++;
  const resto = seg.slice(i).filter((x) => !/^\(?\d{4}\)?$/.test(x) && !/^\d+(\s*\(\d+\))?$/.test(x) && !/^(pp?\.|vol|no\.|art\.)/i.test(x));
  const titulo = resto[0];
  return { autor, titulo, fonte: resto.length >= 2 ? resto[resto.length - 1] : undefined };
}

// ---------- Citação direta (dentro do conjunto) ----------

/** Pares [citante, citado] entre documentos do próprio conjunto, reconhecidos por id, DOI ou título. */
export function citacoesDiretas(regs: Registro[]): [number, number][] {
  const porChave = new Map<string, number>();
  const porTitulo = new Map<string, number>();
  regs.forEach((r, k) => {
    if (r.id) porChave.set(chaveReferencia(r.id), k);
    if (r.doi) porChave.set("doi:" + r.doi.toLowerCase(), k);
    const t = normaliza(r.titulo);
    if (t.length >= 20) porTitulo.set(t.slice(0, 40), k);
  });
  const pares: [number, number][] = [];
  regs.forEach((r, k) => {
    const vistos = new Set<number>();
    for (const ref of r.referencias ?? []) {
      let alvo = porChave.get(chaveReferencia(ref));
      if (alvo === undefined) for (const s of ref.split(/,\s*/)) { const n = normaliza(s); if (n.length >= 20 && porTitulo.has(n.slice(0, 40))) { alvo = porTitulo.get(n.slice(0, 40)); break; } }
      if (alvo !== undefined && alvo !== k && !vistos.has(alvo)) { vistos.add(alvo); pares.push([k, alvo]); }
    }
  });
  return pares;
}

function montar(itens: { rot: string; docs: number[]; extra?: Record<string, number> }[], links: Link[], regs: Registro[], pesosExtra: string[], o: OpcoesBib): Mapa {
  const lista: Item[] = itens.map((x, i) => {
    const pont: Record<string, number> = {};
    const anos = x.docs.map((k) => regs[k].ano).filter((a): a is number => a !== undefined);
    if (anos.length) pont["Ano médio de publicação"] = Math.round((anos.reduce((s, a) => s + a, 0) / anos.length) * 100) / 100;
    const cits = x.docs.map((k) => regs[k].citacoes).filter((c): c is number => c !== undefined);
    if (cits.length) pont["Citações médias"] = Math.round((cits.reduce((s, c) => s + c, 0) / cits.length) * 100) / 100;
    const cit = cits.reduce((s, c) => s + c, 0);
    return { id: String(i + 1), rotulo: x.rot, pesos: { Documentos: x.docs.length, ...(cits.length ? { Citações: cit } : {}), ...(x.extra ?? {}) }, pontuacoes: pont, docs: x.docs };
  });
  const mapa: Mapa = { itens: lista, links: links.sort((a, b) => b.forca - a.forca), nomesPesos: ["Documentos", ...(lista.some((i) => "Citações" in i.pesos) ? ["Citações"] : []), ...pesosExtra], nomesPontuacoes: [...new Set(lista.flatMap((i) => Object.keys(i.pontuacoes)))] };
  return finalizarConjuntos(mapa, o.soMaior, o.poda, o.similaridade);
}

/** Citação direta: documentos (ou fontes, autores, instituições, países) ligados quando um cita o outro. */
export function mapaCitacao(regs: Registro[], o: OpcoesBib, u: Unidade): Mapa {
  const pares = citacoesDiretas(regs);
  if (u === "documentos") {
    const grau = new Map<number, number>();
    for (const [a, b] of pares) { grau.set(a, (grau.get(a) ?? 0) + 1); grau.set(b, (grau.get(b) ?? 0) + 1); }
    const citadoPor = new Map<number, number>();
    for (const [, b] of pares) citadoPor.set(b, (citadoPor.get(b) ?? 0) + 1);
    const sel = [...grau.entries()].filter(([, g]) => g >= Math.max(1, o.minOcorrencias)).sort((a, b) => b[1] - a[1]).slice(0, o.maxItens).map(([k]) => k);
    const idx = new Map(sel.map((k, i) => [k, i]));
    const forca = new Map<number, number>();
    for (const [a, b] of pares) {
      const ia = idx.get(a), ib = idx.get(b);
      if (ia === undefined || ib === undefined) continue;
      const k = Math.min(ia, ib) * sel.length + Math.max(ia, ib);
      forca.set(k, (forca.get(k) ?? 0) + 1);
    }
    const links: Link[] = [...forca.entries()].map(([k, f]) => ({ a: Math.floor(k / sel.length), b: k % sel.length, forca: f }));
    const rots = sel.map((k) => rotuloDocumento(regs[k]));
    const cont = new Map<string, number>(); rots.forEach((t) => cont.set(t, (cont.get(t) ?? 0) + 1));
    return montar(sel.map((k, i) => ({ rot: cont.get(rots[i])! > 1 && regs[k].titulo ? `${rots[i]} ${regs[k].titulo.slice(0, 24)}` : rots[i], docs: [k], extra: { "Citações no corpus": citadoPor.get(k) ?? 0 } })), links, regs, ["Citações no corpus"], o);
  }
  const un = regs.map((r) => [...new Set(unidadesDoDocumento(r, u, o))]);
  const docsDe = new Map<string, number[]>();
  un.forEach((l, k) => l.forEach((x) => (docsDe.get(x) ?? docsDe.set(x, []).get(x)!).push(k)));
  const sel = [...docsDe.entries()].filter(([, d]) => d.length >= o.minOcorrencias).sort((a, b) => b[1].length - a[1].length).slice(0, o.maxItens);
  const idx = new Map(sel.map(([x], i) => [x, i]));
  const forca = new Map<number, number>();
  const n = sel.length;
  for (const [a, b] of pares) {
    const vistos = new Set<number>();
    for (const x of un[a]) for (const y of un[b]) {
      const ia = idx.get(x), ib = idx.get(y);
      if (ia === undefined || ib === undefined || ia === ib) continue;
      const k = Math.min(ia, ib) * n + Math.max(ia, ib);
      if (vistos.has(k)) continue;
      vistos.add(k); forca.set(k, (forca.get(k) ?? 0) + 1);
    }
  }
  const links: Link[] = [...forca.entries()].map(([k, f]) => ({ a: Math.floor(k / n), b: k % n, forca: f }));
  return montar(sel.map(([x, d]) => ({ rot: x, docs: d })), links, regs, [], o);
}

/** Acoplamento bibliográfico de fontes, autores, instituições ou países: referências em comum entre as unidades. */
export function mapaAcoplamentoUnidade(regs: Registro[], o: OpcoesBib, u: Unidade): Mapa {
  const refs = regs.map((r) => new Set((r.referencias ?? []).map(chaveReferencia)));
  const docsDe = new Map<string, number[]>();
  regs.forEach((r, k) => { if (refs[k].size) for (const x of new Set(unidadesDoDocumento(r, u, o))) (docsDe.get(x) ?? docsDe.set(x, []).get(x)!).push(k); });
  const sel = [...docsDe.entries()].filter(([, d]) => d.length >= o.minOcorrencias).sort((a, b) => b[1].length - a[1].length).slice(0, o.maxItens);
  const conj = sel.map(([, d]) => { const s = new Set<string>(); d.forEach((k) => refs[k].forEach((x) => s.add(x))); return s; });
  const porRef = new Map<string, number[]>();
  conj.forEach((s, i) => s.forEach((c) => (porRef.get(c) ?? porRef.set(c, []).get(c)!).push(i)));
  const n = sel.length, co = new Map<number, number>();
  for (const l of porRef.values()) for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) { const k = l[a] * n + l[b]; co.set(k, (co.get(k) ?? 0) + 1); }
  const links: Link[] = [...co.entries()].map(([k, f]) => ({ a: Math.floor(k / n), b: k % n, forca: f }));
  return montar(sel.map(([x, d], i) => ({ rot: x, docs: d, extra: { Referências: conj[i].size } })), links, regs, ["Referências"], o);
}

/** Cocitação de fontes citadas ou de autores citados (primeiro autor), lidos do texto das referências. */
export function mapaCocitacaoUnidade(regs: Registro[], o: OpcoesBib, u: "fontes" | "autores"): Mapa {
  const rot = new Map<string, string>();
  const listas = regs.map((r) => {
    const s = new Set<string>();
    for (const ref of r.referencias ?? []) {
      const p = analisarReferencia(ref);
      const v = u === "autores" ? p.autor : p.fonte;
      if (!v) continue;
      const k = normaliza(v);
      if (!k) continue;
      if (!rot.has(k)) rot.set(k, v);
      s.add(k);
    }
    return [...s];
  });
  const m = mapaDeCoocorrencia(listas, regs, rot, o.minOcorrencias, o.maxItens, o.soMaior, o.poda, o.similaridade, 0);
  return { ...m, nomesPesos: ["Citações"], itens: m.itens.map((it): Item => ({ ...it, pesos: { Citações: it.pesos["Documentos"] } })) };
}

/** Despacha as análises por relação e unidade. */
export function mapaPorRelacao(regs: Registro[], o: OpcoesBib, analise: AnaliseRelacao): Mapa {
  const u = unidadeDe(analise);
  if (analise.startsWith("citacao-")) return mapaCitacao(regs, o, u);
  if (analise.startsWith("acoplamento-")) return mapaAcoplamentoUnidade(regs, o, u);
  return mapaCocitacaoUnidade(regs, o, u as "fontes" | "autores");
}

/** Recalcula pesos e ligações com contagem fracionada (cada documento vale 1, dividido entre os itens que ele traz). */
export function aplicarContagemFracionada(m: Mapa, listas: string[][], rot: Map<string, string>): Mapa {
  const porRot = new Map<string, string>();
  for (const [k, v] of rot) porRot.set(v, k);
  const idx = new Map(m.itens.map((it, i) => [porRot.get(it.rotulo) ?? it.rotulo, i]));
  const n = m.itens.length;
  const peso = new Float64Array(n);
  const co = new Map<number, number>();
  for (const l of listas) {
    const ids = [...new Set(l.map((t) => idx.get(t)).filter((i): i is number => i !== undefined))].sort((a, b) => a - b);
    if (!ids.length) continue;
    for (const i of ids) peso[i] += 1 / ids.length;
    if (ids.length < 2) continue;
    const w = 1 / (ids.length - 1);
    for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) { const k = ids[a] * n + ids[b]; co.set(k, (co.get(k) ?? 0) + w); }
  }
  const r3 = (v: number) => Math.round(v * 1000) / 1000;
  const links: Link[] = [...co.entries()].map(([k, forca]) => ({ a: Math.floor(k / n), b: k % n, forca: r3(forca) })).sort((x, y) => y.forca - x.forca);
  return { ...m, links, itens: m.itens.map((it, i): Item => ({ ...it, pesos: { ...it.pesos, Documentos: r3(peso[i]) } })) };
}
