import { T } from "./textos";
import { ESQUEMAS, PALETAS, corCluster, css, paletaAtiva } from "./paletas";
import { sanitizarHtml } from "./sanitizar";
import { OPCOES_PADRAO, nomeDoCluster, type Aba, type Estado } from "./estado";
import { faixaPontuacao, desenharDensidade, desenharLegendaClusters, desenharRede, geometria, itemEm, limites, paraMapa } from "./desenho";
import { ContextoSvg } from "./svg";
import { salvarArquivo } from "./arquivos";
import { adicionarPesosPadrao, classificarArquivo, estatisticas, montarMapa } from "../core/leitura";
import { NOME_FAMILIA, TEXTO_FAMILIA, REL, ehRef, criarMemoria, configInicial, motivoIndisponivel, relDe, tituloAnalise, unDe } from "./relacoes-ui";
import { renderDetalhe, abrirTabela, pedirTexto, escolherMesclagem, escolherRenomeacao, abrirAjuda, ativarModal, botaoIcone, grupoSeg, infoRecolhivel, type AcoesRede } from "./detalhes";
import { textoLeitura } from "./ajuda";
import { receitaDoMapa } from "./receita";
import { abrirComparacao } from "./comparar";
import { abrirClustersSeparados } from "./separados";
import { aplicarOpcoes, carregarSessao, salvarSessao, assinaturaMapa } from "./sessao";
import { abrirMetricas } from "./metricas";
import { abrirExportar, ICONES, type GrupoExportar } from "./exportar";
import { definirDpi } from "../core/png";
import type { Poda, Similaridade } from "../core/poda";
import { abrirAnalises } from "./avancadas";
import type { RGB } from "./paletas";
import { clustersCsv, itensCsv, paraGraphml } from "../core/exportacao";
import { rotularClusters } from "../core/rotulos";
import { montarBoasVindas } from "./boasvindas";
import { criarProjeto, lerProjeto, pareceProjeto } from "./projeto";
import { buscarCrossref, buscarOpenAlex, lerJsonApi, resolverRotulosOpenAlex } from "../core/apis";
import { lerVocabulario } from "../core/vocabulario";
import { type Registro, detectarFormato, lerRegistros, mapaBibliografico, type Analise, type FormatoBib } from "../core/bibliografia";
import { lerDocumentos, mapaDeTermos, TERMOS_PADRAO, type OpcoesTermos } from "../core/termos";
import { agrupar, CLUSTER_PADRAO } from "../core/cluster";
import { LAYOUT_PADRAO, rotacionar, type Normalizacao } from "../core/layout";
import type { Item, Link, Mapa } from "../core/tipos";
import { mesclarItens } from "../core/mesclar";
import { atualizarPesosDeLigacao, definirCluster, nomesParecidos, renomearNoMapa, removerItens } from "../core/editar";
import { aceitaFracionada, aceitaTopPorAno, criarContador, ehReferencias, ehTermos, herdarClusters, parametrosDe, refiltrar, type Contador, type ParametrosDados } from "../core/refiltrar";
import type { OpcoesBib } from "../core/bibliografia";

type PainelAba = "aparencia" | "linhas" | "clusters" | "cores" | "itens" | "layout" | "dados";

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
  let painel: PainelAba = "dados";
  let fechouLateral = false;
  let mensagem = "";
  let filtro = "";
  let agruparLista = true;
  const sessao = carregarSessao();
  aplicarOpcoes(e.opcoes, sessao.opcoes);
  if (typeof sessao.daltonismo === "boolean") paletaAtiva.daltonismo = sessao.daltonismo;
  if (typeof sessao.paleta === "string" && sessao.paleta in PALETAS) paletaAtiva.nome = sessao.paleta;
  let timerSessao: ReturnType<typeof setTimeout> | undefined;
  const agendarSalvar = () => { clearTimeout(timerSessao); timerSessao = setTimeout(() => salvarSessao(e), 400); };
  /** Aviso passageiro na barra de status (os erros e o "calculando" continuam fixos até serem substituídos). */
  let timerAviso: ReturnType<typeof setTimeout> | undefined;
  function avisar(texto: string) {
    mensagem = texto;
    clearTimeout(timerAviso);
    timerAviso = setTimeout(() => { if (mensagem === texto) { mensagem = ""; montarStatus(); } }, 5000);
  }
  const layoutOp = { ...LAYOUT_PADRAO };
  const clusterOp = { ...CLUSTER_PADRAO };
  let graus = 90;
  let calculando = false;
  /** `dados` só vai nos instantâneos de mudanças da aba Dados: o mapa recriado muda documentos, configuração, nomes e cores. */
  type DadosFoto = { registros?: Registro[]; config?: OpcoesBib; nomesPesos: string[]; nomesPontuacoes: string[]; nomes: Map<number, string>; cores: Map<number, RGB> };
  type Foto = { itens: Item[]; links: Link[]; dados?: DadosFoto };
  const passado: Foto[] = [];
  const futuro: Foto[] = [];
  const foto = (dados = false): Foto => {
    const m = e.mapa!;
    return { itens: m.itens.map((i) => ({ ...i })), links: m.links, ...(dados ? { dados: { registros: m.registros, config: m.config, nomesPesos: m.nomesPesos, nomesPontuacoes: m.nomesPontuacoes, nomes: new Map(e.nomesCluster), cores: new Map(e.opcoes.coresCluster) } } : {}) };
  };
  const aplicar = (f: Foto) => {
    const m = e.mapa!;
    m.itens = f.itens.map((i) => ({ ...i }));
    m.links = f.links;
    if (f.dados) {
      Object.assign(m, { registros: f.dados.registros, config: f.dados.config, nomesPesos: f.dados.nomesPesos, nomesPontuacoes: f.dados.nomesPontuacoes });
      e.nomesCluster = new Map(f.dados.nomes);
      e.opcoes.coresCluster = new Map(f.dados.cores);
      e.clusterFoco = null;
      focoBarra.style.display = "none";
    }
    e.selecionado = null;
  };
  function guardar(dados = false) {
    if (!e.mapa) return;
    passado.push(foto(dados));
    if (passado.length > 30) passado.shift();
    futuro.length = 0;
    queueMicrotask(() => montarAbas());
  }
  function desfazer() {
    const f = passado.pop();
    if (!f || !e.mapa) return;
    futuro.push(foto(!!f.dados));
    aplicar(f);
    clearTimeout(timerAviso);
    mensagem = "";
    montarAbas();
    montarStatus();
    montarEsquerda();
    redesenhar();
    window.dispatchEvent(new Event("litspace:mapa-atualizado"));
  }
  function refazer() {
    const f = futuro.pop();
    if (!f || !e.mapa) return;
    passado.push(foto(!!f.dados));
    aplicar(f);
    clearTimeout(timerAviso);
    mensagem = "";
    montarAbas();
    montarStatus();
    montarEsquerda();
    redesenhar();
    window.dispatchEvent(new Event("litspace:mapa-atualizado"));
  }

  raiz.innerHTML = "";
  const app = h("div", { class: "app sem-lateral" });
  const lateral = h("div", { class: "lateral" });
  const visao = h("div", { class: "visao" });
  const trilho = h("div", { class: "trilho", "aria-label": "Análises" });
  const status = h("div", { class: "status" });
  app.append(trilho, visao, lateral, status);
  raiz.append(app);

  const abas = h("div", { class: "abas" });
  const tela = h("div", { class: "tela" });
  const canvas = h("canvas", { role: "img", tabindex: "0", "aria-label": "Mapa bibliométrico. Use + e − para zoom, setas para mover, T para a tabela e ? para ajuda." });
  const vazio = h("div", { class: "vazio" }, `<div class="cartao"><img class="logo-grande" src="${import.meta.env.BASE_URL}logo.svg" alt="LitSpace"><h3>${T.msg.vazioTitulo}</h3><p>${T.msg.vazioDica}</p></div>`);
  const bAbrir = h("button", { class: "b prim", type: "button" }, "Abrir…");
  const bEx = h("button", { class: "b", type: "button" }, "Exemplo");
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
  const tituloAn = h("div", { class: "titulo-analise" });
  tela.append(tituloAn);
  visao.append(abas, tela);
  const entrada = h("input", { type: "file", multiple: "", accept: ".txt,.csv,.tsv,.litspace,.litscape,text/plain,application/json", style: "display:none", "aria-label": "Abrir arquivos" });
  document.body.append(entrada);

  // ---------- desenho ----------
  let selAnt: number | null | undefined = undefined;
  let mapaAnt: unknown = undefined;
  function selecionarItem(i: number) { e.selecionado = i; focar(i); }
  /** Acabamento comum depois de qualquer correção feita na própria rede: redesenha, recalcula contagens e reabre os detalhes. */
  function aoEditarRede() {
    if (!e.mapa) return;
    e.hover = null;
    selAnt = undefined;
    if (e.clusterFoco !== null && !e.mapa.itens.some((it) => it.cluster === e.clusterFoco)) { e.clusterFoco = null; focoBarra.style.display = "none"; }
    montarStatus();
    montarEsquerda();
    montarFoco();
    redesenhar();
    window.dispatchEvent(new Event("litspace:mapa-atualizado"));
  }
  async function renomearItem(i: number, rotulo?: string) {
    const m = e.mapa;
    const it = m?.itens[i];
    if (!m || !it) return;
    const v = rotulo !== undefined ? rotulo.trim() : await pedirTexto("Renomear item na rede", it.rotulo);
    if (!v || v === it.rotulo) return;
    const parecidos = nomesParecidos(m, i, v);
    let avisoSeparado = "";
    if (parecidos.length) {
      const escolha = await escolherRenomeacao(e, i, v, parecidos);
      if (!escolha) return;
      const atual = e.mapa;
      if (!atual?.itens[i]) return;
      if (escolha.acao === "mesclar") {
        const alvo = atual.itens[escolha.indice];
        if (!alvo) return;
        const sel = e.selecionado;
        const destino = escolha.indice > i ? escolha.indice - 1 : escolha.indice;
        guardar();
        e.mapa = atualizarPesosDeLigacao(mesclarItens(atual, [escolha.indice, i], alvo.rotulo));
        if (sel !== null) e.selecionado = sel === i || sel === destino ? destino : sel > i ? sel - 1 : sel;
        avisar(`“${it.rotulo}” foi mesclado com “${alvo.rotulo}”. Ctrl+Z desfaz.`);
        aoEditarRede();
        return;
      }
      const ref = parecidos.find((c) => c.motivo === "igual") ?? parecidos[0];
      avisoSeparado = ` Mantido separado de “${ref.rotulo}”.`;
    }
    guardar();
    e.mapa = renomearNoMapa(m, i, v);
    avisar(`Nome do item atualizado na rede.${avisoSeparado} Ctrl+Z desfaz.`);
    aoEditarRede();
  }
  async function mudarClusterItem(i: number, cluster: number | undefined) {
    const it = e.mapa?.itens[i];
    if (!it || it.cluster === cluster) return;
    guardar();
    e.mapa = definirCluster(e.mapa!, [i], cluster);
    avisar("Cluster do item atualizado na rede. Ctrl+Z desfaz.");
    aoEditarRede();
  }
  async function excluirItens(indices: number[]) {
    const m = e.mapa;
    if (!m) return;
    const validos = [...new Set(indices)].filter((i) => m.itens[i]);
    if (!validos.length) return;
    if (validos.length >= m.itens.length) { avisar("A rede precisa manter pelo menos um item."); montarStatus(); return; }
    const sel = e.selecionado;
    guardar();
    e.mapa = removerItens(m, validos);
    if (sel !== null) e.selecionado = validos.includes(sel) ? null : sel - validos.filter((i) => i < sel).length;
    avisar(validos.length === 1 ? "Item excluído da rede. Ctrl+Z desfaz." : `${validos.length} itens excluídos da rede. Ctrl+Z desfaz.`);
    aoEditarRede();
  }
  async function mesclarItem(i: number) {
    const m = e.mapa;
    if (!m) return;
    const r = await escolherMesclagem(e, i);
    if (!r) return;
    guardar();
    e.mapa = atualizarPesosDeLigacao(mesclarItens(m, [i, ...r.indices], r.rotulo));
    e.selecionado = null;
    avisar("Itens mesclados na rede. Ctrl+Z desfaz.");
    aoEditarRede();
  }
  const acoesRede: AcoesRede = { renomear: renomearItem, mesclar: mesclarItem, excluir: (i) => excluirItens([i]), mudarCluster: mudarClusterItem };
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
    if (selAnt !== e.selecionado || mapaAnt !== e.mapa) { selAnt = e.selecionado; mapaAnt = e.mapa; renderDetalhe(e, detalhe, selecionarItem, fecharDetalhe, acoesRede); }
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
    busca.style.display = "none";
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
    const bt = (t: string, ti: string, on: () => void) => botaoIcone(t, ti, on);
    const nome = h("span", { class: "foco-nome" }, `<span class="pt" style="background:${css(corCluster(c, e.opcoes.coresCluster))}"></span>${esc(nomeDoCluster(e, c))} <small>(${ids.indexOf(c) + 1} de ${ids.length})</small>`);
    focoBarra.append(bt(ICONES.anterior, "Cluster anterior ([)", () => passarCluster(-1)), nome, bt(ICONES.proximo, "Próximo cluster (])", () => passarCluster(1)), bt(ICONES.fechar, "Mostrar todos os clusters (Esc)", () => focarCluster(null)));
  }

  let legendaAberta = false;
  function legendar() {
    legenda.innerHTML = "";
    const m = e.mapa;
    if (!m || e.aba !== "rede") return void (legenda.style.display = "none");
    const cs = new Map<number, number>();
    m.itens.forEach((i) => i.cluster !== undefined && cs.set(i.cluster, (cs.get(i.cluster) ?? 0) + 1));
    legenda.style.display = cs.size ? "flex" : "none";
    const cab = h("button", { type: "button", class: "leg-cab", title: legendaAberta ? "Recolher a legenda" : "Mostrar a legenda de clusters", "aria-expanded": String(legendaAberta) }, `<span>Clusters · ${cs.size}</span>${legendaAberta ? ICONES.recolher : ICONES.expandir}`);
    cab.onclick = () => { legendaAberta = !legendaAberta; legendar(); };
    legenda.append(cab);
    legenda.classList.toggle("recolhida", !legendaAberta);
    if (!legendaAberta) return;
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
  [[ICONES.mais, "Aproximar (+)", 1.4], [ICONES.menos, "Afastar (−)", 1 / 1.4], [ICONES.ajustar, "Ajustar à janela (0)", 0]].forEach(([ic, ti, f]) => {
    const b = botaoIcone(String(ic), String(ti), () => (f === 0 ? (centralizar(), redesenhar()) : zoomPor(f as number)));
    zoomBox.append(b);
  });
  zoomBox.classList.add("seg", "seg-v");

  function geoMini(w: number, hh: number) {
    const b = limites(e.mapa!);
    const s = Math.min((w - 16) / (b.x1 - b.x0), (hh - 16) / (b.y1 - b.y0));
    const mx = (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2;
    return { s, X: (x: number) => w / 2 + (x - mx) * s, Y: (y: number) => hh / 2 - (y - my) * s, mx, my };
  }

  function minimapa() {
    const mc = mini;
    if (!e.mapa || !mc.isConnected) return;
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
    painel = m.registros && m.config ? "dados" : "aparencia";
    if (m.registros && m.config && !fechouLateral) app.classList.remove("sem-lateral");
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
  type FitaAba = "arquivo" | "exportar";
  let fita: FitaAba = "arquivo";
  /** Caixa pequena com o que é cada família; a ativa vem primeiro. Fecha no "?" ou ao clicar fora. */
  const COR_FAMILIA: Record<string, string> = { "Coautoria": "#3b6df0", "Coocorrência": "#1fa68a", "Citação": "#d4a017", "Acoplamento": "#8b6df0", "Cocitação": "#c4455a" };
  /** Painel esquerdo: miniatura, análises por família e unidade (chips) e análises do corpus. */
  function montarTrilho() {
    trilho.innerHTML = "";
    const regs = e.mapa?.registros, cfg = e.mapa?.config;
    app.classList.toggle("sem-trilho", !e.mapa);
    if (!e.mapa) return;
    trilho.append(mini);
    if (regs && cfg) {
      trilho.append(h("div", { class: "an-ajuda" }, "Escolha o que analisar. O mapa é recalculado com os dados já carregados."));
      for (const f of Object.keys(REL)) {
        const ativa = f === relDe(cfg.analise);
        const tit = h("div", { class: "an-tit" });
        tit.append(h("span", { class: "an-ponto" }), h("span", { class: "an-nome" }, esc((NOME_FAMILIA[f] ?? f).toUpperCase())));
        (tit.firstChild as HTMLElement).style.background = COR_FAMILIA[f];
        if (ativa) tit.append(h("span", { class: "an-docs" }, `${regs.length.toLocaleString("pt-BR")} docs`));
        const expl = h("p", { class: "an-expl" }, esc(TEXTO_FAMILIA[f]));
        expl.hidden = true;
        const q = h("button", { type: "button", class: "an-q", title: TEXTO_FAMILIA[f], "aria-label": `O que é ${NOME_FAMILIA[f] ?? f}`, "aria-expanded": "false" }, "?");
        q.onclick = () => { expl.hidden = !expl.hidden; q.setAttribute("aria-expanded", String(!expl.hidden)); };
        tit.append(q);
        const chips = h("div", { class: "an-chips", role: "group", "aria-label": NOME_FAMILIA[f] ?? f });
        for (const [u, a] of Object.entries(REL[f])) {
          const motivo = motivoIndisponivel(a, regs);
          const b = h("button", { type: "button", class: "chip" + (a === cfg.analise ? " ativa" : ""), title: motivo ?? `${NOME_FAMILIA[f] ?? f} › ${u}`, "aria-pressed": String(a === cfg.analise) }, esc(u)) as HTMLButtonElement;
          b.disabled = !!motivo || calculando;
          b.onclick = () => void trocarAnalise(a);
          chips.append(b);
        }
        const grupo = h("div", { class: "an-grupo" });
        grupo.append(tit, expl, chips);
        trilho.append(grupo);
      }
    }
    trilho.append(h("div", { class: "an-tit an-corpo" }, "ANÁLISES DO CORPUS"));
    const lista = h("div", { class: "an-lista" });
    const it = (icone: string, nome: string, sub: string, titulo: string, on: () => void) => {
      const b = h("button", { type: "button", class: "an-item", title: titulo }, `<span class="an-ic">${icone}</span><span class="an-n">${esc(nome)}</span><small>${esc(sub)}</small>`);
      b.onclick = on;
      lista.append(b);
    };
    it(ICONES.tempo, "Tempo", "linha do tempo", "Linha do tempo por cluster", () => abrirAnalises(e, "tempo"));
    it(ICONES.analises, "Picos", "Kleinberg", "Picos de atividade (Kleinberg)", () => abrirAnalises(e, "picos"));
    it(ICONES.qualidade, "Qualidade", "silhueta", "Qualidade dos clusters (silhueta)", () => abrirAnalises(e, "qualidade"));
    it(ICONES.pontes, "Pontes", "intermediação", "Itens-ponte (intermediação)", () => abrirAnalises(e, "pontes"));
    it(ICONES.tabela, "Tabela", "itens e documentos", "Tabela de itens e documentos (T)", () => abrirTabela(e, selecionarItem, acoesRede));
    it(ICONES.clusters, "Clusters", "um de cada vez", "Ver um cluster de cada vez", () => abrirClustersSeparados(e, (c) => focarCluster(c)));
    if (regs) it(ICONES.metricas, "Métricas do corpus", "", "Métricas do corpus, países, instituições, mais citados e colaboração", () => abrirMetricas(e));
    trilho.append(lista);
  }

  function montarAbas() {
    abas.innerHTML = "";
    const gav = botaoIcone(ICONES.painel, "Mostrar ou ocultar o painel lateral", () => { app.classList.toggle("sem-lateral"); fechouLateral = app.classList.contains("sem-lateral"); requestAnimationFrame(() => redesenhar()); }, "gaveta");
    const marca = h("button", { type: "button", class: "marca-min", title: "Tela inicial e créditos", "aria-label": "Tela inicial e créditos" }, `<img src="${import.meta.env.BASE_URL}icone.svg" alt="" height="22">`);
    marca.onclick = () => telaInicial();
    const topo = h("div", { class: "fita-abas" });
    topo.setAttribute("role", "tablist");
    const NOMES: [FitaAba, string][] = [["arquivo", "Arquivo"], ["exportar", "Exportar"]];
    for (const [k, nome] of NOMES) {
      const b = h("button", { type: "button", role: "tab", "aria-selected": String(fita === k) }, nome);
      if (fita === k) b.className = "ativa";
      b.onclick = () => { fita = k; montarAbas(); };
      topo.append(b);
    }
    const linhaOp = h("div", { class: "fita-opcoes", role: "toolbar", "aria-label": "Ferramentas de " + NOMES.find(([k]) => k === fita)![1] });
    /** Botão de ícone da fita; o rótulo curto só aparece quando `texto` é verdadeiro (ícone ambíguo ou item ativo). */
    const fb = (icone: string, rotulo: string, titulo: string, on: () => void, opts: { off?: boolean; sempre?: boolean; ativo?: boolean; texto?: boolean } = {}) => {
      const b = botaoIcone(icone, titulo, on, "fb" + (opts.ativo ? " ativo" : ""), opts.texto ? rotulo : "");
      b.disabled = !!opts.off || (!opts.sempre && !e.mapa);
      if (opts.ativo !== undefined) b.setAttribute("aria-pressed", String(!!opts.ativo));
      return b;
    };
    const sep = () => h("span", { class: "fb-sep", role: "separator" });
    const exportOpcoes = () => [{ rotulo: "Fundo transparente", tipo: "check" as const, valor: expOp.transparente, on: (v: boolean | string) => (expOp.transparente = v as boolean) }, { rotulo: "Título:", tipo: "texto" as const, valor: expOp.titulo, on: (v: boolean | string) => (expOp.titulo = v as string) }];
    if (fita === "arquivo") {
      linhaOp.append(
        fb(ICONES.criar, "Criar", "Criar um mapa: importar Scopus, Web of Science, RIS, OpenAlex ou Crossref", () => abrirAssistente(), { sempre: true, texto: true }),
        grupoSeg(
          fb(ICONES.abrir, "Abrir", "Abrir mapa e rede (formato do VOSviewer) ou projeto", () => entrada.click(), { sempre: true }),
          fb(ICONES.rede, "Exemplo", "Abrir um mapa de exemplo", () => void abrirExemplo(), { sempre: true }),
        ),
        sep(),
        fb(ICONES.comparar, "Comparar", "Comparar dois períodos", () => abrirComparacao(e), { off: !(e.mapa?.registros && e.mapa.config) }),
        fb(ICONES.projeto, "Projeto", "Salvar o projeto (.litspace) para continuar depois", () => void salvarArquivo((e.nomeArquivo.replace(/\.[^.]+$/, "") || "mapa") + ".litspace", criarProjeto(e), "application/json")),
      );
    } else if (fita === "exportar") {
      const FORA = new Set(["PNG, alta resolução", "Projeto (.litspace)"]);
      const gs = gruposExportar();
      gs.forEach((g, gi) => {
        const bs = g.acoes.filter((x) => !FORA.has(x.nome)).map((a) => fb(gi === 0 ? a.icone : "", a.curto ?? a.nome, `${a.nome}: ${a.dica}`, () => void a.fn(), { texto: true }));
        if (bs.length) linhaOp.append(grupoSeg(...bs), sep());
      });
      linhaOp.append(fb(ICONES.estilo, "Opções", "Opções de exportação: fundo transparente, título e todos os formatos", () => abrirExportar(gruposExportar(), exportOpcoes())));
    }
    const esp = h("span", { class: "abas-esp" });
    const pq = (ic: string, titulo: string, on: () => void, off: boolean) => { const b = botaoIcone(ic, titulo, on); b.disabled = off || !e.mapa; return b; };
    abas.append(marca, topo, h("span", { class: "fb-sep", role: "separator" }), linhaOp, esp, pq(ICONES.ajuda, "Como ler este mapa (?)", () => abrirAjuda(textoLeitura(e), receitaDoMapa(e).texto), false), pq(ICONES.desfazer, "Desfazer (Ctrl+Z)", () => desfazer(), passado.length === 0), pq(ICONES.refazer, "Refazer (Ctrl+Shift+Z)", () => refazer(), futuro.length === 0), gav);
    tituloAn.innerHTML = "";
    tituloAn.style.display = e.mapa ? "" : "none";
    if (e.mapa) {
      const v: [Aba, string, string][] = [["rede", "Rede", "rede"], ["sobreposicao", "Sobreposição", "tempo"], ["densidade", "Densidade", "densidade"]];
      tituloAn.append(grupoSeg(...v.map(([a, nome, ic]) => botaoIcone(ICONES[ic as keyof typeof ICONES], T.abasTitulo[a], () => { e.aba = a; montarAbas(); montarEsquerda(); redesenhar(); }, "fb" + (e.aba === a ? " ativo" : ""), nome))));
    }
    montarTrilho();
  }

  function montarStatus() {
    status.innerHTML = "";
    if (e.mapa) {
      const s = estatisticas(e.mapa);
      status.append(h("span", {}, `<b>${s.itens}</b> itens`), h("span", {}, `<b>${s.clusters}</b> clusters`), h("span", {}, `<b>${s.links}</b> links`));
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
  const linha = (rotulo: string, ctl: HTMLElement, dica?: string) => {
    const l = h("label", { class: "l" }, `<span>${rotulo}</span>`);
    if (dica) l.title = dica;
    l.append(ctl);
    return l;
  };
  const sel = (opts: string[], atual: string, on: (v: string) => void) => {
    const s = h("select");
    opts.forEach((o) => s.append(h("option", o === atual ? { value: o, selected: "" } : { value: o }, esc(o))));
    s.onchange = () => on(s.value);
    return s;
  };
  const check = (rotulo: string, v: boolean, on: (v: boolean) => void, dica?: string) => {
    const c = h("input", v ? { type: "checkbox", checked: "" } : { type: "checkbox" });
    c.onchange = () => on(c.checked);
    const l = h("label", { class: "l" }, `<span>${rotulo}</span>`);
    if (dica) l.title = dica;
    l.append(c);
    return l;
  };
  const fechados = new Set<string>(["Cores", "Linhas", "Vocabulário"]);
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
  /** Linha de ações do grupo: botões de ícone (28 px) alinhados à direita; `prim` destaca a ação principal. */
  const acoesGrupo = (...bs: HTMLElement[]) => { const d = h("div", { class: "acoes-grupo" }); d.append(...bs); return d; };
  const ic = (icone: string, titulo: string, on: () => void, opts: { prim?: boolean; off?: boolean; texto?: string } = {}) => {
    const b = botaoIcone(icone, titulo, on, opts.prim ? "prim" : "", opts.texto ?? "");
    b.disabled = !!opts.off;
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

  /** Bloco sem acordeão: título pequeno e controles, separado do anterior por um fio. */
  const bloco = (titulo: string | null, ...els: HTMLElement[]) => {
    const d = h("div", { class: "bloco" });
    if (titulo) d.append(h("div", { class: "bloco-tit" }, esc(titulo)));
    d.append(...els);
    return d;
  };

  // Visão geral: um canvas só, reaproveitado a cada remontagem do painel.
  const mini = h("canvas", { class: "mini", title: "Visão geral do mapa: clique ou arraste para mover", "aria-label": "Visão geral do mapa" });
  mini.style.position = "static";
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

  /** Abas do painel: uma seção curta por aba. Linhas só existe fora da densidade; Dados, só para mapas criados de documentos. */
  const abasVisiveis = (): PainelAba[] => {
    const l: PainelAba[] = e.mapa?.registros && e.mapa.config ? ["dados"] : [];
    l.push("aparencia");
    if (e.aba !== "densidade") l.push("linhas");
    l.push("clusters", "cores", "itens", "layout");
    return l;
  };
  const ICONE_ABA: Record<PainelAba, string> = { aparencia: ICONES.aparencia, linhas: ICONES.linhas, clusters: ICONES.clusters, cores: ICONES.cores, itens: ICONES.lista, layout: ICONES.layout, dados: ICONES.dados };
  const DICA_ABA: Record<PainelAba, string> = { aparencia: "Aparência: escala, tamanho, rótulos e forma", linhas: "Linhas: espessura, força e quantidade", clusters: "Clusters: áreas, nomes e agrupamento", cores: "Cores: paleta, fundo e cores por cluster", itens: "Itens: lista e busca", layout: "Layout: posicionamento, girar e espelhar", dados: "Análise: parâmetros da análise ativa (mínimos, máximo de itens, medida, poda)" };

  function montarEsquerda() {
    lateral.innerHTML = "";
    const m = e.mapa;
    const o = e.opcoes;
    const R = () => { montarStatus(); redesenhar(); };
    const vis = abasVisiveis();
    if (!vis.includes(painel)) painel = vis[0];
    const ab = h("div", { class: "painel-abas lat-abas", role: "tablist", "aria-label": "Seções do painel" });
    vis.forEach((p) => {
      const b = h("button", { type: "button", role: "tab", class: "pab" + (painel === p ? " ativa" : ""), "aria-selected": String(painel === p), title: DICA_ABA[p], "aria-label": DICA_ABA[p] }, ICONE_ABA[p]);
      b.onclick = () => ((painel = p), montarEsquerda());
      b.onkeydown = (ev) => {
        if (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft") return;
        ev.preventDefault();
        painel = vis[(vis.indexOf(p) + (ev.key === "ArrowRight" ? 1 : -1) + vis.length) % vis.length];
        montarEsquerda();
        lateral.querySelector<HTMLElement>(".pab.ativa")?.focus();
      };
      ab.append(b);
      if (p === "dados") ab.append(h("span", { class: "pab-sep", role: "separator" }));
    });
    const corpo = h("div", { class: "painel controles", role: "tabpanel", "aria-label": T.painel[painel] });
    lateral.append(ab, h("div", { class: "painel-tit" }, T.painel[painel]), corpo);
    if (!m) return void corpo.append(h("p", { class: "sobre" }, T.msg.semMapa));
    const esquemas = Object.keys(ESQUEMAS);
    const densidade = e.aba === "densidade";
    const pesosSel = () => linha(T.opcoes.pesos, sel(m.nomesPesos.length ? m.nomesPesos : ["—"], o.peso, (v) => ((o.peso = v), R())));
    const variacao = () => linha(T.opcoes.variacaoTamanho, slider(o.variacaoRotulo, 0, 1, 0.1, (v) => ((o.variacaoRotulo = v), R())));
    const compMax = () => linha(T.opcoes.comprimentoMax, slider(o.comprimentoMax, 5, 60, 1, (v) => ((o.comprimentoMax = v), R())));
    const escala = () => linha(T.opcoes.escala, slider(o.escala, 0.5, 2.5, 0.1, (v) => ((o.escala = v), R())));

    if (painel === "aparencia") {
      if (!densidade) corpo.append(escala(), linha("Tamanho", slider(o.tamanhoItem, 0.5, 2.5, 0.1, (v) => ((o.tamanhoItem = v), R()))), pesosSel(), linha(T.opcoes.forma, sel([T.opcoes.circulos, T.opcoes.molduras], o.formaItem === "circulos" ? T.opcoes.circulos : T.opcoes.molduras, (v) => ((o.formaItem = v === T.opcoes.circulos ? "circulos" : "molduras"), R()))), compMax(), variacao(), check("Contorno do texto", !!o.contornoRotulo[e.aba], (v) => ((o.contornoRotulo[e.aba] = v), R())));
      else corpo.append(escala(), pesosSel(), linha(T.opcoes.larguraKernel, slider(o.larguraKernel, 0.1, 1.5, 0.05, (v) => ((o.larguraKernel = v), R()))), variacao(), compMax());
      corpo.append(check(T.opcoes.rotulos, o.rotulos, (v) => ((o.rotulos = v), R()), "Mostrar os nomes dos itens no mapa (desligue para ver só os círculos e as linhas)"));
    } else if (painel === "linhas") {
      corpo.append(linha("Espessura", slider(o.variacaoLinha, 0, 1, 0.1, (v) => ((o.variacaoLinha = v), R()))), linha(T.opcoes.forcaMinima, num(o.forcaMinima, 0, 1e9, 1, (v) => ((o.forcaMinima = v), R()))), linha(T.opcoes.linhasMax, num(o.linhasMax, 0, 100000, 100, (v) => ((o.linhasMax = v), R()))), check(T.opcoes.linhasColoridas, o.linhasColoridas, (v) => ((o.linhasColoridas = v), R()), "Linhas coloridas pelo cluster"), check(T.opcoes.linhasCurvas, o.linhasCurvas, (v) => ((o.linhasCurvas = v), R()), "Linhas curvas"), linha("Mostrar", sel(["Todas", "Internas", "Mais fortes"], o.linhasModo === "todas" ? "Todas" : o.linhasModo === "dentro" ? "Internas" : "Mais fortes", (v) => ((o.linhasModo = v === "Todas" ? "todas" : v === "Internas" ? "dentro" : "fortes"), R())), "Todas as linhas, só as de dentro dos clusters (internas) ou só as mais fortes"));
    } else if (painel === "clusters") {
      const nomear = ic(ICONES.nomear, "Nomear clusters automaticamente", () => { e.nomesCluster = rotularClusters(m); legendar(); montarEsquerda(); R(); });
      if (!densidade) corpo.append(check("Áreas", o.halos, (v) => ((o.halos = v), R())), check("Nomes no mapa", o.nomesCluster, (v) => ((o.nomesCluster = v), R())));
      corpo.append(
        acoesGrupo(nomear),
        bloco("Agrupamento", linha(T.analise.resolucao, num(clusterOp.resolucao, 0, 10, 0.05, (v) => (clusterOp.resolucao = v))), linha(T.analise.tamanhoMin, num(clusterOp.tamanhoMinimo, 1, 1000, 1, (v) => (clusterOp.tamanhoMinimo = v)), "Tamanho mínimo do cluster"), check(T.analise.juntar, clusterOp.juntarPequenos, (v) => (clusterOp.juntarPequenos = v), "Juntar clusters pequenos"), acoesGrupo(ic(ICONES.aplicar, "Atualizar o agrupamento com estes parâmetros", () => { guardar(); rodarAgrupamento(); montarStatus(); montarEsquerda(); redesenhar(); }, { prim: true, texto: "Aplicar" }))),
      );
    } else if (painel === "cores") {
      if (densidade) corpo.append(linha(T.opcoes.esquema, sel(esquemas, o.esquemaDensidade, (v) => ((o.esquemaDensidade = v), R()))), check(T.opcoes.densidadeClusters, o.densidadeClusters, (v) => ((o.densidadeClusters = v), R())));
      else {
        if (e.aba === "sobreposicao" && m.nomesPontuacoes.length) corpo.append(bloco("Cor por valor", linha("Pontuação", sel(m.nomesPontuacoes, o.pontuacao, (v) => ((o.pontuacao = v), R()))), linha(T.opcoes.esquema, sel(esquemas, o.esquemaSobreposicao, (v) => ((o.esquemaSobreposicao = v), R()))), linha("Mínimo", num(+(faixaPontuacao(m, o)?.min ?? 0).toFixed(3), -1e9, 1e9, 0.1, (v) => ((o.sobreposicaoMin = v), R()))), linha("Máximo", num(+(faixaPontuacao(m, o)?.max ?? 0).toFixed(3), -1e9, 1e9, 0.1, (v) => ((o.sobreposicaoMax = v), R()))), acoesGrupo(ic(ICONES.restaurar, "Faixa automática de valores", () => { o.sobreposicaoMin = undefined; o.sobreposicaoMax = undefined; montarEsquerda(); R(); }))));
        corpo.append(bloco(e.aba === "sobreposicao" && m.nomesPontuacoes.length ? "Clusters" : null, check(T.opcoes.fundoPreto, o.fundoPreto, (v) => ((o.fundoPreto = v), R())), linha("Paleta", sel(Object.keys(PALETAS), paletaAtiva.nome, (v) => { paletaAtiva.nome = v; e.opcoes.coresCluster.clear(); montarEsquerda(); legendar(); R(); })), check("Daltonismo", paletaAtiva.daltonismo, (v) => { paletaAtiva.daltonismo = v; e.opcoes.coresCluster.clear(); montarEsquerda(); legendar(); R(); }), ...coresClusters(R)));
      }
    } else if (painel === "itens") {
      const f = h("input", { type: "text", class: "largo", placeholder: T.itens.filtro, "aria-label": "Buscar item", value: filtro });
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
      const tg = botaoIcone(ICONES.agrupar, T.itens.agrupar, undefined, agruparLista ? "ativo" : "");
      tg.setAttribute("aria-pressed", String(agruparLista));
      tg.onclick = () => { agruparLista = !agruparLista; tg.classList.toggle("ativo", agruparLista); tg.setAttribute("aria-pressed", String(agruparLista)); pintar(); };
      const barraF = h("div", { class: "barra-filtro" });
      barraF.append(f, tg);
      corpo.append(barraF, lista);
      pintar();
    } else if (painel === "layout") {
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
      const angulo = h("input", { type: "number", min: "-360", max: "360", step: "1", value: String(graus), "aria-label": "Ângulo de rotação em graus", title: "Ângulo de rotação (graus)" });
      angulo.onchange = () => (graus = Math.min(360, Math.max(-360, parseFloat(angulo.value) || 0)));
      const linhaGirar = h("div", { class: "linha-ic" });
      linhaGirar.append(angulo, h("span", { class: "suave" }, "°"), grupoSeg(
        ic(ICONES.girar, "Girar pelo ângulo ao lado", () => girar((x, y) => rotacionar(x, y, graus))),
        ic(ICONES.espelharH, "Espelhar na horizontal", () => girar((x) => x.forEach((v, i) => (x[i] = -v)))),
        ic(ICONES.espelharV, "Espelhar na vertical", () => girar((_, y) => y.forEach((v, i) => (y[i] = -v)))),
      ));
      corpo.append(
        linha(T.analise.normalizacao, sel(Object.keys(norm), nomeNorm, (v) => (layoutOp.normalizacao = norm[v]))), linha(T.analise.atracao, num(layoutOp.atracao, 1, 20, 1, (v) => (layoutOp.atracao = v))), linha(T.analise.repulsao, num(layoutOp.repulsao, -9, 19, 1, (v) => (layoutOp.repulsao = v))), check("Compactar", layoutOp.compactar, (v) => (layoutOp.compactar = v), "Atrair componentes desconectados para um mapa único, com similaridade mínima (como no VOSviewer)"),
        acoesGrupo(ic(ICONES.restaurar, T.analise.padrao, () => { Object.assign(layoutOp, LAYOUT_PADRAO); montarEsquerda(); }), ic(ICONES.aplicar, "Atualizar o layout com estes parâmetros", () => void atualizarLayout(), { prim: true, texto: "Aplicar" })),
        bloco(T.analise.girar, linhaGirar),
      );
    } else if (painel === "dados") montarDados(corpo);
  }

  /** Aba Dados: refaz o mapa a partir dos mesmos documentos com outros filtros (frequência mínima etc.), sem reimportar. */
  let contCache: { regs: Registro[]; cfg: OpcoesBib; chave: string; fn: Contador } | null = null;
  function montarDados(corpo: HTMLElement) {
    const m = e.mapa!;
    const regs = m.registros!, cfg = m.config!;
    const atual = parametrosDe(cfg);
    const p: ParametrosDados = { ...atual };
    /** O contador depende do período (os documentos mudam), então é refeito quando o recorte muda. */
    const contadorPara = (pp: ParametrosDados) => {
      const chave = `${pp.anoDe ?? ""}|${pp.anoAte ?? ""}`;
      if (!contCache || contCache.regs !== regs || contCache.cfg !== cfg || contCache.chave !== chave) {
        contCache = { regs, cfg, chave, fn: criarContador(regs, { ...cfg, anoDe: pp.anoDe ?? undefined, anoAte: pp.anoAte ?? undefined }) };
      }
      return contCache.fn;
    };
    const refs = ehReferencias(cfg), termos = ehTermos(cfg);
    const res = h("div", { class: "dados-res", role: "status", "aria-live": "polite" });
    const aplicarB = ic(ICONES.aplicar, "Recriar o mapa com estes parâmetros a partir dos mesmos documentos (Ctrl+Z desfaz)", () => void aplicarDados({ ...p }), { prim: true, texto: "Aplicar" });
    const restB = ic(ICONES.restaurar, "Voltar aos valores do mapa atual", () => montarEsquerda());
    const atualizar = () => {
      const invertido = p.anoDe !== null && p.anoAte !== null && p.anoDe > p.anoAte;
      const r = invertido ? { elegiveis: 0, mostrados: 0 } : contadorPara(p)(p);
      const mudou = JSON.stringify(p) !== JSON.stringify(atual);
      res.innerHTML = invertido
        ? '<span class="dados-n"><b>Período inválido</b></span><small>o ano inicial é maior que o final</small>'
        : `<span class="dados-n"><b>${r.aproximado ? "≈" : ""}${r.mostrados.toLocaleString("pt-BR")}</b> itens passam</span><small>${r.elegiveis > r.mostrados ? `${r.elegiveis.toLocaleString("pt-BR")} elegíveis · ` : ""}agora ${m.itens.length.toLocaleString("pt-BR")} · ${regs.length.toLocaleString("pt-BR")} documentos</small>`;
      res.classList.toggle("alerta", invertido || r.mostrados < 3);
      aplicarB.disabled = !mudou || invertido || r.mostrados < 3 || calculando;
      restB.disabled = !mudou;
    };
    /** Campo numérico que atualiza a contagem enquanto se digita. */
    const nv = (v: number, min: number, max: number, step: number, on: (v: number) => void) => {
      const i = num(v, min, max, step, (x) => { on(x); atualizar(); });
      i.oninput = () => { const x = parseFloat(i.value); if (Number.isFinite(x) && x >= min && x <= max) { on(x); atualizar(); } };
      return i;
    };
    const MED: Record<string, Similaridade> = { Contagem: "contagem", Cosseno: "cosseno", Jaccard: "jaccard", Dice: "dice" };
    const PODA: Record<string, Poda> = { Nenhuma: "nenhuma", Pathfinder: "pathfinder", "Árvore geradora": "arvore" };
    const nomeDe = <T,>(tab: Record<string, T>, v: T) => Object.keys(tab).find((k) => tab[k] === v)!;
    corpo.append(
      h("div", { class: "an-cab" }, `<b>${esc(tituloAnalise(cfg.analise))}</b><small>${regs.length.toLocaleString("pt-BR")} documentos</small>`),
      res,
      linha(refs ? "Citações mínimas" : "Ocorrências mínimas", nv(p.min, 0, 10000, 1, (v) => (p.min = v)), refs ? "Citações mínimas por documento ou referência" : "Número mínimo de documentos em que o item aparece"),
      linha("Máx. de itens", nv(p.maxItens, 3, 5000, 10, (v) => (p.maxItens = v)), "Quantos itens, no máximo, entram no mapa (os mais frequentes)"),
    );
    const anos = regs.map((r) => r.ano).filter((a): a is number => a !== undefined);
    if (anos.length) {
      const campoAno = (valor: number | null, rot: string, on: (v: number | null) => void) => {
        const i = h("input", { type: "number", min: String(Math.min(...anos)), max: String(Math.max(...anos)), step: "1", placeholder: rot, "aria-label": rot, value: valor === null ? "" : String(valor) }) as HTMLInputElement;
        const ler = () => { const t = i.value.trim(); if (t === "") { on(null); atualizar(); return; } const v = parseInt(t, 10); if (Number.isFinite(v)) { on(v); atualizar(); } };
        i.oninput = ler;
        i.onchange = () => { if (i.value.trim() === "") { on(null); atualizar(); } };
        return i;
      };
      const par = h("span", { class: "anos-par" });
      par.append(campoAno(p.anoDe, "de", (v) => (p.anoDe = v)), h("span", {}, "–"), campoAno(p.anoAte, "até", (v) => (p.anoAte = v)));
      corpo.append(linha("Período (ano)", par, `Só documentos publicados entre estes anos (${Math.min(...anos)}–${Math.max(...anos)}). Deixe em branco para não limitar`));
    }
    if (aceitaTopPorAno(cfg)) corpo.append(linha("Top por ano", nv(p.topPorAno, 0, 200, 1, (v) => (p.topPorAno = v)), "Itens mais frequentes em cada ano (0 = desligado)"));
    if (termos) corpo.append(linha("Termos mantidos (%)", nv(Math.round(p.fracao * 100), 10, 100, 5, (v) => (p.fracao = v / 100)), "Fração dos termos mais relevantes que ficam"));
    corpo.append(
      linha("Medida", sel(Object.keys(MED), nomeDe(MED, p.similaridade), (v) => { p.similaridade = MED[v]; atualizar(); }), "Medida de ligação entre os itens"),
      linha("Poda", sel(Object.keys(PODA), nomeDe(PODA, p.poda), (v) => { p.poda = PODA[v]; atualizar(); }), "Pathfinder mantém as ligações essenciais; árvore geradora, o mínimo"),
      ...(aceitaFracionada(cfg) ? [check("Contagem fracionada", p.fracionada, (v) => { p.fracionada = v; atualizar(); }, "Cada documento vale 1, dividido entre os itens que ele traz")] : []),
      check("Só o maior conjunto", p.soMaior, (v) => { p.soMaior = v; atualizar(); }, "Manter só o maior conjunto conectado"),
      acoesGrupo(restB, aplicarB),
    );
    atualizar();
  }

  /** Troca o mapa atual por outro feito dos mesmos documentos: refaz agrupamento e layout e entra no histórico. */
  async function instalarMapa(ant: Mapa, novo: Mapa, heranca: boolean) {
    guardar(true);
    const nomesAnt = e.nomesCluster, coresAnt = e.opcoes.coresCluster;
    adicionarPesosPadrao(novo);
    e.mapa = novo;
    rodarAgrupamento();
    e.nomesCluster = rotularClusters(novo);
    e.opcoes.coresCluster = new Map();
    if (heranca) {
      for (const [n, a] of herdarClusters(ant, novo)) {
        const nome = nomesAnt.get(a), cor = coresAnt.get(a);
        if (nome !== undefined) e.nomesCluster.set(n, nome);
        if (cor) e.opcoes.coresCluster.set(n, cor);
      }
    }
    await posInstalar(novo);
  }

  /** Acabamento comum depois de trocar o mapa (novo ou vindo da memória). */
  async function posInstalar(novo: Mapa) {
    if (!novo.nomesPesos.includes(e.opcoes.peso)) e.opcoes.peso = novo.nomesPesos[0] ?? "";
    if (!novo.nomesPontuacoes.includes(e.opcoes.pontuacao)) e.opcoes.pontuacao = novo.nomesPontuacoes[0] ?? "";
    e.selecionado = null;
    e.hover = null;
    e.clusterFoco = null;
    focoBarra.style.display = "none";
    if (novo.itens.some((it) => it.x === undefined)) {
      await rodarLayout();
      if (novo.itens.some((it) => it.x === undefined)) {
        const f = passado.pop();
        if (f) aplicar(f);
        mensagem = T.msg.erroLayout;
        montarAbas(); montarStatus(); montarEsquerda(); redesenhar();
        return;
      }
    }
    centralizar();
    montarAbas();
    montarStatus();
    montarEsquerda();
    redesenhar();
  }

  /** Recria o mapa com novos filtros, a partir dos mesmos documentos (Ctrl+Z desfaz). */
  async function aplicarDados(p: ParametrosDados) {
    const ant = e.mapa;
    if (!ant?.registros || !ant.config || calculando) return;
    let novo: Mapa | null = null;
    try { novo = refiltrar(ant, p); } catch (err) { mensagem = `Não foi possível refazer o mapa: ${(err as Error).message}`; montarStatus(); return; }
    if (!novo || novo.itens.length < 3) { mensagem = "Poucos itens com esses parâmetros. Reduza as ocorrências mínimas."; montarStatus(); return; }
    await instalarMapa(ant, novo, true);
  }

  /** Mapas já calculados sobre a base atual, um por análise (voltar a uma delas é instantâneo e restaura seus parâmetros). */
  const memoria = criarMemoria<{ mapa: Mapa; nomes: Map<number, string>; cores: Map<number, RGB> }>();
  const lembrarAtual = () => {
    const m = e.mapa;
    if (m?.registros && m.config) memoria.guardar(m.registros, m.config.analise, { mapa: m, nomes: e.nomesCluster, cores: e.opcoes.coresCluster });
  };

  /** Muda a análise do mapa sem reimportar: usa a memória, ou monta com os parâmetros padrão da análise. */
  async function trocarAnalise(a: Analise) {
    const ant = e.mapa;
    if (!ant?.registros || !ant.config || calculando || ant.config.analise === a) return;
    const regs = ant.registros;
    const motivo = motivoIndisponivel(a, regs);
    if (motivo) { mensagem = motivo; montarStatus(); return; }
    lembrarAtual();
    const guardado = memoria.obter(regs, a);
    if (guardado) {
      guardar(true);
      e.mapa = guardado.mapa;
      e.nomesCluster = guardado.nomes;
      e.opcoes.coresCluster = guardado.cores;
      return void (await posInstalar(guardado.mapa));
    }
    let cfg = configInicial(a, ant.config);
    try {
      if (a === "cocitacao" && !cfg.rotulosRef && regs.some((r) => r.referencias?.some((x) => /^W\d+$/i.test(x)))) {
        mensagem = "Buscando os títulos das referências no OpenAlex…"; montarStatus();
        cfg = { ...cfg, rotulosRef: await resolverRotulosOpenAlex(regs, cfg.maxItens * 2, { progresso: (n, t) => { mensagem = `Buscando títulos das referências… ${n} de ${t}`; montarStatus(); } }) };
      }
      let novo = mapaBibliografico(regs, cfg);
      if (novo.itens.length < 3 && cfg.minOcorrencias > 1) novo = mapaBibliografico(regs, { ...cfg, minOcorrencias: 1 });
      if (novo.itens.length < 3) { mensagem = "Poucos itens nesta análise com estes documentos."; montarStatus(); return; }
      mensagem = "";
      await instalarMapa(ant, novo, false);
    } catch (err) { mensagem = `Não foi possível trocar a análise: ${(err as Error).message}`; montarStatus(); }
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

  function gruposExportar(): GrupoExportar[] {
    if (!e.mapa) return [];
    const salvar = salvarArquivo;
    return [
      { titulo: "Figura", acoes: [
        { icone: ICONES.imagem, curto: "8,5 cm", nome: "PNG, 1 coluna", dica: "8,5 cm de largura, 300 dpi", fn: () => pngArtigo(8.5, 300) },
        { icone: ICONES.imagem, curto: "17 cm", nome: "PNG, 2 colunas", dica: "17 cm de largura, 300 dpi", fn: () => pngArtigo(17, 300) },
        { icone: ICONES.imagem, nome: "PNG, alta resolução", dica: "17 cm de largura, 600 dpi", fn: () => pngArtigo(17, 600) },
        { icone: ICONES.vetor, curto: "SVG", nome: "SVG (vetorial)", dica: "Edita no Inkscape ou Illustrator; sem perda de qualidade", fn: () => salvar("mapa.svg", gerarSvg(), "image/svg+xml") },
      ] },
      { titulo: "Dados", acoes: [
        { icone: ICONES.csv, curto: "CSV", nome: "Itens (CSV)", dica: "Tabela com cluster, pesos, ligações e posição; abre no Excel", fn: () => salvar("itens.csv", itensCsv(e.mapa!), "text/csv") },
        { icone: ICONES.csv, curto: "Clusters", nome: "Clusters (CSV)", dica: "Uma linha por cluster: nome, nº de itens, percentual do total e silhueta", fn: () => salvar("clusters.csv", clustersCsv(e.mapa!, e.nomesCluster), "text/csv") },
        { icone: ICONES.rede, curto: "GraphML", nome: "GraphML", dica: "Gephi, Cytoscape, yEd, NetworkX", fn: () => salvar("rede.graphml", paraGraphml(e.mapa!), "application/xml") },
        { icone: ICONES.csv, curto: "VOS", nome: "Formato VOSviewer", dica: "Arquivos de mapa e de rede (.txt)", fn: async () => { const x = exportarMapa(); await salvar("mapa.txt", x.mapa, "text/plain"); await salvar("rede.txt", x.rede, "text/plain"); } },
      ] },
      { titulo: "Projeto", acoes: [
        { icone: ICONES.projeto, nome: "Projeto (.litspace)", dica: "Mapa, documentos e configurações para continuar depois", fn: () => salvar((e.nomeArquivo.replace(/\.[^.]+$/, "") || "mapa") + ".litspace", criarProjeto(e), "application/json") },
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
    const bib = { analise: "palavras-chave" as Analise, fracionada: false, minOcorrencias: 2, maxItens: 200, maxAutoresPorDoc: 25, soMaior: false, poda: "nenhuma" as Poda, similaridade: "contagem" as Similaridade, topPorAno: 0 };
    const CHAVE_VOC = "litspace:vocabulario:v1";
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
    const chips = (nomes: string[], atual: string, on: (v: string) => void, classe = "chip") => {
      const d = h("div", { class: "chips", role: "group" });
      nomes.forEach((n) => { const b = h("button", { type: "button", class: classe + (n === atual ? " ativa" : ""), "aria-pressed": String(n === atual) }, n); b.onclick = () => on(n); d.append(b); });
      return d;
    };
    const escolhaAnalise = () => {
      const rel = relDe(bib.analise);
      const novo = (a: Analise) => { bib.analise = a; if (a === "termos" && bib.poda === "nenhuma") bib.poda = "pathfinder"; desenharParametros(); };
      const d = h("div", { class: "grupo-analise" });
      d.append(chips(Object.keys(REL), rel, (v) => novo(Object.values(REL[v])[0]), "chip rel"), chips(Object.keys(REL[rel]), unDe(bib.analise), (v) => novo(REL[rel][v])));
      return d;
    };
    const FORMATOS: Record<string, string> = { "scopus-csv": "Scopus (CSV)", "wos-tab": "Web of Science (tab-delimited)", ris: "RIS", corpus: "Arquivo de texto (um documento por linha)" };
    let texto = "";
    let regsApi: Registro[] | null = null;
    let origem: "arquivo" | "openalex" | "crossref" = "arquivo";
    const on = { consulta: "", max: 500, email: "", chave: "" };
    let formato: FormatoBib = "corpus";
    let nome = "";
    const fundo = h("div", { class: "modal-fundo", role: "dialog", "aria-modal": "true", "aria-label": "Criar mapa" });
    const cx = h("div", { class: "modal" });
    const cab = h("div", { class: "modal-cab" }, "<h3>Criar mapa</h3><span class=\"modal-cab-esp\"></span>");
    const inf = infoRecolhivel("Importe de arquivo (Scopus CSV, Web of Science, RIS, JSON do OpenAlex/Crossref, texto com um documento por linha) ou busque online no OpenAlex e no Crossref.");
    cab.append(inf.btn);
    cx.append(cab, inf.caixa);
    const status = h("div", { class: "sobre" }, "Nenhum arquivo escolhido.");
    const parametros = h("div", { class: "parametros" });
    const ok = h("button", { class: "b prim", type: "button" }, "Criar mapa");
    ok.disabled = true;
    const desenharParametros = () => {
      parametros.innerHTML = "";
      const online = origem !== "arquivo";
      if (formato !== "corpus" || online) parametros.append(escolhaAnalise());
      if (online) {
        const q = h("input", { type: "text", class: "largo", placeholder: "Termos de busca (ex.: educação estatística)", "aria-label": "Termos de busca", value: on.consulta });
        q.oninput = () => { on.consulta = q.value; ok.disabled = !on.consulta.trim(); };
        const em = h("input", { type: "text", class: "largo", placeholder: "e-mail (opcional)", title: "Cortesia da API: identifica quem consulta", "aria-label": "E-mail (opcional)", value: on.email });
        em.oninput = () => (on.email = em.value);
        const campos: HTMLElement[] = [q, linha("Máx. de documentos", num(on.max, 10, origem === "openalex" ? 10000 : 20000, 50, (v) => (on.max = v))), em];
        if (origem === "openalex") {
          const ch = h("input", { type: "password", class: "largo", placeholder: "chave de API do OpenAlex (opcional)", "aria-label": "Chave de API do OpenAlex (opcional)", value: on.chave, autocomplete: "off" });
          ch.oninput = () => (on.chave = ch.value);
          campos.push(ch);
        }
        parametros.append(grupo(origem === "openalex" ? "Busca no OpenAlex" : "Busca no Crossref", ...campos));
      }
      if (formato !== "corpus" || online) {
        parametros.append(grupo("Parâmetros", linha(bib.analise === "acoplamento" || bib.analise === "cocitacao" ? "Mín. de citações" : ehRef(bib.analise) ? "Mín. de documentos" : "Mín. de ocorrências", num(bib.minOcorrencias, 0, 1000, 1, (v) => (bib.minOcorrencias = v)), bib.analise === "acoplamento" ? "Citações mínimas por documento" : bib.analise === "cocitacao" ? "Citações mínimas por referência" : ehRef(bib.analise) ? "Documentos mínimos por item" : "Número mínimo de ocorrências"), linha("Máx. de itens", num(bib.maxItens, 10, 2000, 10, (v) => (bib.maxItens = v))), check("Só o maior conjunto", bib.soMaior, (v) => (bib.soMaior = v), "Manter só o maior conjunto conectado"), ...(["coautoria", "paises", "instituicoes", "palavras-chave", "palavras-chave-autor"].includes(bib.analise) ? [check("Contagem fracionada", bib.fracionada, (v) => (bib.fracionada = v), "Cada documento vale 1, dividido entre os itens que ele traz")] : []), ...(bib.analise === "coautoria" || bib.analise === "paises" || bib.analise === "instituicoes" || bib.analise.startsWith("palavras") ? [linha("Top por ano", num(bib.topPorAno, 0, 200, 1, (v) => (bib.topPorAno = v)), "Itens mais frequentes em cada ano (0 = desligado)")] : []), linha("Medida", sel(["Contagem", "Cosseno", "Jaccard", "Dice"], ({ contagem: "Contagem", cosseno: "Cosseno", jaccard: "Jaccard", dice: "Dice" } as Record<string, string>)[bib.similaridade], (v) => (bib.similaridade = v.startsWith("Cos") ? "cosseno" : v === "Jaccard" ? "jaccard" : v === "Dice" ? "dice" : "contagem"))), linha("Poda", sel(["Nenhuma", "Pathfinder", "Árvore geradora"], bib.poda === "pathfinder" ? "Pathfinder" : bib.poda === "arvore" ? "Árvore geradora" : "Nenhuma", (v) => (bib.poda = v.startsWith("Path") ? "pathfinder" : v.startsWith("Árv") ? "arvore" : "nenhuma")), "Poda de ligações: Pathfinder mantém as essenciais; árvore geradora, o mínimo"), ...(bib.analise === "coautoria" ? [linha("Máx. autores/doc", num(bib.maxAutoresPorDoc, 2, 500, 1, (v) => (bib.maxAutoresPorDoc = v)))] : [])));
      }
      if (!ehRef(bib.analise)) {
        const rot = (t: string) => { const d = h("div", { class: "dica" }, t); return d; };
        parametros.append(grupo("Vocabulário", rot("Apelidos (principal#variante#variante, um por linha)"), caixa(voc.apelidos, "Educação Estatística#Statistics Education#educacao estatistica", (v) => (voc.apelidos = v)), rot("Excluir (um por linha; * como curinga, ex.: dados*)"), caixa(voc.excluir, "fora\ntela\nfinalidade", (v) => (voc.excluir = v))));
      }
      if ((formato === "corpus" && !online) || bib.analise === "termos") {
        parametros.append(grupo("Termos", linha("Idioma", sel(["Português", "English"], op.idioma === "pt" ? "Português" : "English", (v) => (op.idioma = v === "English" ? "en" : "pt"))), linha("Mín. de ocorrências", num(op.minOcorrencias, 1, 1000, 1, (v) => (op.minOcorrencias = v))), linha("Termos mantidos (%)", num(Math.round(op.fracao * 100), 10, 100, 5, (v) => (op.fracao = v / 100))), linha("Contagem", sel(["Binária", "Completa"], "Binária", (v) => (op.contagem = v === "Binária" ? "binaria" : "completa"))), linha("Critério", sel(["Frequentes", "Misto", "Relevantes"], op.criterio === "relevancia" ? "Relevantes" : op.criterio === "misto" ? "Misto" : "Frequentes", (v) => (op.criterio = v === "Relevantes" ? "relevancia" : v === "Misto" ? "misto" : "frequencia")), "Escolha dos termos: mais frequentes, mistura de frequência e relevância, ou mais relevantes (como o VOSviewer)")));
      }
    };
    const f = h("input", { type: "file", accept: ".txt,.tsv,.csv,.ris,.tab,.json,text/plain,application/json" });
    f.style.display = "none";
    const fBtn = botaoIcone(ICONES.abrir, "Escolher o arquivo de dados", undefined, "", "Escolher…");
    fBtn.onclick = () => f.click();
    const fWrap = h("div", { class: "escolher" });
    fWrap.append(fBtn, f);
    const ORIGENS: Record<string, "arquivo" | "openalex" | "crossref"> = { "Arquivo": "arquivo", "OpenAlex (online)": "openalex", "Crossref (online)": "crossref" };
    const selOrigem = sel(Object.keys(ORIGENS), Object.keys(ORIGENS)[0], (v) => {
      origem = ORIGENS[v];
      fWrap.style.display = origem === "arquivo" ? "" : "none";
      formato = origem === "arquivo" ? formato : "scopus-csv";
      if (origem !== "arquivo") { status.className = "sobre"; status.textContent = "Busca direta na API. Scopus e Web of Science exigem chave institucional: exporte o arquivo e use “Arquivo”."; ok.disabled = !on.consulta.trim(); }
      else { status.textContent = nome || "Nenhum arquivo escolhido."; ok.disabled = !nome; }
      desenharParametros();
    });
    selOrigem.setAttribute("aria-label", "Origem dos dados");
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
        const precisaRefs = ehRef(bib.analise);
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
    const linhaOrigem = h("div", { class: "linha-origem" });
    linhaOrigem.append(selOrigem, fWrap);
    cx.append(linhaOrigem, status, parametros, acoes);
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
    info.innerHTML = `<h4>${esc(it.rotulo)}</h4>${it.cluster !== undefined ? `<div>Cluster: ${esc(nomeDoCluster(e, it.cluster))}</div>` : ""}<table>${linhas}</table>${it.descricao ? `<div>${sanitizarHtml(it.descricao)}</div>` : ""}`;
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
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "f") { ev.preventDefault(); if (!e.mapa) return; app.classList.remove("sem-lateral"); painel = "itens"; montarEsquerda(); (document.querySelector(".lateral input.largo") as HTMLInputElement | null)?.focus(); return; }
    if (!e.mapa) return;
    const passo = 40 / geometria(e.mapa, e.vista, tela.clientWidth, tela.clientHeight).px;
    if (ev.key === "+" || ev.key === "=") zoomPor(1.25);
    else if (ev.key === "-") zoomPor(1 / 1.25);
    else if (ev.key === "0") { centralizar(); redesenhar(); }
    else if (ev.key === "Escape") { if (e.clusterFoco !== null && e.selecionado === null) focarCluster(null); else { e.selecionado = null; redesenhar(); } }
    else if (ev.key === "]" || ev.key === "PageDown") passarCluster(1);
    else if (ev.key === "[" || ev.key === "PageUp") passarCluster(-1);
    else if (/^[1-9]$/.test(ev.key) && idsClusters()[+ev.key - 1] !== undefined && !ev.ctrlKey && !ev.metaKey) focarCluster(idsClusters()[+ev.key - 1]);
    else if (ev.key === "?" && e.mapa) abrirAjuda(textoLeitura(e), receitaDoMapa(e).texto);
    else if ((ev.key === "t" || ev.key === "T") && e.mapa && !ev.ctrlKey && !ev.metaKey) abrirTabela(e, selecionarItem, acoesRede);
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
    montarStatus();
    redesenhar();
  }
  montarTudo();
  void Promise.all([document.fonts?.load('400 12px "Inter"'), document.fonts?.load('500 12px "Inter"')]).then(() => redesenhar()).catch(() => {});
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
    trocarAnalise: (a: Analise) => trocarAnalise(a),
    criarDeBib: (texto: string, analise: Analise, nome: string, min = 1, max = 100, extra: Record<string, unknown> = {}) => definirMapa(mapaBibliografico(lerRegistros(texto, detectarFormato(texto)), { ...extra, analise, minOcorrencias: min, maxItens: max, termos: { ...TERMOS_PADRAO, idioma: "pt", minOcorrencias: min, criterio: "frequencia" } } as never), nome),
    criarDeTexto: (t: string, nome: string) => definirMapa(mapaDeTermos(lerDocumentos(t), { idioma: "en" }), nome),
  };
}
