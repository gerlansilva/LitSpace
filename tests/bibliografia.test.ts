import { describe, expect, it } from "vitest";
import { detectarFormato, lerRegistros, mapaBibliografico, lerCsv } from "../src/core/bibliografia";

const scopus = `Authors,Title,Year,Source title,Cited by,Abstract,Author Keywords,Index Keywords
"Silva, A.; Souza, B.","Ensino de estatística, no Brasil",2020,Revista X,5,"Resumo com vírgula, e ""aspas"".",Educação Estatística; Letramento,Estatística
"Silva, A.; Lima, C.",Letramento estatístico,2021,Revista X,2,Outro resumo,Letramento; Ensino,Educação
"Souza, B.",Educação estatística crítica,2022,Revista Y,,Mais um,Educação Estatística; Ensino,Estatística`;
const ris = `TY  - JOUR
TI  - Um artigo
AU  - Silva, A.
AU  - Souza, B.
KW  - ensino; estatística
JO  - Rev Z
PY  - 2019///
ER  - 
TY  - JOUR
TI  - Outro
AU  - Silva, A.
KW  - ensino
PY  - 2020
ER  - `;
const wos = `PT\tAU\tTI\tSO\tDE\tID\tAB\tPY\tTC
J\tSilva, A; Souza, B\tTitulo um\tRev A\tensino; estatistica\tmath\tabs\t2020\t3
J\tSilva, A\tTitulo dois\tRev A\tensino\t\tabs\t2021\t1`;

describe("formatos bibliográficos", () => {
  it("detecta", () => {
    expect(detectarFormato(scopus)).toBe("scopus-csv");
    expect(detectarFormato(ris)).toBe("ris");
    expect(detectarFormato(wos)).toBe("wos-tab");
    expect(detectarFormato("um texto\noutro texto")).toBe("corpus");
  });
  it("lê CSV com aspas e vírgulas", () => {
    const l = lerCsv(scopus);
    expect(l[1][1]).toBe("Ensino de estatística, no Brasil");
    expect(l[1][5]).toContain('"aspas"');
  });
  it("palavras-chave do Scopus", () => {
    const r = lerRegistros(scopus, "scopus-csv");
    expect(r.length).toBe(3);
    const m = mapaBibliografico(r, { analise: "palavras-chave", minOcorrencias: 2, maxItens: 100 });
    expect(m.itens.map((i) => i.rotulo)).toContain("letramento");
    expect(m.links.length).toBeGreaterThan(0);
  });
  it("coautoria e RIS e WoS", () => {
    const c = mapaBibliografico(lerRegistros(scopus, "scopus-csv"), { analise: "coautoria", minOcorrencias: 1, maxItens: 100 });
    expect(c.itens.length).toBe(3);
    expect(lerRegistros(ris, "ris")[0].ano).toBe(2019);
    expect(lerRegistros(ris, "ris").length).toBe(2);
    const w = lerRegistros(wos, "wos-tab");
    expect(w.length).toBe(2);
    expect(w[0].citacoes).toBe(3);
  });
});

import { lerWosTags } from "../src/core/bibliografia";
import { extrairTermos } from "../src/core/termos";
describe("correções da revisão", () => {
  it("lê WoS em texto simples (tags)", () => {
    const t = "FN Clarivate Analytics Web of Science\nVR 1.0\nPT J\nAU Silva, A\n   Souza, B\nTI Um titulo\n   continua aqui\nSO REV A\nDE ensino; estatistica\nAB resumo\nPY 2020\nTC 4\nER\n\nPT J\nAU Lima, C\nTI Outro\nPY 2021\nER\n\nEF";
    expect(detectarFormato(t)).toBe("wos-tab");
    const r = lerRegistros(t, "wos-tab");
    expect(r.length).toBe(2);
    expect(r[0]).toMatchObject({ titulo: "Um titulo continua aqui", autores: ["Silva, A", "Souza, B"], ano: 2020, citacoes: 4 });
    expect(r[0].palavrasAutor).toEqual(["ensino", "estatistica"]);
  });
  it("termos de título/resumo trazem ano e citações médios", () => {
    const regs = lerRegistros(scopus, "scopus-csv");
    const m = mapaBibliografico(regs, { analise: "termos", minOcorrencias: 2, maxItens: 50, termos: { idioma: "pt", fracao: 1 } });
    expect(m.nomesPontuacoes).toContain("Ano médio de publicação");
  });
  it("agrupa singular e plural e não cruza pontuação", () => {
    const r = extrairTermos(["Maps of science. Mapping tools", "Science maps, new tools", "map of science"], { idioma: "en", minOcorrencias: 2, fracao: 1 });
    const rot = r.termos.map((t) => t.termo);
    expect(rot.filter((t) => /^maps?$/.test(t)).length).toBe(1);
    expect(rot.join("|")).not.toContain("science mapping");
  });
  it("limita autores por documento na coautoria", () => {
    const regs = [{ titulo: "", resumo: "", autores: Array.from({ length: 30 }, (_, i) => "A" + i), palavrasAutor: [], palavrasIndice: [], fonte: "" }, { titulo: "", resumo: "", autores: ["X", "Y"], palavrasAutor: [], palavrasIndice: [], fonte: "" }];
    const m = mapaBibliografico(regs, { analise: "coautoria", minOcorrencias: 1, maxItens: 100 });
    expect(m.itens.length).toBe(2);
  });
});
