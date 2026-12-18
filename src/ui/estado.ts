import type { Mapa } from "../core/tipos";
import type { RGB } from "./paletas";

export type Aba = "rede" | "sobreposicao" | "densidade";

export interface OpcoesVisuais {
  escala: number; // 0.2 … 3
  peso: string;
  pontuacao: string;
  variacaoRotulo: number; // 0 … 1
  tamanhoItem: number; // multiplicador do raio dos círculos
  formaItem: "circulos" | "molduras";
  comprimentoMax: number;
  fonte: string;
  variacaoLinha: number; // 0 … 1
  forcaMinima: number;
  linhasMax: number;
  linhasColoridas: boolean;
  linhasCurvas: boolean;
  halos: boolean; // áreas suaves por cluster
  nomesCluster: boolean; // nome do cluster no centro
  linhasModo: "todas" | "dentro" | "fortes";
  contornoRotulo: Record<string, boolean>;
  /** nomes dos itens no mapa (rede, sobreposição e densidade) */
  rotulos: boolean;
  fundoPreto: boolean;
  esquemaSobreposicao: string;
  esquemaDensidade: string;
  larguraKernel: number; // 0.1 … 1.5
  densidadeClusters: boolean;
  coresCluster: Map<number, RGB>;
  sobreposicaoMin?: number;
  sobreposicaoMax?: number;
}

export const OPCOES_PADRAO = (): OpcoesVisuais => ({
  escala: 1,
  peso: "",
  pontuacao: "",
  variacaoRotulo: 0.5,
  tamanhoItem: 1,
  formaItem: "circulos",
  comprimentoMax: 30,
  fonte: "Inter",
  variacaoLinha: 0.5,
  forcaMinima: 0,
  linhasMax: 1000,
  linhasColoridas: true,
  linhasCurvas: true,
  halos: false,
  nomesCluster: false,
  linhasModo: "todas",
  contornoRotulo: { rede: false, sobreposicao: false },
  rotulos: true,
  fundoPreto: false,
  esquemaSobreposicao: "Maré",
  esquemaDensidade: "Maré",
  larguraKernel: 0.5,
  densidadeClusters: false,
  coresCluster: new Map(),
});

export interface Vista {
  /** Fator de zoom do usuário (1 = ajustado à janela). */
  zoom: number;
  /** Centro da vista em coordenadas do mapa. */
  cx: number;
  cy: number;
}

export interface Estado {
  mapa: Mapa | null;
  nomeArquivo: string;
  aba: Aba;
  opcoes: OpcoesVisuais;
  vista: Vista;
  hover: number | null;
  selecionado: number | null;
  clusterFoco: number | null;
  nomesCluster: Map<number, string>;
}

export const nomeDoCluster = (e: Estado, c: number | undefined) => (c === undefined ? "Sem cluster" : e.nomesCluster.get(c) ?? `Cluster ${c}`);
