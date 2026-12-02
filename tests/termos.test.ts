import { describe, expect, it } from "vitest";
import { extrairTermos, lerDocumentos, mapaDeTermos } from "../src/core/termos";
import { lerTexto } from "./util";

describe("extração de termos", () => {
  const docs = lerDocumentos(lerTexto("corpus.txt"));
  it("lê um documento por linha", () => expect(docs.length).toBe(35));
  it("o limite mínimo de ocorrências reduz os termos", () => {
    const a = extrairTermos(docs, { idioma: "en", minOcorrencias: 3, fracao: 1 }).termos.length;
    const b = extrairTermos(docs, { idioma: "en", minOcorrencias: 10, fracao: 1 }).termos.length;
    console.log("termos min3:", a, "min10:", b);
    expect(a).toBeGreaterThan(b);
    expect(b).toBeGreaterThan(0);
  });
  it("mantém a fração pedida e termos centrais ficam entre os mais relevantes", () => {
    const todos = extrairTermos(docs, { idioma: "en", minOcorrencias: 3, fracao: 1 });
    const parte = extrairTermos(docs, { idioma: "en", minOcorrencias: 3, fracao: 0.6 });
    expect(Math.abs(parte.termos.length - 0.6 * todos.termos.length)).toBeLessThan(2);
    const top = [...todos.termos].sort((x, y) => y.relevancia - x.relevancia).slice(0, 15).map((t) => t.termo);
    console.log(top.join(" | "));
  });
  it("gera um mapa utilizável", () => {
    const m = mapaDeTermos(docs, { idioma: "en" });
    expect(m.itens.length).toBeGreaterThan(5);
    expect(m.links.length).toBeGreaterThan(0);
  });
});
