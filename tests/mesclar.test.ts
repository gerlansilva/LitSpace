import { describe, expect, it } from "vitest";
import { mesclarItens } from "../src/core/mesclar";
import type { Mapa } from "../src/core/tipos";

const regs = [0, 1, 2, 3].map((k) => ({ titulo: `d${k}`, resumo: "", autores: [], palavrasAutor: [], palavrasIndice: [], fonte: "", ano: 2000 + k, citacoes: k }));
const m: Mapa = {
  itens: [
    { id: "1", rotulo: "aluno", pesos: { Documentos: 2 }, pontuacoes: {}, docs: [0, 1], cluster: 1 },
    { id: "2", rotulo: "alunos", pesos: { Documentos: 2 }, pontuacoes: {}, docs: [1, 2], cluster: 1 },
    { id: "3", rotulo: "escola", pesos: { Documentos: 3 }, pontuacoes: {}, docs: [0, 1, 2], cluster: 2 },
    { id: "4", rotulo: "prova", pesos: { Documentos: 1 }, pontuacoes: {}, docs: [3], cluster: 2 },
  ],
  links: [{ a: 0, b: 2, forca: 2 }, { a: 1, b: 2, forca: 2 }, { a: 0, b: 1, forca: 1 }],
  nomesPesos: ["Documentos"],
  nomesPontuacoes: [],
  registros: regs,
};

describe("mesclarItens", () => {
  it("une documentos sem duplicar e recalcula links", () => {
    const r = mesclarItens(m, [0, 1], "aluno(s)");
    expect(r.itens.map((i) => i.rotulo)).toEqual(["aluno(s)", "escola", "prova"]);
    expect(r.itens[0].pesos.Documentos).toBe(3);
    expect(r.links).toHaveLength(1);
    expect(r.links[0]).toMatchObject({ a: 0, b: 1, forca: 3 });
    expect(r.itens.map((i) => i.id)).toEqual(["1", "2", "3"]);
  });
  it("não altera o mapa original", () => {
    mesclarItens(m, [0, 1]);
    expect(m.itens).toHaveLength(4);
  });
});
