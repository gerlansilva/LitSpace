import { paletaAtiva, type RGB } from "./paletas";
import type { Estado, OpcoesVisuais } from "./estado";

// v2: descarta opções visuais antigas (fonte Open Sans, contorno, linhas retas) para valerem os novos padrões
const CHAVE = "litspace:sessao:v2";
// opções específicas de cada mapa: não entram na sessão geral
const IGNORAR = new Set(["coresCluster", "peso", "pontuacao", "sobreposicaoMin", "sobreposicaoMax"]);

export interface Sessao {
  opcoes?: Record<string, unknown>;
  daltonismo?: boolean;
  paleta?: string;
  mapa?: { arquivo: string; assinatura?: string; nomes: [number, string][]; cores: [number, RGB][] };
}

export function carregarSessao(): Sessao {
  try {
    const t = localStorage.getItem(CHAVE);
    return t ? (JSON.parse(t) as Sessao) : {};
  } catch {
    return {};
  }
}

/** Aplica as opções salvas sobre as opções atuais, só nas chaves conhecidas e do mesmo tipo. */
export function aplicarOpcoes(destino: OpcoesVisuais, salvas: Record<string, unknown> | undefined) {
  if (!salvas || typeof salvas !== "object") return;
  const d = destino as unknown as Record<string, unknown>;
  for (const [k, v] of Object.entries(salvas)) {
    if (IGNORAR.has(k) || !(k in d) || typeof v !== typeof d[k] || v === null) continue;
    if (typeof v === "object") d[k] = { ...(d[k] as object), ...(v as object) };
    else d[k] = v;
  }
}

export function salvarSessao(e: Estado) {
  try {
    const opcoes: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(e.opcoes)) if (!IGNORAR.has(k)) opcoes[k] = v;
    const s: Sessao = { opcoes, daltonismo: paletaAtiva.daltonismo, paleta: paletaAtiva.nome };
    if (e.mapa) s.mapa = { arquivo: e.nomeArquivo, assinatura: assinaturaMapa(e.mapa), nomes: [...e.nomesCluster.entries()], cores: [...e.opcoes.coresCluster.entries()] };
    else {
      const ant = carregarSessao();
      if (ant.mapa) s.mapa = ant.mapa;
    }
    localStorage.setItem(CHAVE, JSON.stringify(s));
  } catch {
    /* armazenamento indisponível: ignora */
  }
}

/** Identifica o conteúdo do mapa (não só o nome do arquivo), para só restaurar nomes e cores de clusters do mesmo mapa. */
export function assinaturaMapa(m: { itens: { rotulo: string }[] }): string {
  return `${m.itens.length}:${m.itens.slice(0, 5).map((i) => i.rotulo).join("|")}`;
}
