import { ativarModal, botaoIcone } from "./detalhes";
import { ICONES } from "./icones";

export interface AcaoExportar { icone: string; nome: string; dica: string; fn: () => unknown; /** rótulo curto para a fita (ex.: "17 cm", "GraphML") */ curto?: string }
export interface GrupoExportar { titulo: string; acoes: AcaoExportar[] }

/** Janela "Exportar": ladrilhos compactos (ícone + nome) em grupos; a explicação de cada um fica na dica (title). */
export interface OpcaoExportar { rotulo: string; tipo: "check" | "texto"; valor: boolean | string; on: (v: boolean | string) => void }

export function abrirExportar(grupos: GrupoExportar[], opcoes: OpcaoExportar[] = []) {
  const fundo = document.createElement("div");
  fundo.className = "modal-fundo";
  fundo.setAttribute("role", "dialog");
  fundo.setAttribute("aria-modal", "true");
  fundo.setAttribute("aria-label", "Exportar");
  const cx = document.createElement("div");
  cx.className = "modal exportar";
  const cab = document.createElement("div");
  cab.className = "modal-cab";
  cab.innerHTML = '<h3>Exportar</h3><span class="modal-cab-esp"></span>';
  cab.append(botaoIcone(ICONES.fechar, "Fechar (Esc)", () => fundo.remove(), "modal-x"));
  cx.append(cab);
  if (opcoes.length) {
    const t = document.createElement("div");
    t.className = "exp-titulo";
    t.textContent = "Aparência";
    const linha = document.createElement("div");
    linha.className = "exp-opcoes";
    for (const o of opcoes) {
      const lb = document.createElement("label");
      const inp = document.createElement("input");
      if (o.tipo === "check") { inp.type = "checkbox"; inp.checked = !!o.valor; inp.onchange = () => o.on(inp.checked); lb.append(inp, " " + o.rotulo); }
      else { inp.type = "text"; inp.value = String(o.valor); inp.placeholder = "opcional"; inp.oninput = () => o.on(inp.value); lb.append(o.rotulo + " ", inp); }
      linha.append(lb);
    }
    cx.append(t, linha);
  }
  for (const g of grupos) {
    const t = document.createElement("div");
    t.className = "exp-titulo";
    t.textContent = g.titulo;
    const grade = document.createElement("div");
    grade.className = "exp-grade";
    for (const a of g.acoes) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "exp-cartao";
      b.title = a.dica;
      b.innerHTML = `<span class="exp-ic">${a.icone}</span><span class="exp-nome"></span>`;
      (b.querySelector(".exp-nome") as HTMLElement).textContent = a.nome;
      b.onclick = async () => { fundo.remove(); await a.fn(); };
      grade.append(b);
    }
    cx.append(t, grade);
  }
  fundo.append(cx);
  fundo.onclick = (ev) => { if (ev.target === fundo) fundo.remove(); };
  document.body.append(fundo);
  ativarModal(fundo);
}
export { ICONES };
