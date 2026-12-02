import type { OpcoesBib, Registro } from "./bibliografia";

/** Um item (nó) do mapa. */
export interface Item {
  id: string;
  rotulo: string;
  subrotulo?: string;
  descricao?: string;
  url?: string;
  x?: number;
  y?: number;
  cluster?: number;
  /** Atributos de peso (>= 0), por nome. */
  pesos: Record<string, number>;
  /** Atributos de pontuação (qualquer valor), por nome. */
  pontuacoes: Record<string, number>;
  /** Cor definida pelo usuário (0–255). */
  rgb?: [number, number, number];
  /** Índices dos documentos (em `Mapa.registros`) que originam o item. */
  docs?: number[];
}

/** Um link não direcionado entre dois itens (índices em `itens`). */
export interface Link {
  a: number;
  b: number;
  forca: number;
}

export interface Mapa {
  itens: Item[];
  links: Link[];
  nomesPesos: string[];
  nomesPontuacoes: string[];
  /** Documentos por trás do mapa (quando a origem é bibliográfica). */
  registros?: Registro[];
  /** Opções usadas para criar o mapa a partir dos documentos (permite recriar por período). */
  config?: OpcoesBib;
}

export interface Estatisticas {
  itens: number;
  clusters: number;
  links: number;
  forcaTotal: number;
}
