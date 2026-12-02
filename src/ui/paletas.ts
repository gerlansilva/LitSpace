export type RGB = [number, number, number];

const interp = (paradas: RGB[], t: number): RGB => {
  const x = Math.min(1, Math.max(0, t)) * (paradas.length - 1);
  const i = Math.min(paradas.length - 2, Math.floor(x));
  const f = x - i;
  const a = paradas[i];
  const b = paradas[i + 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
};

/** Paradas aproximadas dos esquemas de cores contínuos (inspirados nos do Matplotlib). */
export const ESQUEMAS: Record<string, RGB[]> = {
  Viridis: [[68, 1, 84], [72, 40, 120], [62, 74, 137], [49, 104, 142], [38, 130, 142], [31, 158, 137], [53, 183, 121], [109, 205, 89], [180, 222, 44], [253, 231, 37]],
  Plasma: [[13, 8, 135], [84, 2, 163], [139, 10, 165], [185, 50, 137], [219, 92, 104], [244, 136, 73], [254, 188, 43], [240, 249, 33]],
  Inferno: [[0, 0, 4], [40, 11, 84], [101, 21, 110], [159, 42, 99], [212, 72, 66], [245, 125, 21], [250, 193, 39], [252, 255, 164]],
  Magma: [[0, 0, 4], [28, 16, 68], [79, 18, 123], [129, 37, 129], [181, 54, 122], [229, 80, 100], [251, 135, 97], [254, 194, 135], [252, 253, 191]],
  Cividis: [[0, 32, 77], [42, 63, 110], [87, 92, 109], [125, 124, 120], [166, 156, 117], [211, 190, 95], [255, 233, 69]],
  "Azul-Verde-Amarelo": [[40, 60, 200], [30, 160, 190], [60, 190, 90], [250, 230, 40]],
  "Frio-Quente": [[59, 76, 192], [141, 176, 254], [221, 221, 221], [245, 156, 125], [180, 4, 38]],
  // Esquemas próprios (OKLCH, luminosidade monótona, passo mínimo ΔE ≥ 5 mesmo com daltonismo)
  "Maré": [[25,  40,  95],  [15,  67,  119],  [0,  95,  138],  [0,  124,  154],  [0,  153,  166],  [57,  181,  159],  [125,  205,  146],  [192,  223,  135],  [255,  236,  139]],
  "Brasa": [[72,  12,  52],  [106,  27,  64],  [142,  43,  71],  [179,  61,  73],  [215,  83,  64],  [236,  121,  65],  [251,  159,  79],  [255,  197,  105],  [255,  234,  141]],
  "Jade": [[0,  54,  67],  [0,  79,  85],  [0,  105,  98],  [0,  132,  107],  [53,  157,  110],  [102,  181,  117],  [146,  205,  124],  [191,  227,  133],  [235,  249,  144]],
  "Azul-Tijolo (divergente)": [[12,  84,  160],  [68,  122,  182],  [117,  159,  203],  [168,  197,  224],  [221,  234,  245],  [227,  184,  172],  [207,  140,  126],  [186,  96,  85],  [161,  47,  47]],
  "Cinza-Azul-Vermelho": [[127, 127, 127], [30, 30, 255], [255, 0, 0]],
};

export function corNoEsquema(nome: string, t: number): RGB {
  return interp(ESQUEMAS[nome] ?? ESQUEMAS["Viridis"], t);
}

/** Cores padrão dos clusters (distintas e legíveis em fundo claro e escuro). */
export const CORES_CLUSTER: RGB[] = [
  [219, 62, 56], [82, 178, 74], [60, 140, 210], [232, 196, 40], [150, 90, 190], [40, 190, 190], [240, 130, 40], [200, 80, 150],
  [120, 120, 120], [160, 200, 60], [90, 90, 200], [180, 120, 70],
];

/** Paleta segura para daltonismo (Okabe-Ito). */
export const CORES_DALTONISMO: RGB[] = [
  [213, 94, 0], [0, 114, 178], [0, 158, 115], [240, 228, 66], [204, 121, 167], [86, 180, 233], [230, 159, 0], [120, 120, 120],
];
/** Paletas de clusters (Aurora, Terra, Tinta, Noite foram otimizadas: maior diferença mínima entre cores, inclusive para daltonismo). */
export const PALETAS: Record<string, RGB[]> = {
  "Clássica": CORES_CLUSTER,
  Aurora: [[4, 163, 167], [250, 171, 53], [193, 176, 254], [217, 85, 68], [142, 109, 225], [67, 220, 159], [208, 125, 216], [252, 131, 99], [170, 154, 12], [80, 165, 255]] as RGB[],
  Terra: [[187, 112, 82], [83, 186, 218], [24, 106, 153], [170, 178, 98], [115, 99, 28], [140, 132, 204], [33, 154, 136], [156, 80, 105], [207, 152, 179], [96, 129, 159]] as RGB[],
  Tinta: [[73, 122, 195], [209, 159, 37], [181, 73, 82], [23, 193, 179], [173, 149, 247], [139, 136, 22], [233, 120, 115], [145, 90, 150], [97, 158, 191], [44, 120, 101]] as RGB[],
  Noite: [[41, 213, 228], [253, 132, 83], [229, 226, 84], [139, 166, 253], [78, 252, 198], [244, 186, 128], [221, 144, 175], [200, 196, 46], [144, 219, 172], [164, 244, 137]] as RGB[],
};

export const paletaAtiva = { daltonismo: false, nome: "Tinta" };

export function corCluster(cluster: number | undefined, personalizadas?: Map<number, RGB>): RGB {
  if (cluster === undefined) return [128, 128, 128];
  const p = personalizadas?.get(cluster);
  if (p) return p;
  const pal = paletaAtiva.daltonismo ? CORES_DALTONISMO : (PALETAS[paletaAtiva.nome] ?? CORES_CLUSTER);
  return pal[(cluster - 1) % pal.length];
}

export const css = (c: RGB, alfa = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${alfa})`;
