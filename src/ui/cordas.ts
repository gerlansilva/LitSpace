import { corCluster, css } from "./paletas";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const P = (r: number, a: number): [number, number] => [r * Math.cos(a), r * Math.sin(a)];
const n2 = (v: number) => (Math.round(v * 100) / 100).toString();

/**
 * Diagrama de cordas da colaboração: cada arco é um país (ou instituição), com comprimento proporcional à sua
 * produção, e cada fita liga dois deles na proporção dos documentos feitos em colaboração.
 */
export function svgCordas(nomes: string[], docs: number[], m: number[][], opcoes: { titulo?: string; paleta?: Parameters<typeof corCluster>[1]; maxRotulo?: number } = {}): string {
  const N = nomes.length;
  const lado = 820, R = 290, larg = 22;
  const soma = m.map((l) => l.reduce((a, b) => a + b, 0));
  const tam = nomes.map((_, i) => Math.max(docs[i], soma[i], 1));
  const total = tam.reduce((a, b) => a + b, 0);
  const folga = Math.min(0.06, (Math.PI * 0.5) / Math.max(N, 1));
  const util = Math.PI * 2 - folga * N;
  const k = util / total;
  const ini: number[] = [], fim: number[] = [];
  let a = -Math.PI / 2 + folga / 2;
  for (let i = 0; i < N; i++) { ini.push(a); a += tam[i] * k; fim.push(a); a += folga; }
  const cor = (i: number) => css(corCluster(i + 1), 1);
  // posição de cada ponta de fita dentro do arco
  const cursor = ini.slice();
  const fitas: string[] = [];
  const pares: [number, number][] = [];
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (m[i][j] > 0) pares.push([i, j]);
  // ordena as pontas pelo vizinho para as fitas não se cruzarem à toa
  const segmentos = new Map<string, [number, number, number, number]>();
  for (let i = 0; i < N; i++) {
    const vizinhos = [...Array(N).keys()].filter((j) => j !== i && m[i][j] > 0).sort((x, y) => ((x - i + N) % N) - ((y - i + N) % N)).reverse();
    for (const j of vizinhos) {
      const w = m[i][j] * k;
      const c0 = cursor[i];
      cursor[i] += w;
      segmentos.set(`${i}-${j}`, [c0, cursor[i], 0, 0]);
    }
  }
  const r0 = R - larg - 3;
  for (const [i, j] of pares.sort((x, y) => m[y[0]][y[1]] - m[x[0]][x[1]])) {
    const s = segmentos.get(`${i}-${j}`)!, t = segmentos.get(`${j}-${i}`)!;
    const [x1, y1] = P(r0, s[0]), [x2, y2] = P(r0, s[1]), [x3, y3] = P(r0, t[0]), [x4, y4] = P(r0, t[1]);
    const d = `M${n2(x1)} ${n2(y1)}A${r0} ${r0} 0 0 1 ${n2(x2)} ${n2(y2)}Q0 0 ${n2(x3)} ${n2(y3)}A${r0} ${r0} 0 0 1 ${n2(x4)} ${n2(y4)}Q0 0 ${n2(x1)} ${n2(y1)}z`;
    const dono = docs[i] >= docs[j] ? i : j;
    fitas.push(`<path d="${d}" fill="${cor(dono)}" fill-opacity="0.55" stroke="${cor(dono)}" stroke-opacity="0.8" stroke-width="0.4"><title>${esc(nomes[i])} × ${esc(nomes[j])}: ${m[i][j]} documentos</title></path>`);
  }
  const arcos: string[] = [], rotulos: string[] = [];
  const maxR = opcoes.maxRotulo ?? 34;
  for (let i = 0; i < N; i++) {
    const [x1, y1] = P(R, ini[i]), [x2, y2] = P(R, fim[i]), [x3, y3] = P(R - larg, fim[i]), [x4, y4] = P(R - larg, ini[i]);
    const grande = fim[i] - ini[i] > Math.PI ? 1 : 0;
    arcos.push(`<path d="M${n2(x1)} ${n2(y1)}A${R} ${R} 0 ${grande} 1 ${n2(x2)} ${n2(y2)}L${n2(x3)} ${n2(y3)}A${R - larg} ${R - larg} 0 ${grande} 0 ${n2(x4)} ${n2(y4)}z" fill="${cor(i)}"><title>${esc(nomes[i])}: ${docs[i]} documentos</title></path>`);
    const meio = (ini[i] + fim[i]) / 2;
    const [tx, ty] = P(R + 10, meio);
    const graus = (meio * 180) / Math.PI;
    const esquerda = Math.cos(meio) < 0;
    const nome = nomes[i].length > maxR ? nomes[i].slice(0, maxR - 1) + "…" : nomes[i];
    rotulos.push(`<text transform="translate(${n2(tx)} ${n2(ty)}) rotate(${n2(esquerda ? graus + 180 : graus)})" text-anchor="${esquerda ? "end" : "start"}" dominant-baseline="central" font-size="12.5" font-family="Inter, system-ui, sans-serif" fill="#1d2433">${esc(nome)} <tspan fill="#667085">(${docs[i]})</tspan></text>`);
  }
  const titulo = opcoes.titulo ? `<text x="${-lado / 2 + 18}" y="${-lado / 2 + 28}" font-size="16" font-weight="600" font-family="Inter, system-ui, sans-serif" fill="#101828">${esc(opcoes.titulo)}</text>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-lado / 2} ${-lado / 2} ${lado} ${lado}" width="${lado}" height="${lado}"><rect x="${-lado / 2}" y="${-lado / 2}" width="${lado}" height="${lado}" fill="#fff"/>${titulo}${fitas.join("")}${arcos.join("")}${rotulos.join("")}</svg>`;
}
