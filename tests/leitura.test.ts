import { describe, expect, it } from "vitest";
import { classificarArquivo, estatisticas, lerArquivoRede, montarMapa } from "../src/core/leitura";
import { lerTexto, mapaDiario } from "./util";

describe("leitura do mapa de periódicos (exemplo do VOSviewer)", () => {
  it("lê itens, pesos, pontuações e clusters", () => {
    const m = mapaDiario();
    expect(m.itens).toHaveLength(232);
    expect(m.nomesPesos).toEqual(expect.arrayContaining(["Links", "Total link strength", "Citations"]));
    expect(m.nomesPontuacoes).toEqual(["Journal impact factor"]);
    expect(m.itens[0].rotulo).toBe("eur j oper res");
    expect(m.itens[0].cluster).toBe(3);
    expect(m.itens[0].x).toBeCloseTo(0.8602);
  });

  it("lê a rede esparsa e confere com os pesos do arquivo", () => {
    const m = mapaDiario();
    const est = estatisticas(m);
    expect(est.itens).toBe(232);
    expect(est.clusters).toBe(5);
    // o peso "Links" do arquivo deve coincidir com o grau calculado
    const grau = new Array(232).fill(0);
    m.links.forEach((l) => {
      grau[l.a]++;
      grau[l.b]++;
    });
    const iguais = m.itens.filter((it, i) => it.pesos["Links"] === grau[i]).length;
    expect(iguais).toBe(232);
  });

  it("formato completo (triangular no exemplo) vira a média dos dois lados, como no manual", () => {
    const base = mapaDiario();
    const ids = new Map(base.itens.map((it, i) => [it.id, i]));
    const esparso = lerArquivoRede(lerTexto("journal_network_sparse.txt"), ids);
    const completo = lerArquivoRede(lerTexto("journal_network_full.txt"), ids);
    const soma = (ls: typeof esparso) => ls.reduce((s, l) => s + l.forca, 0);
    expect(completo.length).toBe(esparso.length);
    // a matriz do exemplo só preenche um triângulo; a média (a_ij + a_ji)/2 dá metade da força esparsa
    expect(soma(completo) * 2).toBeCloseTo(soma(esparso), 6);
  });

  it("classifica arquivos de mapa e de rede", () => {
    expect(classificarArquivo(lerTexto("journal_map.txt"))).toBe("mapa");
    expect(classificarArquivo(lerTexto("journal_network_sparse.txt"))).toBe("rede");
  });

  it("aceita vírgula, ponto e vírgula e aspas", () => {
    const m = montarMapa('id;label;weight\n1;"a;b";3\n2;c;1\n', "1;2;5\n");
    expect(m.itens[0].rotulo).toBe("a;b");
    expect(m.links).toEqual([{ a: 0, b: 1, forca: 5 }]);
  });
});
