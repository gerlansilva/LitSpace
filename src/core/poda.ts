import type { Link, Mapa } from "./tipos";

export type Poda = "nenhuma" | "pathfinder" | "arvore";

function uniao(n: number) {
  const pai = Array.from({ length: n }, (_, i) => i);
  const raiz = (x: number): number => (pai[x] === x ? x : (pai[x] = raiz(pai[x])));
  return { raiz, une: (a: number, b: number) => { pai[raiz(a)] = raiz(b); } };
}

/** Árvore geradora de maior força (Kruskal): n − c ligações, uma por conexão essencial. */
export function podarArvore(n: number, links: Link[]): Link[] {
  const u = uniao(n);
  const ord = [...links].sort((a, b) => b.forca - a.forca);
  const fica: Link[] = [];
  for (const l of ord) if (u.raiz(l.a) !== u.raiz(l.b)) { u.une(l.a, l.b); fica.push(l); }
  return fica;
}

/**
 * Pathfinder (r = ∞, q = n − 1): mantém uma ligação só se não existir caminho alternativo cujas ligações sejam
 * todas mais fortes do que ela. Ligações de força igual são avaliadas juntas, então empates permanecem.
 */
export function podarPathfinder(n: number, links: Link[]): Link[] {
  const u = uniao(n);
  const ord = [...links].sort((a, b) => b.forca - a.forca);
  const fica: Link[] = [];
  for (let i = 0; i < ord.length; ) {
    let j = i;
    while (j < ord.length && ord[j].forca === ord[i].forca) j++;
    const grupo = ord.slice(i, j);
    for (const l of grupo) if (u.raiz(l.a) !== u.raiz(l.b)) fica.push(l);
    for (const l of grupo) u.une(l.a, l.b);
    i = j;
  }
  return fica;
}

export function podarMapa(m: Mapa, tipo: Poda | undefined): Mapa {
  if (!tipo || tipo === "nenhuma") return m;
  const links = tipo === "arvore" ? podarArvore(m.itens.length, m.links) : podarPathfinder(m.itens.length, m.links);
  return { ...m, links: links.sort((a, b) => b.forca - a.forca) };
}
