import { nomeDoCluster, type Estado } from "./estado";
import { corCluster, css } from "./paletas";
import { salvarArquivo } from "./arquivos";
import type { Mapa } from "../core/tipos";
import { atualizarPesosDeLigacao, normalizarNome, proximoCluster, type NomeParecido } from "../core/editar";
import { estatisticas } from "../core/leitura";
import { mesclarItens } from "../core/mesclar";
import { ICONES } from "./icones";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, html = "") => {
  const x = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) x.setAttribute(k, v);
  x.innerHTML = html;
  return x;
};
const fmt = (v: number | undefined) => (v === undefined ? "—" : Number.isInteger(v) ? String(v) : v.toFixed(Math.abs(v) < 0.1 ? 3 : 2));
const autoresCurtos = (a: string[]) => (a.length > 3 ? a.slice(0, 3).join("; ") + " et al." : a.join("; "));

export function grau(m: Mapa): number[] {
  const g = new Array<number>(m.itens.length).fill(0);
  for (const l of m.links) { g[l.a] += l.forca; g[l.b] += l.forca; }
  return g;
}

/** Ações de correção da rede oferecidas pelo painel do item e pela tabela (tudo recalculado no mapa atual). */
export interface AcoesRede {
  renomear: (i: number, rotulo?: string) => Promise<void> | void;
  mesclar: (i: number) => Promise<void> | void;
  excluir: (i: number) => Promise<void> | void;
  mudarCluster: (i: number, cluster: number | undefined) => Promise<void> | void;
}

/** Painel de detalhes do item selecionado (sobre o mapa). */
export function renderDetalhe(e: Estado, alvo: HTMLElement, selecionar: (i: number) => void, fechar: () => void, acoes?: AcoesRede) {
  const m = e.mapa;
  const i = e.selecionado;
  alvo.innerHTML = "";
  if (!m || i === null || !m.itens[i]) return void (alvo.style.display = "none");
  const it = m.itens[i];
  alvo.style.display = "flex";
  const cor = css(corCluster(it.cluster, e.opcoes.coresCluster));
  const repetido = m.itens.some((x, j) => j !== i && normalizarNome(x.rotulo) === normalizarNome(it.rotulo));
  const selo = repetido ? ' <span class="dup-badge" title="Outro item tem este mesmo nome — use Mesclar para unir">repetido</span>' : "";
  const topo = el("div", { class: "detalhe-topo" }, `<span class="pt" style="background:${cor}"></span><strong${acoes ? ' title="Duplo clique para renomear"' : ""}>${esc(it.rotulo)}</strong>${selo}`);
  if (acoes) {
    topo.querySelector("strong")!.ondblclick = () => void acoes.renomear(i);
    topo.append(
      botaoIcone(ICONES.editar, "Renomear item", () => void acoes.renomear(i)),
      botaoIcone(ICONES.mesclar, "Mesclar com sinônimos (ex.: singular e plural)", () => void acoes.mesclar(i)),
      botaoIcone(ICONES.lixeira, "Excluir item do mapa (Ctrl+Z desfaz)", () => void acoes.excluir(i)),
    );
  }
  topo.append(botaoIcone(ICONES.fechar, "Fechar detalhes (Esc)", fechar));
  const metricas = [
    it.cluster !== undefined ? esc(nomeDoCluster(e, it.cluster)) : "",
    ...Object.entries(it.pesos).map(([k, v]) => `${esc(k)}: <b>${fmt(v)}</b>`),
    ...Object.entries(it.pontuacoes).filter(([k]) => !(k in it.pesos)).map(([k, v]) => `${esc(k)}: <b>${fmt(v)}</b>`),
  ].filter(Boolean);
  alvo.append(topo, el("div", { class: "detalhe-met" }, metricas.join(" · ")));
  if (acoes) {
    const cs = [...new Set(m.itens.map((x) => x.cluster).filter((c): c is number => c !== undefined))].sort((a, b) => a - b);
    const novo = proximoCluster(m);
    const box = el("div", { class: "detalhe-ed" });
    const s = el("select", { "aria-label": "Cluster do item", title: "Mover o item para outro cluster" });
    const add = (valor: string, texto: string, sel = false) => { const o = document.createElement("option"); o.value = valor; o.textContent = texto; o.selected = sel; s.append(o); };
    if (it.cluster === undefined) add("", "Sem cluster", true);
    for (const c of cs) add(String(c), nomeDoCluster(e, c), it.cluster === c);
    if (it.cluster !== undefined) add("", "Sem cluster");
    add("__novo", `+ Novo cluster (${novo})`);
    s.onchange = () => { const v = s.value; void acoes.mudarCluster(i, v === "" ? undefined : v === "__novo" ? novo : Number(v)); };
    box.append(el("span", { class: "detalhe-ed-rot" }, "Cluster"), s);
    alvo.append(box);
  }
  // vizinhos mais fortes
  const viz = m.links
    .filter((l) => l.a === i || l.b === i)
    .map((l) => ({ j: l.a === i ? l.b : l.a, f: l.forca }))
    .sort((a, b) => b.f - a.f)
    .slice(0, 6);
  if (viz.length) {
    const bloco = el("div", { class: "detalhe-viz" }, "<span>Ligado a:</span>");
    for (const v of viz) {
      const b = el("button", { type: "button", class: "chip" }, `${esc(m.itens[v.j].rotulo)} <small>${fmt(v.f)}</small>`);
      b.onclick = () => selecionar(v.j);
      bloco.append(b);
    }
    alvo.append(bloco);
  }
  // documentos
  const regs = m.registros;
  if (regs && it.docs?.length) {
    const docs = [...it.docs].sort((a, b) => (regs[b].citacoes ?? -1) - (regs[a].citacoes ?? -1));
    alvo.append(el("div", { class: "detalhe-sec" }, `Documentos (${docs.length}) · mais citados`));
    const lista = el("div", { class: "detalhe-docs" });
    for (const d of docs.slice(0, 60)) {
      const r = regs[d];
      const t = r.doi ? `<a href="https://doi.org/${encodeURI(r.doi)}" target="_blank" rel="noopener noreferrer">${esc(r.titulo || "(sem título)")}</a>` : esc(r.titulo || "(sem título)");
      lista.append(el("div", { class: "doc" }, `<div class="doc-t">${t}</div><div class="doc-m">${esc(autoresCurtos(r.autores))}</div><div class="doc-m">${[esc(r.fonte), r.ano ?? "", r.citacoes !== undefined ? `${r.citacoes} cit.` : ""].filter((v) => v !== "").join(" · ")}</div>`));
    }
    if (docs.length > 60) lista.append(el("div", { class: "doc-m" }, `… e mais ${docs.length - 60}. Veja todos em “Tabela”.`));
    alvo.append(lista);
  } else if (!regs) alvo.append(el("div", { class: "detalhe-met" }, "Este mapa foi aberto de um arquivo de mapa, sem os documentos de origem. Importe a base bibliográfica para ver os documentos."));
}

type Col = { nome: string; valor: (i: number) => string | number | undefined; num?: boolean };

function botaoAcao(icone: string, titulo: string, on: () => void | Promise<void>): HTMLButtonElement {
  const b = botaoIcone(icone, titulo, undefined, "ib-sm");
  b.onclick = (ev) => { ev.stopPropagation(); void on(); };
  return b;
}

/** Janela com tabelas ordenáveis de itens e de documentos; na aba Itens, a rede pode ser corrigida ali mesmo. */
export function abrirTabela(e: Estado, selecionar: (i: number) => void, acoes?: AcoesRede) {
  if (!e.mapa) return;
  const M = () => e.mapa!;
  let aba: "itens" | "docs" = "itens";
  let filtro = "";
  let soSel = true;
  let ordem: { col: number; asc: boolean } = { col: 1, asc: false };
  let editando: number | null = null;
  let rolagem = 0;
  const fundo = el("div", { class: "modal-fundo", role: "dialog", "aria-modal": "true", "aria-label": "Tabela" });
  const cx = el("div", { class: "modal tabela-modal" });
  fundo.append(cx);
  const aoAtualizarMapa = () => { if (fundo.isConnected) pintar(); };
  const fechar = () => { fundo.remove(); document.removeEventListener("keydown", tecla); window.removeEventListener("litspace:mapa-atualizado", aoAtualizarMapa); };
  const tecla = (ev: KeyboardEvent) => { if (ev.key === "Escape" && [...document.querySelectorAll(".modal-fundo")].pop() === fundo) fechar(); };
  document.addEventListener("keydown", tecla);
  window.addEventListener("litspace:mapa-atualizado", aoAtualizarMapa);
  fundo.onclick = (ev) => { if (ev.target === fundo) fechar(); };

  const colunasItens = (m: Mapa): Col[] => {
    const cols: Col[] = [
      { nome: "Item", valor: (i) => m.itens[i].rotulo },
      { nome: "Cluster", valor: (i) => m.itens[i].cluster, num: true },
      ...m.nomesPesos.map((n): Col => ({ nome: n, valor: (i) => m.itens[i].pesos[n], num: true })),
      ...m.nomesPontuacoes.filter((n) => !m.nomesPesos.includes(n)).map((n): Col => ({ nome: n, valor: (i) => m.itens[i].pontuacoes[n], num: true })),
    ];
    // Quando o peso já existe no mapa, ele é mantido em dia pelas edições; evita a coluna repetida.
    if (!m.nomesPesos.includes("Força total dos links")) {
      const g = grau(m);
      cols.push({ nome: "Força total dos links", valor: (i) => Math.round(g[i] * 100) / 100, num: true });
    }
    return cols;
  };
  const colunasDocs = (m: Mapa): Col[] => {
    const regs = m.registros!;
    return [
      { nome: "Título", valor: (d) => regs[d].titulo },
      { nome: "Autores", valor: (d) => autoresCurtos(regs[d].autores) },
      { nome: "Ano", valor: (d) => regs[d].ano, num: true },
      { nome: "Fonte", valor: (d) => regs[d].fonte },
      { nome: "Citações", valor: (d) => regs[d].citacoes, num: true },
      { nome: "DOI", valor: (d) => regs[d].doi },
    ];
  };

  const linhasAtuais = () => {
    const m = M();
    const cols = aba === "itens" ? colunasItens(m) : colunasDocs(m);
    let idx: number[];
    if (aba === "itens") idx = m.itens.map((_, i) => i);
    else {
      const regs = m.registros ?? [];
      const sel = e.selecionado !== null ? m.itens[e.selecionado]?.docs : undefined;
      idx = soSel && sel ? [...sel] : regs.map((_, d) => d);
    }
    const f = filtro.trim().toLowerCase();
    if (f) idx = idx.filter((i) => String(cols[0].valor(i) ?? "").toLowerCase().includes(f) || (aba === "docs" && String(cols[1].valor(i) ?? "").toLowerCase().includes(f)));
    const c = cols[Math.min(ordem.col, cols.length - 1)];
    idx.sort((a, b) => {
      const va = c.valor(a), vb = c.valor(b);
      const r = va === undefined && vb === undefined ? 0 : va === undefined ? 1 : vb === undefined ? -1 : c.num ? Number(va) - Number(vb) : String(va).localeCompare(String(vb), "pt-BR");
      return ordem.asc ? r : -r;
    });
    return { cols, idx };
  };

  const pintar = () => {
    cx.innerHTML = "";
    const m = M();
    const topo = el("div", { class: "tabela-topo" }, "<h3>Tabela</h3>");
    topo.append(el("span", { class: "modal-cab-esp" }));
    const abas = el("div", { class: "painel-abas tabela-abas" });
    const listaAbas: [string, string][] = [["itens", `Itens · ${m.itens.length}`], ...(m.registros ? ([["docs", `Documentos · ${m.registros.length}`]] as [string, string][]) : [])];
    for (const [k, nome] of listaAbas) {
      const b = el("button", { type: "button" }, nome);
      if (aba === k) b.className = "ativa";
      b.onclick = () => { aba = k as "itens" | "docs"; editando = null; ordem = aba === "itens" ? { col: 1, asc: false } : { col: 4, asc: false }; pintar(); };
      abas.append(b);
    }
    const f = el("input", { type: "search", placeholder: aba === "itens" ? "Filtrar…" : "Título ou autor…", value: filtro });
    f.oninput = () => { filtro = f.value; corpo(); };
    const csv = botaoIcone(ICONES.csv, "Exportar esta tabela em CSV");
    const x = botaoIcone(ICONES.fechar, "Fechar (Esc)", fechar, "modal-x");
    topo.append(abas, f, csv, x);
    cx.append(topo);
    if (aba === "itens" && acoes) cx.append(el("p", { class: "sobre tabela-dica" }, "Edite direto nas linhas: renomeie, mude o cluster, mescle sinônimos ou exclua itens. O mapa, os detalhes e as métricas são atualizados na hora; Ctrl+Z desfaz."));
    if (aba === "docs" && e.selecionado !== null && M().itens[e.selecionado]?.docs) {
      const l = el("label", { class: "chk" }, `<input type="checkbox" ${soSel ? "checked" : ""}> Só documentos de “${esc(M().itens[e.selecionado].rotulo)}”`);
      l.querySelector("input")!.onchange = (ev) => { soSel = (ev.target as HTMLInputElement).checked; corpo(); };
      cx.append(l);
    }
    const area = el("div", { class: "tabela-area" });
    cx.append(area);
    area.scrollTop = rolagem;
    const corpo = () => {
      const m = M();
      const { cols, idx } = linhasAtuais();
      if (area.isConnected) rolagem = area.scrollTop;
      area.innerHTML = "";
      const t = el("table", { class: "tabela" });
      const cab = el("tr");
      cols.forEach((c, k) => {
        const th = el("th", { tabindex: "0", role: "button", "aria-sort": ordem.col === k ? (ordem.asc ? "ascending" : "descending") : "none" }, `${esc(c.nome)}${ordem.col === k ? (ordem.asc ? " ▲" : " ▼") : ""}`);
        const alterna = () => { ordem = { col: k, asc: ordem.col === k ? !ordem.asc : !!c.num === false }; corpo(); };
        th.onclick = alterna;
        th.onkeydown = (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); alterna(); } };
        cab.append(th);
      });
      if (aba === "itens" && acoes) cab.append(el("th", { class: "th-acoes" }, "Ações"));
      t.append(el("thead").appendChild(cab).parentElement!);
      const tb = el("tbody");
      const clusters = [...new Set(m.itens.map((it) => it.cluster).filter((c): c is number => c !== undefined))].sort((a, b) => a - b);
      const contagemNomes = new Map<string, number>();
      for (const it of m.itens) { const k = normalizarNome(it.rotulo); contagemNomes.set(k, (contagemNomes.get(k) ?? 0) + 1); }
      for (const i of idx.slice(0, 1500)) {
        const it = m.itens[i];
        if (!it) continue;
        const tr = el("tr");
        cols.forEach((c, k) => {
          const v = c.valor(i);
          const td = el("td", c.num ? { class: "num" } : {}, v === undefined ? "—" : c.nome === "DOI" && v ? `<a href="https://doi.org/${encodeURI(String(v))}" target="_blank" rel="noopener noreferrer">${esc(String(v))}</a>` : esc(typeof v === "number" ? fmt(v) : String(v)));
          if (aba === "itens" && k === 0) {
            const cor = css(corCluster(it.cluster, e.opcoes.coresCluster));
            if (acoes && editando === i) {
              td.innerHTML = `<span class="pt" style="background:${cor}"></span>`;
              const inp = el("input", { type: "text", class: "edit-inline", value: it.rotulo, "aria-label": "Novo nome do item" });
              let feito = false;
              const encerrar = async (salvar: boolean) => {
                if (feito) return;
                feito = true;
                const valor = inp.value.trim();
                editando = null;
                if (salvar && valor && valor !== M().itens[i]?.rotulo) await acoes.renomear(i, valor);
                pintar();
              };
              inp.onclick = (ev) => ev.stopPropagation();
              inp.onkeydown = (ev) => { ev.stopPropagation(); if (ev.key === "Enter") { ev.preventDefault(); void encerrar(true); } else if (ev.key === "Escape") { ev.preventDefault(); feito = true; editando = null; pintar(); } };
              inp.onblur = () => void encerrar(true);
              td.append(inp);
              setTimeout(() => { inp.focus(); inp.select(); }, 0);
            } else {
              td.innerHTML = `<span class="pt" style="background:${cor}"></span>${td.innerHTML}`;
              if ((contagemNomes.get(normalizarNome(it.rotulo)) ?? 0) > 1) td.insertAdjacentHTML("beforeend", ' <span class="dup-badge" title="Outro item tem este mesmo nome — use Mesclar para unir">repetido</span>');
            }
          } else if (aba === "itens" && k === 1 && acoes) {
            td.innerHTML = `<span class="pt" style="background:${css(corCluster(it.cluster, e.opcoes.coresCluster))}"></span>`;
            const s = el("select", { class: "cl-sel", "aria-label": `Cluster de ${it.rotulo}`, title: "Mover para outro cluster" });
            const add = (valor: string, texto: string, sel: boolean) => { const o = document.createElement("option"); o.value = valor; o.textContent = texto; o.selected = sel; s.append(o); };
            if (it.cluster === undefined) add("", "Sem cluster", true);
            for (const c of clusters) add(String(c), nomeDoCluster(e, c), it.cluster === c);
            if (it.cluster !== undefined) add("", "Sem cluster", false);
            s.onclick = (ev) => ev.stopPropagation();
            s.onchange = async () => { const valor = s.value; await acoes.mudarCluster(i, valor === "" ? undefined : Number(valor)); pintar(); };
            td.append(s);
          }
          tr.append(td);
        });
        if (aba === "itens" && acoes) {
          const td = el("td", { class: "acoes-td" });
          td.append(
            botaoAcao(ICONES.editar, "Renomear item", () => { editando = i; corpo(); }),
            botaoAcao(ICONES.mesclar, "Mesclar com sinônimos", async () => { editando = null; await acoes.mesclar(i); pintar(); }),
            botaoAcao(ICONES.lixeira, "Excluir item do mapa (Ctrl+Z desfaz)", async () => { editando = null; await acoes.excluir(i); pintar(); }),
          );
          tr.append(td);
        }
        if (aba === "itens") {
          tr.style.cursor = "pointer";
          tr.onclick = () => { if (editando !== null) return; fechar(); selecionar(i); };
        }
        tb.append(tr);
      }
      t.append(tb);
      area.append(t);
      if (idx.length > 1500) area.append(el("div", { class: "doc-m" }, `Mostrando 1500 de ${idx.length}. Use o filtro ou exporte o CSV.`));
      if (!idx.length) area.append(el("div", { class: "doc-m" }, "Nada encontrado."));
      area.scrollTop = rolagem;
      csv.onclick = async () => {
        const q = (s: string) => `"${s.replace(/"/g, '""')}"`;
        const linhas = [cols.map((c) => q(c.nome)).join(";"), ...idx.map((i) => cols.map((c) => { const v = c.valor(i); return v === undefined ? "" : typeof v === "number" ? String(v).replace(".", ",") : q(String(v)); }).join(";"))];
        await salvarArquivo(aba === "itens" ? "itens.csv" : "documentos.csv", "﻿" + linhas.join("\r\n"), "text/csv");
      };
    };
    corpo();
  };
  pintar();
  document.body.append(fundo);
  ativarModal(fundo);
}

/** Botão quadrado só de ícone (28 px), com dica e nome acessível. */
export function botaoIcone(icone: string, titulo: string, on?: () => void, extra = "", texto = ""): HTMLButtonElement {
  const b = el("button", { type: "button", class: "ib" + (texto ? " t" : "") + (extra ? " " + extra : ""), title: titulo, "aria-label": titulo }, icone + (texto ? `<span>${esc(texto)}</span>` : ""));
  if (on) b.onclick = on;
  return b;
}

/** Grupo segmentado de botões (ex.: PNG | SVG | CSV). */
export function grupoSeg(...bs: HTMLElement[]): HTMLElement {
  const g = el("span", { class: "seg", role: "group" });
  g.append(...bs);
  return g;
}

/** Ícone "i" que mostra ou esconde um texto explicativo (no lugar de parágrafos fixos). */
export function infoRecolhivel(texto: string): { btn: HTMLButtonElement; caixa: HTMLElement; definir: (t: string) => void } {
  const caixa = el("p", { class: "sobre info-txt" });
  caixa.hidden = true;
  const btn = botaoIcone(ICONES.info, "Sobre esta janela", () => { caixa.hidden = !caixa.hidden; btn.classList.toggle("ativo", !caixa.hidden); btn.setAttribute("aria-expanded", String(!caixa.hidden)); });
  btn.setAttribute("aria-expanded", "false");
  const definir = (t: string) => { caixa.innerHTML = t; btn.style.display = t ? "" : "none"; if (!t) caixa.hidden = true; };
  caixa.textContent = texto;
  definir(texto);
  return { btn, caixa, definir };
}

export function modalBase(titulo: string, opc: { x?: boolean; fechar?: () => void; info?: string } = {}) {
  const fundo = el("div", { class: "modal-fundo", role: "dialog", "aria-modal": "true", "aria-label": titulo });
  const cx = el("div", { class: "modal" });
  const cab = el("div", { class: "modal-cab" }, `<h3>${esc(titulo)}</h3><span class="modal-cab-esp"></span>`);
  const inf = infoRecolhivel(opc.info ?? "");
  cab.append(inf.btn);
  if (opc.x !== false) {
    const x = botaoIcone(ICONES.fechar, "Fechar (Esc)", () => (opc.fechar ? opc.fechar() : fundo.remove()), "modal-x");
    cab.append(x);
  }
  cx.append(cab, inf.caixa);
  fundo.append(cx);
  document.body.append(fundo);
  ativarModal(fundo);
  return { fundo, cx, cab, info: inf.definir };
}

/** Pede um texto ao usuário. Devolve null se cancelado. */
export function pedirTexto(titulo: string, inicial: string): Promise<string | null> {
  return new Promise((res) => {
    const { fundo, cx } = modalBase(titulo, { x: false });
    const inp = el("input", { type: "text", class: "largo", value: inicial });
    const rod = el("div", { class: "tabela-rodape" });
    const c = el("button", { type: "button", class: "b" }, "Cancelar");
    const ok = el("button", { type: "button", class: "b prim" }, "OK");
    const fim = (v: string | null) => { fundo.remove(); res(v); };
    c.onclick = () => fim(null);
    ok.onclick = () => fim(inp.value.trim());
    inp.onkeydown = (ev) => { if (ev.key === "Enter") fim(inp.value.trim()); if (ev.key === "Escape") fim(null); };
    fundo.onclick = (ev) => { if (ev.target === fundo) fim(null); };
    rod.append(c, ok);
    cx.append(inp, rod);
    inp.focus();
    inp.select();
  });
}

/** Escolhe os itens a mesclar com o item i e o rótulo final. */
export function escolherMesclagem(e: Estado, i: number): Promise<{ indices: number[]; rotulo: string } | null> {
  return new Promise((res) => {
    const m = e.mapa!;
    const { fundo, cx } = modalBase(`Mesclar com “${m.itens[i].rotulo}”`, { x: false, info: "Marque os itens que são sinônimos. Eles viram um só: documentos unidos e links recalculados. Dá para desfazer com Ctrl+Z." });
    const f = el("input", { type: "search", class: "largo", placeholder: "Filtrar itens…" });
    const lista = el("div", { class: "lista mescla-lista" });
    const marcados = new Set<number>();
    // sugestões: itens parecidos (um contém o outro) primeiro
    const base = m.itens[i].rotulo.toLowerCase();
    const parecido = (j: number) => { const r = m.itens[j].rotulo.toLowerCase(); return r.includes(base) || base.includes(r) || r.slice(0, 5) === base.slice(0, 5); };
    const pintar = () => {
      lista.innerHTML = "";
      const q = f.value.toLowerCase();
      const idx = m.itens.map((_, j) => j).filter((j) => j !== i && m.itens[j].rotulo.toLowerCase().includes(q)).sort((a, b) => Number(parecido(b)) - Number(parecido(a)) || m.itens[a].rotulo.localeCompare(m.itens[b].rotulo, "pt-BR"));
      for (const j of idx.slice(0, 300)) {
        const l = el("label", { class: "chk" }, `<input type="checkbox" ${marcados.has(j) ? "checked" : ""}> ${esc(m.itens[j].rotulo)}${parecido(j) ? ' <small style="color:#3b6df0">parecido</small>' : ""}`);
        l.querySelector("input")!.onchange = (ev) => { if ((ev.target as HTMLInputElement).checked) marcados.add(j); else marcados.delete(j); };
        lista.append(l);
      }
    };
    f.oninput = pintar;
    pintar();
    const rot = el("input", { type: "text", class: "largo", value: m.itens[i].rotulo, "aria-label": "Rótulo final" });
    const rod = el("div", { class: "tabela-rodape" });
    const c = el("button", { type: "button", class: "b" }, "Cancelar");
    const ok = el("button", { type: "button", class: "b prim" }, "Mesclar");
    const fim = (v: { indices: number[]; rotulo: string } | null) => { fundo.remove(); res(v); };
    c.onclick = () => fim(null);
    ok.onclick = () => fim(marcados.size ? { indices: [...marcados], rotulo: rot.value.trim() } : null);
    fundo.onclick = (ev) => { if (ev.target === fundo) fim(null); };
    rod.append(c, ok);
    cx.append(f, lista, el("div", { class: "sobre" }, "Rótulo do item resultante:"), rot, rod);
  });
}

export type EscolhaRenomeacao = { acao: "mesclar"; indice: number } | { acao: "renomear" };

const MOTIVO_PARECIDO: Record<NomeParecido["motivo"], string> = {
  igual: "mesmo nome (ignorando maiúsculas e acentos)",
  plural: "singular/plural",
  contido: "um nome contém o outro",
  parecido: "grafia muito parecida",
};

/**
 * Quando o novo rótulo coincide ou se parece com outro item, mostra o efeito de cada escolha nas métricas
 * e deixa mesclar os dois (união de documentos e links) ou só renomear (mantém separados, nada muda).
 */
export function escolherRenomeacao(e: Estado, i: number, novo: string, candidatos: NomeParecido[]): Promise<EscolhaRenomeacao | null> {
  return new Promise((res) => {
    const m = e.mapa!;
    const item = m.itens[i];
    const temIgual = candidatos.some((c) => c.motivo === "igual");
    const { fundo, cx } = modalBase(temIgual ? "Nome já existe na rede" : "Nome parecido com outro item", {
      fechar: () => fim(null),
      info: "As métricas vêm dos links e dos documentos, não do rótulo. Só renomear não altera nenhum número, mesmo criando nomes repetidos; mesclar une os documentos, recalcula os links e atualiza as análises. Dá para desfazer com Ctrl+Z.",
    });
    const fim = (v: EscolhaRenomeacao | null) => { fundo.remove(); res(v); };
    cx.append(el("p", { class: "sobre dup-intro" }, `Você está renomeando <b>${esc(item.rotulo)}</b> para <b>${esc(novo)}</b>.`));
    const lista = el("div", { class: "dup-lista", role: "radiogroup", "aria-label": "Itens com nome igual ou parecido" });
    let escolhido = candidatos[0].indice;
    candidatos.forEach((c, k) => {
      const alvo = m.itens[c.indice];
      const nLinks = m.links.filter((l) => l.a === c.indice || l.b === c.indice).length;
      const nDocs = alvo.docs?.length;
      const opt = el("label", { class: "dup-opt" }, `<input type="radio" name="dup-item" value="${c.indice}" ${k === 0 ? "checked" : ""}> <span class="dup-txt"><b>${esc(c.rotulo)}</b><small>${esc(MOTIVO_PARECIDO[c.motivo])}${nDocs !== undefined ? ` · ${nDocs} documento${nDocs === 1 ? "" : "s"}` : ""} · ${nLinks} link${nLinks === 1 ? "" : "s"}</small></span>`);
      opt.querySelector("input")!.onchange = () => { escolhido = c.indice; atualizar(); };
      lista.append(opt);
    });
    const efeito = el("div", { class: "dup-efeito" });
    const atualizar = () => {
      const c = candidatos.find((x) => x.indice === escolhido)!;
      const alvo = m.itens[c.indice];
      const prev = atualizarPesosDeLigacao(mesclarItens(m, [c.indice, i], alvo.rotulo));
      const a = estatisticas(m), b = estatisticas(prev);
      const destino = c.indice > i ? c.indice - 1 : c.indice;
      const di = item.docs?.length, da = alvo.docs?.length, dj = prev.itens[destino]?.docs?.length;
      const parteDocs = di !== undefined && da !== undefined && dj !== undefined
        ? di === da && da === dj ? ` Documentos: os ${dj} mesmos.` : ` Documentos: ${di} + ${da} → ${dj}.`
        : "";
      efeito.innerHTML =
        `<p><b>Mesclar com “${esc(c.rotulo)}”</b> — une os documentos e recalcula os links:${parteDocs} <b>${a.itens} → ${b.itens} itens</b>, <b>${a.links} → ${b.links} links</b>. O resultado herda o cluster de “${esc(c.rotulo)}”; pesos, tamanho dos nós, silhueta, Q e pontes são recalculados.</p>` +
        `<p><b>Só renomear</b> — mantém os dois itens separados: <b>${a.itens} itens e ${a.links} links</b>; nenhuma métrica muda${c.motivo === "igual" ? " (ficam dois itens com o mesmo nome)" : ""}.</p>`;
    };
    const rod = el("div", { class: "tabela-rodape" });
    const cancelar = el("button", { type: "button", class: "b" }, "Cancelar");
    const soRenomear = el("button", { type: "button", class: "b" + (temIgual ? "" : " prim"), title: "Mantém dois itens separados; as métricas não mudam" }, "Só renomear");
    const mesclar = el("button", { type: "button", class: "b" + (temIgual ? " prim" : ""), title: "Une os dois itens em um só e recalcula as métricas" }, "Mesclar e unir");
    cancelar.onclick = () => fim(null);
    soRenomear.onclick = () => fim({ acao: "renomear" });
    mesclar.onclick = () => fim({ acao: "mesclar", indice: escolhido });
    fundo.onclick = (ev) => { if (ev.target === fundo) fim(null); };
    rod.append(cancelar, soRenomear, mesclar);
    cx.append(lista, efeito, rod);
    atualizar();
    setTimeout(() => (temIgual ? mesclar : soRenomear).focus(), 0);
  });
}

/** Janela "Como ler este mapa". */
export function abrirAjuda(html: string, receita?: string) {
  const fim = () => { fundo.remove(); document.removeEventListener("keydown", tecla); };
  const { fundo, cx, cab } = modalBase("Como ler este mapa", { fechar: fim });
  cx.classList.add("ajuda-modal");
  cx.append(el("div", { class: "ajuda-corpo" }, html));
  if (receita) {
    const b = el("button", { type: "button", class: "b prim ajuda-copia", title: "Copiar os critérios deste mapa em texto corrido, para o método do artigo ou da tese" }, "Copiar receita");
    b.onclick = async () => {
      let ok = false;
      try { await navigator.clipboard.writeText(receita); ok = true; } catch { /* tenta o método antigo */ }
      if (!ok) {
        const t = el("textarea", { style: "position:fixed;left:-9999px;top:0" });
        t.value = receita;
        document.body.append(t);
        t.select();
        try { ok = document.execCommand("copy"); } catch { ok = false; }
        t.remove();
      }
      b.textContent = ok ? "Receita copiada" : "Não foi possível copiar";
      setTimeout(() => (b.textContent = "Copiar receita"), 2200);
    };
    cab.insertBefore(b, cab.querySelector(".modal-x"));
  }
  const tecla = (ev: KeyboardEvent) => { if (ev.key === "Escape") fim(); };
  document.addEventListener("keydown", tecla);
  fundo.onclick = (ev) => { if (ev.target === fundo) fim(); };
}

/** Acessibilidade das janelas: foco inicial, Esc fecha, Tab circula, foco volta a quem abriu. */
export function ativarModal(fundo: HTMLElement) {
  const previo = document.activeElement as HTMLElement | null;
  const focaveis = () =>
    [...fundo.querySelectorAll<HTMLElement>('input:not([type=hidden]),select,button:not(:disabled),textarea,a[href],[tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent !== null);
  fundo.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") {
      ev.stopPropagation();
      const b = fundo.querySelector<HTMLElement>("button.modal-x") ?? [...fundo.querySelectorAll("button")].find((x) => /^(Cancelar|Fechar|Entendi)$/.test(x.textContent?.trim() ?? ""));
      if (b) b.click(); else fundo.remove();
    } else if (ev.key === "Tab") {
      const f = focaveis();
      if (!f.length) return;
      const i = f.indexOf(document.activeElement as HTMLElement);
      if (ev.shiftKey && i <= 0) { ev.preventDefault(); f[f.length - 1].focus(); }
      else if (!ev.shiftKey && i === f.length - 1) { ev.preventDefault(); f[0].focus(); }
    }
  });
  const obs = new MutationObserver(() => {
    if (!fundo.isConnected) {
      obs.disconnect();
      // Devolve o foco só depois que o próximo tick fecha; se outra janela abriu (ex.: aviso de nome repetido), não mexe no foco.
      setTimeout(() => {
        if (document.querySelector(".modal-fundo")) return;
        (previo?.isConnected ? previo : document.querySelector<HTMLElement>("canvas[role=img]"))?.focus?.();
      }, 0);
    }
  });
  obs.observe(document.body, { childList: true });
  setTimeout(() => {
    const f = fundo.querySelector<HTMLElement>("input[type=text],input[type=search],input[type=number],select") ?? focaveis()[0];
    f?.focus();
  }, 0);
}
