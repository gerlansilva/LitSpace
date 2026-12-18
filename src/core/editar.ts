import type { Item, Link, Mapa } from "./tipos";

/** Próximo identificador de cluster livre (0 quando o mapa ainda não tem clusters). */
export function proximoCluster(m: Mapa): number {
  const cs = m.itens.map((it) => it.cluster).filter((c): c is number => c !== undefined);
  return cs.length ? Math.max(...cs) + 1 : 0;
}

/**
 * Atualiza os pesos derivados das ligações ("Links" e "Força total dos links") quando existem no mapa.
 * É o que mantém tamanho dos nós, detalhes e ordenação coerentes depois de mesclar ou excluir itens.
 */
export function atualizarPesosDeLigacao(m: Mapa): Mapa {
  const afetaLinks = m.nomesPesos.includes("Links");
  const afetaForca = m.nomesPesos.includes("Força total dos links");
  if (!afetaLinks && !afetaForca) return m;
  const nl = new Array<number>(m.itens.length).fill(0);
  const fl = new Array<number>(m.itens.length).fill(0);
  for (const l of m.links) { nl[l.a]++; nl[l.b]++; fl[l.a] += l.forca; fl[l.b] += l.forca; }
  return {
    ...m,
    itens: m.itens.map((it, i) => {
      const pesos = { ...it.pesos };
      if (afetaLinks) pesos["Links"] = nl[i];
      if (afetaForca) pesos["Força total dos links"] = Math.round(fl[i] * 1e6) / 1e6;
      return { ...it, pesos };
    }),
  };
}

/** Renomeia o rótulo de um item sem tocar no corpus nem nas ligações. Devolve o próprio mapa se nada mudou. */
export function renomearNoMapa(m: Mapa, i: number, rotulo: string): Mapa {
  const r = rotulo.trim();
  if (!r || !m.itens[i] || r === m.itens[i].rotulo) return m;
  return { ...m, itens: m.itens.map((it, k) => (k === i ? { ...it, rotulo: r } : it)) };
}

/** Move um ou mais itens para outro cluster (undefined = sem cluster). Não altera o mapa original. */
export function definirCluster(m: Mapa, indices: number[], cluster: number | undefined): Mapa {
  const alvo = new Set(indices.filter((i) => i >= 0 && i < m.itens.length));
  if (!alvo.size) return m;
  return { ...m, itens: m.itens.map((it, i) => (alvo.has(i) ? { ...it, cluster } : it)) };
}

/**
 * Remove itens da rede e as ligações que dependem deles. Os demais itens e ligações são reindexados e os ids, refeitos.
 * Não remove o último item e não altera o mapa original (os documentos do corpus continuam intactos).
 */
export function removerItens(m: Mapa, indices: number[]): Mapa {
  const fora = new Set(indices.filter((i) => i >= 0 && i < m.itens.length));
  if (!fora.size || fora.size >= m.itens.length) return m;
  const mapaIdx = new Map<number, number>();
  const itens: Item[] = [];
  m.itens.forEach((it, i) => {
    if (fora.has(i)) return;
    mapaIdx.set(i, itens.length);
    itens.push({ ...it, id: String(itens.length + 1) });
  });
  const links: Link[] = [];
  for (const l of m.links) {
    if (fora.has(l.a) || fora.has(l.b)) continue;
    links.push({ a: mapaIdx.get(l.a)!, b: mapaIdx.get(l.b)!, forca: l.forca });
  }
  return atualizarPesosDeLigacao({ ...m, itens, links });
}
