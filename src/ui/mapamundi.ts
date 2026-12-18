import { feature } from "topojson-client";
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from "geojson";
import { corCluster, css } from "./paletas";
import { agrupar } from "../core/cluster";
import { PAIS_PT } from "./paisesPt";
const pt = (n: string) => PAIS_PT[n] ?? n;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const n1 = (v: number) => (Math.round(v * 10) / 10).toString();

/** Nome em inglês (como a Scopus escreve) → nome usado no mapa-base. */
const NOME_NO_MAPA: Record<string, string> = {
  "United States": "United States of America", "Dominican Republic": "Dominican Rep.", "Bosnia and Herzegovina": "Bosnia and Herz.",
  "North Macedonia": "Macedonia", "Democratic Republic Congo": "Dem. Rep. Congo", "Democratic Republic of the Congo": "Dem. Rep. Congo",
  "Republic of the Congo": "Congo", Eswatini: "eSwatini", Swaziland: "eSwatini", "Equatorial Guinea": "Eq. Guinea",
  "Central African Republic": "Central African Rep.", "South Sudan": "S. Sudan", "Solomon Islands": "Solomon Is.",
  "Cote d'Ivoire": "Côte d'Ivoire", "Palestine, State of": "Palestine", "Palestinian Territory": "Palestine", "Falkland Islands": "Falkland Is.",
};
/** Países pequenos demais para o mapa-base de 110 m: [longitude, latitude]. */
const PEQUENOS: Record<string, [number, number]> = {
  Singapore: [103.82, 1.35], Malta: [14.4, 35.9], Bahrain: [50.55, 26.05], Mauritius: [57.55, -20.25], "Cape Verde": [-23.6, 15.1], "Cabo Verde": [-23.6, 15.1],
  Liechtenstein: [9.55, 47.15], Monaco: [7.42, 43.74], Andorra: [1.58, 42.54], "San Marino": [12.46, 43.94], Maldives: [73.2, 3.2], Barbados: [-59.55, 13.19],
  Seychelles: [55.45, -4.68], Comoros: [43.33, -11.65], "Saint Lucia": [-60.98, 13.91], Grenada: [-61.68, 12.12], Tonga: [-175.2, -21.18], Samoa: [-172.1, -13.76],
  Kiribati: [173.0, 1.4], Bermuda: [-64.75, 32.3], "Hong Kong": [114.17, 22.32], Macao: [113.54, 22.2], Martinique: [-61.0, 14.64], Guadeloupe: [-61.55, 16.25],
  Réunion: [55.53, -21.12], "French Polynesia": [-149.4, -17.7], "Sao Tome and Principe": [6.6, 0.2], "Antigua and Barbuda": [-61.8, 17.06],
  "Saint Kitts and Nevis": [-62.75, 17.34], Dominica: [-61.37, 15.41], "Saint Vincent and the Grenadines": [-61.2, 13.25], Vatican: [12.45, 41.9],
};

/** Projeção Natural Earth (graus → plano). */
function projetar(lon: number, lat: number): [number, number] {
  const l = (lat * Math.PI) / 180, p2 = l * l, p4 = p2 * p2;
  const x = ((lon * Math.PI) / 180) * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4)));
  const y = l * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)));
  return [x, -y];
}

type G = Feature<Polygon | MultiPolygon, { name: string }>;
interface Base { paises: G[]; centro: Map<string, [number, number]> }
let base: Promise<Base> | null = null;

function centroideAnel(anel: number[][]): { a: number; x: number; y: number } {
  let a = 0, x = 0, y = 0;
  for (let i = 0; i < anel.length - 1; i++) {
    const [x0, y0] = anel[i], [x1, y1] = anel[i + 1], c = x0 * y1 - x1 * y0;
    a += c; x += (x0 + x1) * c; y += (y0 + y1) * c;
  }
  a /= 2;
  return { a, x: a ? x / (6 * a) : anel[0][0], y: a ? y / (6 * a) : anel[0][1] };
}

/** Carrega (uma vez) o mapa-base e calcula o ponto de cada país no seu maior território. */
function carregarBase(): Promise<Base> {
  base ??= import("world-atlas/countries-110m.json").then((mod) => {
    const topo = (mod as { default: unknown }).default as Parameters<typeof feature>[0];
    const obj = (topo as unknown as { objects: { countries: Parameters<typeof feature>[1] } }).objects.countries;
    const fc = feature(topo, obj) as unknown as FeatureCollection<Polygon | MultiPolygon, { name: string }>;
    const paises = fc.features.filter((f) => f.properties.name !== "Antarctica") as G[];
    const centro = new Map<string, [number, number]>();
    for (const f of paises) {
      const partes = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
      let melhor = { a: 0, x: 0, y: 0 };
      for (const p of partes) { const c = centroideAnel(p[0]); if (Math.abs(c.a) > Math.abs(melhor.a)) melhor = c; }
      centro.set(f.properties.name, [melhor.x, melhor.y]);
    }
    return { paises, centro };
  });
  return base;
}

export interface OpcoesMapa { titulo?: string; maxRotulos?: number }

/**
 * Mapa-múndi da colaboração entre países: círculos proporcionais à produção e arcos ligando quem publicou junto
 * (espessura proporcional aos documentos em coautoria). Devolve o SVG e os países que não puderam ser localizados.
 */
export async function svgMapaMundi(nomes: string[], docs: number[], m: number[][], op: OpcoesMapa = {}): Promise<{ svg: string; semMapa: string[] }> {
  const { paises, centro } = await carregarBase();
  const ponto: ([number, number] | null)[] = nomes.map((n) => {
    const c = centro.get(NOME_NO_MAPA[n] ?? n) ?? PEQUENOS[n];
    return c ? projetar(c[0], c[1]) : null;
  });
  const semMapa = nomes.filter((_, i) => !ponto[i]);

  // enquadramento: o mundo sem a Antártida (−56° a 84°)
  const sup = projetar(0, 84)[1], inf = projetar(0, -56)[1], esq = projetar(-180, 0)[0], dir = projetar(180, 0)[0];
  const larg = dir - esq, alt = inf - sup;
  const W = 1000, s = W / larg, H = Math.round(alt * s) + (op.titulo ? 44 : 8), oy = op.titulo ? 40 : 4;
  const X = (p: [number, number]) => (p[0] - esq) * s, Y = (p: [number, number]) => (p[1] - sup) * s + oy;

  const ativos = new Set(nomes.map((n) => NOME_NO_MAPA[n] ?? n));
  const caminhoPais = (ativo: boolean, only?: Set<string>) => paises.filter((f) => ativos.has(f.properties.name) === ativo && (!only || only.has(f.properties.name))).map((f) => {
    const partes = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
    const d = partes.map((poli) => poli.map((anel) => anel.map(([lo, la], i) => { const q = projetar(lo, la); return `${i && Math.abs(lo - anel[i - 1][0]) < 180 ? "L" : "M"}${n1(X(q))} ${n1(Y(q))}`; }).join("")).join("")).join("");
    return `<path d="${d}"/>`;
  }).join("");

  const links: { a: number; b: number; forca: number }[] = [];
  for (let i = 0; i < nomes.length; i++) for (let j = i + 1; j < nomes.length; j++) if (m[i][j] > 0) links.push({ a: i, b: j, forca: m[i][j] });
  const grupo = agrupar(nomes.length, links).map((c) => c ?? 1);
  const corG = (i: number, a = 1) => css(corCluster(grupo[i]), a);
  const territorios = [...new Set(grupo)].sort((a, b) => a - b).map((c) => {
    const nomesC = new Set(nomes.filter((_, i) => grupo[i] === c).map((n) => NOME_NO_MAPA[n] ?? n));
    return `<g fill="${css(corCluster(c), 0.28)}" stroke="#fff" stroke-width="0.7" stroke-linejoin="round">${caminhoPais(true, nomesC)}</g>`;
  }).join("");
  const maxDoc = Math.max(...docs, 1);
  const raio = (i: number) => 3 + 13 * Math.sqrt(docs[i] / maxDoc);
  let maxPar = 1;
  for (let i = 0; i < nomes.length; i++) for (let j = i + 1; j < nomes.length; j++) maxPar = Math.max(maxPar, m[i][j]);
  const arcos: { i: number; j: number; v: number }[] = [];
  for (let i = 0; i < nomes.length; i++) for (let j = i + 1; j < nomes.length; j++) if (m[i][j] > 0 && ponto[i] && ponto[j]) arcos.push({ i, j, v: m[i][j] });
  arcos.sort((a, b) => a.v - b.v); // os mais fortes por cima
  const azul = css(corCluster(1), 1), ouro = "#98a2b3";
  const linhas = arcos.map(({ i, j, v }) => {
    const [x0, y0] = [X(ponto[i]!), Y(ponto[i]!)], [x1, y1] = [X(ponto[j]!), Y(ponto[j]!)];
    const dx = x1 - x0, dy = y1 - y0;
    const cv = Math.min(0.22, 0.1 + v * 0.02);
    const cx = (x0 + x1) / 2 - dy * cv, cy = (y0 + y1) / 2 + dx * cv;
    const t = Math.sqrt(v / maxPar);
    return `<path d="M${n1(x0)} ${n1(y0)}Q${n1(cx)} ${n1(cy)} ${n1(x1)} ${n1(y1)}" fill="none" stroke="${grupo[i] === grupo[j] ? corG(i) : ouro}" stroke-opacity="${n1(0.3 + 0.45 * t)}" stroke-width="${n1(0.6 + 5 * t)}" stroke-linecap="round"><title>${esc(pt(nomes[i]))} – ${esc(pt(nomes[j]))}: ${v} documento${v > 1 ? "s" : ""} em coautoria</title></path>`;
  }).join("");

  const ordem = nomes.map((_, i) => i).filter((i) => ponto[i]).sort((a, b) => docs[b] - docs[a]);
  const bolas = [...ordem].reverse().map((i) => `<circle cx="${n1(X(ponto[i]!))}" cy="${n1(Y(ponto[i]!))}" r="${n1(raio(i))}" fill="#fff" stroke="${corG(i)}" stroke-width="2.2"><title>${esc(pt(nomes[i]))}: ${docs[i]} documento${docs[i] > 1 ? "s" : ""}</title></circle>`).join("");

  // rótulos dos mais produtivos, sem sobreposição
  const caixas: [number, number, number, number][] = [];
  const rotulos: string[] = [];
  for (const i of ordem.slice(0, op.maxRotulos ?? 18)) {
    const txt = `${pt(nomes[i])} ${docs[i]}`, w = txt.length * 5.9 + 4, h = 13;
    const cx = X(ponto[i]!), cy = Y(ponto[i]!), r = raio(i);
    const opcoes: [number, number, string][] = [[cx, cy - r - 5, "middle"], [cx + r + 3, cy + 4, "start"], [cx - r - 3, cy + 4, "end"], [cx, cy + r + 13, "middle"]];
    for (const [x, y, an] of opcoes) {
      const x0 = an === "start" ? x : an === "end" ? x - w : x - w / 2, y0 = y - h + 3;
      if (x0 < 0 || x0 + w > W || y0 < 0 || y0 + h > H) continue;
      if (caixas.some(([a, b, c, d]) => x0 < a + c && x0 + w > a && y0 < b + d && y0 + h > b)) continue;
      if (ordem.some((k) => { if (k === i) return false; const kx = X(ponto[k]!), ky = Y(ponto[k]!), kr = raio(k); return x0 < kx + kr && x0 + w > kx - kr && y0 < ky + kr && y0 + h > ky - kr; })) continue;
      caixas.push([x0, y0, w, h]);
      rotulos.push(`<text x="${n1(x)}" y="${n1(y)}" text-anchor="${an}" font-size="11" font-weight="500" fill="#344054" stroke="#fff" stroke-width="3" paint-order="stroke" stroke-linejoin="round">${esc(pt(nomes[i]))} <tspan fill="#667085">${docs[i]}</tspan></text>`);
      break;
    }
  }
  const leg = `<g font-size="11" fill="#667085"><circle cx="18" cy="${H - 34}" r="5" fill="#fff" stroke="${azul}" stroke-width="2"/><text x="30" y="${H - 30}">tamanho = documentos; cor = comunidade</text><path d="M12 ${H - 14}Q24 ${H - 22} 36 ${H - 14}" fill="none" stroke="${ouro}" stroke-opacity="0.5" stroke-width="2.5" stroke-linecap="round"/><text x="44" y="${H - 11}">coautorias (cinza = entre comunidades)</text></g>`;
  const tit = op.titulo ? `<text x="${W / 2}" y="24" text-anchor="middle" font-size="13" font-weight="600" fill="#101828">${esc(op.titulo)}</text>` : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Inter, system-ui, sans-serif"><rect width="${W}" height="${H}" fill="#fff"/>${tit}<g fill="#f2f4f7" stroke="#fff" stroke-width="0.7" stroke-linejoin="round">${caminhoPais(false)}</g>${territorios}${linhas}${bolas}${rotulos.join("")}${leg}</svg>`;
  return { svg, semMapa };
}
