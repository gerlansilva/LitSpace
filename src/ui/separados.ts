import type { Mapa } from "../core/tipos";
import { desenharRede } from "./desenho";
import { nomeDoCluster, type Estado } from "./estado";
import { modalBase } from "./detalhes";
import { corCluster, css } from "./paletas";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Mostra cada cluster em seu próprio quadro, ampliado. Clicar num quadro isola o cluster no mapa. */
export function abrirClustersSeparados(e: Estado, isolar: (c: number) => void) {
  const m = e.mapa;
  if (!m) return;
  const { fundo, cx } = modalBase("Clusters separados");
  cx.classList.add("separados-modal");
  const fim = () => { fundo.remove(); document.removeEventListener("keydown", tecla); };
  const tecla = (ev: KeyboardEvent) => { if (ev.key === "Escape") fim(); };
  document.addEventListener("keydown", tecla);
  fundo.onclick = (ev) => { if (ev.target === fundo) fim(); };
  const info = document.createElement("p");
  info.className = "sobre";
  info.textContent = "Cada quadro mostra um cluster ampliado, só com os itens e as ligações internas. Clique num quadro para isolá-lo no mapa.";
  const grade = document.createElement("div");
  grade.className = "separados-grade";
  cx.append(info, grade);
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
    const card = document.createElement("button");
    card.type = "button";
    card.className = "separados-card";
    card.innerHTML = `<div class="comparar-tit"><span class="pt" style="background:${css(corCluster(c, e.opcoes.coresCluster))}"></span>${esc(nomeDoCluster(e, c))} <small>${sub.itens.length} itens</small></div>`;
    const w = 360, h = 280, dpr = window.devicePixelRatio || 1;
    const cv = document.createElement("canvas");
    cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + "px"; cv.style.height = h + "px";
    const ctx = cv.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const xs = sub.itens.map((i) => i.x ?? 0), ys = sub.itens.map((i) => i.y ?? 0);
    const cxm = (Math.min(...xs) + Math.max(...xs)) / 2, cym = (Math.min(...ys) + Math.max(...ys)) / 2;
    const bx = Math.max(...xs) - Math.min(...xs) || 1, by = Math.max(...ys) - Math.min(...ys) || 1;
    const px = Math.min((w - 130) / bx, (h - 90) / by);
    const est: Estado = { ...e, mapa: sub, aba: "rede", opcoes: { ...e.opcoes, halos: false, nomesCluster: false, escala: 0.85, contornoRotulo: { rede: true, sobreposicao: true } }, vista: { zoom: 1, cx: cxm, cy: cym }, hover: null, selecionado: null, clusterFoco: null };
    desenharRede(ctx, est, { largura: w, altura: h, px, ox: w / 2 - cxm * px, oy: h / 2 + cym * px });
    card.append(cv);
    card.onclick = () => { fim(); isolar(c); };
    grade.append(card);
  }
  const rod = document.createElement("div");
  rod.className = "tabela-rodape";
  const ok = Object.assign(document.createElement("button"), { type: "button", className: "b prim", textContent: "Fechar" });
  ok.onclick = fim;
  rod.append(ok);
  cx.append(rod);
}
