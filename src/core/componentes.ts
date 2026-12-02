import type { Mapa } from "./tipos";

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
