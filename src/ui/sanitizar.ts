const PERMITIDAS = new Set(["TABLE", "TBODY", "TR", "TD", "TH", "B", "I", "STRONG", "EM", "BR", "P", "DIV", "SPAN", "UL", "OL", "LI", "A"]);

/** Sanitiza HTML vindo de arquivos (descrições de itens): só tags simples e links http(s). */
export function sanitizarHtml(html: string): string {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  const limpar = (no: Node) => {
    for (const filho of Array.from(no.childNodes)) {
      if (filho.nodeType === Node.ELEMENT_NODE) {
        const el = filho as Element;
        if (!PERMITIDAS.has(el.tagName)) {
          el.replaceWith(doc.createTextNode(el.textContent ?? ""));
          continue;
        }
        for (const attr of Array.from(el.attributes)) {
          const ok = el.tagName === "A" && attr.name === "href" && /^https?:\/\//i.test(attr.value);
          if (!ok) el.removeAttribute(attr.name);
        }
        if (el.tagName === "A") {
          el.setAttribute("target", "_blank");
          el.setAttribute("rel", "noopener noreferrer");
        }
        limpar(el);
      } else if (filho.nodeType !== Node.TEXT_NODE) filho.remove();
    }
  };
  limpar(doc.body);
  return doc.body.innerHTML;
}
