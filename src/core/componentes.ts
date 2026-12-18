import type { Mapa } from "./tipos";
import { podarMapa, reponderarLinks, type Poda, type Similaridade } from "./poda";

/** Mantém só o maior conjunto conectado de itens (padrão do VOSviewer) e reindexa os links. */
export function soMaiorConjunto(m: Mapa): Mapa {
  const n = m.itens.length;
  if (n < 2) return m;
  const pai = Array.from({ length: n }, (_, i) => i);
  const raiz = (x: number): number => (pai[x] === x ? x : (pai[x] = raiz(pai[x])));
  for (const l of m.links) pai[raiz(l.a)] = raiz(l.b);
  const tam = new Map<number, number>();
  for (let i = 0; i < n; i++) tam.set(raiz(i), (tam.get(raiz(i)) ?? 0) + 1);
  let melhor = raiz(0);
  for (const [r, t] of tam) if (t > tam.get(melhor)!) melhor = r;
  if (tam.get(melhor) === n) return m;
  const novo = new Map<number, number>();
  const itens = m.itens.filter((_, i) => raiz(i) === melhor).map((it, k) => ({ ...it, id: String(k + 1) }));
  m.itens.forEach((_, i) => { if (raiz(i) === melhor) novo.set(i, novo.size); });
  const links = m.links.filter((l) => novo.has(l.a) && novo.has(l.b)).map((l) => ({ ...l, a: novo.get(l.a)!, b: novo.get(l.b)! }));
  return { ...m, itens, links };
}

/** Remove itens sem nenhuma ligação (não dizem nada sobre a estrutura do mapa) e reindexa os links. */
export function semIsolados(m: Mapa): Mapa {
  const tem = new Set<number>();
  for (const l of m.links) { tem.add(l.a); tem.add(l.b); }
  if (tem.size === m.itens.length) return m;
  const novo = new Map<number, number>();
  const itens = m.itens.filter((_, i) => tem.has(i)).map((it, k) => { return { ...it, id: String(k + 1) }; });
  m.itens.forEach((_, i) => { if (tem.has(i)) novo.set(i, novo.size); });
  const links = m.links.map((l) => ({ ...l, a: novo.get(l.a)!, b: novo.get(l.b)! }));
  return { ...m, itens, links };
}

/** Passo final dos mapas: só o maior conjunto conectado, ou todos os conjuntos com pelo menos duas ligações entre itens. */
export function finalizarConjuntos(m: Mapa, soMaior?: boolean, poda?: Poda, sim?: Similaridade): Mapa {
  const p = podarMapa(reponderarLinks(m, sim), poda);
  return soMaior ? soMaiorConjunto(p) : semIsolados(p);
}
