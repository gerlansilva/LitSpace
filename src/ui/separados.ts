import type { Mapa } from "../core/tipos";
import { itensCsv } from "../core/exportacao";
import { desenharRede, type Geometria } from "./desenho";
import { nomeDoCluster, type Estado } from "./estado";
import { botaoIcone, modalBase } from "./detalhes";
import { ICONES } from "./icones";
import { salvarArquivo } from "./arquivos";
import { ContextoSvg } from "./svg";
import { corCluster, css } from "./paletas";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const LARGURA = 360, ALTURA = 280;

/** Mostra cada cluster em seu próprio quadro, ampliado. Clicar num quadro isola o cluster no mapa; os botões exportam o quadro (PNG/SVG) e os itens (CSV). */
export function abrirClustersSeparados(e: Estado, isolar: (c: number) => void) {
  const m = e.mapa;
  if (!m) return;
  const { fundo, cx } = modalBase("Clusters separados", { fechar: () => fim(), info: "Cada quadro mostra um cluster ampliado, só com os itens e as ligações internas. Clique num quadro para isolá-lo no mapa. Os botões de cada quadro exportam a figura em PNG ou SVG e os itens do cluster em CSV." });
  cx.classList.add("separados-modal");
  const fim = () => { fundo.remove(); document.removeEventListener("keydown", tecla); };
  const tecla = (ev: KeyboardEvent) => { if (ev.key === "Escape") fim(); };
  document.addEventListener("keydown", tecla);
  fundo.onclick = (ev) => { if (ev.target === fundo) fim(); };
  const base = (e.nomeArquivo || "mapa").replace(/\.[^.]+$/, "") || "mapa";
  const grade = document.createElement("div");
  grade.className = "separados-grade";
  cx.append(grade);
  const clusters = [...new Set(m.itens.map((i) => i.cluster).filter((c): c is number => c !== undefined))].sort((a, b) => a - b);
  for (const c of clusters) {
    const idx = m.itens.map((_, i) => i).filter((i) => m.itens[i].cluster === c && m.itens[i].x !== undefined);
    const novo = new Map(idx.map((i, k) => [i, k]));
    const sub: Mapa = {
      itens: idx.map((i) => ({ ...m.itens[i] })),
      links: m.links.filter((l) => novo.has(l.a) && novo.has(l.b)).map((l) => ({ ...l, a: novo.get(l.a)!, b: novo.get(l.b)! })),
      nomesPesos: m.nomesPesos,
      nomesPontuacoes: m.nomesPontuacoes,
    };
    const card = document.createElement("div");
    card.className = "separados-card";
    const abrir = document.createElement("button");
    abrir.type = "button";
    abrir.className = "separados-abrir";
    abrir.title = "Ver só este cluster no mapa";
    abrir.innerHTML = `<div class="comparar-tit"><span class="pt" style="background:${css(corCluster(c, e.opcoes.coresCluster))}"></span>${esc(nomeDoCluster(e, c))} <small>${sub.itens.length} itens</small></div>`;
    const w = LARGURA, h = ALTURA, dpr = window.devicePixelRatio || 1;
    const cv = document.createElement("canvas");
    cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + "px"; cv.style.height = h + "px";
    const ctx = cv.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const xs = sub.itens.map((i) => i.x ?? 0), ys = sub.itens.map((i) => i.y ?? 0);
    const cxm = (Math.min(...xs) + Math.max(...xs)) / 2, cym = (Math.min(...ys) + Math.max(...ys)) / 2;
    const bx = Math.max(...xs) - Math.min(...xs) || 1, by = Math.max(...ys) - Math.min(...ys) || 1;
    const px = Math.min((w - 130) / bx, (h - 90) / by);
    const est: Estado = { ...e, mapa: sub, aba: "rede", opcoes: { ...e.opcoes, halos: false, nomesCluster: false, escala: 0.85, contornoRotulo: { rede: true, sobreposicao: true } }, vista: { zoom: 1, cx: cxm, cy: cym }, hover: null, selecionado: null, clusterFoco: null };
    const geo: Geometria = { largura: w, altura: h, px, ox: w / 2 - cxm * px, oy: h / 2 + cym * px };
    desenharRede(ctx, est, geo);
    abrir.append(cv);
    abrir.onclick = () => { fim(); isolar(c); };
    card.append(abrir);

    const acoes = document.createElement("div");
    acoes.className = "separados-acoes";
    const baixarPng = async () => {
      const escala = 3;
      const cvE = document.createElement("canvas");
      cvE.width = w * escala; cvE.height = h * escala;
      const ctxE = cvE.getContext("2d");
      if (!ctxE) return;
      ctxE.setTransform(escala, 0, 0, escala, 0, 0);
      desenharRede(ctxE, est, geo);
      const blob = await new Promise<Blob | null>((r) => cvE.toBlob(r, "image/png"));
      if (blob) await salvarArquivo(`${base}-cluster-${c}.png`, new Uint8Array(await blob.arrayBuffer()), "image/png");
    };
    const baixarSvg = () => {
      const svg = new ContextoSvg(w, h);
      desenharRede(svg as unknown as CanvasRenderingContext2D, est, geo);
      void salvarArquivo(`${base}-cluster-${c}.svg`, svg.toString(), "image/svg+xml");
    };
    const baixarCsv = () => void salvarArquivo(`${base}-cluster-${c}-itens.csv`, itensCsv(sub), "text/csv");
    acoes.append(
      botaoIcone(ICONES.imagem, `Baixar o cluster ${c} em PNG`, () => void baixarPng(), "", "PNG"),
      botaoIcone(ICONES.vetor, `Baixar o cluster ${c} em SVG`, baixarSvg, "", "SVG"),
      botaoIcone(ICONES.csv, `Baixar os itens do cluster ${c} em CSV`, baixarCsv, "", "CSV"),
    );
    card.append(acoes);
    grade.append(card);
  }
}
