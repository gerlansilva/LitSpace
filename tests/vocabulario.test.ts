import { describe, expect, it } from "vitest";
import { aplicarVocabulario, lerVocabulario, normalizarTermo } from "../src/core/vocabulario";
import { extrairTermos } from "../src/core/termos";
import { mapaBibliografico, type Registro } from "../src/core/bibliografia";

const reg = (o: Partial<Registro>): Registro => ({ titulo: "", resumo: "", autores: [], palavrasAutor: [], palavrasIndice: [], ...o }) as Registro;

describe("vocabulário", () => {
  it("normaliza acentos, caixa e espaços", () => expect(normalizarTermo("  Educação   ESTATÍSTICA ")).toBe("educacao estatistica"));
  it("ignora comentários e linhas vazias", () => {
    const v = lerVocabulario("// nota\n\nA#b\n", "");
    expect(v.apelidos.size).toBe(1);
  });
  it("apelido leva ao principal, com acento e caixa livres", () => {
    const v = lerVocabulario("Educação Estatística#educacao estatistica#statistics education");
    expect(aplicarVocabulario(v, "Statistics Education")).toBe("Educação Estatística");
    expect(aplicarVocabulario(v, "outro")).toBe("outro");
  });
  it("exclusão exata e com curinga", () => {
    const v = lerVocabulario("", "fora\ndados*\n*mente\n*meio*");
    expect(aplicarVocabulario(v, "Fora")).toBeNull();
    expect(aplicarVocabulario(v, "dados abertos")).toBeNull();
    expect(aplicarVocabulario(v, "realmente")).toBeNull();
    expect(aplicarVocabulario(v, "no meio do caminho")).toBeNull();
    expect(aplicarVocabulario(v, "banco de dados")).toBe("banco de dados");
    expect(aplicarVocabulario(v, "foras")).toBe("foras");
  });
  it("exclusão vale também sobre o principal de um apelido", () => {
    const v = lerVocabulario("x#y", "x");
    expect(aplicarVocabulario(v, "y")).toBeNull();
  });
  it("nos termos: exclui e junta variantes", () => {
    const docs = Array(4).fill("ensino de estatística na tela. statistics education na tela. ensino de estatística na tela.");
    const sem = extrairTermos(docs, { minOcorrencias: 1, fracao: 1 }).termos.map((t) => t.termo);
    expect(sem.some((t) => /tela/.test(t))).toBe(true);
    const v = lerVocabulario("ensino de estatística#statistics education", "tela");
    const com = extrairTermos(docs, { minOcorrencias: 1, fracao: 1, vocabulario: v }).termos.map((t) => t.termo);
    expect(com).not.toContain("tela");
    expect(com.some((t) => /statistics education/.test(t))).toBe(false);
  });
  it("em palavras-chave e autores", () => {
    const regs = [
      reg({ palavrasAutor: ["Statistics Education", "ruído", "mapas"], autores: ["Silva, A.", "Silva, Ana"] }),
      reg({ palavrasAutor: ["Educação Estatística", "ruído", "mapas"], autores: ["Silva, Ana", "Souza, B."] }),
    ];
    const v = lerVocabulario("Educação Estatística#Statistics Education\nSilva, Ana#Silva, A.", "ruído");
    const k = mapaBibliografico(regs, { analise: "palavras-chave-autor", minOcorrencias: 1, maxItens: 20, vocabulario: v });
    expect(k.itens.map((i) => i.rotulo.toLowerCase()).sort()).toEqual(["educação estatística", "mapas"]);
    const a = mapaBibliografico(regs, { analise: "coautoria", minOcorrencias: 1, maxItens: 20, vocabulario: v });
    expect(a.itens.find((i) => i.rotulo === "Silva, Ana")?.pesos["Documentos"]).toBe(2);
  });
});
