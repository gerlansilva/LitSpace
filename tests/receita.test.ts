import { describe, expect, it } from "vitest";
import { mapaBibliografico, type OpcoesBib, type Registro } from "../src/core/bibliografia";
import type { Estado } from "../src/ui/estado";
import { receitaDoMapa } from "../src/ui/receita";

const reg = (kw: string[], ano: number, extra: Partial<Registro> = {}): Registro => ({ titulo: kw.join(" "), resumo: kw.join(" ") + " texto", autores: ["A. Silva", "B. Souza", "C. Lima"], palavrasAutor: kw, palavrasIndice: [], citacoes: 1, ano, ...extra });
const regs: Registro[] = [
  reg(["estatística", "ensino"], 2018),
  reg(["estatística", "ensino"], 2019),
  reg(["estatística", "probabilidade"], 2021, { referencias: ["r1", "r2"] }),
  reg(["estatística", "probabilidade"], 2022, { referencias: ["r1", "r2", "r3"] }),
  reg(["ensino", "probabilidade"], 2023, { referencias: ["r2"] }),
  reg([], 2024), // sem palavras-chave, sem referências
];
const estado = (cfg: OpcoesBib): Estado => ({ mapa: mapaBibliografico(regs, cfg), opcoes: {}, aba: "rede" }) as unknown as Estado;

describe("receita do mapa", () => {
  it("descreve análise, documentos, critérios e rede atual em texto copiável", () => {
    const r = receitaDoMapa(estado({ analise: "palavras-chave", minOcorrencias: 2, maxItens: 50, similaridade: "cosseno", poda: "nenhuma" }));
    expect(r.texto).toContain("Receita do mapa — Coocorrência › Palavras-chave");
    expect(r.texto).toContain("Documentos: 6 lidos.");
    expect(r.texto).toContain("mínimo de 2 ocorrências");
    expect(r.texto).toContain("máximo de 50 itens");
    expect(r.texto).toContain("contagem binária");
    expect(r.texto).toContain("similaridade: cosseno");
    expect(r.texto).toContain("poda: nenhuma");
    expect(r.texto).toMatch(/Rede atual: 3 itens, \d+ clusters, \d+ links\./);
    expect(r.texto).toMatch(/atingem o mínimo/);
    expect(r.html).toContain("<h4>Receita deste mapa</h4>");
    expect(r.html).toContain("Receita deste mapa");
  });

  it("mostra o recorte por período e os documentos que ficam de fora", () => {
    const r = receitaDoMapa(estado({ analise: "palavras-chave", minOcorrencias: 1, maxItens: 50, anoDe: 2021, anoAte: 2023 }));
    expect(r.texto).toContain("Documentos no período 2021–2023: 3 de 6 lidos.");
    expect(r.texto).toContain("3 de 6 lidos");
    expect(r.texto).toContain("2021–2023");
    expect(r.html).toContain("2021–2023");
    expect(r.texto).not.toContain("Documentos: 6 lidos.");
  });

  it("aponta documentos sem referências e critérios de cocitação", () => {
    const r = receitaDoMapa(estado({ analise: "cocitacao", minOcorrencias: 2, maxItens: 50, anoDe: 2021, anoAte: 2024 }));
    expect(r.texto).toContain("Cocitação › Referências");
    expect(r.texto).toContain("mínimo de 2 citações");
    expect(r.texto).toContain("4 de 6 lidos");
    expect(r.texto).toContain("1 documento(s) do período sem referências citadas");
    expect(r.texto).toContain("poda: nenhuma");
    expect(r.texto).not.toContain("similaridade");
  });

  it("registra contagem fracionada, top por ano, autores por documento e vocabulário", () => {
    const r = receitaDoMapa(estado({ analise: "coautoria", minOcorrencias: 1, maxItens: 50, fracionada: true, topPorAno: 2, maxAutoresPorDoc: 10, poda: "pathfinder", anoDe: 2018, anoAte: 2022 }));
    expect(r.texto).toContain("contagem fracionada");
    expect(r.texto).toContain("até 2 itens mais frequentes por ano");
    expect(r.texto).toContain("até 10 autores por documento");
    expect(r.texto).toContain("poda: Pathfinder");
    expect(r.texto).toContain("2022");
  });

  it("mapa importado ou sem corpus não inventa receita", () => {
    const mapa = { itens: [{ id: "1", rotulo: "a", pesos: {}, pontuacoes: {} }, { id: "2", rotulo: "b", pesos: {}, pontuacoes: {} }], links: [{ a: 0, b: 1, forca: 1 }], nomesPesos: [], nomesPontuacoes: [] };
    const r = receitaDoMapa({ mapa, opcoes: {}, aba: "rede" } as unknown as Estado);
    expect(r.texto).toContain("sem critérios de construção registrados");
    expect(r.texto).toContain("Rede atual: 2 itens, 0 clusters, 1 links.");
    expect(r.texto).not.toMatch(/g-index/);
  });
});
