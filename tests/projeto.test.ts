import { describe, expect, it } from "vitest";
import { criarProjeto, lerProjeto, pareceProjeto } from "../src/ui/projeto";
import { OPCOES_PADRAO, type Estado } from "../src/ui/estado";
import { lerVocabulario } from "../src/core/vocabulario";
import type { Mapa } from "../src/core/tipos";

const mapa = (): Mapa => ({
  itens: [
    { id: "1", rotulo: "Renomeado", x: 0, y: 0, cluster: 1, pesos: { Documentos: 3 }, pontuacoes: {} },
    { id: "2", rotulo: "B", x: 1, y: 1, cluster: 2, pesos: { Documentos: 1 }, pontuacoes: { Ano: 2020 } },
  ],
  links: [{ a: 0, b: 1, forca: 2 }],
  nomesPesos: ["Documentos"],
  nomesPontuacoes: ["Ano"],
  config: { analise: "palavras-chave", minOcorrencias: 1, maxItens: 10, vocabulario: lerVocabulario("a#b", "c") } as never,
});
const estado = (): Estado => {
  const e = { mapa: mapa(), nomeArquivo: "m.txt", aba: "densidade", opcoes: OPCOES_PADRAO(), vista: { zoom: 1, cx: 0, cy: 0 }, hover: null, selecionado: null, clusterFoco: null, nomesCluster: new Map([[1, "Meu cluster"]]) } as Estado;
  e.opcoes.coresCluster = new Map([[2, [10, 20, 30]]]);
  return e;
};

describe("arquivo de projeto", () => {
  it("guarda e restaura mapa, nomes e cores de cluster, aba e opções", () => {
    const t = criarProjeto(estado());
    expect(pareceProjeto(t)).toBe(true);
    const p = lerProjeto(t);
    expect(p.mapa.itens[0].rotulo).toBe("Renomeado");
    expect(p.nomesCluster).toEqual([[1, "Meu cluster"]]);
    expect(p.coresCluster).toEqual([[2, [10, 20, 30]]]);
    expect(p.aba).toBe("densidade");
    expect(p.mapa.itens[1].pontuacoes.Ano).toBe(2020);
  });
  it("preserva Map e Set dentro da configuração (vocabulário)", () => {
    const p = lerProjeto(criarProjeto(estado()));
    const v = (p.mapa.config as unknown as { vocabulario: { apelidos: Map<string, string>; excluir: Set<string> } }).vocabulario;
    expect(v.apelidos.get("b")).toBe("a");
    expect(v.excluir.has("c")).toBe(true);
  });
  it("recusa arquivos que não são projeto, corrompidos ou com ligações inválidas", () => {
    expect(() => lerProjeto("{ nada")).toThrow(/corrompido/);
    expect(() => lerProjeto(JSON.stringify({ formato: "outro" }))).toThrow(/não é um projeto/);
    const p = JSON.parse(criarProjeto(estado()));
    p.mapa.links[0].b = 9;
    expect(() => lerProjeto(JSON.stringify(p))).toThrow(/inexistentes/);
    expect(pareceProjeto("id\tlabel\n")).toBe(false);
  });
  it("sem mapa aberto, não salva", () => {
    const e = estado();
    e.mapa = null;
    expect(() => criarProjeto(e)).toThrow();
  });
});
