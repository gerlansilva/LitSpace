import type { Registro } from "./bibliografia";

export type Dimensao = "paises" | "instituicoes" | "autores" | "periodicos" | "palavras" | "tipos";

export interface LinhaMetrica {
  nome: string;
  documentos: number;
  citacoes: number;
  media: number;
  h: number;
  g: number;
  /** Primeiro e último ano de publicação. */
  de?: number;
  ate?: number;
}

/** Índice h: maior h tal que h documentos têm pelo menos h citações. */
export function indiceH(cit: number[]): number {
  const o = [...cit].sort((a, b) => b - a);
  let h = 0;
  while (h < o.length && o[h] >= h + 1) h++;
  return h;
}

/** Índice g (Egghe): maior g tal que os g documentos mais citados somam pelo menos g² citações. */
export function indiceG(cit: number[]): number {
  const o = [...cit].sort((a, b) => b - a);
  let soma = 0, g = 0;
  for (let k = 0; k < o.length; k++) { soma += o[k]; if (soma >= (k + 1) ** 2) g = k + 1; }
  return g;
}

export function chavesDoRegistro(r: Registro, d: Dimensao): string[] {
  switch (d) {
    case "paises": return r.paises ?? [];
    case "instituicoes": return r.instituicoes ?? [];
    case "autores": return r.autores;
    case "periodicos": return r.fonte ? [r.fonte] : [];
    case "tipos": return r.tipo ? [r.tipo] : [];
    case "palavras": return [...new Set([...r.palavrasAutor, ...r.palavrasIndice].map((x) => x.toLowerCase().trim()).filter(Boolean))];
  }
}

export type Ordem = "documentos" | "citacoes" | "media" | "h";

/** Tabela de produção e impacto por país, instituição, autor, periódico ou palavra-chave. */
export function tabelaMetricas(regs: Registro[], d: Dimensao, topo: number, ordem: Ordem = "documentos", minDocs = 1): LinhaMetrica[] {
  const por = new Map<string, number[]>();
  const anos = new Map<string, number[]>();
  regs.forEach((r, k) => {
    for (const c of new Set(chavesDoRegistro(r, d))) {
      (por.get(c) ?? por.set(c, []).get(c)!).push(k);
    }
  });
  const linhas: LinhaMetrica[] = [];
  for (const [nome, ds] of por) {
    if (ds.length < minDocs) continue;
    const cit = ds.map((k) => regs[k].citacoes ?? 0);
    const total = cit.reduce((a, b) => a + b, 0);
    const ys = ds.map((k) => regs[k].ano).filter((a): a is number => a !== undefined);
    anos.set(nome, ys);
    linhas.push({ nome, documentos: ds.length, citacoes: total, media: total / ds.length, h: indiceH(cit), g: indiceG(cit), de: ys.length ? Math.min(...ys) : undefined, ate: ys.length ? Math.max(...ys) : undefined });
  }
  const chave = (l: LinhaMetrica) => (ordem === "citacoes" ? l.citacoes : ordem === "media" ? l.media : ordem === "h" ? l.h : l.documentos);
  linhas.sort((a, b) => chave(b) - chave(a) || b.documentos - a.documentos || b.citacoes - a.citacoes || a.nome.localeCompare(b.nome));
  return linhas.slice(0, topo);
}

export interface LinhaAno { ano: number; documentos: number; citacoes: number; acumulado: number }

export interface ResumoCorpus {
  documentos: number;
  anos: LinhaAno[];
  citacoesTotal: number;
  mediaCitacoes: number;
  h: number;
  g: number;
  /** Taxa de crescimento anual (%) ajustada por regressão de ln(documentos) sobre o ano; null se não houver anos suficientes. */
  crescimentoAnual: number | null;
  autoresUnicos: number;
  paisesUnicos: number;
  instituicoesUnicas: number;
  periodicosUnicos: number;
  autoresPorDoc: number;
  comColaboracaoInternacional: number;
}

export function resumoCorpus(regs: Registro[]): ResumoCorpus {
  const porAno = new Map<number, { d: number; c: number }>();
  for (const r of regs) if (r.ano !== undefined) { const x = porAno.get(r.ano) ?? porAno.set(r.ano, { d: 0, c: 0 }).get(r.ano)!; x.d++; x.c += r.citacoes ?? 0; }
  const ys = [...porAno.keys()].sort((a, b) => a - b);
  let ac = 0;
  const anos = ys.length ? Array.from({ length: ys[ys.length - 1] - ys[0] + 1 }, (_, k) => ys[0] + k).map((ano) => { const x = porAno.get(ano) ?? { d: 0, c: 0 }; ac += x.d; return { ano, documentos: x.d, citacoes: x.c, acumulado: ac }; }) : [];
  const cit = regs.map((r) => r.citacoes ?? 0);
  const tot = cit.reduce((a, b) => a + b, 0);
  let cres: number | null = null;
  if (anos.length >= 3) {
    // regressão de ln(documentos) sobre o ano: menos sensível aos extremos (o último ano costuma estar incompleto)
    const pts = anos.filter((a) => a.documentos > 0).map((a) => [a.ano, Math.log(a.documentos)]);
    if (pts.length >= 3) {
      const mx = pts.reduce((t, p) => t + p[0], 0) / pts.length, my = pts.reduce((t, p) => t + p[1], 0) / pts.length;
      const sxx = pts.reduce((t, p) => t + (p[0] - mx) ** 2, 0), sxy = pts.reduce((t, p) => t + (p[0] - mx) * (p[1] - my), 0);
      cres = (Math.exp(sxy / sxx) - 1) * 100;
    }
  }
  const un = (d: Dimensao) => new Set(regs.flatMap((r) => chavesDoRegistro(r, d))).size;
  return {
    documentos: regs.length, anos, citacoesTotal: tot, mediaCitacoes: regs.length ? tot / regs.length : 0, h: indiceH(cit), g: indiceG(cit), crescimentoAnual: cres,
    autoresUnicos: un("autores"), paisesUnicos: un("paises"), instituicoesUnicas: un("instituicoes"), periodicosUnicos: un("periodicos"),
    autoresPorDoc: regs.length ? regs.reduce((s, r) => s + r.autores.length, 0) / regs.length : 0,
    comColaboracaoInternacional: regs.filter((r) => (r.paises?.length ?? 0) > 1).length,
  };
}

export interface LinhaDoc { titulo: string; autores: string; ano?: number; fonte: string; citacoes: number; doi?: string }

/** Documentos mais citados. */
export function maisCitados(regs: Registro[], topo: number): LinhaDoc[] {
  return regs
    .map((r) => ({ titulo: r.titulo, autores: r.autores.slice(0, 3).join("; ") + (r.autores.length > 3 ? " et al." : ""), ano: r.ano, fonte: r.fonte, citacoes: r.citacoes ?? 0, doi: r.doi }))
    .sort((a, b) => b.citacoes - a.citacoes || (a.ano ?? 0) - (b.ano ?? 0))
    .slice(0, topo);
}

/** Matriz de colaboração: quantos documentos cada par compartilha, por país ou instituição. */
export function matrizColaboracao(regs: Registro[], d: "paises" | "instituicoes", topo: number): { nomes: string[]; docs: number[]; m: number[][] } {
  const total = new Map<string, number>();
  for (const r of regs) for (const c of new Set(chavesDoRegistro(r, d))) total.set(c, (total.get(c) ?? 0) + 1);
  const nomes = [...total.entries()].sort((a, b) => b[1] - a[1]).slice(0, topo).map(([n]) => n);
  const ix = new Map(nomes.map((n, i) => [n, i]));
  const m = nomes.map(() => nomes.map(() => 0));
  for (const r of regs) {
    const ids = [...new Set(chavesDoRegistro(r, d).map((c) => ix.get(c)).filter((i): i is number => i !== undefined))];
    for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) { m[ids[a]][ids[b]]++; m[ids[b]][ids[a]]++; }
  }
  return { nomes, docs: nomes.map((n) => total.get(n)!), m };
}

/** Texto CSV (";" e vírgula decimal, com BOM) para abrir no Excel brasileiro. */
export function paraCsv(cab: string[], linhas: (string | number | undefined)[][]): string {
  const q = (v: string | number | undefined) => { const t = typeof v === "number" ? String(Math.round(v * 100) / 100).replace(".", ",") : String(v ?? ""); return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  return "\ufeff" + [cab, ...linhas].map((r) => r.map(q).join(";")).join("\r\n");
}

/** Pares ano-palavra-chave mais frequentes (cada palavra conta uma vez por documento). */
export function palavrasPorAno(regs: Registro[], topo: number): { ano: number; palavra: string; n: number }[] {
  const c = new Map<string, { ano: number; palavra: string; n: number }>();
  for (const r of regs) {
    if (typeof r.ano !== "number") continue;
    for (const palavra of chavesDoRegistro(r, "palavras")) {
      const k = r.ano + "\u0000" + palavra;
      const x = c.get(k) ?? { ano: r.ano, palavra, n: 0 };
      x.n++; c.set(k, x);
    }
  }
  return [...c.values()].sort((a, b) => b.n - a.n || a.ano - b.ano).slice(0, topo);
}
