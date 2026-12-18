import { describe, expect, it } from "vitest";
import { llr, rotularClusters } from "../src/core/rotulos";
import type { Mapa } from "../src/core/tipos";

const item = (id: string, rotulo: string, cluster: number, links: number): Mapa["itens"][number] => ({ id, rotulo, cluster, pesos: { Links: links }, pontuacoes: {} });
const mapa = (itens: Mapa["itens"]): Mapa => ({ itens, links: [], nomesPesos: ["Links"], nomesPontuacoes: [] });

describe("rótulos de cluster", () => {
  it("LLR é maior quando a palavra concentra no cluster e zero quando está abaixo do resto", () => {
    expect(llr(10, 20, 0, 80)).toBeGreaterThan(llr(10, 20, 10, 80));
    expect(llr(1, 20, 40, 80)).toBe(0);
  });
  it("nomeia pelo item mais importante que contém a palavra mais distintiva", () => {
    const m = mapa([
      item("1", "statistics education", 1, 9), item("2", "statistics teaching", 1, 5), item("3", "statistical literacy", 1, 3),
      item("4", "probability teaching", 1, 2), item("5", "teacher training", 2, 8), item("6", "teacher knowledge", 2, 6),
      item("7", "teacher beliefs", 2, 4), item("8", "pedagogical content knowledge", 2, 3),
    ]);
    const r = rotularClusters(m);
    expect(r.get(2)).toBe("teacher training");
    expect(r.get(1)).toMatch(/statist/);
  });
  it("em mapas de nomes (autores) usa os itens mais fortes", () => {
    const m = mapa([item("1", "Silva A", 1, 5), item("2", "Souza B", 1, 9), item("3", "Lopes C", 1, 1), item("4", "Pratt D", 2, 7), item("5", "Wild E", 2, 6)]);
    const r = rotularClusters(m);
    expect(r.get(1)).toBe("Souza B · Silva A (+1)");
    expect(r.get(2)).toBe("Pratt D · Wild E");
  });
});

describe("rótulos pelos documentos", () => {
  it("usa títulos e palavras-chave dos documentos por trás dos itens", () => {
    const reg = (titulo: string, palavras: string[], autores: string[]) => ({ titulo, resumo: "", autores, palavrasAutor: palavras, palavrasIndice: [], fonte: "Rev X" });
    const regs = [
      ...Array.from({ length: 4 }, (_, k) => reg(`Teacher training in schools ${k}`, ["teacher education"], ["Alfa A"])),
      ...Array.from({ length: 4 }, (_, k) => reg(`Probability simulation tasks ${k}`, ["probability"], ["Beta B"])),
      reg("Outro tema qualquer", ["misc"], ["Gama G"]),
    ];
    const m = { ...mapa([item("1", "Alfa A", 1, 5), item("2", "teacher education", 1, 4), item("3", "Beta B", 2, 5), item("4", "probability", 2, 3)]), registros: regs };
    const r = rotularClusters(m);
    expect(r.get(1)).toMatch(/teacher/);
    expect(r.get(2)).toMatch(/probability|simulation/);
  });
});
