import { describe, expect, it } from "vitest";
import type { Registro } from "../src/core/bibliografia";
import { analisarReferencia, aplicarContagemFracionada, citacoesDiretas, mapaAcoplamentoUnidade, mapaCitacao, mapaCocitacaoUnidade } from "../src/core/relacoes";

const reg = (o: Partial<Registro>): Registro => ({ titulo: "", resumo: "", autores: [], palavrasAutor: [], palavrasIndice: [], fonte: "", ...o });
const O = { analise: "acoplamento" as const, minOcorrencias: 1, maxItens: 50 };

describe("analisarReferencia", () => {
  it("lê autor e fonte de referências do Scopus", () => {
    const p = analisarReferencia("Duval R., Registres de représentation sémiotique et fonctionnement cognitif de la pensée, Annales de Didactique, 5, pp. 37-65, (1993)");
    expect(p.autor).toBe("Duval R");
    expect(p.fonte).toBe("Annales de Didactique");
  });
  it("lê autor e fonte do formato da Web of Science", () => {
    const p = analisarReferencia("Kuzniak A, 2011, ANN DIDACT SCI COGN, V16, P9");
    expect(p.autor).toBe("Kuzniak A");
    expect(p.fonte).toBe("ANN DIDACT SCI COGN");
  });
});

describe("citação direta e acoplamento por unidade", () => {
  const regs = [
    reg({ titulo: "Geometric working spaces and learning", autores: ["A"], fonte: "Rev X", ano: 2010, doi: "10.1234/a", paises: ["Chile"], referencias: ["Foo B., Old book about numbers, Pub, (1990)", "Bar D., Another old book on shapes, Pub2, (1991)"] }),
    reg({ titulo: "Another study", autores: ["B"], fonte: "Rev Y", ano: 2012, paises: ["Brazil"], referencias: ["doi 10.1234/a", "Foo B., Old book about numbers, Pub, (1990)", "Bar D., Another old book on shapes, Pub2, (1991)"] }),
    reg({ titulo: "Third study", autores: ["C"], fonte: "Rev Y", ano: 2014, paises: ["Brazil", "Chile"], referencias: ["Silva C., Geometric working spaces and learning, Rev X, (2010)"] }),
  ];
  it("reconhece citações por DOI e por título", () => {
    expect(citacoesDiretas(regs)).toEqual([[1, 0], [2, 0]]);
  });
  it("citação entre países", () => {
    const m = mapaCitacao(regs, { ...O, analise: "acoplamento" }, "paises");
    expect(m.itens.map((i) => i.rotulo).sort()).toEqual(["Brazil", "Chile"]);
    expect(m.links[0].forca).toBeGreaterThan(0);
  });
  it("acoplamento entre fontes", () => {
    const m = mapaAcoplamentoUnidade(regs, O, "fontes");
    expect(m.itens.length).toBe(2);
    expect(m.links.length).toBe(1);
  });
  it("cocitação de autores citados", () => {
    const m = mapaCocitacaoUnidade(regs, O, "autores");
    expect(m.itens.length).toBeGreaterThan(0);
  });
});

describe("contagem fracionada", () => {
  it("divide o peso do documento entre os itens", () => {
    const m = { itens: [{ id: "1", rotulo: "a", pesos: { Documentos: 1 }, pontuacoes: {} }, { id: "2", rotulo: "b", pesos: { Documentos: 1 }, pontuacoes: {} }, { id: "3", rotulo: "c", pesos: { Documentos: 1 }, pontuacoes: {} }], links: [], nomesPesos: ["Documentos"], nomesPontuacoes: [] };
    const r = aplicarContagemFracionada(m, [["a", "b", "c"]], new Map());
    expect(r.itens[0].pesos.Documentos).toBeCloseTo(0.333, 2);
    expect(r.links[0].forca).toBeCloseTo(0.5, 3);
  });
});
