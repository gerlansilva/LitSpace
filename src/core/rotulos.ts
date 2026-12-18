import type { Mapa } from "./tipos";
import { lema, tokenizar } from "./termos";

/**
 * Nomes automáticos para os clusters, no espírito dos rótulos por razão de verossimilhança (LLR) do CiteSpace:
 * escolhe as palavras que distinguem cada cluster do restante do mapa e nomeia o cluster pelo item mais
 * importante que contém a palavra mais distintiva.
 */

/** Estatística G² de Dunning para uma palavra: k1 de n1 no cluster, k2 de n2 fora dele. */
export function llr(k1: number, n1: number, k2: number, n2: number): number {
  const ll = (k: number, n: number, p: number) => (k === 0 ? 0 : k * Math.log(p)) + (n - k === 0 ? 0 : (n - k) * Math.log(1 - p));
  const p1 = k1 / n1, p2 = k2 / n2, p = (k1 + k2) / (n1 + n2);
  if (p <= 0 || p >= 1) return 0;
  const g = 2 * (ll(k1, n1, p1 || 1e-12) + ll(k2, n2, p2 || 1e-12) - ll(k1, n1, p) - ll(k2, n2, p));
  return p1 > p2 ? Math.max(0, g) : 0;
}

const palavras = (rotulo: string) => [...new Set(tokenizar(rotulo).filter((t) => t.length >= 3 && !/^\d+$/.test(t)).map((t) => lema(t, "en")))];

export function rotularClusters(m: Mapa): Map<number, string> {
  const saida = new Map<number, string>();
  const pesoNome = m.nomesPesos[0];
  const peso = (i: Mapa["itens"][number]) => (pesoNome ? i.pesos[pesoNome] ?? 0 : 0) || 1;
  const grupos = new Map<number, Mapa["itens"]>();
  for (const i of m.itens) if (i.cluster !== undefined) grupos.set(i.cluster, [...(grupos.get(i.cluster) ?? []), i]);

  const docFreq = new Map<string, number>();
  const porItem = new Map<string, string[]>();
  for (const i of m.itens) {
    const ps = palavras(i.rotulo);
    porItem.set(i.id, ps);
    for (const p of ps) docFreq.set(p, (docFreq.get(p) ?? 0) + 1);
  }
  const repetidas = [...docFreq.values()].filter((v) => v >= 2).length;
  const modoNomes = docFreq.size === 0 || repetidas / docFreq.size < 0.15; // autores, periódicos: palavras quase nunca se repetem

  const topo = (itens: Mapa["itens"], n: number) => [...itens].sort((a, b) => peso(b) - peso(a)).slice(0, n);

  for (const [c, itens] of grupos) {
    if (modoNomes || grupos.size < 2) {
      const t = topo(itens, 2).map((i) => i.rotulo);
      saida.set(c, itens.length > 2 ? `${t.join(" · ")} (+${itens.length - 2})` : t.join(" · "));
      continue;
    }
    const n1 = itens.length, n2 = m.itens.length - n1;
    const k1 = new Map<string, number>();
    for (const i of itens) for (const p of porItem.get(i.id)!) k1.set(p, (k1.get(p) ?? 0) + 1);
    let melhor = "", mg = 0;
    for (const [p, k] of k1) {
      const g = llr(k, n1, (docFreq.get(p) ?? 0) - k, Math.max(n2, 1));
      if (g > mg) { mg = g; melhor = p; }
    }
    const cand = melhor ? topo(itens.filter((i) => porItem.get(i.id)!.includes(melhor)), 1)[0] : undefined;
    saida.set(c, (cand ?? topo(itens, 1)[0]).rotulo);
  }
  return saida;
}
