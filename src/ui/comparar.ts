import { calcularLayout, LAYOUT_PADRAO } from "../core/layout";
import { agrupar, CLUSTER_PADRAO } from "../core/cluster";
import { mapaBibliografico } from "../core/bibliografia";
import { adicionarPesosPadrao } from "../core/leitura";
import type { Mapa } from "../core/tipos";
import { desenharRede } from "./desenho";
import type { Estado } from "./estado";
import { modalBase } from "./detalhes";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const COR_A: [number, number, number] = [226, 112, 36];
const COR_B: [number, number, number] = [16, 150, 130];
const COR_AB: [number, number, number] = [120, 138, 175];

function criar(regs: NonNullable<Mapa["registros"]>, cfg: NonNullable<Mapa["config"]>): Mapa | null {
  try {
    const m = mapaBibliografico(regs, cfg);
    if (m.itens.length < 2) return null;
    adicionarPesosPadrao(m);
    const cl = agrupar(m.itens.length, m.links, CLUSTER_PADRAO);
    m.itens.forEach((it, i) => (it.cluster = cl[i]));
    const r = calcularLayout(m.itens.length, m.links, LAYOUT_PADRAO);
    m.itens.forEach((it, i) => ((it.x = r.x[i]), (it.y = r.y[i])));
    return m;
  } catch {
    return null;
  }
}

/** Compara dois períodos do mesmo conjunto de documentos, lado a lado. */
export function abrirComparacao(e: Estado) {
  const base = e.mapa;
  const regs = base?.registros;
  const cfg = base?.config;
  if (!base || !regs || !cfg) return;
  const anos = regs.map((r) => r.ano).filter((a): a is number => a !== undefined).sort((a, b) => a - b);
  const { fundo, cx } = modalBase("Comparar dois períodos");
  cx.classList.add("comparar-modal");
  if (anos.length < 4) {
    cx.append(Object.assign(document.createElement("p"), { className: "sobre", textContent: "Os documentos não têm anos suficientes para comparar períodos." }));
    fundo.onclick = () => fundo.remove();
    return;
  }
  const mediana = anos[Math.floor(anos.length / 2) - (anos.length % 2 === 0 ? 1 : 0)];
  const ctl = document.createElement("div");
  ctl.className = "comparar-ctl";
  ctl.innerHTML = `<label>Período A: até o ano <input type="number" min="${anos[0]}" max="${anos[anos.length - 1] - 1}" value="${mediana}"></label><span class="sobre" id="cmp-info"></span>`;
  const corpo = document.createElement("div");
  corpo.className = "comparar-corpo";
  const rod = document.createElement("div");
  rod.className = "tabela-rodape";
  const ok = Object.assign(document.createElement("button"), { type: "button", className: "b prim", textContent: "Fechar" });
  rod.append(ok);
  cx.append(ctl, corpo, rod);
  const fim = () => { fundo.remove(); document.removeEventListener("keydown", tecla); };
  const tecla = (ev: KeyboardEvent) => { if (ev.key === "Escape") fim(); };
  document.addEventListener("keydown", tecla);
  ok.onclick = fim;
  fundo.onclick = (ev) => { if (ev.target === fundo) fim(); };

  const inp = ctl.querySelector("input")!;
  const info = ctl.querySelector("#cmp-info") as HTMLElement;

  const pintar = () => {
    const corte = Number(inp.value);
    corpo.innerHTML = "";
    const rA = regs.filter((r) => r.ano !== undefined && r.ano <= corte);
    const rB = regs.filter((r) => r.ano !== undefined && r.ano > corte);
    info.textContent = `A: ${rA.length} documentos (${anos[0]}–${corte}) · B: ${rB.length} documentos (${corte + 1}–${anos[anos.length - 1]})`;
    // frequência mínima menor em amostras menores
    const cfgX = (n: number) => ({ ...cfg, minOcorrencias: Math.max(1, Math.min(cfg.minOcorrencias, Math.round(cfg.minOcorrencias * n / regs.length) || 1)) });
    const mA = criar(rA, cfgX(rA.length));
    const mB = criar(rB, cfgX(rB.length));
    if (!mA || !mB) {
      corpo.innerHTML = `<p class="sobre">Um dos períodos ficou com itens de menos para formar um mapa. Ajuste o ano de corte.</p>`;
      return;
    }
    const rotA = new Set(mA.itens.map((i) => i.rotulo.toLowerCase()));
    const rotB = new Set(mB.itens.map((i) => i.rotulo.toLowerCase()));
    const colorir = (m: Mapa, outro: Set<string>, so: [number, number, number]) => m.itens.forEach((it) => (it.rgb = outro.has(it.rotulo.toLowerCase()) ? COR_AB : so));
    colorir(mA, rotB, COR_A);
    colorir(mB, rotA, COR_B);
    const painel = (titulo: string, m: Mapa) => {
      const d = document.createElement("div");
      d.className = "comparar-painel";
      d.innerHTML = `<div class="comparar-tit">${esc(titulo)} <small>${m.itens.length} itens · ${new Set(m.itens.map((i) => i.cluster)).size} clusters</small></div>`;
      const cv = document.createElement("canvas");
      const w = 520, h = 400, dpr = window.devicePixelRatio || 1;
      cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + "px"; cv.style.height = h + "px";
      const ctx = cv.getContext("2d")!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const op = { ...e.opcoes, halos: false, nomesCluster: false, escala: 0.9, coresCluster: new Map(), contornoRotulo: { rede: true, sobreposicao: true } };
      let sx = 0, sy = 0;
      for (const it of m.itens) { sx += it.x ?? 0; sy += it.y ?? 0; }
      const est: Estado = { ...e, mapa: m, aba: "sobreposicao", opcoes: { ...op, pontuacao: "__nenhuma__" }, vista: { zoom: 1, cx: sx / m.itens.length, cy: sy / m.itens.length }, hover: null, selecionado: null, clusterFoco: null, nomesCluster: new Map() };
      // limites reais para centralizar
      const xs = m.itens.map((i) => i.x ?? 0), ys = m.itens.map((i) => i.y ?? 0);
      est.vista.cx = (Math.min(...xs) + Math.max(...xs)) / 2;
      est.vista.cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      desenharRede(ctx, est, (() => {
        const bx = Math.max(...xs) - Math.min(...xs) || 1, by = Math.max(...ys) - Math.min(...ys) || 1;
        const px = Math.min((w - 180) / bx, (h - 180) / by);
        return { largura: w, altura: h, px, ox: w / 2 - est.vista.cx * px, oy: h / 2 + est.vista.cy * px };
      })());
      d.append(cv);
      return d;
    };
    const wrap = document.createElement("div");
    wrap.className = "comparar-lado";
    wrap.append(painel(`Período A (até ${corte})`, mA), painel(`Período B (a partir de ${corte + 1})`, mB));
    const so = (a: Mapa, b: Set<string>) => a.itens.filter((i) => !b.has(i.rotulo.toLowerCase())).sort((x, y) => (y.pesos["Documentos"] ?? 0) - (x.pesos["Documentos"] ?? 0)).slice(0, 15).map((i) => esc(i.rotulo));
    const leg = document.createElement("div");
    leg.className = "comparar-leg";
    const sA = so(mA, rotB), sB = so(mB, rotA);
    const ambos = mA.itens.filter((i) => rotB.has(i.rotulo.toLowerCase())).length;
    leg.innerHTML = `<div><span class="pt" style="background:rgb(${COR_A})"></span><b>Só no período A (saíram):</b> ${sA.join(", ") || "—"}</div>
      <div><span class="pt" style="background:rgb(${COR_B})"></span><b>Só no período B (emergentes):</b> ${sB.join(", ") || "—"}</div>
      <div><span class="pt" style="background:rgb(${COR_AB})"></span><b>Nos dois períodos:</b> ${ambos} itens. A posição no mapa de cada período é independente: compare as cores e os grupos, não as coordenadas.</div>`;
    corpo.append(wrap, leg);
  };
  inp.onchange = pintar;
  pintar();
}
