import type { Registro } from "../core/bibliografia";
import { definirDpi } from "../core/png";
import { maisCitados, matrizColaboracao, paraCsv, resumoCorpus, tabelaMetricas, type Dimensao, type Ordem } from "../core/metricas";
import { svgCordas } from "./cordas";
import { salvarArquivo } from "./arquivos";
import { modalBase } from "./detalhes";
import type { Estado } from "./estado";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const f1 = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const f2 = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

type Aba = "resumo" | Dimensao | "docs" | "colab";
const ABAS: [Aba, string][] = [["resumo", "Produção anual"], ["paises", "Países"], ["instituicoes", "Instituições"], ["autores", "Autores"], ["periodicos", "Periódicos"], ["palavras", "Palavras-chave"], ["docs", "Mais citados"], ["colab", "Colaboração"]];
const NOME_DIM: Record<Dimensao, string> = { paises: "País", instituicoes: "Instituição", autores: "Autor", periodicos: "Periódico", palavras: "Palavra-chave" };

/** Converte um SVG em PNG com a largura física e o dpi pedidos. */
export async function svgParaPng(svg: string, larguraCm: number, dpi: number): Promise<Uint8Array> {
  const m = /viewBox="([-\d.\s]+)"/.exec(svg)!.slice(1)[0].split(/\s+/).map(Number);
  const w = Math.round((larguraCm / 2.54) * dpi), h = Math.round((w * m[3]) / m[2]);
  const img = new Image();
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.replace(/width="[\d.]+" height="[\d.]+"/, `width="${w}" height="${h}"`));
  await img.decode();
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  cv.getContext("2d")!.drawImage(img, 0, 0, w, h);
  const blob: Blob = await new Promise((r) => cv.toBlob((b) => r(b!), "image/png"));
  return definirDpi(new Uint8Array(await blob.arrayBuffer()), dpi);
}

/** Maior valor "redondo" (1, 2, 2,5, 5 × 10ⁿ) que cobre `v`, para os eixos. */
function teto(v: number): number {
  const e = Math.pow(10, Math.floor(Math.log10(Math.max(v, 1))));
  for (const k of [1, 2, 2.5, 5, 10]) if (k * e >= v) return k * e;
  return 10 * e;
}

function graficoAnual(anos: { ano: number; documentos: number; citacoes: number; acumulado: number }[]): string {
  const W = 880, H = 330, ml = 56, mr = 56, mt = 24, mb = 44;
  if (!anos.length) return "";
  const dmax = teto(Math.max(...anos.map((a) => a.documentos), 1)), cmax = teto(Math.max(...anos.map((a) => a.citacoes), 1));
  const bw = (W - ml - mr) / anos.length;
  const x = (i: number) => ml + i * bw;
  const yd = (v: number) => mt + (H - mt - mb) * (1 - v / dmax);
  const yc = (v: number) => mt + (H - mt - mb) * (1 - v / cmax);
  const passo = Math.max(1, Math.ceil(anos.length / 14));
  const barras = anos.map((a, i) => `<rect x="${x(i) + bw * 0.15}" y="${yd(a.documentos)}" width="${bw * 0.7}" height="${H - mb - yd(a.documentos)}" fill="#4e79d9"><title>${a.ano}: ${a.documentos} documentos, ${a.citacoes} citações</title></rect>`).join("");
  const linha = anos.map((a, i) => `${i ? "L" : "M"}${x(i) + bw / 2} ${yc(a.citacoes)}`).join("");
  const pontos = anos.map((a, i) => `<circle cx="${x(i) + bw / 2}" cy="${yc(a.citacoes)}" r="3" fill="#e0662b"/>`).join("");
  const rot = anos.map((a, i) => (i % passo === 0 ? `<text x="${x(i) + bw / 2}" y="${H - mb + 16}" text-anchor="middle" font-size="11" fill="#475467">${a.ano}</text>` : "")).join("");
  const eixoE = [0, 0.25, 0.5, 0.75, 1].map((t) => `<text x="${ml - 8}" y="${yd(dmax * t) + 4}" text-anchor="end" font-size="11" fill="#4e79d9">${Math.round(dmax * t)}</text><line x1="${ml}" x2="${W - mr}" y1="${yd(dmax * t)}" y2="${yd(dmax * t)}" stroke="#eef0f4"/>`).join("");
  const eixoD = [0, 0.25, 0.5, 0.75, 1].map((t) => `<text x="${W - mr + 8}" y="${yc(cmax * t) + 4}" font-size="11" fill="#e0662b">${Math.round(cmax * t)}</text>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Inter, system-ui, sans-serif"><rect width="${W}" height="${H}" fill="#fff"/>${eixoE}${eixoD}${barras}<path d="${linha}" fill="none" stroke="#e0662b" stroke-width="2"/>${pontos}${rot}<text x="${ml}" y="14" font-size="12" fill="#4e79d9">Documentos por ano</text><text x="${W - mr}" y="14" font-size="12" text-anchor="end" fill="#e0662b">Citações recebidas (por ano de publicação)</text></svg>`;
}

export function abrirMetricas(e: Estado, aba0: Aba = "resumo") {
  const regs: Registro[] | undefined = e.mapa?.registros;
  if (!regs?.length) return;
  const { fundo, cx } = modalBase("Métricas do corpus");
  cx.classList.add("separados-modal");
  const fim = () => { fundo.remove(); document.removeEventListener("keydown", tecla); };
  const tecla = (ev: KeyboardEvent) => { if (ev.key === "Escape") fim(); };
  document.addEventListener("keydown", tecla);
  fundo.onclick = (ev) => { if (ev.target === fundo) fim(); };
  const abas = document.createElement("div"); abas.className = "tabela-abas";
  const ctl = document.createElement("div"); ctl.className = "met-controles";
  const corpo = document.createElement("div"); corpo.className = "met-corpo";
  cx.append(abas, ctl, corpo);
  const base = (e.nomeArquivo || "corpus").replace(/\.[^.]+$/, "");
  const resumo = resumoCorpus(regs);
  const tem = (d: Dimensao) => regs.some((r) => (d === "paises" ? r.paises?.length : d === "instituicoes" ? r.instituicoes?.length : d === "autores" ? r.autores.length : d === "periodicos" ? r.fonte : r.palavrasAutor.length + r.palavrasIndice.length));
  let topo = 10, ordem: Ordem = "documentos", minDocs = 1, dimColab: "paises" | "instituicoes" = "paises", topoColab = 20, titulo = "";

  const sel = (rot: string, opcoes: [string, string][], valor: string, on: (v: string) => void) => {
    const l = document.createElement("label"); l.textContent = rot + " ";
    const s = document.createElement("select");
    for (const [v, t] of opcoes) { const o = document.createElement("option"); o.value = v; o.textContent = t; if (v === valor) o.selected = true; s.append(o); }
    s.onchange = () => on(s.value);
    l.append(s); return l;
  };
  const acao = (txt: string, on: () => void) => { const b = document.createElement("button"); b.type = "button"; b.className = "b"; b.textContent = txt; b.onclick = on; return b; };

  function tabela(cab: string[], linhas: (string | number)[][], html: string, nomeArq: string) {
    corpo.innerHTML = `<div class="tabela-rolagem"><table class="met-tab">${html}</table></div>`;
    const bar = document.createElement("div"); bar.className = "met-acoes";
    bar.append(
      acao("Salvar CSV", () => void salvarArquivo(nomeArq + ".csv", paraCsv(cab, linhas), "text/csv")),
      acao("Copiar tabela", async () => { try { await navigator.clipboard.writeText([cab, ...linhas].map((l) => l.join("\t")).join("\n")); } catch { /* sem permissão */ } }),
    );
    corpo.append(bar);
  }

  function figura(svg: string, nomeArq: string) {
    const bar = document.createElement("div"); bar.className = "met-acoes";
    bar.append(
      acao("PNG 17 cm, 300 dpi", async () => void salvarArquivo(nomeArq + "-17cm-300dpi.png", await svgParaPng(svg, 17, 300), "image/png")),
      acao("PNG 8,5 cm, 300 dpi", async () => void salvarArquivo(nomeArq + "-8,5cm-300dpi.png", await svgParaPng(svg, 8.5, 300), "image/png")),
      acao("SVG (vetorial)", () => void salvarArquivo(nomeArq + ".svg", `<?xml version="1.0" encoding="UTF-8"?>\n${svg}`, "image/svg+xml")),
    );
    corpo.append(bar);
  }

  const mostrar = (a: Aba) => {
    abas.innerHTML = ""; ctl.innerHTML = ""; corpo.innerHTML = "";
    for (const [k, nome] of ABAS) {
      if (k !== "resumo" && k !== "docs" && k !== "colab" && !tem(k)) continue;
      if (k === "colab" && !tem("paises") && !tem("instituicoes")) continue;
      const b = document.createElement("button"); b.type = "button"; b.className = "b" + (k === a ? " prim" : ""); b.textContent = nome; b.onclick = () => mostrar(k); abas.append(b);
    }
    const nTop = () => sel("Mostrar", [["10", "10"], ["20", "20"], ["50", "50"], ["100", "100"]], String(topo), (v) => { topo = +v; mostrar(a); });
    if (a === "resumo") {
      const r = resumo;
      const kpi = (rot: string, v: string) => `<div class="kpi"><b>${v}</b><span>${rot}</span></div>`;
      corpo.innerHTML = `<div class="kpis">${kpi("documentos", String(r.documentos))}${kpi("citações", String(r.citacoesTotal))}${kpi("citações por documento", f2(r.mediaCitacoes))}${kpi("índice h do corpus", String(r.h))}${kpi("índice g", String(r.g))}${r.crescimentoAnual !== null ? kpi("crescimento anual (tendência)", f2(r.crescimentoAnual) + "%") : ""}${kpi("autores", String(r.autoresUnicos))}${kpi("autores por documento", f2(r.autoresPorDoc))}${kpi("periódicos", String(r.periodicosUnicos))}${r.paisesUnicos ? kpi("países", String(r.paisesUnicos)) : ""}${r.instituicoesUnicas ? kpi("instituições", String(r.instituicoesUnicas)) : ""}${r.paisesUnicos ? kpi("documentos com colaboração internacional", `${r.comColaboracaoInternacional} (${f1((100 * r.comColaboracaoInternacional) / r.documentos)}%)`) : ""}</div>`;
      const svg = graficoAnual(r.anos);
      if (svg) {
        const d = document.createElement("div"); d.className = "met-fig"; d.innerHTML = svg; corpo.append(d);
        figura(svg, base + "-producao-anual");
        const linhas = r.anos.map((x) => [x.ano, x.documentos, x.acumulado, x.citacoes]);
        const bar = corpo.lastElementChild!;
        bar.append(acao("CSV da produção anual", () => void salvarArquivo(base + "-producao-anual.csv", paraCsv(["ano", "documentos", "acumulado", "citações"], linhas), "text/csv")));
      }
      return;
    }
    if (a === "docs") {
      ctl.append(nTop());
      const l = maisCitados(regs, topo);
      const cab = ["#", "Citações", "Ano", "Autores", "Título", "Fonte", "DOI"];
      tabela(cab, l.map((x, i) => [i + 1, x.citacoes, x.ano ?? "", x.autores, x.titulo, x.fonte, x.doi ?? ""]),
        `<tr>${cab.map((c) => `<th>${c}</th>`).join("")}</tr>` + l.map((x, i) => `<tr><td>${i + 1}</td><td class="n">${x.citacoes}</td><td>${x.ano ?? ""}</td><td>${esc(x.autores)}</td><td>${esc(x.titulo)}</td><td>${esc(x.fonte)}</td><td>${x.doi ? `<a href="https://doi.org/${esc(x.doi)}" target="_blank" rel="noopener">${esc(x.doi)}</a>` : ""}</td></tr>`).join(""), base + "-mais-citados");
      return;
    }
    if (a === "colab") {
      ctl.append(
        sel("Unidade", [["paises", "Países"], ["instituicoes", "Instituições"]].filter(([v]) => tem(v as Dimensao)) as [string, string][], dimColab, (v) => { dimColab = v as typeof dimColab; mostrar(a); }),
        sel("Mostrar", [["10", "10"], ["15", "15"], ["20", "20"], ["30", "30"], ["40", "40"]], String(topoColab), (v) => { topoColab = +v; mostrar(a); }),
      );
      const t = document.createElement("label"); t.textContent = "Título "; const inp = document.createElement("input"); inp.type = "text"; inp.value = titulo; inp.placeholder = "opcional"; inp.onchange = () => { titulo = inp.value; mostrar(a); }; t.append(inp); ctl.append(t);
      const { nomes, docs, m } = matrizColaboracao(regs, dimColab, topoColab);
      const svg = svgCordas(nomes, docs, m, { titulo: titulo || undefined });
      corpo.innerHTML = `<p class="sobre">Cada arco é ${dimColab === "paises" ? "um país" : "uma instituição"}, com tamanho proporcional à produção (entre parênteses, nº de documentos). As fitas ligam quem publicou junto e são mais largas quanto mais documentos em coautoria. Passe o mouse para ver os números.</p><div class="met-fig">${svg}</div>`;
      figura(svg, `${base}-colaboracao-${dimColab}`);
      const linhas: (string | number)[][] = [];
      for (let i = 0; i < nomes.length; i++) for (let j = i + 1; j < nomes.length; j++) if (m[i][j]) linhas.push([nomes[i], nomes[j], m[i][j]]);
      linhas.sort((x, y) => (y[2] as number) - (x[2] as number));
      (corpo.lastElementChild as HTMLElement).append(acao("CSV dos pares", () => void salvarArquivo(`${base}-colaboracao-${dimColab}.csv`, paraCsv(["A", "B", "documentos em coautoria"], linhas), "text/csv")));
      return;
    }
    // país, instituição, autor, periódico, palavra
    ctl.append(nTop(), sel("Ordenar por", [["documentos", "Documentos"], ["citacoes", "Citações"], ["media", "Citações por documento"], ["h", "Índice h"]], ordem, (v) => { ordem = v as Ordem; mostrar(a); }), sel("Mínimo de documentos", [["1", "1"], ["2", "2"], ["3", "3"], ["5", "5"]], String(minDocs), (v) => { minDocs = +v; mostrar(a); }));
    const l = tabelaMetricas(regs, a, topo, ordem, minDocs);
    const cab = ["#", NOME_DIM[a], "Documentos", "Citações", "Citações por documento", "h", "g", "Período"];
    tabela(cab, l.map((x, i) => [i + 1, x.nome, x.documentos, x.citacoes, x.media, x.h, x.g, x.de ? (x.de === x.ate ? String(x.de) : `${x.de}–${x.ate}`) : ""]),
      `<tr>${cab.map((c) => `<th>${c}</th>`).join("")}</tr>` + l.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.nome)}</td><td class="n">${x.documentos}</td><td class="n">${x.citacoes}</td><td class="n">${f2(x.media)}</td><td class="n">${x.h}</td><td class="n">${x.g}</td><td>${x.de ? (x.de === x.ate ? x.de : `${x.de}–${x.ate}`) : ""}</td></tr>`).join("") , `${base}-${a}`);
    const nota = document.createElement("p"); nota.className = "sobre";
    nota.textContent = "Os índices h e g são calculados só com os documentos deste corpus (não são os do Scopus ou do Google Acadêmico). Documentos com vários países, instituições ou autores contam uma vez para cada um.";
    corpo.append(nota);
  };
  mostrar(aba0);
}
