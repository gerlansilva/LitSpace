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

export type Similaridade = "contagem" | "cosseno" | "jaccard" | "dice";

/**
 * Troca a contagem de coocorrências por uma medida de similaridade (como no CiteSpace): cosseno = c/√(a·b),
 * Jaccard = c/(a+b−c), Dice = 2c/(a+b), com a e b as ocorrências de cada item. A ordem das ligações fica mais
 * justa para itens raros; a força passa a variar de 0 a 1.
 */
export function reponderarLinks(m: Mapa, tipo: Similaridade | undefined): Mapa {
  if (!tipo || tipo === "contagem" || !m.nomesPesos.length) return m;
  const nome = m.nomesPesos[0];
  const occ = (i: number, c: number) => Math.max(m.itens[i].pesos[nome] ?? 0, c);
  const links = m.links.map((l) => {
    const a = occ(l.a, l.forca), b = occ(l.b, l.forca);
    const f = tipo === "cosseno" ? l.forca / Math.sqrt(a * b) : tipo === "jaccard" ? l.forca / (a + b - l.forca) : (2 * l.forca) / (a + b);
    return { ...l, forca: f };
  });
  return { ...m, links };
}
