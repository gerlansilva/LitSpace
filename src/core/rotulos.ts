import type { Mapa } from "./tipos";
import { candidatos, lema, tokenizar } from "./termos";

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

const GENERICAS = new Set("analysis study studies paper article research approach results result model models case cases use using based work works role effect effects teaching learning education".split(" ").filter((w) => !["teaching", "learning", "education"].includes(w)).concat("estudo artigo pesquisa análise resultado resultados trabalho estudio análisis investigación".split(" ")));
const norm = (t: string) => " " + t.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, " ").trim() + " ";

/**
 * Rótulos pelos documentos: junta os documentos que contêm os itens do cluster e escolhe os termos
 * (títulos, palavras-chave e resumos) que mais os distinguem dos demais documentos, por LLR.
 * Devolve null quando o mapa não tem documentos ligados aos itens.
 */
function rotularPorDocumentos(m: Mapa): Map<number, string> | null {
  const regs = m.registros;
  if (!regs || regs.length < 5) return null;
  const textos = regs.map((r) => norm([r.titulo, r.resumo, ...r.palavrasAutor, ...r.palavrasIndice, ...r.autores, r.fonte].join(" ; ")));
  const docsDoItem = new Map<string, number[]>();
  let ligados = 0;
  for (const i of m.itens) {
    const alvo = norm(i.rotulo);
    if (alvo.trim().length < 3) continue;
    const ds: number[] = [];
    textos.forEach((t, d) => { if (t.includes(alvo)) ds.push(d); });
    if (ds.length) { docsDoItem.set(i.id, ds); ligados++; }
  }
  if (ligados < Math.max(3, m.itens.length * 0.3)) return null;

  const termosDoc = regs.map((r) => [...new Set(candidatos([r.titulo, ...r.palavrasAutor, ...r.palavrasIndice, r.resumo].join(". "), { idioma: "en", maxPalavras: 2 }).map((t) => lema(t, "en")).filter((t) => t.length >= 4 && !/^\d/.test(t) && !GENERICAS.has(t)))]);
  const df = new Map<string, number>();
  for (const ts of termosDoc) for (const t of ts) df.set(t, (df.get(t) ?? 0) + 1);

  const clusters = new Map<number, Set<number>>();
  for (const i of m.itens) {
    if (i.cluster === undefined) continue;
    const s = clusters.get(i.cluster) ?? new Set<number>();
    for (const d of docsDoItem.get(i.id) ?? []) s.add(d);
    clusters.set(i.cluster, s);
  }
  const N = regs.length;
  const saida = new Map<number, string>();
  for (const [c, docs] of clusters) {
    const n1 = docs.size;
    if (n1 < 2) continue;
    const k1 = new Map<string, number>();
    for (const d of docs) for (const t of termosDoc[d]) k1.set(t, (k1.get(t) ?? 0) + 1);
    const pontuados: [string, number][] = [];
    for (const [t, k] of k1) {
      if (k < 2) continue;
      const g = llr(k, n1, (df.get(t) ?? 0) - k, Math.max(N - n1, 1));
      if (g > 0) pontuados.push([t, g]);
    }
    pontuados.sort((a, b) => b[1] - a[1] || b[0].split(" ").length - a[0].split(" ").length || a[0].localeCompare(b[0]));
    const escolhidos: string[] = [];
    for (const [t] of pontuados) {
      const ps = t.split(" ");
      if (escolhidos.some((e) => ps.some((p) => e.split(" ").includes(p)))) continue;
      escolhidos.push(t);
      if (escolhidos.length === 2) break;
    }
    if (escolhidos.length) saida.set(c, escolhidos.join(" · "));
  }
  return saida.size ? saida : null;
}

/** Mapas de autores, periódicos etc.: as palavras dos rótulos quase nunca se repetem entre itens. */
function ehMapaDeNomes(m: Mapa): boolean {
  const freq = new Map<string, number>();
  for (const i of m.itens) for (const p of palavras(i.rotulo)) freq.set(p, (freq.get(p) ?? 0) + 1);
  const repetidas = [...freq.values()].filter((v) => v >= 2).length;
  return freq.size === 0 || repetidas / freq.size < 0.15;
}

export function rotularClusters(m: Mapa): Map<number, string> {
  const saida = rotularPorItens(m);
  if (ehMapaDeNomes(m)) return saida;
  const porDocs = rotularPorDocumentos(m);
  if (porDocs) for (const [c, t] of porDocs) saida.set(c, t);
  return saida;
}

function rotularPorItens(m: Mapa): Map<number, string> {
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
