import { T } from "./textos";
import { ESQUEMAS, PALETAS, corCluster, css, paletaAtiva } from "./paletas";
import { sanitizarHtml } from "./sanitizar";
import { OPCOES_PADRAO, nomeDoCluster, type Aba, type Estado } from "./estado";
import { faixaPontuacao, desenharDensidade, desenharLegendaClusters, desenharRede, geometria, itemEm, limites, paraMapa } from "./desenho";
import { ContextoSvg } from "./svg";
import { salvarArquivo } from "./arquivos";
import { adicionarPesosPadrao, classificarArquivo, estatisticas, montarMapa } from "../core/leitura";
import { renderDetalhe, abrirTabela, pedirTexto, escolherMesclagem, abrirAjuda, ativarModal } from "./detalhes";
import { textoLeitura } from "./ajuda";
import { abrirComparacao } from "./comparar";
import { abrirClustersSeparados } from "./separados";
import { aplicarOpcoes, carregarSessao, salvarSessao, assinaturaMapa } from "./sessao";
import { abrirMetricas } from "./metricas";
import { abrirExportar, ICONES, type GrupoExportar } from "./exportar";
import { definirDpi } from "../core/png";
import type { Poda, Similaridade } from "../core/poda";
import { abrirAnalises } from "./avancadas";
import { paraGexf, paraGraphml, paraPajek } from "../core/exportacao";
import { rotularClusters } from "../core/rotulos";
import { montarBoasVindas, CREDITOS } from "./boasvindas";
import { criarProjeto, lerProjeto, pareceProjeto } from "./projeto";
import { buscarCrossref, buscarOpenAlex, lerJsonApi, resolverRotulosOpenAlex } from "../core/apis";
import { lerVocabulario } from "../core/vocabulario";
import { type Registro, detectarFormato, lerRegistros, mapaBibliografico, type Analise, type FormatoBib } from "../core/bibliografia";
import { lerDocumentos, mapaDeTermos, TERMOS_PADRAO, type OpcoesTermos } from "../core/termos";
import { agrupar, CLUSTER_PADRAO } from "../core/cluster";
import { LAYOUT_PADRAO, rotacionar, type Normalizacao } from "../core/layout";
import type { Item, Link, Mapa } from "../core/tipos";
import { mesclarItens } from "../core/mesclar";

type PainelAba = "ver" | "itens" | "analise";

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, html = ""): HTMLElementTagNameMap[K] => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.innerHTML = html;
  return el;
};
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function iniciar(raiz: HTMLElement) {
  const e: Estado = { mapa: null, nomeArquivo: "", aba: "rede", opcoes: OPCOES_PADRAO(), vista: { zoom: 1, cx: 0, cy: 0 }, hover: null, selecionado: null, clusterFoco: null, nomesCluster: new Map() };
  let telaInicial: () => void = () => {};
  let painel: PainelAba = "ver";
  let mensagem = "";
  let filtro = "";
  let agruparLista = true;
  const sessao = carregarSessao();
  aplicarOpcoes(e.opcoes, sessao.opcoes);
  if (typeof sessao.daltonismo === "boolean") paletaAtiva.daltonismo = sessao.daltonismo;
  if (typeof sessao.paleta === "string" && sessao.paleta in PALETAS) paletaAtiva.nome = sessao.paleta;
  let timerSessao: ReturnType<typeof setTimeout> | undefined;
  const agendarSalvar = () => { clearTimeout(timerSessao); timerSessao = setTimeout(() => salvarSessao(e), 400); };
  const layoutOp = { ...LAYOUT_PADRAO };
  const clusterOp = { ...CLUSTER_PADRAO };
  let graus = 90;
  let calculando = false;
  type Foto = { itens: Item[]; links: Link[] };
  const passado: Foto[] = [];
  const futuro: Foto[] = [];
  const foto = (): Foto => ({ itens: e.mapa!.itens.map((i) => ({ ...i })), links: e.mapa!.links });
  const aplicar = (f: Foto) => { e.mapa!.itens = f.itens.map((i) => ({ ...i })); e.mapa!.links = f.links; e.selecionado = null; };
  function guardar() {
    if (!e.mapa) return;
    passado.push(foto());
    if (passado.length > 30) passado.shift();
    futuro.length = 0;
    queueMicrotask(() => montarAbas());
  }
  function desfazer() {
    const f = passado.pop();
    if (!f || !e.mapa) return;
    futuro.push(foto());
    aplicar(f);
    montarAbas();
    montarStatus();
    montarEsquerda();
    redesenhar();
  }
  function refazer() {
    const f = futuro.pop();
    if (!f || !e.mapa) return;
    passado.push(foto());
    aplicar(f);
    montarAbas();
    montarStatus();
    montarEsquerda();
    redesenhar();
  }

  raiz.innerHTML = "";
  const app = h("div", { class: "app" });
  const lateral = h("div", { class: "lateral" });
  const visao = h("div", { class: "visao" });
  const dir = h("div", { class: "lateral dir" });
  const status = h("div", { class: "status" });
  app.append(lateral, visao, status);
  raiz.append(app);

  const abas = h("div", { class: "abas" });
  const tela = h("div", { class: "tela" });
  const canvas = h("canvas", { role: "img", tabindex: "0", "aria-label": "Mapa bibliométrico. Use + e − para zoom, setas para mover, T para a tabela e ? para ajuda." });
  const vazio = h("div", { class: "vazio" }, `<div class="cartao"><img class="logo-grande" src="${import.meta.env.BASE_URL}logo.svg" alt="LitScape"><h3>${T.msg.vazioTitulo}</h3><p>${T.msg.vazioDica}</p></div>`);
  const bAbrir = h("button", { class: "b prim", type: "button" }, T.arquivo.abrir);
  const bEx = h("button", { class: "b", type: "button" }, T.arquivo.abrirExemplo);
  vazio.querySelector(".cartao")!.append(h("div", { class: "acoes" }), );
  vazio.querySelector(".acoes")!.append(bAbrir, bEx);
  const info = h("div", { class: "info" });
  const carregando = h("div", { class: "carregando" }, `<div class="spin"></div><div>${T.msg.carregando}</div>`);
  const busca = h("input", { type: "search", class: "busca", placeholder: T.msg.busca, "aria-label": T.msg.busca });
  const sugestoes = h("div", { class: "sugestoes" });
  const legenda = h("div", { class: "legenda" });
  const zoomBox = h("div", { class: "zoom" });
  const focoBarra = h("div", { class: "foco-barra" });
  const detalhe = h("div", { class: "detalhe", "aria-live": "polite" });
  tela.append(canvas, vazio, info, detalhe, legenda, focoBarra, zoomBox, carregando, busca, sugestoes);
  visao.append(abas, tela);
  const entrada = h("input", { type: "file", multiple: "", accept: ".txt,.csv,.tsv,.litscape,text/plain,application/json", style: "display:none", "aria-label": "Abrir arquivos" });
  document.body.append(entrada);

  // ---------- desenho ----------
  let selAnt: number | null | undefined = undefined;
  let mapaAnt: unknown = undefined;
  function selecionarItem(i: number) { e.selecionado = i; focar(i); }
  async function renomearItem(i: number) {
    const it = e.mapa?.itens[i];
    if (!it) return;
    const v = await pedirTexto("Renomear item", it.rotulo);
    if (!v || v === it.rotulo) return;
    guardar();
    it.rotulo = v;
    selAnt = undefined;
    montarEsquerda();
    redesenhar();
  }
  async function mesclarItem(i: number) {
    const m = e.mapa;
    if (!m) return;
    const r = await escolherMesclagem(e, i);
    if (!r) return;
    guardar();
    e.mapa = mesclarItens(m, [i, ...r.indices], r.rotulo);
    e.selecionado = null;
    e.hover = null;
    selAnt = undefined;
    montarStatus();
    montarEsquerda();
    legendar();
    redesenhar();
  }
  async function renomearCluster(c: number) {
    const v = await pedirTexto(`Renomear cluster ${c}`, nomeDoCluster(e, c));
    if (v === null) return;
    if (v === "" || v === `Cluster ${c}`) e.nomesCluster.delete(c); else e.nomesCluster.set(c, v);
    legendar();
    montarEsquerda();
    redesenhar();
  }
  function fecharDetalhe() { e.selecionado = null; redesenhar(); }
  function redesenhar() {
    agendarSalvar();
    if (selAnt !== e.selecionado || mapaAnt !== e.mapa) { selAnt = e.selecionado; mapaAnt = e.mapa; renderDetalhe(e, detalhe, selecionarItem, fecharDetalhe, { renomear: renomearItem, mesclar: mesclarItem }); }
    const dpr = window.devicePixelRatio || 1;
    const w = tela.clientWidth, hh = tela.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(hh * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(hh * dpr);
    }
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!expOp.transparente) {
      ctx.fillStyle = e.opcoes.fundoPreto && e.aba !== "densidade" ? "#000" : "#fff";
      ctx.fillRect(0, 0, w, hh);
    }
    vazio.style.display = e.mapa ? "none" : "flex";
    carregando.style.display = calculando ? "flex" : "none";
    busca.style.display = e.mapa ? "block" : "none";
    legendar();
    // em telas estreitas a legenda sai de cena enquanto o painel de detalhes está aberto
    tela.classList.toggle("estreita-detalhe", tela.clientWidth < 700 && detalhe.style.display === "flex");
    zoomBox.style.display = e.mapa ? "flex" : "none";
    if (!e.mapa) return;
    const g = geometria(e.mapa, e.vista, w, hh);
    if (e.aba === "densidade") desenharDensidade(ctx, e, g);
    else desenharRede(ctx, e, g);
    minimapa();
  }

  function idsClusters(): number[] {
    return e.mapa ? [...new Set(e.mapa.itens.map((i) => i.cluster).filter((c): c is number => c !== undefined))].sort((a, b) => a - b) : [];
  }

  /** Mostra só um cluster (ajustando o zoom a ele) ou, com null, volta a mostrar todos. */
  function focarCluster(c: number | null) {
    if (!e.mapa) return;
    e.clusterFoco = c;
    e.selecionado = null;
    if (c === null) centralizar();
    else {
      const it = e.mapa.itens.filter((i) => i.cluster === c && i.x !== undefined && i.y !== undefined);
      if (it.length) {
        const xs = it.map((i) => i.x!), ys = it.map((i) => i.y!);
        const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
        const W = tela.clientWidth, H = tela.clientHeight;
        const base = geometria(e.mapa, { zoom: 1, cx: 0, cy: 0 }, W, H).px;
        const alvo = Math.min((W - 220) / Math.max(x1 - x0, 1e-9), (H - 180) / Math.max(y1 - y0, 1e-9));
        e.vista = { zoom: Math.min(6, Math.max(0.5, alvo / base)), cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
      }
    }
    legendar();
    montarFoco();
    redesenhar();
  }

  /** Passa para o cluster seguinte (+1) ou anterior (−1); a partir de "todos", começa no primeiro ou no último. */
  function passarCluster(d: number) {
    const ids = idsClusters();
    if (!ids.length) return;
    const k = e.clusterFoco === null ? (d > 0 ? 0 : ids.length - 1) : (ids.indexOf(e.clusterFoco) + d + ids.length) % ids.length;
    focarCluster(ids[k]);
  }

  function montarFoco() {
    focoBarra.innerHTML = "";
    const c = e.clusterFoco;
    if (!e.mapa || c === null || e.aba === "densidade") return void (focoBarra.style.display = "none");
    const ids = idsClusters();
    focoBarra.style.display = "flex";
    const bt = (t: string, ti: string, on: () => void) => { const b = h("button", { type: "button", title: ti, "aria-label": ti }, t); b.onclick = on; return b; };
    const nome = h("span", { class: "foco-nome" }, `<span class="pt" style="background:${css(corCluster(c, e.opcoes.coresCluster))}"></span>${esc(nomeDoCluster(e, c))} <small>(${ids.indexOf(c) + 1} de ${ids.length})</small>`);
    focoBarra.append(bt("‹", "Cluster anterior ([)", () => passarCluster(-1)), nome, bt("›", "Próximo cluster (])", () => passarCluster(1)), bt("Mostrar todos", "Voltar a mostrar todos os clusters (Esc)", () => focarCluster(null)));
  }

  function legendar() {
    legenda.innerHTML = "";
    const m = e.mapa;
    if (!m || e.aba !== "rede") return void (legenda.style.display = "none");
    const cs = new Map<number, number>();
    m.itens.forEach((i) => i.cluster !== undefined && cs.set(i.cluster, (cs.get(i.cluster) ?? 0) + 1));
    legenda.style.display = cs.size ? "flex" : "none";
    [...cs.entries()].sort((a, b) => a[0] - b[0]).forEach(([c, n]) => {
      const d = h("div", { class: e.clusterFoco === c ? "ativo" : "", title: "Clique: ver só este cluster (teclas 1–9, [ e ]) · Duplo clique: renomear" }, `<span class="pt" style="background:${css(corCluster(c, e.opcoes.coresCluster))}"></span>${esc(nomeDoCluster(e, c))} <span style="color:#667085">(${n})</span>`);
      d.ondblclick = () => void renomearCluster(c);
      d.style.cursor = "pointer";
      d.onclick = () => focarCluster(e.clusterFoco === c ? null : c);
      legenda.append(d);
    });
  }

  function zoomPor(f: number) {
    e.vista.zoom = Math.min(50, Math.max(0.2, e.vista.zoom * f));
    redesenhar();
  }
  [["+", "Aproximar", 1.4], ["−", "Afastar", 1 / 1.4], ["⤢", "Ajustar à janela", 0]].forEach(([t, ti, f]) => {
    const b = h("button", { title: String(ti), "aria-label": String(ti) }, String(t));
    b.onclick = () => (f === 0 ? (centralizar(), redesenhar()) : zoomPor(f as number));
    zoomBox.append(b);
  });

  function geoMini(w: number, hh: number) {
    const b = limites(e.mapa!);
    const s = Math.min((w - 16) / (b.x1 - b.x0), (hh - 16) / (b.y1 - b.y0));
    const mx = (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2;
    return { s, X: (x: number) => w / 2 + (x - mx) * s, Y: (y: number) => hh / 2 - (y - my) * s, mx, my };
  }

  function minimapa() {
    const mc = dir.querySelector<HTMLCanvasElement>("canvas.mini");
    if (!mc || !e.mapa) return;
    const dpr = 2;
    const w = mc.clientWidth, hh = mc.clientHeight;
    mc.width = w * dpr;
    mc.height = hh * dpr;
    const c = mc.getContext("2d")!;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = "#fff";
    c.fillRect(0, 0, w, hh);
    const { X, Y } = geoMini(w, hh);
    for (const it of e.mapa.itens) {
      if (it.x === undefined || it.y === undefined) continue;
      c.fillStyle = css(corCluster(it.cluster, e.opcoes.coresCluster));
      c.beginPath();
      c.arc(X(it.x), Y(it.y), 2.2, 0, 7);
      c.fill();
    }
    const g = geometria(e.mapa, e.vista, tela.clientWidth, tela.clientHeight);
    const [a0, b0] = paraMapa(g, 0, 0);
    const [a1, b1] = paraMapa(g, g.largura, g.altura);
    const x0 = Math.max(1, X(a0)), x1 = Math.min(w - 1, X(a1));
    const y0 = Math.max(1, Y(b0)), y1 = Math.min(hh - 1, Y(b1));
    if (x1 > x0 && y1 > y0) {
      c.fillStyle = "rgba(59,109,240,.10)";
      c.strokeStyle = "#3b6df0";
      c.lineWidth = 1.5;
      c.beginPath();
      c.roundRect(x0, y0, x1 - x0, y1 - y0, 6);
      c.fill();
      c.stroke();
    }
  }

  // ---------- dados ----------
  function definirMapa(m: Mapa, nome: string) {
    adicionarPesosPadrao(m);
    e.mapa = m;
    e.nomeArquivo = nome;
    e.selecionado = null;
    passado.length = 0;
    futuro.length = 0;
    e.vista = { zoom: 1, cx: 0, cy: 0 };
    e.opcoes.peso = m.nomesPesos[0] ?? "";
    e.opcoes.pontuacao = m.nomesPontuacoes[0] ?? "";
    e.opcoes.coresCluster = new Map();
    e.nomesCluster = new Map();
    if (sessao.mapa && sessao.mapa.arquivo === nome && sessao.mapa.assinatura === assinaturaMapa(m)) {
      try {
        e.nomesCluster = new Map(sessao.mapa.nomes.filter(([c, t]) => typeof c === "number" && typeof t === "string"));
        e.opcoes.coresCluster = new Map(sessao.mapa.cores.filter(([c, v]) => typeof c === "number" && Array.isArray(v) && v.length === 3));
      } catch { /* sessão inválida */ }
    }
    e.clusterFoco = null;
    focoBarra.style.display = "none";
    const b = limites(m);
    e.vista.cx = (b.x0 + b.x1) / 2;
    e.vista.cy = (b.y0 + b.y1) / 2;
    prepararMapa().then(() => {
      if (e.mapa === m && e.nomesCluster.size === 0) e.nomesCluster = rotularClusters(m);
      centralizar();
      montarTudo();
    });
  }

  function centralizar() {
    if (!e.mapa) return;
    const b = limites(e.mapa);
    e.vista = { zoom: 1, cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2 };
  }

  function rodarLayout(): Promise<void> {
    const m = e.mapa!;
    mensagem = T.msg.calculando;
    calculando = true;
    redesenhar();
    montarStatus();
    return new Promise((res) => {
      const w = new Worker(new URL("../core/trabalhador.ts", import.meta.url), { type: "module" });
      w.onmessage = (ev) => {
        if (ev.data.ok) m.itens.forEach((it, i) => ((it.x = ev.data.x[i]), (it.y = ev.data.y[i])));
        else mensagem = String(ev.data.erro);
        if (ev.data.ok) mensagem = "";
        w.terminate();
        calculando = false;
        res();
      };
      w.onerror = () => {
        calculando = false;
        mensagem = T.msg.erroLayout;
        w.terminate();
        res();
      };
      w.postMessage({ n: m.itens.length, links: m.links, opcoes: layoutOp });
    });
  }

  function rodarAgrupamento() {
    const m = e.mapa!;
    const cl = agrupar(m.itens.length, m.links, clusterOp);
    m.itens.forEach((it, i) => (it.cluster = cl[i]));
  }

  async function prepararMapa() {
    const m = e.mapa!;
    if (m.itens.some((i) => i.cluster === undefined)) rodarAgrupamento();
    if (m.itens.some((i) => i.x === undefined || i.y === undefined)) await rodarLayout();
    mensagem = "";
  }

  async function abrirArquivos(arquivos: File[]) {
    try {
      let texMapa: string | undefined, texRede: string | undefined, nome = "";
      for (const f of arquivos) {
        const t = await f.text();
        if (pareceProjeto(t)) return void restaurarProjeto(t);
        const tipo = classificarArquivo(t);
        if (tipo === "mapa" && !texMapa) ((texMapa = t), (nome = f.name));
        else if (tipo === "rede" && !texRede) texRede = t;
      }
      if (!texMapa) throw new Error(T.msg.precisaMapa);
      definirMapa(montarMapa(texMapa, texRede), nome);
    } catch (err) {
      mensagem = `${T.msg.arquivoInvalido} ${(err as Error).message}`;
      montarStatus();
    }
  }

  function restaurarProjeto(texto: string) {
    try {
      const p = lerProjeto(texto);
      definirMapa(p.mapa, p.nome || "projeto");
      e.nomesCluster = new Map(p.nomesCluster);
      e.opcoes.coresCluster = new Map(p.coresCluster);
      aplicarOpcoes(e.opcoes, p.opcoes);
      if (p.paleta in PALETAS) paletaAtiva.nome = p.paleta;
      paletaAtiva.daltonismo = !!p.daltonismo;
      if (["rede", "sobreposicao", "densidade"].includes(p.aba)) e.aba = p.aba as Estado["aba"];
      mensagem = "";
      montarTudo();
      redesenhar();
    } catch (err) {
      mensagem = `${T.msg.arquivoInvalido} ${(err as Error).message}`;
      montarStatus();
    }
  }

  /** Abre um mapa (e opcionalmente a rede) a partir de endereços da web. O servidor precisa permitir o acesso (CORS). */
  async function abrirPorUrl(urlMapa: string, urlRede?: string) {
    try {
      const baixar = async (u: string) => {
        const r = await fetch(new URL(u, location.href).href);
        if (!r.ok) throw new Error(`${u}: resposta ${r.status}`);
        return r.text();
      };
      const [a, b] = await Promise.all([baixar(urlMapa), urlRede ? baixar(urlRede) : Promise.resolve(undefined)]);
      definirMapa(montarMapa(a, b), decodeURIComponent(urlMapa.split("/").pop() || "mapa").split("?")[0]);
    } catch (err) {
      const m = (err as Error).message;
      mensagem = `${T.msg.arquivoInvalido} ${/Failed to fetch|NetworkError|Load failed/i.test(m) ? "não foi possível baixar o arquivo (o endereço está errado ou o site não permite o acesso de outros sites)." : m}`;
      montarStatus();
    }
  }

  async function abrirExemplo(qual: "periodicos" | "termos" = "periodicos") {
    const base = import.meta.env.BASE_URL + "exemplos/";
    if (qual === "termos") {
      const texto = await fetch(base + "corpus.txt").then((r) => r.text());
      definirMapa(mapaDeTermos(lerDocumentos(texto), { ...TERMOS_PADRAO, idioma: "en", minOcorrencias: 3, criterio: "frequencia" } as never), "corpus.txt");
      return;
    }
    const [a, b] = await Promise.all([fetch(base + "journal_map.txt").then((r) => r.text()), fetch(base + "journal_network_sparse.txt").then((r) => r.text())]);
    definirMapa(montarMapa(a, b), "journal_map.txt");
  }

  function exportarMapa(): { mapa: string; rede: string } {
    const m = e.mapa!;
    const pesos = m.nomesPesos, pont = m.nomesPontuacoes;
    const cab = ["id", "label", "x", "y", "cluster", ...pesos.map((p) => `weight<${p}>`), ...pont.map((p) => `score<${p}>`)];
    const linhas = m.itens.map((it) => [it.id, it.rotulo, it.x?.toFixed(4) ?? "", it.y?.toFixed(4) ?? "", it.cluster ?? "", ...pesos.map((p) => it.pesos[p] ?? ""), ...pont.map((p) => it.pontuacoes[p] ?? "")].map((v) => (typeof v === "string" && /[\t"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : String(v))).join("\t"));
    const rede = m.links.map((l) => `${m.itens[l.a].id}\t${m.itens[l.b].id}\t${l.forca}`).join("\n");
    return { mapa: "\uFEFF" + [cab.join("\t"), ...linhas].join("\r\n"), rede: rede.replace(/\n/g, "\r\n") };
  }

  // ---------- painéis ----------
  /** Faixa de opções (fita): abas curtas em cima e, embaixo, uma linha de botões com ícone e rótulo curto. */
  type FitaAba = "arquivo" | "ver" | "analises" | "exportar" | "ajuda";
  let fita: FitaAba = "arquivo";
  function montarAbas() {
    abas.innerHTML = "";
    const topo = h("div", { class: "fita-abas" });
    topo.setAttribute("role", "tablist");
    const gav = h("button", { type: "button", class: "ic ic-svg gaveta", title: "Mostrar ou ocultar o painel lateral", "aria-label": "Mostrar ou ocultar o painel lateral" }, ICONES.painel);
    gav.onclick = () => { app.classList.toggle("sem-lateral"); requestAnimationFrame(() => redesenhar()); };
    const marca = h("button", { type: "button", class: "marca-min", title: "Tela inicial e créditos", "aria-label": "Tela inicial e créditos" }, `<img src="${import.meta.env.BASE_URL}icone.svg" alt="" height="26">`);
    marca.onclick = () => telaInicial();
    topo.append(gav, marca);
    const NOMES: [FitaAba, string][] = [["arquivo", "Arquivo"], ["ver", "Visualização"], ["analises", "Análises"], ["exportar", "Exportar"], ["ajuda", "Ajuda"]];
    for (const [k, nome] of NOMES) {
      const b = h("button", { type: "button", role: "tab", "aria-selected": String(fita === k) }, nome);
      if (fita === k) b.className = "ativa";
      b.onclick = () => { fita = k; montarAbas(); };
      topo.append(b);
    }
    topo.append(h("span", { class: "abas-esp" }));
    const pq = (txt: string, titulo: string, on: () => void, off: boolean) => {
      const b = h("button", { type: "button", class: "ic ic-svg", title: titulo, "aria-label": titulo }, txt);
      b.disabled = off || !e.mapa;
      b.onclick = on;
      return b;
    };
    topo.append(pq(ICONES.desfazer, "Desfazer (Ctrl+Z)", () => desfazer(), passado.length === 0), pq(ICONES.refazer, "Refazer (Ctrl+Shift+Z)", () => refazer(), futuro.length === 0));

    const linhaOp = h("div", { class: "fita-opcoes" });
    const fb = (icone: string, rotulo: string, titulo: string, on: () => void, opts: { off?: boolean; sempre?: boolean; ativo?: boolean } = {}) => {
      const b = h("button", { type: "button", class: "fb" + (opts.ativo ? " ativo" : ""), title: titulo, "aria-label": titulo }, `${icone}<span>${rotulo}</span>`);
      b.disabled = !!opts.off || (!opts.sempre && !e.mapa);
      b.onclick = on;
      return b;
    };
    const sep = () => h("span", { class: "fb-sep" });
    const exportOpcoes = () => [{ rotulo: "Fundo transparente", tipo: "check" as const, valor: expOp.transparente, on: (v: boolean | string) => (expOp.transparente = v as boolean) }, { rotulo: "Título na figura:", tipo: "texto" as const, valor: expOp.titulo, on: (v: boolean | string) => (expOp.titulo = v as string) }];
    if (fita === "arquivo") {
      linhaOp.append(
        fb(ICONES.criar, "Criar", "Criar um mapa: importar Scopus, Web of Science, RIS, OpenAlex ou Crossref", () => abrirAssistente(), { sempre: true }),
        fb(ICONES.abrir, "Abrir", "Abrir mapa e rede (formato do VOSviewer) ou projeto", () => entrada.click(), { sempre: true }),
        fb(ICONES.rede, "Exemplo", "Abrir um mapa de exemplo", () => void abrirExemplo(), { sempre: true }),
        sep(),
        fb(ICONES.comparar, "Comparar", "Comparar dois períodos", () => abrirComparacao(e), { off: !(e.mapa?.registros && e.mapa.config) }),
        fb(ICONES.projeto, "Projeto", "Salvar o projeto (.litscape) para continuar depois", () => void salvarArquivo((e.nomeArquivo.replace(/\.[^.]+$/, "") || "mapa") + ".litscape", criarProjeto(e), "application/json")),
      );
    } else if (fita === "ver") {
      const v: [Aba, string, string][] = [["rede", "Rede", "rede"], ["sobreposicao", "Sobreposição", "tempo"], ["densidade", "Densidade", "densidade"]];
      for (const [a, nome, ic] of v) linhaOp.append(fb(ICONES[ic as keyof typeof ICONES], nome, T.abasTitulo[a], () => { e.aba = a; montarAbas(); montarEsquerda(); redesenhar(); }, { sempre: true, ativo: e.aba === a }));
      linhaOp.append(
        sep(),
        fb(ICONES.clusters, "Clusters", "Ver um cluster de cada vez", () => abrirClustersSeparados(e, (c) => focarCluster(c))),
        fb(ICONES.tabela, "Tabela", "Tabela de itens e documentos (T)", () => abrirTabela(e, selecionarItem)),
        fb(ICONES.painel, "Painel", "Mostrar ou ocultar o painel lateral", () => { app.classList.toggle("sem-lateral"); requestAnimationFrame(() => redesenhar()); }, { sempre: true }),
      );
    } else if (fita === "analises") {
      linhaOp.append(
        fb(ICONES.tempo, "Linha do tempo", "Linha do tempo por cluster", () => abrirAnalises(e, "tempo")),
        fb(ICONES.analises, "Picos", "Picos de atividade (Kleinberg)", () => abrirAnalises(e, "picos")),
        fb(ICONES.clusters, "Qualidade", "Qualidade dos clusters (silhueta)", () => abrirAnalises(e, "qualidade")),
        fb(ICONES.rede, "Itens-ponte", "Itens-ponte (intermediação)", () => abrirAnalises(e, "pontes")),
        sep(),
        fb(ICONES.metricas, "Métricas", "Métricas do corpus, países, instituições, mais citados e colaboração", () => abrirMetricas(e), { off: !e.mapa?.registros }),
      );
    } else if (fita === "exportar") {
      for (const g of gruposExportar()) {
        for (const a of g.acoes) linhaOp.append(fb(a.icone, a.nome.replace(/^PNG, /, "PNG ").replace(/ \(.*\)$/, ""), a.dica, () => void a.fn()));
        linhaOp.append(sep());
      }
      linhaOp.append(fb(ICONES.exportar, "Opções", "Fundo transparente, título e todas as opções de exportação", () => abrirExportar(gruposExportar(), exportOpcoes())));
    } else {
      linhaOp.append(
        fb(ICONES.ajuda, "Ler o mapa", "Como ler este mapa (?)", () => abrirAjuda(textoLeitura(e))),
        fb(ICONES.inicio, "Tela inicial", "Tela inicial e créditos", () => telaInicial(), { sempre: true }),
        fb(ICONES.projeto, "Guia de uso", "Abrir o guia de uso no GitHub", () => window.open(CREDITOS.repositorio + "/blob/main/docs/guia-de-uso.md", "_blank", "noopener"), { sempre: true }),
      );
    }
    abas.append(topo, linhaOp);
  }

  function montarStatus() {
    status.innerHTML = "";
    if (e.mapa) {
      const s = estatisticas(e.mapa);
      const f = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
      status.append(h("span", {}, `${T.status.itens}: <b>${s.itens}</b>`), h("span", {}, `${T.status.clusters}: <b>${s.clusters}</b>`), h("span", {}, `${T.status.links}: <b>${s.links}</b>`), ...(e.aba !== "densidade" ? [h("span", { title: "Linhas desenhadas na tela" }, `Linhas exibidas: <b>${Math.min(e.opcoes.linhasMax, e.mapa.links.filter((l) => l.forca >= e.opcoes.forcaMinima).length)}</b>`)] : []), h("span", {}, `${T.status.forca}: <b>${f(s.forcaTotal)}</b>`));
    }
    if (mensagem) status.append(h("span", { class: mensagem.startsWith(T.msg.arquivoInvalido) ? "erro" : "" }, esc(mensagem)));
  }

  const num = (v: number, min: number, max: number, step: number, on: (v: number) => void) => {
    const i = h("input", { type: "number", min: String(min), max: String(max), step: String(step), value: String(v) });
    i.onchange = () => on(Math.min(max, Math.max(min, parseFloat(i.value) || 0)));
    return i;
  };
  const fmt = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
  const slider = (v: number, min: number, max: number, step: number, on: (v: number) => void) => {
    const w = h("span", { class: "slider" });
    const i = h("input", { type: "range", min: String(min), max: String(max), step: String(step), value: String(v) });
    const o = h("output", {}, fmt(v));
    i.oninput = () => { o.textContent = fmt(parseFloat(i.value)); on(parseFloat(i.value)); };
    w.append(i, o);
    return w;
  };
  const linha = (rotulo: string, ctl: HTMLElement) => {
    const l = h("label", { class: "l" }, `<span>${rotulo}</span>`);
    l.append(ctl);
    return l;
  };
  const sel = (opts: string[], atual: string, on: (v: string) => void) => {
    const s = h("select");
    opts.forEach((o) => s.append(h("option", o === atual ? { value: o, selected: "" } : { value: o }, esc(o))));
    s.onchange = () => on(s.value);
    return s;
  };
  const check = (rotulo: string, v: boolean, on: (v: boolean) => void) => {
    const c = h("input", v ? { type: "checkbox", checked: "" } : { type: "checkbox" });
    c.onchange = () => on(c.checked);
    const l = h("label", { class: "l" }, `<span>${rotulo}</span>`);
    l.append(c);
    return l;
  };
  const fechados = new Set<string>(["Cores", "Linhas"]);
  const grupo = (titulo: string, ...els: HTMLElement[]) => {
    const f = h("fieldset", { class: fechados.has(titulo) ? "fechado" : "" }, `<legend tabindex="0" role="button" aria-expanded="${!fechados.has(titulo)}" title="Recolher ou expandir">${titulo}</legend>`);
    const lg = f.querySelector("legend")!;
    const alterna = () => {
      const fecha = !f.classList.contains("fechado");
      f.classList.toggle("fechado", fecha);
      lg.setAttribute("aria-expanded", String(!fecha));
      if (fecha) fechados.add(titulo); else fechados.delete(titulo);
    };
    lg.onclick = alterna;
    lg.onkeydown = (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); alterna(); } };
    f.append(...els);
    return f;
  };
  const botao = (txt: string, on: () => void, prim = false, semMapa = false) => {
    const b = h("button", { class: "b" + (prim ? " prim" : ""), type: "button" }, txt);
    if (semMapa) b.disabled = true;
    b.onclick = on;
    return b;
  };

  function coresClusters(R: () => void): HTMLElement[] {
    if (!e.mapa) return [];
    const cs = [...new Set(e.mapa.itens.map((i) => i.cluster).filter((c): c is number => c !== undefined))].sort((a, b) => a - b);
    if (!cs.length) return [];
    const caixa = h("div", { class: "cores-cl" }, `<span class="sobre">${T.opcoes.coresCluster}</span>`);
    cs.forEach((c) => {
      const [r, g, b] = corCluster(c, e.opcoes.coresCluster);
      const hex = "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
      const i = h("input", { type: "color", value: hex, title: `Cluster ${c}`, "aria-label": `Cor do cluster ${c}` });
      i.oninput = () => {
        const n = parseInt(i.value.slice(1), 16);
        e.opcoes.coresCluster.set(c, [(n >> 16) & 255, (n >> 8) & 255, n & 255]);
        R();
      };
      caixa.append(i);
    });
    return [caixa];
  }

  function montarDireita() {
    dir.innerHTML = "";
    const o = e.opcoes;
    const m = e.mapa;
    const R = () => { montarStatus(); redesenhar(); };
    if (!m) return void dir.append(h("div", { class: "dicas" }, "<h4>Para começar</h4><ul><li><b>Criar…</b> importa Scopus, Web of Science, RIS, OpenAlex ou Crossref, ou busca online.</li><li><b>Abrir…</b> lê mapa e rede no formato do VOSviewer.</li><li>Arraste arquivos para a janela.</li></ul><h4>Atalhos</h4><ul><li><b>T</b> tabela · <b>?</b> como ler o mapa</li><li><b>+ / −</b> zoom · <b>0</b> centralizar</li><li><b>Ctrl+Z</b> desfazer</li></ul>"));
    const mini = h("canvas", { class: "mini" });
    mini.style.position = "static";
    const esquemas = Object.keys(ESQUEMAS);
    if (e.aba !== "densidade" && m) {
      dir.append(grupo(T.opcoes.visualizacao, linha(T.opcoes.escala, slider(o.escala, 0.5, 2.5, 0.1, (v) => ((o.escala = v), R()))), linha("Tamanho dos itens", slider(o.tamanhoItem, 0.5, 2.5, 0.1, (v) => ((o.tamanhoItem = v), R()))), linha(T.opcoes.pesos, sel(m.nomesPesos.length ? m.nomesPesos : ["—"], o.peso, (v) => ((o.peso = v), R())))));
      if (e.aba === "sobreposicao" && m.nomesPontuacoes.length) dir.append(grupo(T.opcoes.pontuacoes, linha(T.opcoes.pontuacoes, sel(m.nomesPontuacoes, o.pontuacao, (v) => ((o.pontuacao = v), R()))), linha(T.opcoes.esquema, sel(esquemas, o.esquemaSobreposicao, (v) => ((o.esquemaSobreposicao = v), R()))), linha("Valor mínimo", num(+(faixaPontuacao(m, o)?.min ?? 0).toFixed(3), -1e9, 1e9, 0.1, (v) => ((o.sobreposicaoMin = v), R()))), linha("Valor máximo", num(+(faixaPontuacao(m, o)?.max ?? 0).toFixed(3), -1e9, 1e9, 0.1, (v) => ((o.sobreposicaoMax = v), R()))), botao("Faixa automática", () => { o.sobreposicaoMin = undefined; o.sobreposicaoMax = undefined; montarDireita(); R(); })));
      dir.append(
        grupo(T.opcoes.rotulos, check("Contorno claro no texto", !!o.contornoRotulo[e.aba], (v) => ((o.contornoRotulo[e.aba] = v), R())), linha(T.opcoes.variacaoTamanho, slider(o.variacaoRotulo, 0, 1, 0.1, (v) => ((o.variacaoRotulo = v), R()))), linha(T.opcoes.forma, sel([T.opcoes.circulos, T.opcoes.molduras], o.formaItem === "circulos" ? T.opcoes.circulos : T.opcoes.molduras, (v) => ((o.formaItem = v === T.opcoes.circulos ? "circulos" : "molduras"), R()))), linha(T.opcoes.comprimentoMax, slider(o.comprimentoMax, 5, 60, 1, (v) => ((o.comprimentoMax = v), R())))),
        grupo(T.opcoes.linhas, linha("Variação da espessura", slider(o.variacaoLinha, 0, 1, 0.1, (v) => ((o.variacaoLinha = v), R()))), linha(T.opcoes.forcaMinima, num(o.forcaMinima, 0, 1e9, 1, (v) => ((o.forcaMinima = v), R()))), linha(T.opcoes.linhasMax, num(o.linhasMax, 0, 100000, 100, (v) => ((o.linhasMax = v), R()))), check(T.opcoes.linhasColoridas, o.linhasColoridas, (v) => ((o.linhasColoridas = v), R())), check(T.opcoes.linhasCurvas, o.linhasCurvas, (v) => ((o.linhasCurvas = v), R())), linha("Mostrar linhas", sel(["Todas", "Só dentro dos clusters", "Só as mais fortes"], o.linhasModo === "todas" ? "Todas" : o.linhasModo === "dentro" ? "Só dentro dos clusters" : "Só as mais fortes", (v) => ((o.linhasModo = v === "Todas" ? "todas" : v.startsWith("Só dentro") ? "dentro" : "fortes"), R())))),
        grupo("Clusters", check("Áreas suaves por cluster", o.halos, (v) => ((o.halos = v), R())), check("Nome do cluster no mapa", o.nomesCluster, (v) => ((o.nomesCluster = v), R())), botao("Nomear clusters automaticamente", () => { e.nomesCluster = rotularClusters(m); legendar(); montarEsquerda(); R(); })),
        grupo(T.opcoes.cores, check(T.opcoes.fundoPreto, o.fundoPreto, (v) => ((o.fundoPreto = v), R())), linha("Paleta", sel(Object.keys(PALETAS), paletaAtiva.nome, (v) => { paletaAtiva.nome = v; e.opcoes.coresCluster.clear(); montarDireita(); legendar(); R(); })), check("Paleta para daltonismo", paletaAtiva.daltonismo, (v) => { paletaAtiva.daltonismo = v; e.opcoes.coresCluster.clear(); montarDireita(); legendar(); R(); }), ...coresClusters(R)),
      );
    } else if (m) {
      dir.append(
        grupo(T.opcoes.densidade, linha(T.opcoes.escala, slider(o.escala, 0.5, 2.5, 0.1, (v) => ((o.escala = v), R()))), linha(T.opcoes.pesos, sel(m.nomesPesos.length ? m.nomesPesos : ["—"], o.peso, (v) => ((o.peso = v), R()))), linha(T.opcoes.larguraKernel, slider(o.larguraKernel, 0.1, 1.5, 0.05, (v) => ((o.larguraKernel = v), R()))), linha(T.opcoes.variacaoTamanho, slider(o.variacaoRotulo, 0, 1, 0.1, (v) => ((o.variacaoRotulo = v), R()))), linha(T.opcoes.comprimentoMax, slider(o.comprimentoMax, 5, 60, 1, (v) => ((o.comprimentoMax = v), R()))), check(T.opcoes.densidadeClusters, o.densidadeClusters, (v) => ((o.densidadeClusters = v), R())), linha(T.opcoes.esquema, sel(esquemas, o.esquemaDensidade, (v) => ((o.esquemaDensidade = v), R())))),
      );
    }
    dir.prepend(h("div", { class: "titulo-s" }, "Visão geral"), mini);
    minimapa();
    const irPara = (ev: PointerEvent) => {
      if (!e.mapa) return;
      const r = mini.getBoundingClientRect();
      const q = geoMini(r.width, r.height);
      e.vista.cx = q.mx + (ev.clientX - r.left - r.width / 2) / q.s;
      e.vista.cy = q.my - (ev.clientY - r.top - r.height / 2) / q.s;
      redesenhar();
    };
    mini.onpointerdown = (ev) => { mini.setPointerCapture(ev.pointerId); irPara(ev); };
    mini.onpointermove = (ev) => { if (ev.buttons) irPara(ev); };
  }

  function montarEsquerda() {
    lateral.innerHTML = "";
    const ab = h("div", { class: "painel-abas" });
    ab.setAttribute("role", "tablist");
    (["ver", "itens", "analise"] as PainelAba[]).forEach((p) => {
      const b = h("button", { type: "button", role: "tab", "aria-selected": String(painel === p) }, T.painel[p]);
      if (painel === p) b.className = "ativa";
      b.onclick = () => ((painel = p), montarEsquerda());
      ab.append(b);
    });
    const corpo = h("div", { class: "painel" });
    lateral.append(ab, corpo);
    if (painel === "ver") {
      corpo.append(dir);
      montarDireita();
    } else if (painel === "itens" && e.mapa) {
      const m = e.mapa;
      const f = h("input", { type: "text", class: "largo", placeholder: T.itens.filtro, value: filtro });
      const lista = h("div", { class: "lista" });
      const pintar = () => {
        lista.innerHTML = "";
        const idx = m.itens.map((_, i) => i).filter((i) => m.itens[i].rotulo.toLowerCase().includes(filtro.toLowerCase()));
        const linhaItem = (i: number) => {
          const d = h("div", {}, `<span class="pt" style="background:${css(corCluster(m.itens[i].cluster, e.opcoes.coresCluster))}"></span>${esc(m.itens[i].rotulo)}`);
          d.onclick = () => focar(i);
          d.onmouseenter = () => ((e.hover = i), redesenhar());
          d.onmouseleave = () => ((e.hover = null), redesenhar());
          return d;
        };
        if (agruparLista) {
          const cs = [...new Set(idx.map((i) => m.itens[i].cluster))].sort((a, b) => (a ?? 1e9) - (b ?? 1e9));
          for (const c of cs) {
            const mem = idx.filter((i) => m.itens[i].cluster === c);
            lista.append(h("div", { class: "grupo" }, c === undefined ? T.itens.semCluster : `${nomeDoCluster(e, c)} (${mem.length})`));
            mem.forEach((i) => lista.append(linhaItem(i)));
          }
        } else idx.forEach((i) => lista.append(linhaItem(i)));
      };
      f.oninput = () => ((filtro = f.value), pintar());
      corpo.append(f, check(T.itens.agrupar, agruparLista, (v) => ((agruparLista = v), pintar())), lista);
      pintar();
    } else if (painel === "itens") {
      corpo.append(h("div", { class: "sobre" }, T.msg.semMapa));
    } else if (painel === "analise") {
      const norm: Record<string, Normalizacao> = { [T.analise.nenhuma]: "nenhuma", [T.analise.forcaAssociacao]: "forca-associacao", [T.analise.fracionamento]: "fracionamento" };
      const nomeNorm = Object.keys(norm).find((k) => norm[k] === layoutOp.normalizacao)!;
      const atualizarLayout = async () => {
        if (!e.mapa) return;
        guardar();
        e.mapa.itens.forEach((it) => ((it.x = undefined), (it.y = undefined)));
        await rodarLayout();
        if (e.mapa.itens.some((it) => it.x === undefined)) { const f = passado.pop(); if (f) aplicar(f); }
        centralizar();
        montarStatus();
        montarEsquerda();
        redesenhar();
      };
      const girar = (fn: (x: Float64Array, y: Float64Array) => void) => {
        if (!e.mapa) return;
        const x = Float64Array.from(e.mapa.itens.map((i) => i.x ?? 0));
        const y = Float64Array.from(e.mapa.itens.map((i) => i.y ?? 0));
        guardar();
        fn(x, y);
        e.mapa.itens.forEach((it, i) => ((it.x = x[i]), (it.y = y[i])));
        montarEsquerda();
        redesenhar();
      };
      corpo.append(
        grupo(T.analise.layout, linha(T.analise.normalizacao, sel(Object.keys(norm), nomeNorm, (v) => (layoutOp.normalizacao = norm[v]))), linha(T.analise.atracao, num(layoutOp.atracao, 1, 20, 1, (v) => (layoutOp.atracao = v))), linha(T.analise.repulsao, num(layoutOp.repulsao, -9, 19, 1, (v) => (layoutOp.repulsao = v))), linha("Cálculo", sel(["Automático", "Exato (lento)", "Aproximado (rápido)"], layoutOp.aproximar === "auto" ? "Automático" : layoutOp.aproximar === "nunca" ? "Exato (lento)" : "Aproximado (rápido)", (v) => (layoutOp.aproximar = v.startsWith("Exato") ? "nunca" : v.startsWith("Aprox") ? "sempre" : "auto"))), check("Compactar grupos distantes", layoutOp.compactar, (v) => (layoutOp.compactar = v)), botao(T.analise.padrao, () => { Object.assign(layoutOp, LAYOUT_PADRAO); montarEsquerda(); }), botao(T.analise.atualizarLayout, () => void atualizarLayout(), true, !e.mapa)),
        grupo(T.analise.agrupamento, linha(T.analise.resolucao, num(clusterOp.resolucao, 0, 10, 0.05, (v) => (clusterOp.resolucao = v))), linha(T.analise.tamanhoMin, num(clusterOp.tamanhoMinimo, 1, 1000, 1, (v) => (clusterOp.tamanhoMinimo = v))), check(T.analise.juntar, clusterOp.juntarPequenos, (v) => (clusterOp.juntarPequenos = v)), botao(T.analise.atualizarAgrupamento, () => { if (!e.mapa) return; guardar(); rodarAgrupamento(); montarStatus(); montarEsquerda(); redesenhar(); }, true, !e.mapa)),
        grupo(T.analise.girar, linha(T.analise.graus, num(graus, -360, 360, 1, (v) => (graus = v))), botao(T.analise.girarBtn, () => girar((x, y) => rotacionar(x, y, graus))), botao(T.analise.espelharH, () => girar((x) => x.forEach((v, i) => (x[i] = -v))), false, !e.mapa), botao(T.analise.espelharV, () => girar((_, y) => y.forEach((v, i) => (y[i] = -v))), false, !e.mapa)),
      );
    }
  }

  const expOp = { transparente: false, titulo: "" };
  const tituloFig = (ctx: CanvasRenderingContext2D, w: number) => {
    if (!expOp.titulo.trim()) return;
    ctx.font = '600 17px "Inter", system-ui, sans-serif';
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = e.opcoes.fundoPreto && e.aba !== "densidade" ? "#fff" : "#101828";
    ctx.fillText(expOp.titulo.trim(), 16, 14, w - 32);
  };

  /** PNG em resolução dobrada, com a legenda de clusters desenhada na imagem. */
  async function gerarPng(escala = 2): Promise<Blob | null> {
    const w = tela.clientWidth, hh = tela.clientHeight;
    const cv = document.createElement("canvas");
    cv.width = Math.round(w * escala);
    cv.height = Math.round(hh * escala);
    const ctx = cv.getContext("2d")!;
    ctx.setTransform(escala, 0, 0, escala, 0, 0);
    ctx.fillStyle = e.opcoes.fundoPreto && e.aba !== "densidade" ? "#000" : "#fff";
    ctx.fillRect(0, 0, w, hh);
    const g = geometria(e.mapa!, e.vista, w, hh);
    const est = { ...e, hover: null };
    if (e.aba === "densidade") desenharDensidade(ctx, est, g);
    else {
      desenharRede(ctx, est, g);
      if (e.aba === "rede") desenharLegendaClusters(ctx, e, w);
    }
    tituloFig(ctx, w);
    return new Promise((r) => cv.toBlob(r, "image/png"));
  }

  /** CSV dos itens (rótulo, cluster, pesos, pontuações, posição, grau e força), em UTF-8 com BOM e separador ";" para abrir direto no Excel brasileiro. */
  function itensCsv(): string {
    const m = e.mapa!;
    const grau = new Array(m.itens.length).fill(0), forca = new Array(m.itens.length).fill(0);
    for (const l of m.links) { grau[l.a]++; grau[l.b]++; forca[l.a] += l.forca; forca[l.b] += l.forca; }
    const q = (v: unknown) => { const t = String(v ?? ""); return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
    const num = (v: number) => String(Math.round(v * 1e4) / 1e4).replace(".", ",");
    const cab = ["item", "cluster", ...m.nomesPesos, ...m.nomesPontuacoes, "ligações", "força total das ligações", "x", "y"];
    const linhas = m.itens.map((it, i) => [it.rotulo, it.cluster ?? "", ...m.nomesPesos.map((n) => num(it.pesos[n] ?? 0)), ...m.nomesPontuacoes.map((n) => num(it.pontuacoes[n] ?? 0)), grau[i], num(forca[i]), num(it.x ?? 0), num(it.y ?? 0)]);
    return "\ufeff" + [cab, ...linhas].map((r) => r.map(q).join(";")).join("\r\n");
  }

  function gruposExportar(): GrupoExportar[] {
    if (!e.mapa) return [];
    const salvar = salvarArquivo;
    return [
      { titulo: "Figura para o artigo", acoes: [
        { icone: ICONES.imagem, nome: "PNG, 1 coluna", dica: "8,5 cm de largura, 300 dpi", fn: () => pngArtigo(8.5, 300) },
        { icone: ICONES.imagem, nome: "PNG, 2 colunas", dica: "17 cm de largura, 300 dpi", fn: () => pngArtigo(17, 300) },
        { icone: ICONES.imagem, nome: "PNG, alta resolução", dica: "17 cm de largura, 600 dpi", fn: () => pngArtigo(17, 600) },
        { icone: ICONES.vetor, nome: "SVG (vetorial)", dica: "Edita no Inkscape ou Illustrator; sem perda de qualidade", fn: () => salvar("mapa.svg", gerarSvg(), "image/svg+xml") },
        { icone: ICONES.imagem, nome: "PNG da tela", dica: "Tamanho atual da janela, resolução dobrada", fn: async () => { const bl = await gerarPng(2); if (bl) await salvar("mapa.png", new Uint8Array(await bl.arrayBuffer()), "image/png"); } },
      ] },
      { titulo: "Dados e tabelas", acoes: [
        { icone: ICONES.csv, nome: "Itens (CSV)", dica: "Tabela com cluster, pesos, ligações e posição; abre no Excel", fn: () => salvar("itens.csv", itensCsv(), "text/csv") },
        { icone: ICONES.rede, nome: "Gephi (GEXF)", dica: "Rede com clusters e atributos", fn: () => salvar("rede.gexf", paraGexf(e.mapa!), "application/xml") },
        { icone: ICONES.rede, nome: "GraphML", dica: "Gephi, Cytoscape, yEd, NetworkX", fn: () => salvar("rede.graphml", paraGraphml(e.mapa!), "application/xml") },
        { icone: ICONES.rede, nome: "Pajek", dica: "Arquivos .net e .clu", fn: async () => { const p = paraPajek(e.mapa!); await salvar("rede.net", p.net, "text/plain"); await salvar("rede.clu", p.clu, "text/plain"); } },
        { icone: ICONES.csv, nome: "Formato VOSviewer", dica: "Arquivos de mapa e de rede (.txt)", fn: async () => { const x = exportarMapa(); await salvar("mapa.txt", x.mapa, "text/plain"); await salvar("rede.txt", x.rede, "text/plain"); } },
      ] },
      { titulo: "Projeto", acoes: [
        { icone: ICONES.projeto, nome: "Projeto (.litscape)", dica: "Mapa, documentos e configurações para continuar depois", fn: () => salvar((e.nomeArquivo.replace(/\.[^.]+$/, "") || "mapa") + ".litscape", criarProjeto(e), "application/json") },
      ] },
    ];
  }

  /** PNG com largura física em cm e densidade em dpi (metadado gravado no arquivo). */
  async function pngArtigo(larguraCm: number, dpi: number) {
    if (!e.mapa) return;
    const pxAlvo = Math.round((larguraCm / 2.54) * dpi);
    const escala = Math.min(8, pxAlvo / Math.max(1, tela.clientWidth));
    const blob = await gerarPng(escala);
    if (!blob) return;
    const bytes = definirDpi(new Uint8Array(await blob.arrayBuffer()), dpi);
    await salvarArquivo(`mapa-${String(larguraCm).replace(".", ",")}cm-${dpi}dpi.png`, bytes, "image/png");
  }

  function gerarSvg(): string {
    const w = tela.clientWidth, hh = tela.clientHeight;
    const ctx = new ContextoSvg(w, hh);
    if (!expOp.transparente) { ctx.fillStyle = e.opcoes.fundoPreto && e.aba !== "densidade" ? "#000" : "#fff"; ctx.fillRect(0, 0, w, hh); }
    const g = geometria(e.mapa!, e.vista, w, hh);
    if (e.aba === "densidade") ctx.imagem(canvas.toDataURL("image/png"));
    else {
      desenharRede(ctx as unknown as CanvasRenderingContext2D, { ...e, hover: null, selecionado: e.selecionado }, g);
      if (e.aba === "rede") desenharLegendaClusters(ctx as unknown as CanvasRenderingContext2D, e, w);
    }
    tituloFig(ctx as unknown as CanvasRenderingContext2D, w);
    return ctx.toString();
  }

  function abrirAssistente() {
    const op: OpcoesTermos = { ...TERMOS_PADRAO, criterio: "frequencia" };
    const bib = { analise: "palavras-chave" as Analise, minOcorrencias: 2, maxItens: 200, maxAutoresPorDoc: 25, soMaior: false, poda: "nenhuma" as Poda, similaridade: "contagem" as Similaridade, topPorAno: 0 };
    const CHAVE_VOC = "litscape:vocabulario:v1";
    const voc = { apelidos: "", excluir: "" };
    try { Object.assign(voc, JSON.parse(localStorage.getItem(CHAVE_VOC) ?? "{}")); } catch { /* sem armazenamento */ }
    const salvarVoc = () => { try { localStorage.setItem(CHAVE_VOC, JSON.stringify(voc)); } catch { /* ignora */ } };
    const caixa = (valor: string, dica: string, on: (v: string) => void) => {
      const t = h("textarea", { rows: "4", placeholder: dica, spellcheck: "false" }) as HTMLTextAreaElement;
      t.value = valor;
      t.style.cssText = "width:100%;box-sizing:border-box;font:12px/1.4 ui-monospace,Menlo,monospace;resize:vertical";
      t.oninput = () => { on(t.value); salvarVoc(); };
      return t;
    };
    const NOMES: Record<string, Analise> = { "Palavras-chave (autor + índice)": "palavras-chave", "Palavras-chave do autor": "palavras-chave-autor", "Coautoria (autores)": "coautoria", "Coautoria de países": "paises", "Coautoria de instituições": "instituicoes", "Termos de título e resumo": "termos", "Acoplamento bibliográfico (documentos)": "acoplamento", "Cocitação (referências citadas)": "cocitacao" };
    const FORMATOS: Record<string, string> = { "scopus-csv": "Scopus (CSV)", "wos-tab": "Web of Science (tab-delimited)", ris: "RIS", corpus: "Arquivo de texto (um documento por linha)" };
    let texto = "";
    let regsApi: Registro[] | null = null;
    let origem: "arquivo" | "openalex" | "crossref" = "arquivo";
    const on = { consulta: "", max: 500, email: "", chave: "" };
    let formato: FormatoBib = "corpus";
    let nome = "";
    const fundo = h("div", { class: "modal-fundo", role: "dialog", "aria-modal": "true", "aria-label": "Criar mapa" });
    const cx = h("div", { class: "modal" }, "<h3>Criar mapa</h3><p class=\"sobre\">Importe de arquivo (Scopus CSV, Web of Science, RIS, JSON do OpenAlex/Crossref, texto com um documento por linha) ou busque online no OpenAlex e no Crossref.</p>");
    const status = h("div", { class: "sobre" }, "Nenhum arquivo escolhido.");
    const parametros = h("div", { class: "parametros" });
    const ok = h("button", { class: "b prim", type: "button" }, "Criar mapa");
    ok.disabled = true;
    const desenharParametros = () => {
      parametros.innerHTML = "";
      const online = origem !== "arquivo";
      if (online) {
        const q = h("input", { type: "text", class: "largo", placeholder: "Termos de busca (ex.: educação estatística)", value: on.consulta });
        q.oninput = () => { on.consulta = q.value; ok.disabled = !on.consulta.trim(); };
        const em = h("input", { type: "text", class: "largo", placeholder: "seu e-mail (opcional, cortesia da API)", value: on.email });
        em.oninput = () => (on.email = em.value);
        const campos: HTMLElement[] = [q, linha("Nº máximo de documentos", num(on.max, 10, origem === "openalex" ? 10000 : 20000, 50, (v) => (on.max = v))), em];
        if (origem === "openalex") {
          const ch = h("input", { type: "password", class: "largo", placeholder: "chave de API do OpenAlex (opcional)", value: on.chave, autocomplete: "off" });
          ch.oninput = () => (on.chave = ch.value);
          campos.push(ch);
        }
        parametros.append(grupo(origem === "openalex" ? "Busca no OpenAlex" : "Busca no Crossref", ...campos));
      }
      if (formato !== "corpus" || online) {
        parametros.append(grupo("Tipo de análise", linha("Análise", sel(Object.keys(NOMES), Object.keys(NOMES).find((k) => NOMES[k] === bib.analise)!, (v) => { bib.analise = NOMES[v]; if (bib.analise === "termos" && bib.poda === "nenhuma") bib.poda = "pathfinder"; desenharParametros(); })), linha(bib.analise === "acoplamento" ? "Citações mínimas por documento" : bib.analise === "cocitacao" ? "Citações mínimas por referência" : "Nº mínimo de ocorrências", num(bib.minOcorrencias, 0, 1000, 1, (v) => (bib.minOcorrencias = v))), linha("Nº máximo de itens", num(bib.maxItens, 10, 2000, 10, (v) => (bib.maxItens = v))), check("Manter só o maior conjunto conectado", bib.soMaior, (v) => (bib.soMaior = v)), ...(bib.analise === "coautoria" || bib.analise === "paises" || bib.analise === "instituicoes" || bib.analise.startsWith("palavras") ? [linha("Mais frequentes por ano (0 = desligado)", num(bib.topPorAno, 0, 200, 1, (v) => (bib.topPorAno = v)))] : []), linha("Medida de ligação", sel(["Contagem de coocorrências", "Cosseno", "Jaccard", "Dice"], ({ contagem: "Contagem de coocorrências", cosseno: "Cosseno", jaccard: "Jaccard", dice: "Dice" } as Record<string, string>)[bib.similaridade], (v) => (bib.similaridade = v.startsWith("Cos") ? "cosseno" : v === "Jaccard" ? "jaccard" : v === "Dice" ? "dice" : "contagem"))), linha("Poda de ligações", sel(["Nenhuma", "Pathfinder (mantém as essenciais)", "Árvore geradora (mínimo)"], bib.poda === "pathfinder" ? "Pathfinder (mantém as essenciais)" : bib.poda === "arvore" ? "Árvore geradora (mínimo)" : "Nenhuma", (v) => (bib.poda = v.startsWith("Path") ? "pathfinder" : v.startsWith("Árv") ? "arvore" : "nenhuma"))), ...(bib.analise === "coautoria" ? [linha("Máx. de autores por documento", num(bib.maxAutoresPorDoc, 2, 500, 1, (v) => (bib.maxAutoresPorDoc = v)))] : [])));
      }
      if (bib.analise !== "acoplamento" && bib.analise !== "cocitacao") {
        const rot = (t: string) => { const d = h("div", { class: "dica" }, t); return d; };
        parametros.append(grupo("Vocabulário (opcional)", rot("Apelidos: uma linha por item, no formato principal#variante#variante"), caixa(voc.apelidos, "Educação Estatística#Statistics Education#educacao estatistica", (v) => (voc.apelidos = v)), rot("Termos a excluir: um por linha; use * para começo, fim ou trecho (ex.: dados*)"), caixa(voc.excluir, "fora\ntela\nfinalidade", (v) => (voc.excluir = v))));
      }
      if ((formato === "corpus" && !online) || bib.analise === "termos") {
        parametros.append(grupo("Extração de termos", linha("Idioma", sel(["Português", "English"], op.idioma === "pt" ? "Português" : "English", (v) => (op.idioma = v === "English" ? "en" : "pt"))), linha("Mín. de ocorrências", num(op.minOcorrencias, 1, 1000, 1, (v) => (op.minOcorrencias = v))), linha("Termos mantidos (%)", num(Math.round(op.fracao * 100), 10, 100, 5, (v) => (op.fracao = v / 100))), linha("Contagem", sel(["Binária", "Completa"], "Binária", (v) => (op.contagem = v === "Binária" ? "binaria" : "completa"))), linha("Escolha dos termos", sel(["Mais frequentes", "Frequência e relevância", "Mais relevantes (como o VOSviewer)"], op.criterio === "relevancia" ? "Mais relevantes (como o VOSviewer)" : op.criterio === "misto" ? "Frequência e relevância" : "Mais frequentes", (v) => (op.criterio = v.startsWith("Mais rel") ? "relevancia" : v.startsWith("Freq") ? "misto" : "frequencia")))));
      }
    };
    const f = h("input", { type: "file", accept: ".txt,.tsv,.csv,.ris,.tab,.json,text/plain,application/json" });
    f.style.display = "none";
    const fBtn = h("button", { type: "button", class: "b" }, "Escolher arquivo…");
    fBtn.onclick = () => f.click();
    const fWrap = h("div", { class: "escolher" });
    fWrap.append(fBtn, f);
    const ORIGENS: Record<string, "arquivo" | "openalex" | "crossref"> = { "Arquivo (Scopus, Web of Science, RIS, JSON, texto)": "arquivo", "OpenAlex (busca online)": "openalex", "Crossref (busca online)": "crossref" };
    const selOrigem = sel(Object.keys(ORIGENS), Object.keys(ORIGENS)[0], (v) => {
      origem = ORIGENS[v];
      fWrap.style.display = origem === "arquivo" ? "" : "none";
      formato = origem === "arquivo" ? formato : "scopus-csv";
      if (origem !== "arquivo") { status.className = "sobre"; status.textContent = "A busca é feita direto na API, pelo seu navegador. Scopus e Web of Science exigem chave institucional: exporte o arquivo pelo site deles e use a opção de arquivo."; ok.disabled = !on.consulta.trim(); }
      else { status.textContent = nome || "Nenhum arquivo escolhido."; ok.disabled = !nome; }
      desenharParametros();
    });
    selOrigem.style.width = "100%";
    f.onchange = async () => {
      const arq = f.files?.[0];
      if (!arq) return;
      texto = await arq.text();
      nome = arq.name;
      regsApi = lerJsonApi(texto);
      formato = regsApi ? "scopus-csv" : detectarFormato(texto);
      const n = regsApi ? regsApi.length : formato === "corpus" ? lerDocumentos(texto).length : lerRegistros(texto, formato).length;
      status.className = "sobre";
      status.textContent = `${arq.name}: formato ${regsApi ? "JSON (OpenAlex/Crossref)" : FORMATOS[formato]}, ${n} ${formato === "corpus" && !regsApi ? "documentos" : "registros"}.`;
      ok.disabled = n === 0;
      desenharParametros();
    };
    const cancelar = h("button", { class: "b", type: "button" }, "Cancelar");
    const fechar = () => fundo.remove();
    cancelar.onclick = fechar;
    fundo.onclick = (ev) => { if (ev.target === fundo) fechar(); };
    ok.onclick = async () => {
      try {
        ok.disabled = true;
        let regs: Registro[] | null = regsApi;
        if (origem !== "arquivo") {
          nome = `${origem === "openalex" ? "OpenAlex" : "Crossref"}: ${on.consulta}`;
          const busca = origem === "openalex" ? buscarOpenAlex : buscarCrossref;
          regs = await busca({ consulta: on.consulta, max: on.max, email: on.email || undefined, chave: on.chave || undefined, progresso: (n, t) => (status.textContent = `Baixando… ${n} de ${t}`) });
          if (!regs.length) throw new Error("A busca não retornou documentos.");
        }
        const precisaRefs = bib.analise === "acoplamento" || bib.analise === "cocitacao";
        const lidos = regs ?? (formato === "corpus" ? null : lerRegistros(texto, formato));
        if (precisaRefs && lidos && !lidos.some((r) => r.referencias?.length)) throw new Error("Estes dados não trazem as referências citadas. Use Scopus (inclua a coluna References), Web of Science (inclua Cited References) ou a busca no OpenAlex/Crossref.");
        let rotulosRef: Record<string, string> | undefined;
        if (bib.analise === "cocitacao" && lidos?.some((r) => r.referencias?.some((x) => /^W\d+$/i.test(x)))) {
          status.textContent = "Buscando os títulos das referências no OpenAlex…";
          rotulosRef = await resolverRotulosOpenAlex(lidos, bib.maxItens * 2, { email: on.email || undefined, chave: on.chave || undefined, progresso: (n, t) => (status.textContent = `Buscando títulos das referências… ${n} de ${t}`) });
        }
        const vocabulario = lerVocabulario(voc.apelidos, voc.excluir);
        const m = regs ? mapaBibliografico(regs, { ...bib, rotulosRef, termos: op, vocabulario }) : formato === "corpus" ? mapaDeTermos(lerDocumentos(texto), { ...op, vocabulario }) : mapaBibliografico(lidos!, { ...bib, rotulosRef, termos: op, vocabulario });
        if (m.itens.length < 3) throw new Error("Poucos itens com esses parâmetros. Reduza o número mínimo de ocorrências.");
        fechar();
        definirMapa(m, nome);
      } catch (err) {
        ok.disabled = false;
        status.className = "sobre erro";
        status.textContent = (err as Error).message;
      }
    };
    const acoes = h("div", { class: "acoes" });
    acoes.append(cancelar, ok);
    cx.append(selOrigem, fWrap, status, parametros, acoes);
    fundo.append(cx);
    document.body.append(fundo);
    ativarModal(fundo);
  }

  function focar(i: number) {
    const it = e.mapa?.itens[i];
    if (!it || it.x === undefined || it.y === undefined) return;
    e.vista = { zoom: Math.max(e.vista.zoom, 3), cx: it.x, cy: it.y };
    e.hover = i;
    redesenhar();
  }

  function posicionarInfo(x: number, y: number) {
    const w = info.offsetWidth, hh = info.offsetHeight;
    const nx = x + 16 + w > tela.clientWidth ? x - 16 - w : x + 16;
    const ny = y + 16 + hh > tela.clientHeight ? y - 16 - hh : y + 16;
    info.style.left = Math.max(4, nx) + "px";
    info.style.top = Math.max(4, ny) + "px";
  }

  function mostrarInfo(i: number | null, x = 0, y = 0) {
    if (i === null || !e.mapa) return void info.classList.remove("on");
    const it = e.mapa.itens[i];
    const linhas = [...e.mapa.nomesPesos.map((p) => [p, it.pesos[p]] as const), ...e.mapa.nomesPontuacoes.map((p) => [p, it.pontuacoes[p]] as const)]
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => `<tr><td>${esc(k)}</td><td>${(v as number).toLocaleString("pt-BR", { maximumFractionDigits: 3 })}</td></tr>`)
      .join("");
    info.innerHTML = `<h4>${esc(it.rotulo)}</h4>${it.cluster !== undefined ? `<div>Cluster: ${it.cluster}</div>` : ""}<table>${linhas}</table>${it.descricao ? `<div>${sanitizarHtml(it.descricao)}</div>` : ""}`;
    info.classList.add("on");
    posicionarInfo(x, y);
  }

  // ---------- interação ----------
  let arrasto: { x: number; y: number; cx: number; cy: number } | null = null;
  canvas.addEventListener("pointerdown", (ev) => {
    moveu = false;
    arrasto = { x: ev.clientX, y: ev.clientY, cx: e.vista.cx, cy: e.vista.cy };
    canvas.setPointerCapture(ev.pointerId);
    canvas.classList.add("arrastando");
  });
  let moveu = false;
  const soltar = () => {
    arrasto = null;
    canvas.classList.remove("arrastando");
  };
  canvas.addEventListener("pointercancel", soltar);
  canvas.addEventListener("lostpointercapture", soltar);
  canvas.addEventListener("pointerup", (ev) => {
    const foiClique = !moveu && e.mapa;
    soltar();
    if (foiClique) {
      const g = geometria(e.mapa!, e.vista, tela.clientWidth, tela.clientHeight);
      const r = canvas.getBoundingClientRect();
      const i = itemEm(e, g, ev.clientX - r.left, ev.clientY - r.top);
      e.selecionado = i === e.selecionado ? null : i;
      redesenhar();
    }
  });
  canvas.addEventListener("pointermove", (ev) => {
    if (!e.mapa) return;
    const g = geometria(e.mapa, e.vista, tela.clientWidth, tela.clientHeight);
    if (arrasto) {
      if (Math.hypot(ev.clientX - arrasto.x, ev.clientY - arrasto.y) > 3) moveu = true;
      e.vista.cx = arrasto.cx - (ev.clientX - arrasto.x) / g.px;
      e.vista.cy = arrasto.cy + (ev.clientY - arrasto.y) / g.px;
      redesenhar();
      return;
    }
    const r = canvas.getBoundingClientRect();
    const i = itemEm(e, g, ev.clientX - r.left, ev.clientY - r.top);
    if (i !== e.hover) {
      e.hover = i;
      mostrarInfo(i, ev.clientX - r.left, ev.clientY - r.top);
      if (e.aba !== "densidade") agendar();
    } else if (i !== null) posicionarInfo(ev.clientX - r.left, ev.clientY - r.top);
  });
  let quadro = 0;
  function agendar() {
    if (quadro) return;
    quadro = requestAnimationFrame(() => ((quadro = 0), redesenhar()));
  }
  canvas.addEventListener("wheel", (ev) => {
    if (!e.mapa) return;
    ev.preventDefault();
    const r = canvas.getBoundingClientRect();
    const g = geometria(e.mapa, e.vista, tela.clientWidth, tela.clientHeight);
    const [mx, my] = paraMapa(g, ev.clientX - r.left, ev.clientY - r.top);
    const f = Math.exp(-ev.deltaY * 0.0015);
    const novo = Math.min(50, Math.max(0.2, e.vista.zoom * f));
    const k = novo / e.vista.zoom;
    e.vista.cx = mx - (mx - e.vista.cx) / k;
    e.vista.cy = my - (my - e.vista.cy) / k;
    e.vista.zoom = novo;
    redesenhar();
  }, { passive: false });
  canvas.addEventListener("pointerleave", () => { e.hover = null; mostrarInfo(null); agendar(); });
  canvas.addEventListener("dblclick", () => { centralizar(); redesenhar(); });
  entrada.onchange = () => {
    if (entrada.files?.length) void abrirArquivos([...entrada.files]);
    entrada.value = "";
  };
  new ResizeObserver(redesenhar).observe(tela);

  const norm = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  busca.oninput = () => {
    sugestoes.innerHTML = "";
    const q = norm(busca.value.trim());
    if (!q || !e.mapa) return void (sugestoes.style.display = "none");
    const achados = e.mapa.itens.map((it, i) => [it, i] as const).filter(([it]) => norm(it.rotulo).includes(q)).slice(0, 8);
    sugestoes.style.display = achados.length ? "block" : "none";
    achados.forEach(([it, i]) => {
      const d = h("div", { role: "option", tabindex: "0" }, esc(it.rotulo));
      d.onclick = () => { e.selecionado = i; focar(i); busca.value = ""; sugestoes.style.display = "none"; };
      sugestoes.append(d);
    });
  };
  busca.onkeydown = (ev) => {
    if (ev.key === "Enter") (sugestoes.firstElementChild as HTMLElement | null)?.click();
    if (ev.key === "Escape") { busca.value = ""; sugestoes.style.display = "none"; busca.blur(); }
  };
  window.addEventListener("keydown", (ev) => {
    const alvo = ev.target as HTMLElement;
    if (/INPUT|SELECT|TEXTAREA/.test(alvo.tagName) && ev.key !== "Escape") {
      if (!((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "f")) return;
    }
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "z") { ev.preventDefault(); ev.shiftKey ? refazer() : desfazer(); return; }
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "o") { ev.preventDefault(); entrada.click(); return; }
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "f") { ev.preventDefault(); busca.focus(); return; }
    if (!e.mapa) return;
    const passo = 40 / geometria(e.mapa, e.vista, tela.clientWidth, tela.clientHeight).px;
    if (ev.key === "+" || ev.key === "=") zoomPor(1.25);
    else if (ev.key === "-") zoomPor(1 / 1.25);
    else if (ev.key === "0") { centralizar(); redesenhar(); }
    else if (ev.key === "Escape") { if (e.clusterFoco !== null && e.selecionado === null) focarCluster(null); else { e.selecionado = null; redesenhar(); } }
    else if (ev.key === "]" || ev.key === "PageDown") passarCluster(1);
    else if (ev.key === "[" || ev.key === "PageUp") passarCluster(-1);
    else if (/^[1-9]$/.test(ev.key) && idsClusters()[+ev.key - 1] !== undefined && !ev.ctrlKey && !ev.metaKey) focarCluster(idsClusters()[+ev.key - 1]);
    else if (ev.key === "?" && e.mapa) abrirAjuda(textoLeitura(e));
    else if ((ev.key === "t" || ev.key === "T") && e.mapa && !ev.ctrlKey && !ev.metaKey) abrirTabela(e, selecionarItem);
    else if (ev.key === "ArrowLeft") { e.vista.cx -= passo; redesenhar(); }
    else if (ev.key === "ArrowRight") { e.vista.cx += passo; redesenhar(); }
    else if (ev.key === "ArrowUp") { e.vista.cy += passo; redesenhar(); }
    else if (ev.key === "ArrowDown") { e.vista.cy -= passo; redesenhar(); }
    else return;
    ev.preventDefault();
  });
  tela.addEventListener("dragover", (ev) => { ev.preventDefault(); tela.classList.add("solta"); });
  tela.addEventListener("dragleave", () => tela.classList.remove("solta"));
  tela.addEventListener("drop", (ev) => {
    ev.preventDefault();
    tela.classList.remove("solta");
    if (ev.dataTransfer?.files.length) void abrirArquivos([...ev.dataTransfer.files]);
  });
  bAbrir.onclick = () => entrada.click();
  bEx.onclick = () => void abrirExemplo();

  function montarTudo() {
    montarAbas();
    montarEsquerda();
    montarDireita();
    montarStatus();
    redesenhar();
  }
  montarTudo();
  const bv = montarBoasVindas(raiz, { criar: () => abrirAssistente(), abrir: () => entrada.click(), exemplo: (q) => void abrirExemplo(q) });
  const abreAlgo = ["mapa", "exemplo", "corpus", "oa"].some((k) => new URLSearchParams(location.search).has(k));
  if (!abreAlgo) bv.abrir();
  telaInicial = bv.abrir;
  // permite abrir por teste automatizado
  (window as unknown as Record<string, unknown>).__constelacao = {
    abrirExemplo,
    abrirPorUrl,
    salvarProjetoTexto: () => criarProjeto(e),
    abrirProjetoTexto: restaurarProjeto,
    estado: e,
    gerarSvg,
    gerarPng,
    png: async (esc = 3) => { const b = await gerarPng(esc); if (!b) return null; const u = new Uint8Array(await b.arrayBuffer()); let t = ""; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(t); },
    criarDeRegistros: (regs: Registro[], analise: Analise, nome: string) => definirMapa(mapaBibliografico(regs, { analise, minOcorrencias: 1, maxItens: 60, termos: { ...TERMOS_PADRAO, idioma: "pt", minOcorrencias: 2 } } as never), nome),
    criarDeBib: (texto: string, analise: Analise, nome: string, min = 1, max = 100, extra: Record<string, unknown> = {}) => definirMapa(mapaBibliografico(lerRegistros(texto, detectarFormato(texto)), { ...extra, analise, minOcorrencias: min, maxItens: max, termos: { ...TERMOS_PADRAO, idioma: "pt", minOcorrencias: min, criterio: "frequencia" } } as never), nome),
    criarDeTexto: (t: string, nome: string) => definirMapa(mapaDeTermos(lerDocumentos(t), { idioma: "en" }), nome),
  };
}
