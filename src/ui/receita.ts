import { indiceDoPeriodo } from "../core/bibliografia";
import { estatisticas } from "../core/leitura";
import { aceitaFracionada, aceitaTopPorAno, criarContador, ehReferencias, ehTermos, parametrosDe } from "../core/refiltrar";
import type { Estado } from "./estado";
import { tituloAnalise } from "./relacoes-ui";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const n = (v: number) => v.toLocaleString("pt-BR");

const NOME_MEDIDA: Record<string, string> = { contagem: "contagem (ocorrências em comum)", cosseno: "cosseno", jaccard: "Jaccard", dice: "Dice" };
const NOME_PODA: Record<string, string> = { nenhuma: "nenhuma", pathfinder: "Pathfinder", arvore: "árvore geradora mínima" };

export interface Receita {
  /** lista pronta para entrar no "Como ler este mapa" */
  html: string;
  /** mesmo conteúdo em texto corrido, para copiar (método do artigo ou da tese) */
  texto: string;
}

/**
 * Receita do mapa: como a rede atual foi construída (parâmetros que valem para ela) e o que ficou de fora.
 * Só afirma o que o LitSpace de fato aplicou; não existe fatia de tempo nem g-index aqui.
 */
export function receitaDoMapa(e: Estado): Receita {
  const m = e.mapa;
  if (!m) return { html: "", texto: "" };
  const st = estatisticas(m);
  const rede = `Rede atual: ${st.itens} itens, ${st.clusters} clusters, ${st.links} links.`;
  const cfg = m.config, regs = m.registros;
  if (!cfg || !regs) {
    const texto = `Receita do mapa: mapa sem documento de origem (importado ou de arquivo de texto), sem critérios de construção registrados. ${rede}`;
    return {
      html: `<h4>Receita deste mapa</h4><ul><li>Este mapa não foi construído a partir de um corpus nesta sessão (foi importado ou veio de um arquivo de texto), então não guarda critérios de seleção.</li><li><b>${esc(rede)}</b></li></ul>`,
      texto,
    };
  }

  const p = parametrosDe(cfg);
  const refs = ehReferencias(cfg), termos = ehTermos(cfg);
  const idx = indiceDoPeriodo(regs, cfg);
  const base = idx ? idx.map((k) => regs[k]) : regs;
  const fora = regs.length - base.length;
  const semAno = regs.filter((r) => r.ano === undefined).length;
  const cont = criarContador(regs, cfg)({ min: p.min, maxItens: p.maxItens, topPorAno: p.topPorAno, fracao: p.fracao, soMaior: p.soMaior });

  const itens: string[] = [];
  const linhasTexto: string[] = [];

  // documentos e recorte
  const faixa = p.anoDe !== null || p.anoAte !== null ? `${p.anoDe ?? "…"}–${p.anoAte ?? "…"}` : "";
  itens.push(`<b>Análise:</b> ${esc(tituloAnalise(cfg.analise))}.`);
  if (faixa) itens.push(`<b>Recorte:</b> documentos publicados em ${esc(faixa)}: ${n(base.length)} de ${n(regs.length)} lidos ficam no período${fora ? ` (${n(fora)} de fora)` : ""}.`);
  else itens.push(`<b>Documentos:</b> ${n(regs.length)} lidos, todos considerados.`);
  if (semAno && (faixa || (aceitaTopPorAno(cfg) && p.topPorAno > 0))) itens.push(`${n(semAno)} documento(s) sem ano não entram no recorte nem no topo por ano.`);

  // critérios de seleção e ligação
  const crit: string[] = [];
  if (termos) {
    crit.push(`mínimo de ${p.min} ocorrências do termo`);
    crit.push(`termos mantidos: ${Math.round(p.fracao * 100)}% dos mais relevantes`);
    crit.push(`idioma: ${cfg.termos?.idioma === "en" ? "inglês" : "português"}`);
    crit.push(`contagem ${cfg.termos?.contagem === "completa" ? "completa" : "binária"}`);
  } else {
    if (cfg.analise === "acoplamento" || cfg.analise === "cocitacao") crit.push(`mínimo de ${p.min} citações`);
    else if (refs) crit.push(`mínimo de ${p.min} documentos em que o item aparece`);
    else crit.push(`mínimo de ${p.min} ocorrências`);
    crit.push(`máximo de ${p.maxItens} itens`);
    if (aceitaTopPorAno(cfg) && p.topPorAno > 0) crit.push(`até ${p.topPorAno} itens mais frequentes por ano`);
    if (aceitaFracionada(cfg)) crit.push(p.fracionada ? "contagem fracionada (cada documento vale 1, dividido entre seus itens)" : "contagem binária (cada documento conta uma vez por item)");
    if (!refs) crit.push(`medida de similaridade: ${NOME_MEDIDA[p.similaridade] ?? p.similaridade}`);
  }
  if ((cfg.analise === "coautoria" || /autores$/.test(cfg.analise)) && cfg.maxAutoresPorDoc) crit.push(`até ${cfg.maxAutoresPorDoc} autores por documento`);
  crit.push(`poda: ${NOME_PODA[p.poda] ?? p.poda}`);
  if (p.soMaior) crit.push("só o maior conjunto conectado");
  const apelidos = cfg.vocabulario?.apelidos.size ?? 0, excluidos = (cfg.vocabulario?.excluir.size ?? 0) + (cfg.vocabulario?.curingas.length ?? 0);
  if (apelidos || excluidos) crit.push(`vocabulário próprio (${apelidos} apelido(s), ${excluidos} exclusão(ões))`);
  itens.push(`<b>Critérios:</b> ${esc(crit.join("; "))}.`);
  linhasTexto.push(`Critérios: ${crit.join("; ")}.`);

  // o que ficou de fora
  if (refs) {
    const comRefs = base.filter((r) => (r.referencias?.length ?? 0) > 0).length;
    if (base.length - comRefs > 0) {
      itens.push(`<b>O que fica de fora:</b> ${n(base.length - comRefs)} documento(s) do período sem referências citadas.`);
      linhasTexto.push(`Ficam de fora: ${n(base.length - comRefs)} documento(s) do período sem referências citadas.`);
    }
  }
  const selecao = `${n(cont.elegiveis)} itens ${refs ? "elegíveis pelo mínimo" : "atingem o mínimo"}; ${n(cont.mostrados)}${cont.aproximado ? " (aprox.)" : ""} ${refs ? "com ligação no mapa" : "ficam no mapa"}. Os demais não atingem o mínimo, excedem o teto de itens ou ficam sem ligação.`;
  itens.push(`<b>Seleção:</b> ${esc(selecao)}`);
  linhasTexto.push(`Seleção: ${selecao}`);

  // rede atual
  itens.push(`<b>${esc(rede)}</b>${st.itens !== cont.mostrados ? " Diferença em relação à construção: a rede pode ter sido editada depois (renomear, mesclar, excluir)." : ""}`);
  linhasTexto.push(rede);

  const cab = `Receita do mapa — ${tituloAnalise(cfg.analise)}`;
  const texto = [cab, p.anoDe !== null || p.anoAte !== null ? `Documentos no período ${p.anoDe ?? "…"}–${p.anoAte ?? "…"}: ${base.length} de ${regs.length} lidos.` : `Documentos: ${regs.length} lidos.`, ...linhasTexto].join("\n");
  const html = `<h4>Receita deste mapa</h4><ul>${itens.map((t) => `<li>${t}</li>`).join("")}</ul>`;
  return { html, texto };
}
