import { centralidadeAutovetor, intermediacao, pageRank, picosKleinberg, silhueta, type Pico } from "../core/analises";
import { modularidade } from "../core/cluster";
import type { Mapa } from "../core/tipos";
import { botaoIcone, grupoSeg, modalBase } from "./detalhes";
import { ICONES } from "./icones";
import { nomeDoCluster, type Estado } from "./estado";
import { corCluster, css } from "./paletas";
import { svgParaPng } from "./metricas";
import { salvarArquivo } from "./arquivos";
import { anoDoRotulo, layoutTimeline } from "../core/timeline";
import { layoutTimezone } from "../core/timezone";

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

function entradaTL(e: Estado, t: DadosTempo) {
  const m = e.mapa!;
  const refs = (m.config?.analise ?? "").startsWith("cocitacao");
  const pesoNome = e.opcoes.peso || m.nomesPesos[0];
  const bursts = m.itens.map((_, i) => { const p = picosKleinberg(t.anos, t.porAno[i], t.totalPorAno); return p.length ? Math.max(...p.map((q) => q.peso)) : 0; });
  const itens = m.itens.map((it, i) => {
    const pri = primeiro(t, i);
    const ano = (refs ? anoDoRotulo(it.rotulo) : null) ?? (Number.isFinite(pri) ? pri : t.media[i] !== null ? Math.round(t.media[i]!) : null);
    return { ano, cluster: it.cluster, peso: it.pesos[pesoNome] ?? 1, rotulo: it.rotulo, burst: bursts[i] };
  });
  return { itens, bursts };
}

/** Zonas de tempo (estilo CiteSpace Timezone): uma coluna por ano, itens na zona do ano de origem, ligações entre colunas. */
function figuraTimezone(e: Estado, t: DadosTempo): string | null {
  const m = e.mapa!;
  const { itens, bursts } = entradaTL(e, t);
  const W = 1180, ml = 30, mr = 20, topo = 40;
  const nAnos = (() => { const a = itens.map((i) => i.ano).filter((x): x is number => x !== null); return a.length ? Math.max(...a) - Math.min(...a) + 1 : 1; })();
  const L = layoutTimezone({ itens, links: m.links }, { W, H: Math.max(520, Math.min(900, 380 + m.itens.length * 3)), ml, mr, topo, maxLinks: 800, rotulosPorZona: nAnos > 30 ? 1 : 2 });
  if (!L) return null;
  const cor = (c: number) => css(corCluster(c, e.opcoes.coresCluster));
  const f = 'font-family="Open Sans, Inter, Arial, sans-serif"';
  const bMax = Math.max(1e-9, ...bursts);
  const passo = Math.max(1, Math.ceil(L.anos.length / 20));
  const o: string[] = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${L.H}" width="${W}" height="${L.H}"><rect width="${W}" height="${L.H}" fill="#fff"/>`];
  L.anos.forEach((a, k) => {
    const x0 = L.xAno(a) - L.larguraZona / 2;
    if (k % 2 === 0) o.push(`<rect x="${x0.toFixed(1)}" y="${topo - 6}" width="${L.larguraZona.toFixed(1)}" height="${L.H - topo + 2}" fill="#f6f8fb"/>`);
    if (k % passo === 0) o.push(`<text x="${L.xAno(a).toFixed(1)}" y="${topo - 14}" text-anchor="middle" ${f} font-size="11.5" font-weight="700" fill="#1f2937">${a}</text>`);
  });
  for (const l of [...L.links].sort((p, q) => +q.entre - +p.entre)) o.push(`<path d="${l.d}" fill="none" stroke="${cor(l.cor)}" stroke-opacity="${l.entre ? (l.op * 0.7).toFixed(2) : l.op.toFixed(2)}" stroke-width="${l.larg.toFixed(2)}"/>`);
  for (const n of L.nos) o.push(`<circle cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="${n.r.toFixed(1)}" fill="${cor(n.cluster)}" fill-opacity="0.82"><title>${esc(m.itens[n.i].rotulo)} · ${n.ano}</title></circle>`);
  for (const n of L.nos) if (n.burst > 0) o.push(`<circle cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="${(n.r + 2.6).toFixed(1)}" fill="none" stroke="#d64545" stroke-width="${(0.9 + 1.6 * n.burst / bMax).toFixed(2)}"/>`);
  for (const r of L.rotulos) o.push(`<text x="${r.x.toFixed(1)}" y="${r.y.toFixed(1)}" text-anchor="middle" ${f} font-size="10.5" font-weight="${r.forte ? 700 : 400}" fill="${r.forte ? "#111827" : "#4b5563"}">${esc(r.texto)}</text>`);
  return o.join("") + "</svg>";
}

/** Timeline por cluster (estilo CiteSpace): uma faixa por cluster, itens no ano de origem, arcos entre itens ligados, anéis vermelhos nos picos. */
function figuraTimeline(e: Estado, t: DadosTempo): string | null {
  const m = e.mapa!;
  const refs = (m.config?.analise ?? "").startsWith("cocitacao");
  const pesoNome = e.opcoes.peso || m.nomesPesos[0];
  const bursts = m.itens.map((_, i) => { const p = picosKleinberg(t.anos, t.porAno[i], t.totalPorAno); return p.length ? Math.max(...p.map((q) => q.peso)) : 0; });
  const itens = m.itens.map((it, i) => {
    const pri = primeiro(t, i);
    const ano = (refs ? anoDoRotulo(it.rotulo) : null) ?? (Number.isFinite(pri) ? pri : t.media[i] !== null ? Math.round(t.media[i]!) : null);
    return { ano, cluster: it.cluster, peso: it.pesos[pesoNome] ?? 1, rotulo: it.rotulo, burst: bursts[i] };
  });
  const W = 1180, ml = 40, mr = 240, topo = 40;
  const L = layoutTimeline({ itens, links: m.links }, { W, ml, mr, topo, maxArcos: 600, rotulosPorCluster: 3 });
  if (!L) return null;
  const cor = (c: number) => css(corCluster(c, e.opcoes.coresCluster));
  const f = 'font-family="Open Sans, Inter, Arial, sans-serif"';
  const bMax = Math.max(1e-9, ...bursts);
  const xa0 = L.xAno(L.anos[0]);
  const passo = Math.max(1, Math.ceil(L.anos.length / 18));
  const o: string[] = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${L.H}" width="${W}" height="${L.H}"><rect width="${W}" height="${L.H}" fill="#fff"/>`];
  L.anos.forEach((a, k) => { if (k % passo) return; const x = L.xAno(a); o.push(`<line x1="${x}" x2="${x}" y1="${topo - 8}" y2="${L.H - 4}" stroke="#eceff4"/><text x="${x}" y="${topo - 14}" text-anchor="middle" ${f} font-size="11.5" font-weight="700" fill="#1f2937">${a}</text>`); });
  for (const fx of L.faixas) o.push(`<line x1="${xa0 - 18}" x2="${W - mr + 6}" y1="${fx.y}" y2="${fx.y}" stroke="${cor(fx.cluster)}" stroke-opacity="0.45"/><text x="${W - mr + 16}" y="${fx.y + 4}" ${f} font-size="13" font-weight="700" fill="${cor(fx.cluster)}">#${fx.cluster} ${esc(cortaNome(nomeDoCluster(e, fx.cluster), 27))}</text>`);
  for (const a of [...L.arcos].sort((p, q) => +q.entre - +p.entre)) o.push(`<path d="${a.d}" fill="none" stroke="${cor(a.cor)}" stroke-opacity="${a.entre ? a.op * 0.7 : a.op}" stroke-width="${a.larg.toFixed(2)}"/>`);
  for (const n of L.nos) o.push(`<circle cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="${n.r.toFixed(1)}" fill="${cor(n.cluster)}" fill-opacity="0.85"><title>${esc(m.itens[n.i].rotulo)} · ${n.ano}</title></circle>`);
  for (const n of L.nos) if (n.burst > 0) o.push(`<circle cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="${(n.r + 2.6).toFixed(1)}" fill="none" stroke="#d64545" stroke-width="${(0.9 + 1.6 * n.burst / bMax).toFixed(2)}"/>`);
  for (const r of L.rotulos) o.push(`<text x="${r.x.toFixed(1)}" y="${r.y.toFixed(1)}" text-anchor="${r.ancora}" ${f} font-size="10.5" font-weight="${r.forte ? 700 : 400}" fill="${r.forte ? "#111827" : "#4b5563"}">${esc(r.texto)}</text>`);
  return o.join("") + "</svg>";
}

const cortaNome = (t: string, n: number) => (t.length > n ? t.slice(0, n - 1) + "…" : t);

function dimensionada(svg: string): string {
  const v = /viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"/.exec(svg)!;
  return svg.replace(/<svg [^>]*>/, (tag) => `<svg width="${v[1]}" height="${v[2]}" ` + tag.slice(5).replace(/ (width|height)="[^"]*"/g, ""));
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


interface LinhaPico { rotulo: string; doi?: string; anoRef: number | null; peso: number; inicio: number; fim: number; }

function linhasDePicos(m: Mapa, t: DadosTempo, n: number): LinhaPico[] {
  const r: LinhaPico[] = [];
  m.itens.forEach((it, i) => {
    const p = picosKleinberg(t.anos, t.porAno[i], t.totalPorAno);
    if (!p.length) return;
    const q = p.reduce((a, b) => (b.peso > a.peso ? b : a));
    const ano = /\((\d{4})\)/.exec(it.rotulo);
    r.push({ rotulo: it.descricao ?? it.rotulo, doi: it.url, anoRef: ano ? +ano[1] : null, peso: q.peso, inicio: q.inicio, fim: q.fim });
  });
  return r.sort((a, b) => b.peso - a.peso).slice(0, n);
}

/** Figura no estilo "Top N com os maiores picos de citação": referência, ano, força, início, fim e linha do tempo. */
function figuraPicos(linhas: LinhaPico[], anos: number[], titulo: string): string {
  const L = 1160, ml = 12, colRef = 620, x1 = ml + colRef + 8, cAno = x1 + 34, cFor = cAno + 62, cIni = cFor + 48, cFim = cIni + 48, gx = cFim + 24, gw = L - gx - 16;
  const topo = 64, lh = 22, H = topo + linhas.length * lh + 56;
  const a0 = anos[0], a1 = anos[anos.length - 1];
  const X = (a: number) => gx + ((a - a0) / Math.max(1, a1 - a0)) * gw;
  const cor = { texto: "#1f2937", suave: "#6b7280", linha: "#c9d3e3", ativa: "#4a90d9", pico: "#d64545", grade: "#e5e9f0" };
  const f = 'font-family="Inter, Arial, sans-serif"';
  const corta = (x: string, n = 100) => (x.length > n ? x.slice(0, n - 1) + "…" : x);
  const esc = (x: string) => x.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  let o = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L} ${H}" width="${L}" height="${H}"><rect width="${L}" height="${H}" fill="#fff"/>`;
  o += `<text x="${L / 2}" y="28" text-anchor="middle" ${f} font-size="17" font-weight="700" fill="${cor.texto}">${esc(titulo)}</text>`;
  const cab = (x: number, t: string, an = "end") => `<text x="${x}" y="${topo - 12}" text-anchor="${an}" ${f} font-size="11" font-weight="600" fill="${cor.suave}">${t}</text>`;
  o += cab(ml, "Referência", "start") + cab(cAno, "Ano") + cab(cFor, "Força") + cab(cIni, "Início") + cab(cFim, "Fim") + cab(gx, `${a0}`, "start") + cab(gx + gw, `${a1}`);
  o += `<line x1="${ml}" x2="${L - 16}" y1="${topo - 6}" y2="${topo - 6}" stroke="${cor.grade}"/>`;
  linhas.forEach((l, k) => {
    const y = topo + k * lh + lh / 2;
    if (k % 2 === 0) o += `<rect x="${ml - 4}" y="${y - lh / 2}" width="${L - 16}" height="${lh}" fill="#f8fafc"/>`;
    const doiTxt = l.doi ? ` <tspan fill="${cor.ativa}" text-decoration="underline">DOI</tspan>` : "";
    const txt = `<text x="${ml}" y="${y + 4}" ${f} font-size="10.5" fill="${cor.texto}">${esc(corta(l.rotulo.replace(/\s*\bhttps?:\/\/\S+$/, ""), l.doi ? 92 : 100))}${doiTxt}</text>`;
    o += l.doi ? `<a href="${esc(l.doi)}" target="_blank">${txt}</a>` : txt;
    o += `<text x="${cAno}" y="${y + 4}" text-anchor="end" ${f} font-size="11" fill="${cor.suave}">${l.anoRef ?? ""}</text>`;
    o += `<text x="${cFor}" y="${y + 4}" text-anchor="end" ${f} font-size="11" font-weight="700" fill="${cor.texto}">${l.peso.toFixed(1).replace(".", ",")}</text>`;
    o += `<text x="${cIni}" y="${y + 4}" text-anchor="end" ${f} font-size="11" fill="${cor.suave}">${l.inicio}</text><text x="${cFim}" y="${y + 4}" text-anchor="end" ${f} font-size="11" fill="${cor.suave}">${l.fim}</text>`;
    const ini = Math.min(a1, Math.max(a0, l.anoRef ?? a0));
    o += `<line x1="${X(a0)}" x2="${X(a1)}" y1="${y}" y2="${y}" stroke="${cor.linha}" stroke-width="2" stroke-linecap="round"/>`;
    o += `<line x1="${X(ini)}" x2="${X(a1)}" y1="${y}" y2="${y}" stroke="${cor.ativa}" stroke-width="2" stroke-linecap="round"/>`;
    o += `<line x1="${X(l.inicio)}" x2="${X(l.fim) + 3}" y1="${y}" y2="${y}" stroke="${cor.pico}" stroke-width="5" stroke-linecap="round"/>`;
  });
  const yl = topo + linhas.length * lh + 26;
  o += `<line x1="${gx}" x2="${gx + 28}" y1="${yl}" y2="${yl}" stroke="${cor.linha}" stroke-width="2"/><text x="${gx + 34}" y="${yl + 4}" ${f} font-size="10.5" fill="${cor.suave}">antes da publicação</text>`;
  o += `<line x1="${gx + 150}" x2="${gx + 178}" y1="${yl}" y2="${yl}" stroke="${cor.ativa}" stroke-width="2"/><text x="${gx + 184}" y="${yl + 4}" ${f} font-size="10.5" fill="${cor.suave}">período ativo</text>`;
  o += `<line x1="${gx + 270}" x2="${gx + 298}" y1="${yl}" y2="${yl}" stroke="${cor.pico}" stroke-width="5" stroke-linecap="round"/><text x="${gx + 304}" y="${yl + 4}" ${f} font-size="10.5" fill="${cor.suave}">pico (Kleinberg)</text>`;
  return o + "</svg>";
}

export type AbaAv = "tempo" | "picos" | "qualidade" | "pontes";

export function abrirAnalises(e: Estado, aba: AbaAv = "tempo") {
  let m = e.mapa;
  if (!m) return;
  const { fundo, cx, info } = modalBase("Análises avançadas", { fechar: () => fim() });
  cx.classList.add("separados-modal");
  const aoAtualizarMapa = () => { if (!e.mapa) return; m = e.mapa; tempo = undefined; mostrar(atual); };
  const fim = () => { fundo.remove(); document.removeEventListener("keydown", tecla); window.removeEventListener("litspace:mapa-atualizado", aoAtualizarMapa); };
  const tecla = (ev: KeyboardEvent) => { if (ev.key === "Escape" && [...document.querySelectorAll(".modal-fundo")].pop() === fundo) fim(); };
  document.addEventListener("keydown", tecla);
  window.addEventListener("litspace:mapa-atualizado", aoAtualizarMapa);
  fundo.onclick = (ev) => { if (ev.target === fundo) fim(); };
  const abas = document.createElement("div");
  abas.className = "tabela-abas";
  const acoesBox = document.createElement("span");
  acoesBox.className = "modal-cab-esp acoes-av";
  const corpo = document.createElement("div");
  cx.append(abas, corpo);
  const nomes: [AbaAv, string][] = [["tempo", "Tempo"], ["picos", "Picos"], ["qualidade", "Qualidade"], ["pontes", "Pontes"]];
  let tempo: DadosTempo | null | undefined;
  let atual: AbaAv = aba;
  let visaoTempo: "cluster" | "item" | "zona" = "cluster";
  const dadosT = () => (tempo === undefined ? (tempo = dadosTempo(m!)) : tempo);
  const semAnos = '<p class="sobre">Esta análise precisa de documentos com ano de publicação (mapas criados a partir de Scopus, Web of Science, RIS ou OpenAlex).</p>';

  const mostrar = (a: AbaAv) => {
    atual = a;
    const mapa = m;
    if (!mapa) return;
    abas.innerHTML = "";
    acoesBox.innerHTML = "";
    const TITULOS: Record<AbaAv, string> = { tempo: "Linha do tempo por cluster", picos: "Picos de atividade (Kleinberg)", qualidade: "Qualidade dos clusters (silhueta)", pontes: "Itens-ponte (intermediação)" };
    for (const [k, nome] of nomes) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "sb" + (k === a ? " ativa" : ""); b.textContent = nome; b.title = TITULOS[k]; b.setAttribute("aria-label", TITULOS[k]);
      b.setAttribute("aria-pressed", String(k === a));
      b.onclick = () => mostrar(k);
      abas.append(b);
    }
    abas.append(acoesBox);
    if (a === "tempo") {
      const t = dadosT();
      info("Visão por cluster: cada faixa é um cluster; cada círculo, um item no ano em que surge (tamanho = peso); arcos = ligações; anel vermelho = pico (Kleinberg). Visão por item: uma linha por item, com bolhas nos anos em que aparece.");
      if (!t) { corpo.innerHTML = semAnos; return; }
      const porCl = visaoTempo === "cluster" ? figuraTimeline(e, t) : visaoTempo === "zona" ? figuraTimezone(e, t) : null;
      const svg = porCl ?? linhaDoTempo(e, t);
      const alvo = visaoTempo !== "item" && !porCl ? "item" : visaoTempo;
      acoesBox.append(
        grupoSeg(
          Object.assign(botaoIcone(ICONES.clusters, "Por cluster", () => { visaoTempo = "cluster"; mostrar("tempo"); }), { className: "ib" + (alvo === "cluster" ? " ativo" : "") }),
          Object.assign(botaoIcone(ICONES.zonas, "Zonas de tempo", () => { visaoTempo = "zona"; mostrar("tempo"); }), { className: "ib" + (alvo === "zona" ? " ativo" : "") }),
          Object.assign(botaoIcone(ICONES.lista, "Por item", () => { visaoTempo = "item"; mostrar("tempo"); }), { className: "ib" + (alvo === "item" ? " ativo" : "") }),
        ),
        grupoSeg(
          botaoIcone(ICONES.imagem, "Figura PNG, 17 cm, 300 dpi", async () => void salvarArquivo(`${alvo === "zona" ? "timezone" : "timeline"}-17cm-300dpi.png`, await svgParaPng(dimensionada(svg), 17, 300), "image/png"), "", "PNG"),
          botaoIcone(ICONES.vetor, "Figura SVG (vetorial)", () => void salvarArquivo(`${alvo === "zona" ? "timezone" : "timeline"}.svg`, `<?xml version="1.0" encoding="UTF-8"?>\n${dimensionada(svg)}`, "image/svg+xml"), "", "SVG"),
        ),
      );
      corpo.innerHTML = alvo !== "item" ? `<div class="fig-timeline">${svg}</div>` : svg;
    } else if (a === "picos") {
      const t = dadosT();
      info("Itens cuja frequência subiu de forma abrupta em certo período, em relação ao total de documentos de cada ano (método de Kleinberg, 2002). Barras vermelhas: o pico.");
      if (!t) { corpo.innerHTML = semAnos; return; }
      const linhas = mapa.itens.map((it, i) => ({ it, i, p: picosKleinberg(t.anos, t.porAno[i], t.totalPorAno) })).filter((x) => x.p.length).sort((x, y) => Math.max(...y.p.map((q) => q.peso)) - Math.max(...x.p.map((q) => q.peso)));
      corpo.innerHTML = (linhas.length ? `<div class="tabela-area"><table class="tabela"><thead><tr><th>Item</th><th>Cluster</th><th>Período do pico</th><th>Força</th><th>Documentos por ano</th></tr></thead><tbody>${linhas.slice(0, 80).map(({ it, i, p }) => { const q = p.reduce((a, b) => (b.peso > a.peso ? b : a)); return `<tr><td>${esc(it.rotulo)}</td><td><span class="pt" style="background:${css(corCluster(it.cluster ?? 0, e.opcoes.coresCluster))}"></span>${esc(nomeDoCluster(e, it.cluster))}</td><td class="num">${q.inicio}–${q.fim}</td><td class="num">${q.peso.toFixed(1)}</td><td>${minibarras(t.porAno[i], p, t.anos)}</td></tr>`; }).join("")}</tbody></table></div>` : '<p class="sobre">Nenhum item teve pico nítido neste conjunto.</p>');
      if (linhas.length) {
        const topN = linhasDePicos(mapa, t, 25);
        const tit = mapa.config?.analise === "cocitacao" ? `As ${topN.length} referências com os maiores picos de citação` : `Os ${topN.length} itens com os maiores picos de frequência`;
        const svg = figuraPicos(topN, t.anos, tit);
        acoesBox.append(grupoSeg(
          botaoIcone(ICONES.imagem, "Figura PNG, 17 cm, 300 dpi", async () => void salvarArquivo("picos-17cm-300dpi.png", await svgParaPng(svg, 17, 300), "image/png"), "", "PNG"),
          botaoIcone(ICONES.vetor, "Figura SVG (vetorial)", () => void salvarArquivo("picos.svg", `<?xml version="1.0" encoding="UTF-8"?>\n${svg}`, "image/svg+xml"), "", "SVG"),
          botaoIcone(ICONES.csv, "Dados em CSV", () => void salvarArquivo("picos.csv", "referencia;ano;forca;inicio;fim;doi\n" + topN.map((x) => `"${x.rotulo.replace(/"/g, '""')}";${x.anoRef ?? ""};${x.peso.toFixed(2)};${x.inicio};${x.fim};${x.doi ?? ""}`).join("\n"), "text/csv"), "", "CSV"),
        ));
        const prev = document.createElement("div"); prev.className = "fig-picos"; prev.innerHTML = svg; corpo.prepend(prev);
      }
    } else if (a === "qualidade") {
      const s = silhueta(mapa);
      const q = modularidade(mapa.links, mapa.itens.map((i) => i.cluster ?? 0), 1);
      const lin = [...s.porCluster].sort((x, y) => y[1].media - x[1].media);
      info("Silhueta perto de 1: cluster coeso e bem separado; perto de 0: misturado com os vizinhos; negativa: itens que parecem de outro cluster.");
      corpo.innerHTML = `<div class="kpis kpis-s"><div class="kpi"><b>${s.geral.toFixed(2)}</b><span>silhueta geral</span></div><div class="kpi"><b>${q.toFixed(2)}</b><span>modularidade (Q)</span></div></div><div class="tabela-area"><table class="tabela"><thead><tr><th>Cluster</th><th>Itens</th><th>Silhueta</th><th></th></tr></thead><tbody>${lin.map(([c, v]) => `<tr><td><span class="pt" style="background:${css(corCluster(c, e.opcoes.coresCluster))}"></span>${esc(nomeDoCluster(e, c))}</td><td class="num">${v.itens}</td><td class="num">${v.media.toFixed(2)}</td><td><div style="height:8px;width:${Math.max(2, Math.round(Math.max(0, v.media) * 140))}px;background:${css(corCluster(c, e.opcoes.coresCluster))};border-radius:4px"></div></td></tr>`).join("")}</tbody></table></div>`;
    } else {
      const b = intermediacao(mapa), av = centralidadeAutovetor(mapa), pr = pageRank(mapa);
      const outros = mapa.itens.map(() => new Set<number>());
      for (const l of mapa.links) { const ca = mapa.itens[l.a].cluster, cb = mapa.itens[l.b].cluster; if (ca !== undefined && cb !== undefined && ca !== cb) { outros[l.a].add(cb); outros[l.b].add(ca); } }
      const top = b.map((v, i) => ({ v, i })).filter((x) => x.v > 0 && outros[x.i].size >= 1).sort((x, y) => y.v - x.v).slice(0, 25);
      info("Itens por onde passam os caminhos mais curtos entre outros itens (intermediação). Costumam ligar temas diferentes e indicam articulação entre clusters. Autovetor: ligado a itens que também são bem ligados. PageRank: importância pela estrutura da rede.");
      corpo.innerHTML = `<div class="tabela-area"><table class="tabela"><thead><tr><th>Item</th><th>Cluster</th><th>Intermediação</th><th>Autovetor</th><th>PageRank</th><th>Clusters ligados</th></tr></thead><tbody>${top.map(({ v, i }) => `<tr><td>${esc(mapa.itens[i].rotulo)}</td><td><span class="pt" style="background:${css(corCluster(mapa.itens[i].cluster ?? 0, e.opcoes.coresCluster))}"></span>${esc(nomeDoCluster(e, mapa.itens[i].cluster))}</td><td class="num">${v.toFixed(2)}</td><td class="num">${av[i].toFixed(2)}</td><td class="num">${pr[i].toFixed(3)}</td><td class="num">${outros[i].size}</td></tr>`).join("")}</tbody></table></div>`;
    }
  };
  mostrar(aba);
}
