import { onBeforeUnmount, onMounted, reactive, ref, shallowRef, watch } from "vue";
import dados from "../data/demo.json";
import { mapaBibliografico, type Analise, type OpcoesBib, type Registro } from "@core/bibliografia";
import { agrupar } from "@core/cluster";
import { calcularLayout, type Normalizacao } from "@core/layout";
import type { Poda, Similaridade } from "@core/poda";
import { aceitaFracionada } from "@core/refiltrar";
import type { Mapa } from "@core/tipos";
import { lerVocabulario } from "@core/vocabulario";

export const REGISTROS = (dados as { registros: Registro[] }).registros;
export const FONTE_DADOS = (dados as { fonte?: string }).fonte ?? "amostra Scopus";
export const ANOS = [...new Set(REGISTROS.map((r) => r.ano).filter((a): a is number => a !== undefined))].sort((a, b) => a - b);

export type AnaliseLab = Analise;

export interface UnidadeLab {
  nome: string;
  analise: AnaliseLab;
}

export interface FamiliaLab {
  nome: string;
  descricao: string;
  unidades: UnidadeLab[];
}

/** As cinco famílias de análise do aplicativo, com as unidades de cada uma. */
export const FAMILIAS: FamiliaLab[] = [
  {
    nome: "Coautoria",
    descricao: "Quem publica junto: autores, instituições ou países que assinam os mesmos trabalhos.",
    unidades: [
      { nome: "Autores", analise: "coautoria" },
      { nome: "Instituições", analise: "instituicoes" },
      { nome: "Países", analise: "paises" },
    ],
  },
  {
    nome: "Coocorrência",
    descricao: "Termos ou palavras-chave que aparecem juntos no mesmo documento: mostram os assuntos do campo.",
    unidades: [
      { nome: "Palavras-chave", analise: "palavras-chave" },
      { nome: "Palavras-chave do autor", analise: "palavras-chave-autor" },
      { nome: "Termos de título e resumo", analise: "termos" },
    ],
  },
  {
    nome: "Citação",
    descricao: "Documentos que citam uns aos outros dentro do conjunto: mostra quem influenciou quem.",
    unidades: [
      { nome: "Documentos", analise: "citacao-documentos" },
      { nome: "Fontes", analise: "citacao-fontes" },
      { nome: "Autores", analise: "citacao-autores" },
      { nome: "Instituições", analise: "citacao-instituicoes" },
      { nome: "Países", analise: "citacao-paises" },
    ],
  },
  {
    nome: "Acoplamento",
    descricao: "Acoplamento bibliográfico: itens que citam as mesmas referências — são parecidos no que leram.",
    unidades: [
      { nome: "Documentos", analise: "acoplamento" },
      { nome: "Fontes", analise: "acoplamento-fontes" },
      { nome: "Autores", analise: "acoplamento-autores" },
      { nome: "Instituições", analise: "acoplamento-instituicoes" },
      { nome: "Países", analise: "acoplamento-paises" },
    ],
  },
  {
    nome: "Cocitação",
    descricao: "Referências, fontes ou autores citados juntos por outros trabalhos: formam as bases do campo.",
    unidades: [
      { nome: "Referências", analise: "cocitacao" },
      { nome: "Fontes", analise: "cocitacao-fontes" },
      { nome: "Autores", analise: "cocitacao-autores" },
    ],
  },
];

export type VistaLab = "rede" | "sobreposicao" | "densidade";

export interface LabConfig {
  analise: AnaliseLab;
  minOcorrencias: number;
  maxItens: number;
  topPorAno: number;
  soMaior: boolean;
  fracionada: boolean;
  poda: Poda;
  similaridade: Similaridade;
  anoDe: number | null;
  anoAte: number | null;
  resolucao: number;
  atracao: number;
  repulsao: number;
  normalizacao: Normalizacao;
  semente: number;
  iteracoes: number;
  apelidos: string;
  excluir: string;
}

export const NOME_ANALISE: Record<AnaliseLab, string> = {
  coautoria: "Coautoria",
  "palavras-chave": "Palavras-chave",
  "palavras-chave-autor": "Palavras-chave do autor",
  paises: "Países",
  instituicoes: "Instituições",
  acoplamento: "Acoplamento",
  cocitacao: "Cocitação",
  termos: "Termos do texto",
  "citacao-documentos": "Documentos",
  "citacao-fontes": "Fontes",
  "citacao-autores": "Autores",
  "citacao-instituicoes": "Instituições",
  "citacao-paises": "Países",
  "acoplamento-fontes": "Fontes",
  "acoplamento-autores": "Autores",
  "acoplamento-instituicoes": "Instituições",
  "acoplamento-paises": "Países",
  "cocitacao-fontes": "Fontes",
  "cocitacao-autores": "Autores",
};

export const DESCRICAO_ANALISE: Record<AnaliseLab, string> = {
  coautoria: "Cada item é um autor e dois autores se ligam quando assinam o mesmo documento.",
  "palavras-chave": "Os itens são palavras-chave de autor e de índice; a ligação é o número de documentos em que aparecem juntas.",
  "palavras-chave-autor": "Só as palavras-chave informadas pelos autores; a ligação é o número de documentos em que aparecem juntas.",
  paises: "Os itens são países das filiações; a ligação é o número de documentos em coautoria entre eles.",
  instituicoes: "Os itens são instituições das filiações; a ligação é o número de documentos em coautoria entre elas.",
  acoplamento: "Os itens são documentos e a ligação é o número de referências citadas em comum.",
  cocitacao: "Os itens são referências citadas e a ligação é o número de documentos do corpus que citam as duas.",
  termos: "Termos de uma a três palavras extraídos de título e resumo; a ligação é o número de documentos em que aparecem juntos.",
  "citacao-documentos": "Cada item é um documento do corpus e dois documentos se ligam quando um cita o outro dentro do conjunto (citação direta).",
  "citacao-fontes": "Os itens são periódicos e se ligam quando um artigo de um cita um artigo do outro dentro do corpus.",
  "citacao-autores": "Os itens são autores e se ligam quando um documento de um cita um documento do outro dentro do corpus.",
  "citacao-instituicoes": "Os itens são instituições e se ligam quando um documento de uma cita um documento da outra dentro do corpus.",
  "citacao-paises": "Os itens são países e se ligam quando um documento de um país cita um documento de outro dentro do corpus.",
  "acoplamento-fontes": "Os itens são periódicos e a ligação é o número de referências citadas em comum pelos artigos de cada um.",
  "acoplamento-autores": "Os itens são autores e a ligação é o número de referências citadas em comum pelos documentos de cada um.",
  "acoplamento-instituicoes": "Os itens são instituições e se ligam pelo número de referências citadas em comum pelos documentos de cada uma.",
  "acoplamento-paises": "Os itens são países e a ligação é o número de referências citadas em comum pelos documentos de cada país.",
  "cocitacao-fontes": "Os itens são periódicos citados e a ligação é o número de documentos do corpus que citam os dois.",
  "cocitacao-autores": "Os itens são autores citados e a ligação é o número de documentos do corpus que citam os dois.",
};

/** Mínimo de ocorrências (ou de citações, nas análises de referências) usado ao abrir cada análise. */
export const MIN_PADRAO: Record<AnaliseLab, number> = {
  coautoria: 2,
  "palavras-chave": 3,
  "palavras-chave-autor": 3,
  paises: 2,
  instituicoes: 3,
  acoplamento: 2,
  cocitacao: 3,
  termos: 3,
  "citacao-documentos": 2,
  "citacao-fontes": 2,
  "citacao-autores": 2,
  "citacao-instituicoes": 2,
  "citacao-paises": 2,
  "acoplamento-fontes": 2,
  "acoplamento-autores": 2,
  "acoplamento-instituicoes": 2,
  "acoplamento-paises": 2,
  "cocitacao-fontes": 3,
  "cocitacao-autores": 3,
};

export const aceitaFracionadaLab = (a: AnaliseLab) =>
  ["coautoria", "paises", "instituicoes", "palavras-chave", "palavras-chave-autor"].includes(a);

export const analiseDeReferencia = (a: AnaliseLab) => a === "acoplamento" || a === "cocitacao" || /^(acoplamento|cocitacao)-/.test(a);

export function configPadrao(over: Partial<LabConfig> = {}): LabConfig {
  return {
    analise: "coautoria",
    minOcorrencias: 2,
    maxItens: 80,
    topPorAno: 0,
    soMaior: false,
    fracionada: false,
    poda: "nenhuma",
    similaridade: "contagem",
    anoDe: null,
    anoAte: null,
    resolucao: 1,
    atracao: 2,
    repulsao: 1,
    normalizacao: "forca-associacao",
    semente: 0,
    iteracoes: 300,
    apelidos: "",
    excluir: "",
    ...over,
  };
}

export function opcoesDe(cfg: LabConfig): OpcoesBib {
  const voc = cfg.apelidos.trim() || cfg.excluir.trim() ? lerVocabulario(cfg.apelidos, cfg.excluir) : undefined;
  return {
    analise: cfg.analise as Analise,
    minOcorrencias: Math.max(0, Math.round(cfg.minOcorrencias)),
    maxItens: Math.max(1, Math.round(cfg.maxItens)),
    topPorAno: Math.max(0, Math.round(cfg.topPorAno)),
    soMaior: cfg.soMaior,
    fracionada: cfg.fracionada && aceitaFracionadaLab(cfg.analise),
    poda: cfg.poda,
    similaridade: cfg.similaridade,
    anoDe: cfg.anoDe ?? undefined,
    anoAte: cfg.anoAte ?? undefined,
    maxAutoresPorDoc: 25,
    vocabulario: voc,
  };
}

export function montarMapa(cfg: LabConfig, registros: Registro[] = REGISTROS): Mapa {
  const m = mapaBibliografico(registros, opcoesDe(cfg));
  if (!m.itens.length) return m;
  const cl = agrupar(m.itens.length, m.links, { resolucao: Math.max(0, cfg.resolucao), semente: 0, inicios: 10, tamanhoMinimo: 1, juntarPequenos: true });
  m.itens.forEach((it, i) => (it.cluster = cl[i]));
  const repulsao = cfg.repulsao >= cfg.atracao ? Math.max(-8, cfg.atracao - 0.25) : cfg.repulsao;
  const lay = calcularLayout(m.itens.length, m.links, {
    atracao: cfg.atracao,
    repulsao,
    normalizacao: cfg.normalizacao,
    semente: cfg.semente,
    iteracoesMax: cfg.iteracoes,
    inicios: 1,
    compactar: true,
    evitarSobreposicao: true,
  });
  m.itens.forEach((it, i) => {
    it.x = lay.x[i];
    it.y = lay.y[i];
  });
  return m;
}

export interface EstatLab {
  itens: number;
  links: number;
  clusters: number;
  forca: number;
}

export function estatisticasDoMapa(m: Mapa | null): EstatLab {
  if (!m) return { itens: 0, links: 0, clusters: 0, forca: 0 };
  const cs = new Set(m.itens.map((i) => i.cluster).filter((c): c is number => c !== undefined));
  return { itens: m.itens.length, links: m.links.length, clusters: cs.size, forca: m.links.reduce((s, l) => s + l.forca, 0) };
}

/** Laboratório reativo: recalcula o mapa (dados + clusters + layout) quando a configuração muda. */
export function useLab(inicial: Partial<LabConfig> = {}) {
  const cfg = reactive(configPadrao(inicial)) as LabConfig;
  const mapa = shallowRef<Mapa | null>(null);
  const pronto = ref(false);
  const calculando = ref(false);
  const erro = ref("");
  let timer: ReturnType<typeof setTimeout> | null = null;

  function reconstruir() {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    try {
      mapa.value = montarMapa(cfg);
      erro.value = "";
    } catch (e) {
      mapa.value = null;
      erro.value = e instanceof Error ? e.message : String(e);
    }
    calculando.value = false;
  }

  function agendar() {
    if (!pronto.value) return;
    calculando.value = true;
    if (timer) clearTimeout(timer);
    timer = setTimeout(reconstruir, 60);
  }

  onMounted(() => {
    pronto.value = true;
    reconstruir();
  });
  watch(cfg, agendar, { deep: true });
  onBeforeUnmount(() => {
    if (timer) clearTimeout(timer);
  });

  return { cfg, mapa, pronto, calculando, erro, reconstruir };
}

/** Documentos por ano no corpus inteiro ou numa lista de documentos. */
export function docsPorAno(regs: Registro[] = REGISTROS): { ano: number; n: number }[] {
  const cont = new Map<number, number>();
  for (const r of regs) if (r.ano !== undefined) cont.set(r.ano, (cont.get(r.ano) ?? 0) + 1);
  const anos = ANOS.filter((a) => cont.has(a));
  return anos.map((ano) => ({ ano, n: cont.get(ano) ?? 0 }));
}

export function truncar(txt: string, max: number) {
  return txt.length > max ? txt.slice(0, Math.max(1, max - 1)) + "…" : txt;
}

export const fmtNum = (v: number, casas = 2) => (Number.isInteger(v) ? String(v) : v.toFixed(casas).replace(/\.?0+$/, "").replace(".", ","));
