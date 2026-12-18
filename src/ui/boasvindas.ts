import pkg from "../../package.json";

/** Tela inicial: marca, ações principais e créditos. Aparece antes de abrir qualquer mapa. */
export interface AcoesInicio {
  criar: () => void;
  abrir: () => void;
  exemplo: () => void;
}

export const CREDITOS = {
  autor: "Gerlan Silva da Silva",
  vinculo: "Doutorando em Educação · Universidade Federal de São Carlos (UFSCar)",
  repositorio: "https://github.com/gerlansilva/LitSpace",
  inspiracao: "Inspirado no VOSviewer (van Eck e Waltman). Sem relação com o VOSviewer nem com seus autores.",
};

export function montarBoasVindas(raiz: HTMLElement, a: AcoesInicio): { abrir: () => void; fechar: () => void } {
  const base = import.meta.env.BASE_URL;
  const el = document.createElement("div");
  el.className = "boasvindas";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-label", "Boas-vindas ao LitScape");
  el.innerHTML = `
    <div class="bv-cartao">
      <img class="bv-logo" src="${base}logo.svg" alt="LitScape">
      <p class="bv-lema">Mapas bibliométricos para ver como um campo de pesquisa se organiza: termos, autores, periódicos e referências.</p>
      <div class="bv-acoes">
        <button type="button" class="b prim" data-a="criar">Criar um mapa…</button>
        <button type="button" class="b" data-a="abrir">Abrir arquivo…</button>
        <button type="button" class="b" data-a="exemplo">Ver um exemplo</button>
      </div>
      <p class="bv-priv">Seus dados ficam no seu computador: nada é enviado a servidor algum.</p>
      <div class="bv-creditos">
        <div class="bv-autor"><strong>${CREDITOS.autor}</strong><br>${CREDITOS.vinculo}</div>
        <div class="bv-insp">${CREDITOS.inspiracao}</div>
        <div class="bv-rodape">Versão ${pkg.version} · <a href="${CREDITOS.repositorio}" target="_blank" rel="noopener noreferrer">Código no GitHub</a></div>
      </div>
      <button type="button" class="bv-fechar" data-a="fechar">Entrar sem abrir nada</button>
    </div>`;
  raiz.append(el);

  const fechar = () => { el.style.display = "none"; document.removeEventListener("keydown", tecla); };
  const abrir = () => { el.style.display = "flex"; document.addEventListener("keydown", tecla); (el.querySelector("[data-a=criar]") as HTMLElement).focus(); };
  function tecla(ev: KeyboardEvent) { if (ev.key === "Escape") fechar(); }

  el.addEventListener("click", (ev) => {
    const alvo = (ev.target as HTMLElement).closest("[data-a]") as HTMLElement | null;
    if (!alvo) return;
    const acao = alvo.dataset.a;
    fechar();
    if (acao === "criar") a.criar();
    else if (acao === "abrir") a.abrir();
    else if (acao === "exemplo") a.exemplo();
  });
  fechar();
  return { abrir, fechar };
}
