import type { Item, Link, Mapa } from "./tipos";

/** Une itens sinônimos (tesauro): o primeiro índice é o principal. Recalcula pesos e links a partir dos documentos quando existem. */
export function mesclarItens(m: Mapa, indices: number[], rotulo?: string): Mapa {
  const idx = [...new Set(indices)].filter((i) => m.itens[i]);
  if (idx.length < 2) return m;
  const [p, ...resto] = idx;
  const grupo = new Set(idx);
  const regs = m.registros;
  const itensG = idx.map((i) => m.itens[i]);
  const comDocs = itensG.every((it) => it.docs);
  const docsU = comDocs ? [...new Set(itensG.flatMap((it) => it.docs!))].sort((a, b) => a - b) : undefined;
  const base = m.itens[p];
  const pesos: Record<string, number> = {};
  for (const n of m.nomesPesos) {
    pesos[n] = n === "Documentos" && docsU ? docsU.length : itensG.reduce((a, it) => a + (it.pesos[n] ?? 0), 0);
  }
  const wDoc = (it: Item) => it.pesos["Documentos"] ?? Object.values(it.pesos)[0] ?? 1;
  const pont: Record<string, number> = {};
  for (const n of m.nomesPontuacoes) {
    if (docsU && regs && n === "Ano médio de publicação") {
      const v = docsU.map((d) => regs[d].ano).filter((x): x is number => x !== undefined);
      if (v.length) pont[n] = Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 100) / 100;
    } else if (docsU && regs && n === "Citações médias") {
      const v = docsU.map((d) => regs[d].citacoes).filter((x): x is number => x !== undefined);
      if (v.length) pont[n] = Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 100) / 100;
    } else {
      let s = 0, w = 0;
      for (const it of itensG) if (it.pontuacoes[n] !== undefined) { s += it.pontuacoes[n] * wDoc(it); w += wDoc(it); }
      if (w) pont[n] = s / w;
    }
  }
  const nova: Item = { ...base, rotulo: rotulo?.trim() || base.rotulo, pesos, pontuacoes: pont, docs: docsU };
  // reindexa: remove os demais membros do grupo
  const mapaIdx = new Map<number, number>();
  const itens: Item[] = [];
  m.itens.forEach((it, i) => {
    if (i === p) { mapaIdx.set(i, itens.length); itens.push({ ...nova, id: String(itens.length + 1) }); }
    else if (!grupo.has(i)) { mapaIdx.set(i, itens.length); itens.push({ ...it, id: String(itens.length + 1) }); }
  });
  for (const r of resto) mapaIdx.set(r, mapaIdx.get(p)!);
  const novoP = mapaIdx.get(p)!;
  // links: entre não-membros ficam; com o membro mesclado são recalculados
  const acc = new Map<number, number>();
  const ficam: Link[] = [];
  for (const l of m.links) {
    const aG = grupo.has(l.a), bG = grupo.has(l.b);
    if (aG && bG) continue;
    if (!aG && !bG) { ficam.push({ a: mapaIdx.get(l.a)!, b: mapaIdx.get(l.b)!, forca: l.forca }); continue; }
    const outro = mapaIdx.get(aG ? l.b : l.a)!;
    acc.set(outro, (acc.get(outro) ?? 0) + l.forca);
  }
  const links = [...ficam];
  for (const [outro, soma] of acc) {
    const dOutro = m.itens.find((_, i) => mapaIdx.get(i) === outro && !grupo.has(i))?.docs;
    let forca = soma;
    if (docsU && dOutro) { const s = new Set(dOutro); forca = docsU.filter((d) => s.has(d)).length; }
    if (forca > 0) links.push({ a: Math.min(novoP, outro), b: Math.max(novoP, outro), forca });
  }
  links.sort((x, y) => y.forca - x.forca);
  return { ...m, itens, links };
}
