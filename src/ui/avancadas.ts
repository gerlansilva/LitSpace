import { intermediacao, picosKleinberg, silhueta, type Pico } from "../core/analises";
import { modularidade } from "../core/cluster";
import type { Mapa } from "../core/tipos";
import { modalBase } from "./detalhes";
import { nomeDoCluster, type Estado } from "./estado";
import { corCluster, css } from "./paletas";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const norm = (t: string) => " " + t.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, " ").trim() + " ";

/** Documentos de cada item: usa os do próprio item, ou procura o rótulo no texto dos registros. */
export function docsPorItem(m: Mapa): number[][] {
  const regs = m.registros;
  if (!regs) return m.itens.map((i) => i.docs ?? []);
  const textos = regs.map((r) => norm([r.titulo, r.resumo, ...r.palavrasAutor, ...r.palavrasIndice, ...r.autores, r.fonte].join(" ; ")));
  return m.itens.map((i) => {
    if (i.docs?.length) return i.docs;
    const alvo = norm(i.rotulo);
    if (alvo.trim().length < 3) return [];
    const ds: number[] = [];
    textos.forEach((t, d) => { if (t.includes(alvo)) ds.push(d); });
    return ds;
  });
}

interface DadosTempo {
  anos: number[];
  totalPorAno: number[];
  docs: number[][];
  porAno: number[][]; // item × ano
  media: (number | null)[];
}

function dadosTempo(m: Mapa): DadosTempo | null {
  const regs = m.registros;
  if (!regs) return null;
  const com = regs.map((r) => r.ano).filter((a): a is number => typeof a === "number");
  if (com.length < 5) return null;
  const a0 = Math.min(...com), a1 = Math.max(...com);
  const anos = Array.from({ length: a1 - a0 + 1 }, (_, k) => a0 + k);
  const totalPorAno = anos.map((a) => com.filter((x) => x === a).length);
  const docs = docsPorItem(m);
  const porAno = docs.map((ds) => { const v = new Array(anos.length).fill(0); for (const d of ds) { const a = regs[d].ano; if (typeof a === "number") v[a - a0]++; } return v; });
  const media = porAno.map((v) => { const t = v.reduce((x, y) => x + y, 0); return t ? v.reduce((s, c, k) => s + c * anos[k], 0) / t : null; });
  return { anos, totalPorAno, docs, porAno, media };
}

/**
 * Linha do tempo por cluster: uma faixa por cluster e uma linha por item, com uma bolha em cada ano em que o item
 * aparece (tamanho = nº de documentos naquele ano) e um traço ligando o primeiro ao último ano. Os itens ficam em
 * ordem de primeira aparição, então o que é antigo e o que é recente salta aos olhos.
 */
function linhaDoTempo(e: Estado, t: DadosTempo): string {
  const m = e.mapa!;
  const W = 1100, ml = 210, mr = 24, topo = 34, lin = 19, porCluster = 14;
  const a0 = t.anos[0], a1 = t.anos[t.anos.length - 1];
  const x = (a: number) => ml + ((a - a0 + 0.5) / (a1 - a0 + 1)) * (W - ml - mr);
  const peso = (i: number) => m.itens[i].pesos[e.opcoes.peso || m.nomesPesos[0]] ?? 1;
  const clusters = [...new Set(m.itens.map((i) => i.cluster).filter((c): c is number => c !== undefined))].sort((a, b) => a - b);
  const cinza = "#98a2b3";
  const faixas: { c: number; idx: number[]; y0: number; alt: number }[] = [];
  let y = topo;
  for (const c of clusters) {
    const todos = m.itens.map((_, i) => i).filter((i) => m.itens[i].cluster === c && t.media[i] !== null);
    if (!todos.length) continue;
    const idx = todos.sort((p, q) => peso(q) - peso(p)).slice(0, porCluster).sort((p, q) => primeiro(t, p) - primeiro(t, q) || peso(q) - peso(p));
    const alt = 28 + idx.length * lin;
    faixas.push({ c, idx, y0: y, alt });
    y += alt + 6;
  }
  const H = y + 4;
  const maxN = Math.max(1, ...faixas.flatMap((f) => f.idx.flatMap((i) => t.porAno[i])));
  const raio = (n: number) => 2.2 + 5.6 * Math.sqrt(n / maxN);
  const partes: string[] = [`<svg viewBox="0 0 ${W} ${H}" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="Inter,system-ui,sans-serif">`];
  const passo = Math.max(1, Math.ceil((a1 - a0 + 1) / 16));
  for (let a = a0; a <= a1; a += passo) partes.push(`<line x1="${x(a)}" y1="${topo - 6}" x2="${x(a)}" y2="${H - 2}" stroke="#eef0f3"/><text x="${x(a)}" y="${topo - 14}" font-size="11" text-anchor="middle" fill="#667085">${a}</text>`);
  for (const f of faixas) {
    const cor = css(corCluster(f.c, e.opcoes.coresCluster));
    const total = m.itens.filter((i) => i.cluster === f.c).length;
    partes.push(`<rect x="0" y="${f.y0}" width="${W}" height="${f.alt}" rx="8" fill="${cor}" fill-opacity="0.07"/><rect x="0" y="${f.y0}" width="4" height="${f.alt}" rx="2" fill="${cor}"/><text x="14" y="${f.y0 + 19}" font-size="12.5" font-weight="600" fill="${cor}">${esc(nomeDoCluster(e, f.c).slice(0, 44))}</text><text x="${W - mr}" y="${f.y0 + 19}" font-size="11" text-anchor="end" fill="#667085">${total > f.idx.length ? `${f.idx.length} de ${total} itens` : `${total} itens`}</text>`);
    f.idx.forEach((i, k) => {
      const yy = f.y0 + 28 + k * lin + lin / 2 - 2;
      const anos = t.porAno[i].map((n, j) => [t.anos[j], n] as const).filter(([, n]) => n > 0);
      const ini = anos[0][0], fim = anos[anos.length - 1][0];
      partes.push(`<text x="${ml - 10}" y="${yy + 4}" font-size="11" text-anchor="end" fill="#344054">${esc(m.itens[i].rotulo.slice(0, 30))}</text>`);
      partes.push(`<line x1="${x(a0 - 0.5)}" x2="${x(a1 + 0.5)}" y1="${yy}" y2="${yy}" stroke="#eef0f3"/>`);
      if (fim > ini) partes.push(`<line x1="${x(ini)}" x2="${x(fim)}" y1="${yy}" y2="${yy}" stroke="${cor}" stroke-opacity="0.45" stroke-width="2"/>`);
      for (const [a, n] of anos) partes.push(`<circle cx="${x(a)}" cy="${yy}" r="${raio(n)}" fill="${cor}" fill-opacity="0.88" stroke="#fff" stroke-width="1"><title>${esc(m.itens[i].rotulo)}, ${a}: ${n} documento${n > 1 ? "s" : ""}</title></circle>`);
    });
  }
  void cinza;
  partes.push("</svg>");
  return partes.join("");
}

function primeiro(t: DadosTempo, i: number): number {
  const k = t.porAno[i].findIndex((n) => n > 0);
  return k < 0 ? Infinity : t.anos[k];
}

function minibarras(v: number[], p: Pico[], anos: number[]): string {
  const w = 120, h = 24, max = Math.max(...v, 1), bw = w / v.length;
  const dentro = (a: number) => p.some((q) => a >= q.inicio && a <= q.fim);
  return `<svg width="${w}" height="${h}">${v.map((c, k) => `<rect x="${k * bw}" y="${h - (c / max) * (h - 2)}" width="${Math.max(1, bw - 1)}" height="${(c / max) * (h - 2)}" fill="${dentro(anos[k]) ? "#e5484d" : "#98a2b3"}"/>`).join("")}</svg>`;
}

export type AbaAv = "tempo" | "picos" | "qualidade" | "pontes";

export function abrirAnalises(e: Estado, aba: AbaAv = "tempo") {
  const m = e.mapa;
  if (!m) return;
  const { fundo, cx } = modalBase("Análises avançadas");
  cx.classList.add("separados-modal");
  const fim = () => { fundo.remove(); document.removeEventListener("keydown", tecla); };
  const tecla = (ev: KeyboardEvent) => { if (ev.key === "Escape") fim(); };
  document.addEventListener("keydown", tecla);
  fundo.onclick = (ev) => { if (ev.target === fundo) fim(); };
  const abas = document.createElement("div");
  abas.className = "tabela-abas";
  const corpo = document.createElement("div");
  cx.append(abas, corpo);
  const nomes: [AbaAv, string][] = [["tempo", "Linha do tempo"], ["picos", "Picos de atividade"], ["qualidade", "Qualidade dos clusters"], ["pontes", "Itens-ponte"]];
  let tempo: DadosTempo | null | undefined;
  const dadosT = () => (tempo === undefined ? (tempo = dadosTempo(m)) : tempo);
  const semAnos = '<p class="sobre">Esta análise precisa de documentos com ano de publicação (mapas criados a partir de Scopus, Web of Science, RIS ou OpenAlex).</p>';

  const mostrar = (a: AbaAv) => {
    abas.innerHTML = "";
    for (const [k, nome] of nomes) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "b" + (k === a ? " prim" : ""); b.textContent = nome;
      b.onclick = () => mostrar(k);
      abas.append(b);
    }
    if (a === "tempo") {
      const t = dadosT();
      corpo.innerHTML = t ? `<p class="sobre">Cada faixa é um cluster e cada linha é um item, em ordem de primeira aparição. As bolhas marcam os anos em que o item aparece (tamanho = nº de documentos naquele ano) e o traço liga o primeiro ao último ano. Em cada cluster aparecem os itens de maior peso.</p>${linhaDoTempo(e, t)}` : semAnos;
    } else if (a === "picos") {
      const t = dadosT();
      if (!t) { corpo.innerHTML = semAnos; return; }
      const linhas = m.itens.map((it, i) => ({ it, i, p: picosKleinberg(t.anos, t.porAno[i], t.totalPorAno) })).filter((x) => x.p.length).sort((x, y) => Math.max(...y.p.map((q) => q.peso)) - Math.max(...x.p.map((q) => q.peso)));
      corpo.innerHTML = `<p class="sobre">Itens cuja frequência subiu de forma abrupta em certo período, em relação ao total de documentos de cada ano (método de Kleinberg, 2002). As barras vermelhas marcam o pico.</p>` + (linhas.length ? `<div class="tabela-area"><table class="tabela"><thead><tr><th>Item</th><th>Cluster</th><th>Período do pico</th><th>Força</th><th>Documentos por ano</th></tr></thead><tbody>${linhas.slice(0, 80).map(({ it, i, p }) => { const q = p.reduce((a, b) => (b.peso > a.peso ? b : a)); return `<tr><td>${esc(it.rotulo)}</td><td><span class="pt" style="background:${css(corCluster(it.cluster ?? 0, e.opcoes.coresCluster))}"></span>${esc(nomeDoCluster(e, it.cluster))}</td><td class="num">${q.inicio}–${q.fim}</td><td class="num">${q.peso.toFixed(1)}</td><td>${minibarras(t.porAno[i], p, t.anos)}</td></tr>`; }).join("")}</tbody></table></div>` : '<p class="sobre">Nenhum item teve pico nítido neste conjunto.</p>');
    } else if (a === "qualidade") {
      const s = silhueta(m);
      const q = modularidade(m.links, m.itens.map((i) => i.cluster ?? 0), 1);
      const lin = [...s.porCluster].sort((x, y) => y[1].media - x[1].media);
      corpo.innerHTML = `<p class="sobre">Silhueta geral: <b>${s.geral.toFixed(2)}</b> · Modularidade (Q): <b>${q.toFixed(2)}</b>. Silhueta perto de 1 indica cluster coeso e bem separado; perto de 0, cluster misturado com os vizinhos; negativa, itens que parecem pertencer a outro cluster.</p><div class="tabela-area"><table class="tabela"><thead><tr><th>Cluster</th><th>Itens</th><th>Silhueta</th><th></th></tr></thead><tbody>${lin.map(([c, v]) => `<tr><td><span class="pt" style="background:${css(corCluster(c, e.opcoes.coresCluster))}"></span>${esc(nomeDoCluster(e, c))}</td><td class="num">${v.itens}</td><td class="num">${v.media.toFixed(2)}</td><td><div style="height:8px;width:${Math.max(2, Math.round(Math.max(0, v.media) * 140))}px;background:${css(corCluster(c, e.opcoes.coresCluster))};border-radius:4px"></div></td></tr>`).join("")}</tbody></table></div>`;
    } else {
      const b = intermediacao(m);
      const outros = m.itens.map(() => new Set<number>());
      for (const l of m.links) { const ca = m.itens[l.a].cluster, cb = m.itens[l.b].cluster; if (ca !== undefined && cb !== undefined && ca !== cb) { outros[l.a].add(cb); outros[l.b].add(ca); } }
      const top = b.map((v, i) => ({ v, i })).filter((x) => x.v > 0 && outros[x.i].size >= 1).sort((x, y) => y.v - x.v).slice(0, 25);
      corpo.innerHTML = `<p class="sobre">Itens por onde passam os caminhos mais curtos entre outros itens (intermediação). Costumam ligar temas diferentes e indicam pontos de articulação entre clusters.</p><div class="tabela-area"><table class="tabela"><thead><tr><th>Item</th><th>Cluster</th><th>Intermediação</th><th>Clusters ligados</th></tr></thead><tbody>${top.map(({ v, i }) => `<tr><td>${esc(m.itens[i].rotulo)}</td><td><span class="pt" style="background:${css(corCluster(m.itens[i].cluster ?? 0, e.opcoes.coresCluster))}"></span>${esc(nomeDoCluster(e, m.itens[i].cluster))}</td><td class="num">${v.toFixed(2)}</td><td class="num">${outros[i].size}</td></tr>`).join("")}</tbody></table></div>`;
    }
  };
  mostrar(aba);
}
