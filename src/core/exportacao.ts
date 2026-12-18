import { silhueta } from "./analises";
import { paraCsv } from "./metricas";
import type { Mapa } from "./tipos";

const xml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);

/** CSV dos itens (rótulo, cluster, pesos, pontuações, posição, grau e força), em UTF-8 com BOM e separador ";" para abrir direto no Excel brasileiro. */
export function itensCsv(m: Mapa): string {
  const grau = new Array(m.itens.length).fill(0), forca = new Array(m.itens.length).fill(0);
  for (const l of m.links) { grau[l.a]++; grau[l.b]++; forca[l.a] += l.forca; forca[l.b] += l.forca; }
  const q = (v: unknown) => { const t = String(v ?? ""); return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const num = (v: number) => String(Math.round(v * 1e4) / 1e4).replace(".", ",");
  const cab = ["item", "cluster", ...m.nomesPesos, ...m.nomesPontuacoes, "ligações", "força total das ligações", "x", "y"];
  const linhas = m.itens.map((it, i) => [it.rotulo, it.cluster ?? "", ...m.nomesPesos.map((n) => num(it.pesos[n] ?? 0)), ...m.nomesPontuacoes.map((n) => num(it.pontuacoes[n] ?? 0)), grau[i], num(forca[i]), num(it.x ?? 0), num(it.y ?? 0)]);
  return "\ufeff" + [cab, ...linhas].map((r) => r.map(q).join(";")).join("\r\n");
}

/** Uma linha por cluster: id, nome, nº de itens, percentual do total e silhueta média. */
export function clustersCsv(m: Mapa, nomes: Map<number, string> = new Map()): string {
  const total = m.itens.length || 1;
  const sil = silhueta(m);
  const ids = [...new Set(m.itens.map((it) => it.cluster).filter((c): c is number => c !== undefined))].sort((a, b) => a - b);
  const linhas = ids.map((c) => {
    const itens = m.itens.filter((it) => it.cluster === c).length;
    const percentual = Math.round((itens / total) * 10000) / 100;
    const media = Math.round((sil.porCluster.get(c)?.media ?? 0) * 100) / 100;
    return [c, nomes.get(c) ?? `Cluster ${c}`, itens, percentual, media];
  });
  return paraCsv(["cluster", "nome", "itens", "percentual (%)", "silhueta"], linhas);
}

/** GraphML (Gephi, Cytoscape, yEd, NetworkX): rótulo, cluster, posição e pesos por item; força por ligação. */
export function paraGraphml(m: Mapa): string {
  const chavesPeso = m.nomesPesos;
  const linhas: string[] = ['<?xml version="1.0" encoding="UTF-8"?>', '<graphml xmlns="http://graphml.graphdrawing.org/xmlns">',
    '<key id="rotulo" for="node" attr.name="label" attr.type="string"/>', '<key id="cluster" for="node" attr.name="cluster" attr.type="int"/>',
    '<key id="x" for="node" attr.name="x" attr.type="double"/>', '<key id="y" for="node" attr.name="y" attr.type="double"/>',
    ...chavesPeso.map((p, k) => `<key id="p${k}" for="node" attr.name="${xml(p)}" attr.type="double"/>`),
    '<key id="forca" for="edge" attr.name="weight" attr.type="double"/>', '<graph id="LitScape" edgedefault="undirected">'];
  m.itens.forEach((it, i) => {
    linhas.push(`<node id="n${i}"><data key="rotulo">${xml(it.rotulo)}</data>${it.cluster !== undefined ? `<data key="cluster">${it.cluster}</data>` : ""}${it.x !== undefined ? `<data key="x">${it.x}</data><data key="y">${it.y}</data>` : ""}${chavesPeso.map((p, k) => `<data key="p${k}">${it.pesos[p] ?? 0}</data>`).join("")}</node>`);
  });
  m.links.forEach((l, k) => linhas.push(`<edge id="e${k}" source="n${l.a}" target="n${l.b}"><data key="forca">${l.forca}</data></edge>`));
  linhas.push("</graph>", "</graphml>");
  return linhas.join("\n");
}

/** Pajek: arquivo de rede (.net) e de partição (.clu) com os clusters. */
export function paraPajek(m: Mapa): { net: string; clu: string } {
  const net = [`*Vertices ${m.itens.length}`, ...m.itens.map((it, i) => `${i + 1} "${it.rotulo.replace(/"/g, "'")}"${it.x !== undefined ? ` ${it.x.toFixed(4)} ${(it.y ?? 0).toFixed(4)} 0.5` : ""}`), "*Edges", ...m.links.map((l) => `${l.a + 1} ${l.b + 1} ${l.forca}`)].join("\n");
  const clu = [`*Vertices ${m.itens.length}`, ...m.itens.map((it) => String(it.cluster ?? 0))].join("\n");
  return { net, clu };
}

/** GEXF 1.3 (Gephi): inclui posição e cluster. */
export function paraGexf(m: Mapa): string {
  return ['<?xml version="1.0" encoding="UTF-8"?>', '<gexf xmlns="http://gexf.net/1.3" xmlns:viz="http://gexf.net/1.3/viz" version="1.3">', '<graph defaultedgetype="undirected">',
    '<attributes class="node"><attribute id="0" title="cluster" type="integer"/></attributes>', "<nodes>",
    ...m.itens.map((it, i) => `<node id="${i}" label="${xml(it.rotulo)}"><attvalues><attvalue for="0" value="${it.cluster ?? 0}"/></attvalues>${it.x !== undefined ? `<viz:position x="${it.x * 100}" y="${-(it.y ?? 0) * 100}" z="0"/>` : ""}</node>`),
    "</nodes>", "<edges>", ...m.links.map((l, k) => `<edge id="${k}" source="${l.a}" target="${l.b}" weight="${l.forca}"/>`), "</edges>", "</graph>", "</gexf>"].join("\n");
}
