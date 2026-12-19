import { describe, expect, it } from "vitest";
import { indiceG, indiceH, maisCitados, matrizColaboracao, resumoCorpus, tabelaMetricas } from "../src/core/metricas";
import { lerAfiliacoes } from "../src/core/afiliacoes";

const R = (o: any) => ({ titulo: "t", resumo: "", autores: [], palavrasAutor: [], palavrasIndice: [], fonte: "J", ...o });

describe("índices", () => {
  it("h e g", () => {
    expect(indiceH([10, 8, 5, 4, 3])).toBe(4);
    expect(indiceH([])).toBe(0);
    expect(indiceG([10, 8, 5, 4, 3])).toBe(5); // 10+8+5+4+3=30 >= 25
    expect(indiceG([1, 1])).toBe(1);
  });
});
describe("afiliações", () => {
  it("país e instituição", () => {
    const a = lerAfiliacoes("Laboratoire de Didactique, Université Paris-Diderot, France; Instituto Federal do Rio Grande do Sul, Brazil; Univ X, USA");
    expect(a.paises).toEqual(["France", "Brazil", "United States"]);
    expect(a.instituicoes[0]).toBe("Université Paris-Diderot");
    expect(a.instituicoes[1]).toBe("Instituto Federal do Rio Grande do Sul");
  });
});
describe("tabelas", () => {
  const regs: any[] = [R({ paises: ["Brazil", "Spain"], citacoes: 10, ano: 2020 }), R({ paises: ["Brazil"], citacoes: 2, ano: 2021 }), R({ paises: ["Spain", "Chile"], citacoes: 0, ano: 2021 })];
  it("ordena por documentos e citações", () => {
    const t = tabelaMetricas(regs, "paises", 10);
    expect(t[0].nome).toBe("Brazil");
    expect(t[0]).toMatchObject({ documentos: 2, citacoes: 12, media: 6, h: 2 });
    expect(tabelaMetricas(regs, "paises", 1, "citacoes")[0].nome).toBe("Brazil");
  });
  it("resumo, mais citados e matriz", () => {
    const r = resumoCorpus(regs);
    expect(r.documentos).toBe(3);
    expect(r.comColaboracaoInternacional).toBe(2);
    expect(r.anos.map((a) => a.acumulado)).toEqual([1, 3]);
    expect(maisCitados(regs, 1)[0].citacoes).toBe(10);
    const m = matrizColaboracao(regs, "paises", 5);
    expect(m.m[m.nomes.indexOf("Brazil")][m.nomes.indexOf("Spain")]).toBe(1);
  });
});

describe("tipos de documento", () => {
  it("normaliza rótulos de Scopus, WoS, RIS e OpenAlex para o português", async () => {
    const { normalizarTipo } = await import("../src/core/bibliografia");
    expect(normalizarTipo("Conference Paper")).toBe("Trabalho em evento");
    expect(normalizarTipo("Article; Proceedings Paper")).toBe("Artigo");
    expect(normalizarTipo("JOUR")).toBe("Artigo");
    expect(normalizarTipo("book-chapter")).toBe("Capítulo de livro");
    expect(normalizarTipo("Algo novo")).toBe("Algo novo");
    expect(normalizarTipo("")).toBeUndefined();
  });
  it("lê o tipo do CSV do Scopus e conta por tipo", async () => {
    const { lerScopusCsv } = await import("../src/core/bibliografia");
    const regs = lerScopusCsv('Authors,Title,Year,Cited by,Document Type\n"A B","T1",2020,3,Article\n"C D","T2",2021,1,Review\n"E F","T3",2021,0,Article\n');
    expect(regs.map((r) => r.tipo)).toEqual(["Artigo", "Revisão", "Artigo"]);
    const t = tabelaMetricas(regs, "tipos", 5);
    expect(t[0]).toMatchObject({ nome: "Artigo", documentos: 2, citacoes: 3 });
    expect(t[1].nome).toBe("Revisão");
  });
});
