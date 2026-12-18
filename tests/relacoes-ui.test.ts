import { describe, expect, it } from "vitest";
import type { Registro } from "../src/core/bibliografia";
import { configInicial, criarMemoria, motivoIndisponivel, primeiraDisponivel, relDe, tituloAnalise, unDe } from "../src/ui/relacoes-ui";

const reg = (o: Partial<Registro>): Registro => ({ titulo: "t", resumo: "r", autores: ["A", "B"], palavrasAutor: ["x"], palavrasIndice: [], fonte: "F", ...o });

describe("relações na interface", () => {
  it("nomeia família e unidade", () => {
    expect(relDe("cocitacao")).toBe("Cocitação");
    expect(unDe("citacao-paises")).toBe("Países");
    expect(tituloAnalise("coautoria")).toBe("Coautoria › Autores");
  });
  it("desabilita o que os dados não sustentam", () => {
    const sem = [reg({})];
    expect(motivoIndisponivel("cocitacao", sem)).toMatch(/referências/);
    expect(motivoIndisponivel("paises", sem)).toMatch(/países/);
    expect(motivoIndisponivel("coautoria", sem)).toBeNull();
    expect(primeiraDisponivel("Citação", sem)).toBeNull();
    const com = [reg({ referencias: ["x"], paises: ["Brasil"] })];
    expect(motivoIndisponivel("cocitacao", com)).toBeNull();
    expect(primeiraDisponivel("Citação", com)).toBe("citacao-documentos");
  });
  it("análise nova herda só a base, não os parâmetros da anterior", () => {
    const c = configInicial("coautoria", { analise: "termos", minOcorrencias: 9, maxItens: 5, poda: "arvore", rotulosRef: { a: "b" } });
    expect(c).toMatchObject({ analise: "coautoria", minOcorrencias: 2, maxItens: 200, poda: "nenhuma" });
    expect(c.rotulosRef).toEqual({ a: "b" });
  });
  it("memória por análise e por base", () => {
    const m = criarMemoria<number>();
    const b1 = [reg({})], b2 = [reg({})];
    m.guardar(b1, "coautoria", 1);
    expect(m.obter(b1, "coautoria")).toBe(1);
    expect(m.obter(b1, "paises")).toBeUndefined();
    expect(m.obter(b2, "coautoria")).toBeUndefined();
    expect(m.tamanho()).toBe(0);
  });
});
