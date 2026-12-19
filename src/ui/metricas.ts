import type { Registro } from "../core/bibliografia";
import { definirDpi } from "../core/png";
import { maisCitados, matrizColaboracao, palavrasPorAno, paraCsv, resumoCorpus, tabelaMetricas, type Dimensao, type Ordem } from "../core/metricas";
import { svgMapaMundi } from "./mapamundi";
import { svgCordas } from "./cordas";
import { corCluster, css } from "./paletas";
import { salvarArquivo } from "./arquivos";
import { botaoIcone, grupoSeg, modalBase } from "./detalhes";
import { ICONES } from "./icones";
import type { Estado } from "./estado";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const f1 = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const f2 = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

type Aba = "resumo" | "visao" | Dimensao | "docs" | "colab";
const ABAS: [Aba, string][] = [["resumo", "Produção"], ["visao", "Painel"], ["paises", "Países"], ["instituicoes", "Instituições"], ["autores", "Autores"], ["periodicos", "Periódicos"], ["tipos", "Tipos"], ["palavras", "Palavras"], ["docs", "Citados"], ["colab", "Colaboração"]];
const NOME_DIM: Record<Dimensao, string> = { paises: "País", instituicoes: "Instituição", autores: "Autor", periodicos: "Periódico", palavras: "Palavra-chave", tipos: "Tipo de documento" };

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

/** Passo "redondo" (1, 2 ou 5 × 10ⁿ) que cobre `v` com no máximo 5 divisões; devolve o passo e o nº de divisões. */
function escala(v: number): { passo: number; n: number } {
  const e = Math.pow(10, Math.floor(Math.log10(Math.max(v, 1))) - 1);
  for (const k of [1, 2, 5, 10, 20, 50]) { const passo = k * e; if (Math.ceil(v / passo) <= 5 && passo >= 1) return { passo, n: Math.ceil(v / passo) }; }
  return { passo: 1, n: Math.ceil(v) };
}

function graficoAnual(anos: { ano: number; documentos: number; citacoes: number; acumulado: number }[]): string {
  if (!anos.length) return "";
  const W = 880, ml = 54, mr = 20, hp = 190, gap = 62, mt = 40;
  const H = mt + hp * 2 + gap + 40;
  const fonte = 'font-family="Inter, system-ui, sans-serif"';
  const cor = (i: number) => css(corCluster(i), 1);
  const bw = (W - ml - mr) / anos.length;
  const passo = Math.max(1, Math.ceil(anos.length / 16));
  const painel = (y0: number, vals: number[], titulo: string, c: string, total: string) => {
    const { passo, n } = escala(Math.max(...vals, 1));
    const max = passo * n;
    const y = (v: number) => y0 + hp * (1 - v / max);
    const grade = Array.from({ length: n + 1 }, (_, k) => k / n).map((t) => `<line x1="${ml}" x2="${W - mr}" y1="${y(max * t)}" y2="${y(max * t)}" stroke="${t === 0 ? "#98a2b3" : "#e4e7ec"}" ${t === 0 ? "" : 'stroke-dasharray="3 4"'}/><text x="${ml - 8}" y="${y(max * t) + 4}" text-anchor="end" font-size="11" fill="#667085" ${fonte}>${Math.round(max * t)}</text>`).join("");
    const barras = vals.map((v, i) => {
      const x = ml + i * bw + bw * 0.16, w = bw * 0.68, h = Math.max(0, y0 + hp - y(v));
      const rot = bw >= 24 && v > 0 ? `<text x="${x + w / 2}" y="${y(v) - 5}" text-anchor="middle" font-size="10.5" fill="#475467" ${fonte}>${v}</text>` : "";
      return `<path d="M${x} ${y0 + hp}V${y(v) + Math.min(4, h)}Q${x} ${y(v)} ${x + Math.min(4, w / 2)} ${y(v)}H${x + w - Math.min(4, w / 2)}Q${x + w} ${y(v)} ${x + w} ${y(v) + Math.min(4, h)}V${y0 + hp}z" fill="${c}" fill-opacity="0.88"><title>${anos[i].ano}: ${v}</title></path>${rot}`;
    }).join("");
    return `<text x="${ml}" y="${y0 - 14}" font-size="13" font-weight="600" fill="#101828" ${fonte}>${titulo}</text><text x="${W - mr}" y="${y0 - 14}" text-anchor="end" font-size="12" fill="#667085" ${fonte}>${total}</text>${grade}${barras}`;
  };
  const eixoX = anos.map((a, i) => (i % passo === 0 || i === anos.length - 1 ? `<text x="${ml + i * bw + bw / 2}" y="${mt + hp * 2 + gap + 16}" text-anchor="middle" font-size="11" fill="#475467" ${fonte}>${a.ano}</text>` : "")).join("");
  const totD = anos.reduce((t, a) => t + a.documentos, 0), totC = anos.reduce((t, a) => t + a.citacoes, 0);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/>${painel(mt, anos.map((a) => a.documentos), "Documentos por ano", cor(1), `${totD.toLocaleString("pt-BR")} no total`)}${painel(mt + hp + gap, anos.map((a) => a.citacoes), "Citações recebidas, por ano de publicação", cor(2), `${totC.toLocaleString("pt-BR")} no total`)}${eixoX}</svg>`;
}


interface Cartao { titulo: string; linhas: { nome: string; n: number }[]; }

/** Figura com os cartões de ranking (3 colunas), para artigo. */
function svgCartoes(cs: Cartao[], titulo?: string): string {
  const cw = 360, ch = 12 + 30 + 10 * 22 + 8, g = 16, cols = Math.min(3, cs.length), rows = Math.ceil(cs.length / cols);
  const top = titulo ? 44 : 8, W = cols * cw + (cols + 1) * g, H = top + rows * (ch + g) + 8;
  const f = 'font-family="Inter, Arial, sans-serif"', x = (t: string) => esc(t.length > 34 ? t.slice(0, 33) + "…" : t);
  let o = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/>`;
  if (titulo) o += `<text x="${W / 2}" y="28" text-anchor="middle" ${f} font-size="16" font-weight="700" fill="#1f2937">${esc(titulo)}</text>`;
  cs.forEach((c, k) => {
    const X = g + (k % cols) * (cw + g), Y = top + Math.floor(k / cols) * (ch + g), mx = Math.max(1, ...c.linhas.map((l) => l.n));
    o += `<rect x="${X}" y="${Y}" width="${cw}" height="${ch}" rx="12" fill="#fff" stroke="#dfe5ee"/><text x="${X + 14}" y="${Y + 26}" ${f} font-size="13" font-weight="700" fill="#1f2937">${esc(c.titulo)}</text>`;
    c.linhas.forEach((l, i) => {
      const y = Y + 48 + i * 22;
      o += `<text x="${X + 30}" y="${y + 4}" text-anchor="end" ${f} font-size="11" fill="#6b7280">${i + 1}</text><text x="${X + 38}" y="${y + 4}" ${f} font-size="11.5" fill="#1f2937">${x(l.nome)}</text>`;
      o += `<rect x="${X + 240}" y="${y - 2}" width="76" height="5" rx="2.5" fill="#e8edf5"/><rect x="${X + 240}" y="${y - 2}" width="${(76 * l.n) / mx}" height="5" rx="2.5" fill="#4a90d9"/><text x="${X + cw - 12}" y="${y + 4}" text-anchor="end" ${f} font-size="11.5" font-weight="700" fill="#1f2937">${l.n}</text>`;
    });
  });
  return o + "</svg>";
}

export function abrirMetricas(e: Estado, aba0: Aba = "resumo") {
  const regs: Registro[] | undefined = e.mapa?.registros;
  if (!regs?.length) return;
  const { fundo, cx, info } = modalBase("Métricas do corpus", { fechar: () => fim() });
  cx.classList.add("separados-modal");
  const fim = () => { fundo.remove(); document.removeEventListener("keydown", tecla); };
  const tecla = (ev: KeyboardEvent) => { if (ev.key === "Escape") fim(); };
  document.addEventListener("keydown", tecla);
  fundo.onclick = (ev) => { if (ev.target === fundo) fim(); };
  const abas = document.createElement("div"); abas.className = "tabela-abas";
  const acoesBox = document.createElement("span"); acoesBox.className = "modal-cab-esp acoes-av";
  const ctl = document.createElement("div"); ctl.className = "met-controles";
  const corpo = document.createElement("div"); corpo.className = "met-corpo";
  cx.append(abas, ctl, corpo);
  const base = (e.nomeArquivo || "corpus").replace(/\.[^.]+$/, "");
  const resumo = resumoCorpus(regs);
  const tem = (d: Dimensao) => regs.some((r) => (d === "paises" ? r.paises?.length : d === "instituicoes" ? r.instituicoes?.length : d === "autores" ? r.autores.length : d === "periodicos" ? r.fonte : d === "tipos" ? r.tipo : r.palavrasAutor.length + r.palavrasIndice.length));
  let topo = 10, ordem: Ordem = "documentos", minDocs = 1, dimColab: "paises" | "instituicoes" = "paises", visColab: "mapa" | "cordas" = "mapa", minParColab = 0, topoColab = 20, titulo = "";

  const sel = (rot: string, opcoes: [string, string][], valor: string, on: (v: string) => void) => {
    const l = document.createElement("label"); l.textContent = rot + " ";
    const s = document.createElement("select");
    for (const [v, t] of opcoes) { const o = document.createElement("option"); o.value = v; o.textContent = t; if (v === valor) o.selected = true; s.append(o); }
    s.onchange = () => on(s.value);
    l.append(s); return l;
  };
  const acao = (icone: string, titulo: string, on: () => void, texto = "") => botaoIcone(icone, titulo, on, "", texto);

  function tabela(cab: string[], linhas: (string | number)[][], html: string, nomeArq: string) {
    corpo.innerHTML = `<div class="tabela-rolagem"><table class="met-tab">${html}</table></div>`;
    acoesBox.append(grupoSeg(
      acao(ICONES.csv, "Salvar a tabela em CSV", () => void salvarArquivo(nomeArq + ".csv", paraCsv(cab, linhas), "text/csv"), "CSV"),
      acao(ICONES.copiar, "Copiar a tabela (para colar no Excel ou no Word)", async () => { try { await navigator.clipboard.writeText([cab, ...linhas].map((l) => l.join("\t")).join("\n")); } catch { /* sem permissão */ } }),
    ));
  }

  function figura(svg: string, nomeArq: string) {
    acoesBox.append(grupoSeg(
      acao(ICONES.imagem, "Figura PNG, 17 cm de largura, 300 dpi", async () => void salvarArquivo(nomeArq + "-17cm-300dpi.png", await svgParaPng(svg, 17, 300), "image/png"), "17 cm"),
      acao(ICONES.imagem, "Figura PNG, 8,5 cm de largura (1 coluna), 300 dpi", async () => void salvarArquivo(nomeArq + "-8,5cm-300dpi.png", await svgParaPng(svg, 8.5, 300), "image/png"), "8,5 cm"),
      acao(ICONES.vetor, "Figura SVG (vetorial)", () => void salvarArquivo(nomeArq + ".svg", `<?xml version="1.0" encoding="UTF-8"?>\n${svg}`, "image/svg+xml"), "SVG"),
    ));
  }

  const mostrar = (a: Aba) => {
    abas.innerHTML = ""; ctl.innerHTML = ""; corpo.innerHTML = ""; acoesBox.innerHTML = ""; info("");
    for (const [k, nome] of ABAS) {
      if (k !== "resumo" && k !== "visao" && k !== "docs" && k !== "colab" && !tem(k)) continue;
      if (k === "colab" && !tem("paises") && !tem("instituicoes")) continue;
      const b = document.createElement("button"); b.type = "button"; b.className = "sb" + (k === a ? " ativa" : ""); b.textContent = nome; b.setAttribute("aria-pressed", String(k === a)); b.onclick = () => mostrar(k); abas.append(b);
    }
    abas.append(acoesBox);
    const nTop = () => sel("Top", [["10", "10"], ["20", "20"], ["50", "50"], ["100", "100"]], String(topo), (v) => { topo = +v; mostrar(a); });
    if (a === "resumo") {
      const r = resumo;
      const kpi = (rot: string, v: string) => `<div class="kpi"><b>${v}</b><span>${rot}</span></div>`;
      corpo.innerHTML = `<div class="kpis">${kpi("documentos", String(r.documentos))}${kpi("citações", String(r.citacoesTotal))}${kpi("citações por documento", f2(r.mediaCitacoes))}${kpi("índice h do corpus", String(r.h))}${kpi("índice g", String(r.g))}${r.crescimentoAnual !== null ? kpi("crescimento anual (tendência)", f2(r.crescimentoAnual) + "%") : ""}${kpi("autores", String(r.autoresUnicos))}${kpi("autores por documento", f2(r.autoresPorDoc))}${kpi("periódicos", String(r.periodicosUnicos))}${r.paisesUnicos ? kpi("países", String(r.paisesUnicos)) : ""}${r.instituicoesUnicas ? kpi("instituições", String(r.instituicoesUnicas)) : ""}${r.paisesUnicos ? kpi("documentos com colaboração internacional", `${r.comColaboracaoInternacional} (${f1((100 * r.comColaboracaoInternacional) / r.documentos)}%)`) : ""}</div>`;
      const svg = graficoAnual(r.anos);
      if (svg) {
        const d = document.createElement("div"); d.className = "met-fig"; d.innerHTML = svg; corpo.append(d);
        figura(svg, base + "-producao-anual");
        const linhas = r.anos.map((x) => [x.ano, x.documentos, x.acumulado, x.citacoes]);
        acoesBox.append(acao(ICONES.csv, "Dados da produção anual em CSV", () => void salvarArquivo(base + "-producao-anual.csv", paraCsv(["ano", "documentos", "acumulado", "citações"], linhas), "text/csv"), "CSV"));
      }
      return;
    }
    if (a === "visao") {
      const CARTOES: [Dimensao, string][] = [["autores", "Autores mais produtivos"], ["instituicoes", "Instituições mais frequentes"], ["paises", "Países mais frequentes"], ["periodicos", "Periódicos mais frequentes"], ["palavras", "Palavras-chave mais frequentes"]];
      const cs: Cartao[] = CARTOES.filter(([d]) => tem(d)).map(([d, tit]) => ({ titulo: tit, linhas: tabelaMetricas(regs, d, 10).map((x) => ({ nome: x.nome, n: x.documentos })) })).filter((c) => c.linhas.length >= 2);
      corpo.innerHTML = `<div class="met-cartoes">${cs.map((c) => {
        const mx = Math.max(1, ...c.linhas.map((x) => x.n));
        return `<section class="met-cartao"><h4>${c.titulo}<span>${c.linhas.length}</span></h4>${c.linhas.map((x, i) => `<div class="mc-l"><i>${i + 1}</i><em title="${esc(x.nome)}">${esc(x.nome)}</em><u><s style="width:${(100 * x.n) / mx}%"></s></u><b>${x.n}</b></div>`).join("")}</section>`;
      }).join("")}</div>`;
      figura(svgCartoes(cs), base + "-rankings");
      acoesBox.append(acao(ICONES.csv, "Todos os rankings em CSV", () => void salvarArquivo(base + "-rankings.csv", paraCsv(["ranking", "posição", "nome", "documentos"], cs.flatMap((c) => c.linhas.map((x, i) => [c.titulo, i + 1, x.nome, x.n]))), "text/csv"), "CSV"));
      info("Documentos por item (top 10). Cada documento conta uma vez para cada país, instituição ou autor.");
      return;
    }
    if (a === "docs") {
      ctl.append(nTop());
      const l = maisCitados(regs, topo);
      const totCit = regs.reduce((t, r) => t + (r.citacoes ?? 0), 0) || 1, pcc = (n: number) => f1((100 * n) / totCit);
      const cab = ["#", "Citações", "%", "Ano", "Autores", "Título", "Fonte", "DOI"];
      tabela(cab, l.map((x, i) => [i + 1, x.citacoes, pcc(x.citacoes), x.ano ?? "", x.autores, x.titulo, x.fonte, x.doi ?? ""]),
        `<tr>${cab.map((c) => `<th>${c}</th>`).join("")}</tr>` + l.map((x, i) => `<tr><td>${i + 1}</td><td class="n">${x.citacoes}</td><td class="n">${pcc(x.citacoes)}</td><td>${x.ano ?? ""}</td><td>${esc(x.autores)}</td><td>${esc(x.titulo)}</td><td>${esc(x.fonte)}</td><td>${x.doi ? `<a href="https://doi.org/${esc(x.doi)}" target="_blank" rel="noopener">${esc(x.doi)}</a>` : ""}</td></tr>`).join(""), base + "-mais-citados");
      return;
    }
    if (a === "colab") {
      const mapa = dimColab === "paises" && visColab === "mapa";
      ctl.append(
        sel("Unidade", [["paises", "Países"], ["instituicoes", "Instituições"]].filter(([v]) => tem(v as Dimensao)) as [string, string][], dimColab, (v) => { dimColab = v as typeof dimColab; mostrar(a); }),
      );
      if (dimColab === "paises") ctl.append(sel("Figura", [["mapa", "Mapa-múndi"], ["cordas", "Diagrama de cordas"]], visColab, (v) => { visColab = v as typeof visColab; mostrar(a); }));
      ctl.append(sel("Top", [["10", "10"], ["15", "15"], ["20", "20"], ["30", "30"], ["40", "40"]], String(topoColab), (v) => { topoColab = +v; mostrar(a); }));
      if (mapa) ctl.append(sel("Arcos", [["0", "Automático (até 30)"], ["1", "Todos"], ["2", "Só ≥ 2 documentos"], ["3", "Só ≥ 3"], ["5", "Só ≥ 5"]], String(minParColab), (v) => { minParColab = +v; mostrar(a); }));
      const t = document.createElement("label"); t.textContent = "Título "; const inp = document.createElement("input"); inp.type = "text"; inp.value = titulo; inp.placeholder = "opcional"; inp.onchange = () => { titulo = inp.value; mostrar(a); }; t.append(inp); ctl.append(t);
      const { nomes, docs, m } = matrizColaboracao(regs, dimColab, topoColab);
      const linhas: (string | number)[][] = [];
      for (let i = 0; i < nomes.length; i++) for (let j = i + 1; j < nomes.length; j++) if (m[i][j]) linhas.push([nomes[i], nomes[j], m[i][j]]);
      linhas.sort((x, y) => (y[2] as number) - (x[2] as number));
      const pronto = (svg: string, nota: string) => {
        info(nota);
        corpo.innerHTML = `<div class="met-fig">${svg}</div>`;
        figura(svg, `${base}-${mapa ? "mapa-colaboracao" : "colaboracao-" + dimColab}`);
        acoesBox.append(acao(ICONES.csv, "Pares de coautoria em CSV", () => void salvarArquivo(`${base}-colaboracao-${dimColab}.csv`, paraCsv(["A", "B", "documentos em coautoria"], linhas), "text/csv"), "CSV"));
      };
      if (mapa) {
        corpo.innerHTML = `<p class="sobre">Carregando o mapa…</p>`;
        void svgMapaMundi(nomes, docs, m, { titulo: titulo || undefined, minPar: minParColab || undefined }).then(({ svg, semMapa, omitidos }) => {
          if (!corpo.isConnected || corpo.dataset.aba !== a + dimColab + visColab + topoColab + titulo + minParColab) return;
          pronto(svg, `Cada país é pintado conforme o nº de documentos (mais escuro = mais produção). Os arcos ligam os países que publicaram juntos e são mais espessos quanto mais documentos em coautoria.${omitidos ? ` Foram omitidos ${omitidos} arcos mais fracos para a figura ficar legível (use \"Arcos\" para mostrar todos).` : ""} Passe o mouse para ver os números.${semMapa.length ? ` Sem posição no mapa: ${semMapa.join(", ")}.` : ""}`);
        });
        corpo.dataset.aba = a + dimColab + visColab + topoColab + titulo + minParColab;
      } else {
        pronto(svgCordas(nomes, docs, m, { titulo: titulo || undefined }), `Cada arco é ${dimColab === "paises" ? "um país" : "uma instituição"}, com tamanho proporcional à produção (entre parênteses, nº de documentos). As fitas ligam quem publicou junto e são mais largas quanto mais documentos em coautoria. Passe o mouse para ver os números.`);
      }
      return;
    }
    // país, instituição, autor, periódico, palavra
    ctl.append(nTop(), sel("Mín. docs", [["1", "1"], ["2", "2"], ["3", "3"], ["5", "5"]], String(minDocs), (v) => { minDocs = +v; mostrar(a); }));
    const l = tabelaMetricas(regs, a, topo, ordem, minDocs);
    const cab = ["#", NOME_DIM[a], "Documentos", "%", "Citações", "Citações por documento", "h", "g", "Período"];
    const pc = (n: number) => f1((100 * n) / (regs.length || 1));
    const ORD: Record<string, Ordem> = { Documentos: "documentos", "Citações": "citacoes", "Citações por documento": "media", h: "h" };
    const th = (c: string) => (ORD[c] ? `<th class="ord${ORD[c] === ordem ? " ativa" : ""}" data-ord="${ORD[c]}" title="Ordenar por ${c}">${c}${ORD[c] === ordem ? " ↓" : ""}</th>` : `<th>${c}</th>`);
    tabela(cab, l.map((x, i) => [i + 1, x.nome, x.documentos, pc(x.documentos), x.citacoes, x.media, x.h, x.g, x.de ? (x.de === x.ate ? String(x.de) : `${x.de}–${x.ate}`) : ""]),
      `<tr>${cab.map(th).join("")}</tr>` + l.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.nome)}</td><td class="n">${x.documentos}</td><td class="n">${pc(x.documentos)}</td><td class="n">${x.citacoes}</td><td class="n">${f2(x.media)}</td><td class="n">${x.h}</td><td class="n">${x.g}</td><td>${x.de ? (x.de === x.ate ? x.de : `${x.de}–${x.ate}`) : ""}</td></tr>`).join(""), `${base}-${a}`);
    corpo.querySelectorAll<HTMLElement>("th[data-ord]").forEach((t) => { t.onclick = () => { ordem = t.dataset.ord as Ordem; mostrar(a); }; });
    if (a === "palavras") {
      const pa = palavrasPorAno(regs, topo);
      if (pa.length) {
        const sec = document.createElement("div"); sec.innerHTML = `<h4 class="met-sub">Palavras-chave por ano</h4><div class="tabela-rolagem"><table class="met-tab"><tr><th>Ano</th><th>Palavra-chave</th><th>Ocorrências</th></tr>${pa.map((x) => `<tr><td>${x.ano}</td><td>${esc(x.palavra)}</td><td class="n">${x.n}</td></tr>`).join("")}</table></div>`;
        corpo.append(sec);
        acoesBox.append(acao(ICONES.csv, "Palavras-chave por ano em CSV", () => void salvarArquivo(base + "-palavras-por-ano.csv", paraCsv(["ano", "palavra-chave", "ocorrências"], pa.map((x) => [x.ano, x.palavra, x.n])), "text/csv"), "Por ano"));
      }
    }
    info("Os índices h e g são calculados só com os documentos deste corpus (não são os do Scopus ou do Google Acadêmico). Documentos com vários países, instituições ou autores contam uma vez para cada um.");
  };
  mostrar(aba0);
}
