/** Países e instituições de cada documento, a partir do campo de afiliações (Scopus: "Instituição, Cidade, País; Outra, País"). */
const ALIAS_PAIS: Record<string, string> = {
  usa: "United States", "united states of america": "United States", "u.s.a.": "United States", us: "United States",
  uk: "United Kingdom", "great britain": "United Kingdom", england: "United Kingdom", scotland: "United Kingdom", wales: "United Kingdom",
  brasil: "Brazil", "russian federation": "Russia", "south korea": "South Korea", "republic of korea": "South Korea", korea: "South Korea",
  "czech republic": "Czechia", "türkiye": "Turkey", turkiye: "Turkey", "hong kong": "China", macau: "China", taiwan: "Taiwan",
  espana: "Spain", españa: "Spain", méxico: "Mexico", "viet nam": "Vietnam", "iran, islamic republic of": "Iran", "ivory coast": "Côte d'Ivoire",
};
const UNIVERSIDADE = /\b(universit|universid|universidad|université|università|universität|universitat|universiteit|universitet|uniwersytet|egyetem|yliopisto|ulaval|unicamp|usp\b)/i;
const INSTITUTO = /\b(institut|instituto|college|school|faculty|facultad|faculdade|escola|escuela|centro|center|centre|hospital|academy|academia|polytechnic|politécnic|politecnic|fundação|fundacion|foundation|laborator|research|cnrs|inria|conicet|cinvestav|cefet|ifes|ifrs|ifsp)\b/i;

export function normalizarPais(p: string): string {
  const t = p.trim().replace(/\.$/, "");
  return ALIAS_PAIS[t.toLowerCase()] ?? t;
}

export interface Afiliacoes { paises: string[]; instituicoes: string[] }

export function lerAfiliacoes(texto: string | undefined): Afiliacoes {
  const paises = new Set<string>(), inst = new Set<string>();
  for (const af of (texto ?? "").split(/;\s+/)) {
    const partes = af.split(/,\s*/).map((x) => x.trim()).filter(Boolean);
    if (partes.length < 2) continue;
    const pais = normalizarPais(partes[partes.length - 1]);
    if (!pais || pais.length > 40) continue;
    paises.add(pais);
    const resto = partes.slice(0, -1);
    const nome = resto.find((x) => UNIVERSIDADE.test(x)) ?? resto.find((x) => INSTITUTO.test(x)) ?? resto[0];
    if (nome) inst.add(nome.replace(/\s+/g, " ").replace(/\s+del\s+(IPN|Instituto Polit[eé]cnico Nacional)$/i, "").replace(/\s+\(.*\)$/, ""));
  }
  return { paises: [...paises], instituicoes: [...inst] };
}
