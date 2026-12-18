import type { Mapa } from "../core/tipos";
import type { Estado } from "./estado";
import { paletaAtiva, type RGB } from "./paletas";

/** Arquivo de projeto do LitSpace (.litspace): mapa com renomeações e mesclagens, nomes e cores de cluster, aba e opções. */
export interface Projeto {
  formato: "litspace-projeto";
  versao: 1;
  salvoEm: string;
  nome: string;
  mapa: Mapa;
  aba: string;
  nomesCluster: [number, string][];
  coresCluster: [number, RGB][];
  opcoes: Record<string, unknown>;
  paleta: string;
  daltonismo: boolean;
}

// Map e Set não existem em JSON: viram objetos marcados e voltam na leitura.
const trocar = (_: string, v: unknown) => (v instanceof Map ? { __map: [...v] } : v instanceof Set ? { __set: [...v] } : v);
const reverter = (_: string, v: unknown) => {
  if (v && typeof v === "object") {
    const o = v as { __map?: [unknown, unknown][]; __set?: unknown[] };
    if (Array.isArray(o.__map)) return new Map(o.__map);
    if (Array.isArray(o.__set)) return new Set(o.__set);
  }
  return v;
};

export function criarProjeto(e: Estado): string {
  if (!e.mapa) throw new Error("Não há mapa aberto.");
  const { coresCluster, ...resto } = e.opcoes;
  const p: Projeto = {
    formato: "litspace-projeto",
    versao: 1,
    salvoEm: new Date().toISOString(),
    nome: e.nomeArquivo,
    mapa: e.mapa,
    aba: e.aba,
    nomesCluster: [...e.nomesCluster],
    coresCluster: [...coresCluster],
    opcoes: resto as unknown as Record<string, unknown>,
    paleta: paletaAtiva.nome,
    daltonismo: paletaAtiva.daltonismo,
  };
  return JSON.stringify(p, trocar);
}

export const pareceProjeto = (texto: string) => /^\s*\{\s*"formato"\s*:\s*"lit(?:space|scape)-projeto"/.test(texto);

export function lerProjeto(texto: string): Projeto {
  let p: Projeto;
  try {
    p = JSON.parse(texto, reverter) as Projeto;
  } catch {
    throw new Error("o arquivo de projeto está corrompido.");
  }
  if ((p?.formato as string) !== "litspace-projeto" && (p?.formato as string) !== "litscape-projeto" || !p || p.versao !== 1) throw new Error("não é um projeto do LitSpace, ou é de uma versão mais nova.");
  const m = p.mapa;
  if (!m || !Array.isArray(m.itens) || !Array.isArray(m.links) || !Array.isArray(m.nomesPesos) || !Array.isArray(m.nomesPontuacoes)) throw new Error("o projeto não contém um mapa válido.");
  const n = m.itens.length;
  for (const l of m.links) if (!(l.a >= 0 && l.a < n && l.b >= 0 && l.b < n)) throw new Error("o projeto tem ligações que apontam para itens inexistentes.");
  p.nomesCluster = Array.isArray(p.nomesCluster) ? p.nomesCluster.filter(([c, t]) => typeof c === "number" && typeof t === "string") : [];
  p.coresCluster = Array.isArray(p.coresCluster) ? p.coresCluster.filter(([c, v]) => typeof c === "number" && Array.isArray(v) && v.length === 3) : [];
  return p;
}
