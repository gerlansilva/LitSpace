import pkg from "../../package.json";

/** Tela inicial: marca, ações principais e créditos. Aparece antes de abrir qualquer mapa. */
export interface AcoesInicio {
  criar: () => void;
  abrir: () => void;
  exemplo: (qual: "periodicos" | "termos") => void;
}

export const CREDITOS = {
  autor: "Gerlan Silva da Silva",
  vinculo: "Doutorando em Educação · Universidade Federal de São Carlos (UFSCar)",
  repositorio: "https://github.com/gerlansilva/LitSpace",
  manual: "https://gerlansilva.github.io/LitSpace/manual/",
};

export function montarBoasVindas(raiz: HTMLElement, a: AcoesInicio): { abrir: () => void; fechar: () => void } {
  const base = import.meta.env.BASE_URL;
  const el = document.createElement("div");
  el.className = "boasvindas";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-label", "Boas-vindas ao LitSpace");
  el.innerHTML = `
    <div class="bv-cartao">
      <button type="button" class="bv-x" data-a="fechar" aria-label="Fechar">×</button>
      <img class="bv-logo" src="${base}logo.svg" alt="LitSpace">
      <p class="bv-lema">Mapas bibliométricos de termos, autores, periódicos e países</p>
      <p class="bv-txt">Construa e visualize redes bibliométricas: coautoria, acoplamento bibliográfico, cocitação e coocorrência de termos e palavras-chave.</p>
      <p class="bv-txt">Importe do Scopus, Web of Science, RIS, OpenAlex ou Crossref, ou abra mapas do VOSviewer. Comece por <b>Criar um mapa…</b> ou por um exemplo.</p>
      <div class="bv-acoes">
        <button type="button" class="b prim" data-a="criar">Criar um mapa…</button>
        <button type="button" class="b" data-a="abrir">Abrir arquivo…</button>
      </div>
      <div class="bv-exemplos">
        <button type="button" class="bv-ex" data-a="periodicos"><img src="${base}exemplos/mini-periodicos.png?v=2" alt=""><span>Periódicos</span></button>
        <button type="button" class="bv-ex" data-a="termos"><img src="${base}exemplos/mini-termos.png?v=2" alt=""><span>Termos</span></button>
      </div>
      <p class="bv-txt bv-mais">Mais informações no <a href="${CREDITOS.manual}" target="_blank" rel="noopener noreferrer">manual interativo</a>, no <a href="${CREDITOS.repositorio}/blob/main/docs/guia-de-uso.md" target="_blank" rel="noopener noreferrer">guia de uso</a> e no <a href="${CREDITOS.repositorio}" target="_blank" rel="noopener noreferrer">código no GitHub</a>.</p>
      <div class="bv-creditos">
        <div class="bv-autor"><strong>${CREDITOS.autor}</strong> · ${CREDITOS.vinculo}</div>
        <div class="bv-rodape">Versão ${pkg.version}</div>
      </div>
      <div class="bv-fim"><button type="button" class="bv-fechar" data-a="fechar">Fechar</button></div>
    </div>`;
  raiz.append(el);

  const fechar = () => { el.style.display = "none"; document.removeEventListener("keydown", tecla); };
  const abrir = () => { el.style.display = "flex"; document.addEventListener("keydown", tecla); (el.querySelector("[data-a=criar]") as HTMLElement).focus(); };
  function tecla(ev: KeyboardEvent) { if (ev.key === "Escape") fechar(); }

  el.addEventListener("click", (ev) => {
    if (ev.target === el) { fechar(); return; }
    const alvo = (ev.target as HTMLElement).closest("[data-a]") as HTMLElement | null;
    if (!alvo) return;
    const acao = alvo.dataset.a;
    fechar();
    if (acao === "criar") a.criar();
    else if (acao === "abrir") a.abrir();
    else if (acao === "periodicos" || acao === "termos") a.exemplo(acao);
  });
  fechar();
  return { abrir, fechar };
}
