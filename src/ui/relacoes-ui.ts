import { ICONES_ANALISE as I } from "./icones";
import type { Analise, OpcoesBib, Registro } from "../core/bibliografia";

/** Famílias de análise (relação) e suas unidades; o primeiro item de cada família é o padrão ao trocar de família. */
export const REL: Record<string, Record<string, Analise>> = {
  "Coautoria": { "Autores": "coautoria", "Instituições": "instituicoes", "Países": "paises" },
  "Coocorrência": { "Palavras-chave": "palavras-chave", "Palavras-chave do autor": "palavras-chave-autor", "Termos de título e resumo": "termos" },
  "Citação": { "Documentos": "citacao-documentos", "Fontes": "citacao-fontes", "Autores": "citacao-autores", "Instituições": "citacao-instituicoes", "Países": "citacao-paises" },
  "Acoplamento": { "Documentos": "acoplamento", "Fontes": "acoplamento-fontes", "Autores": "acoplamento-autores", "Instituições": "acoplamento-instituicoes", "Países": "acoplamento-paises" },
  "Cocitação": { "Referências": "cocitacao", "Fontes": "cocitacao-fontes", "Autores": "cocitacao-autores" },
};

export const relDe = (a: Analise): string => Object.keys(REL).find((r) => Object.values(REL[r]).includes(a))!;
export const unDe = (a: Analise): string => Object.keys(REL[relDe(a)]).find((u) => REL[relDe(a)][u] === a)!;
export const ehRef = (a: Analise) => a === "acoplamento" || a === "cocitacao" || /^(citacao|acoplamento|cocitacao)-/.test(a);
/** Texto curto "Família › Unidade" da análise. */
export const tituloAnalise = (a: Analise) => `${relDe(a)} › ${unDe(a)}`;

/** Por que a análise não pode ser feita com estes documentos (null se pode). */
export function motivoIndisponivel(a: Analise, regs: Registro[]): string | null {
  const tem = (f: (r: Registro) => boolean) => regs.some(f);
  if (ehRef(a)) {
    if (!tem((r) => (r.referencias?.length ?? 0) > 0)) return "Estes dados não trazem as referências citadas";
    return null;
  }
  if (a === "paises" && !tem((r) => (r.paises?.length ?? 0) > 0)) return "Estes dados não trazem países";
  if (a === "instituicoes" && !tem((r) => (r.instituicoes?.length ?? 0) > 0)) return "Estes dados não trazem instituições";
  if (a === "coautoria" && !tem((r) => r.autores.length > 1)) return "Estes dados não trazem autores";
  if (a === "palavras-chave" && !tem((r) => r.palavrasAutor.length + r.palavrasIndice.length > 0)) return "Estes dados não trazem palavras-chave";
  if (a === "palavras-chave-autor" && !tem((r) => r.palavrasAutor.length > 0)) return "Estes dados não trazem palavras-chave do autor";
  if (a === "termos" && !tem((r) => (r.titulo + r.resumo).trim().length > 0)) return "Estes dados não trazem título nem resumo";
  return null;
}

/** Primeira unidade disponível de uma família, ou null se nenhuma serve. */
export function primeiraDisponivel(familia: string, regs: Registro[]): Analise | null {
  return Object.values(REL[familia]).find((a) => motivoIndisponivel(a, regs) === null) ?? null;
}

/** Parâmetros de uma análise ainda não calculada: herda só o que pertence à base (vocabulário, termos, rótulos). */
export function configInicial(a: Analise, base: OpcoesBib): OpcoesBib {
  return {
    analise: a,
    minOcorrencias: 2,
    maxItens: 200,
    maxAutoresPorDoc: base.maxAutoresPorDoc ?? 25,
    soMaior: false,
    poda: a === "termos" ? "pathfinder" : "nenhuma",
    similaridade: "contagem",
    topPorAno: 0,
    termos: base.termos,
    vocabulario: base.vocabulario,
    rotulosRef: base.rotulosRef,
  };
}

/** Memória das análises já calculadas sobre a mesma base: a chave é a análise; a base é a lista de documentos (troca de base = memória nova). */
export function criarMemoria<T>() {
  let base: unknown = null;
  const m = new Map<Analise, T>();
  const pronta = (b: unknown) => { if (b !== base) { base = b; m.clear(); } };
  return {
    obter: (b: unknown, a: Analise) => (pronta(b), m.get(a)),
    guardar: (b: unknown, a: Analise, v: T) => { pronta(b); m.set(a, v); },
    tamanho: () => m.size,
  };
}

export const ICONE_FAMILIA: Record<string, string> = { "Coautoria": I.coautoria, "Coocorrência": I.coocorrencia, "Citação": I.citacao, "Acoplamento": I.acoplamento, "Cocitação": I.cocitacao };
export const NOME_FAMILIA: Record<string, string> = { "Acoplamento": "Acoplamento bibliográfico" };
/** Ícone da unidade pelo nome da unidade (as unidades se repetem entre famílias). */
export const ICONE_UNIDADE: Record<string, string> = { "Autores": I.autores, "Instituições": I.instituicoes, "Países": I.paises, "Palavras-chave": I.palavras, "Palavras-chave do autor": I.palavrasAutor, "Termos de título e resumo": I.termos, "Documentos": I.documentos, "Fontes": I.fontes, "Referências": I.referencias };
/** Explicação curta de cada família, para quem não conhece esse tipo de análise. */
export const TEXTO_FAMILIA: Record<string, string> = {
  "Coautoria": "Quem publica junto: autores, instituições ou países que assinam os mesmos trabalhos.",
  "Coocorrência": "Termos ou palavras-chave que aparecem juntos no mesmo documento: mostram os assuntos do campo.",
  "Citação": "Documentos que citam uns aos outros dentro do conjunto: mostra quem influenciou quem.",
  "Acoplamento": "Itens que citam as mesmas referências: são parecidos no que leram.",
  "Cocitação": "Referências, fontes ou autores citados juntos por outros trabalhos: formam as bases do campo.",
};
