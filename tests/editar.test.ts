import { describe, expect, it } from "vitest";
import { atualizarPesosDeLigacao, definirCluster, proximoCluster, renomearNoMapa, removerItens } from "../src/core/editar";
import { mesclarItens } from "../src/core/mesclar";
import { estatisticas } from "../src/core/leitura";
import type { Mapa } from "../src/core/tipos";

const base = (): Mapa => ({
  itens: [
    { id: "1", rotulo: "aluno", pesos: { Documentos: 2 }, pontuacoes: {}, cluster: 0, docs: [0, 1] },
    { id: "2", rotulo: "alunos", pesos: { Documentos: 2 }, pontuacoes: {}, cluster: 0, docs: [1, 2] },
    { id: "3", rotulo: "escola", pesos: { Documentos: 3 }, pontuacoes: {}, cluster: 1, docs: [0, 1, 2] },
    { id: "4", rotulo: "prova", pesos: { Documentos: 1 }, pontuacoes: {}, cluster: 1, docs: [3] },
  ],
  links: [{ a: 0, b: 2, forca: 2 }, { a: 1, b: 2, forca: 2 }, { a: 2, b: 3, forca: 1 }, { a: 0, b: 1, forca: 1 }],
  nomesPesos: ["Documentos"],
  nomesPontuacoes: [],
  registros: [0, 1, 2, 3].map((k) => ({ titulo: `d${k}`, resumo: "", autores: [], palavrasAutor: [], palavrasIndice: [], fonte: "", ano: 2000 + k })),
});

describe("editar a rede sem mexer no corpus", () => {
  it("renomeia o item sem alterar o mapa original", () => {
    const m = base();
    const r = renomearNoMapa(m, 1, "  aluno(a)  ");
    expect(r.itens[1].rotulo).toBe("aluno(a)");
    expect(r.itens[0].rotulo).toBe("aluno");
    expect(m.itens[1].rotulo).toBe("alunos");
    expect(renomearNoMapa(m, 1, "   ")).toBe(m);
    expect(renomearNoMapa(m, 1, "alunos")).toBe(m);
  });

  it("move o item de cluster, inclusive para sem cluster ou novo cluster", () => {
    const m = base();
    expect(proximoCluster(m)).toBe(2);
    const r = definirCluster(m, [0], 1);
    expect(r.itens[0].cluster).toBe(1);
    expect(m.itens[0].cluster).toBe(0);
    expect(definirCluster(m, [0], undefined).itens[0].cluster).toBeUndefined();
    expect(definirCluster(m, [0, 1], 2).itens.map((i) => i.cluster)).toEqual([2, 2, 1, 1]);
    expect(definirCluster(m, [99], 1)).toBe(m);
    expect(proximoCluster(definirCluster(m, [0, 1], 2))).toBe(3);
    expect(proximoCluster({ ...m, itens: m.itens.map((i) => ({ ...i, cluster: undefined })) })).toBe(0);
  });

  it("exclui itens e as ligações incidentes, reindexando os restantes", () => {
    const m = base();
    const r = removerItens(m, [1]);
    expect(r.itens.map((i) => i.rotulo)).toEqual(["aluno", "escola", "prova"]);
    expect(r.itens.map((i) => i.id)).toEqual(["1", "2", "3"]);
    expect(r.links).toEqual([{ a: 0, b: 1, forca: 2 }, { a: 1, b: 2, forca: 1 }]);
    expect(r.registros).toBe(m.registros);
    expect(m.itens).toHaveLength(4);
    expect(m.links).toHaveLength(4);
  });

  it("exclui vários itens de uma vez e ignora índices inválidos", () => {
    const r = removerItens(base(), [0, 2, 99]);
    expect(r.itens.map((i) => i.rotulo)).toEqual(["alunos", "prova"]);
    expect(r.links).toEqual([]);
  });

  it("não exclui o último item nem bagunça o mapa com índices inválidos", () => {
    const m = base();
    expect(removerItens(m, [0, 1, 2, 3])).toBe(m);
    expect(removerItens(m, [99])).toBe(m);
    expect(removerItens(m, [])).toBe(m);
  });

  it("recalcula os pesos derivados das ligações ao excluir e ao mesclar", () => {
    const m = base();
    m.nomesPesos = ["Documentos", "Links", "Força total dos links"];
    m.itens.forEach((it) => { it.pesos.Links = 0; it.pesos["Força total dos links"] = 0; });
    const r = removerItens(m, [1]);
    expect(r.itens.map((i) => i.pesos.Links)).toEqual([1, 2, 1]);
    expect(r.itens.map((i) => i.pesos["Força total dos links"])).toEqual([2, 3, 1]);
    const j = atualizarPesosDeLigacao(mesclarItens(m, [0, 1], "aluno(a)"));
    // sobram aluno(a) (docs 0,1,2), escola (docs 0,1,2) e prova (doc 3): aluno(a)–escola (3) e escola–prova (1)
    expect(j.itens.map((i) => i.rotulo)).toEqual(["aluno(a)", "escola", "prova"]);
    expect(j.itens.map((i) => i.pesos.Links)).toEqual([1, 2, 1]);
    expect(j.itens.map((i) => i.pesos["Força total dos links"])).toEqual([3, 4, 1]);
  });

  it("as estatísticas da rede refletem as correções na hora", () => {
    const m = base();
    expect(estatisticas(m)).toEqual({ itens: 4, clusters: 2, links: 4, forcaTotal: 6 });
    const semItem = removerItens(m, [2]);
    expect(estatisticas(semItem)).toEqual({ itens: 3, clusters: 2, links: 1, forcaTotal: 1 });
    const umCluster = definirCluster(m, [0, 1], 1);
    expect(estatisticas(umCluster).clusters).toBe(1);
    expect(estatisticas(definirCluster(m, [2, 3], undefined)).clusters).toBe(1);
  });
});
