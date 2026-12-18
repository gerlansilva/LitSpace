import type { Mapa } from "./tipos";

const xml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);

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
