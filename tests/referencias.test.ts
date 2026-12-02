import { describe, expect, it } from "vitest";
import { chaveReferencia, lerScopusCsv, lerWosTags, mapaBibliografico, rotuloReferencia, type Registro } from "../src/core/bibliografia";
import { registroOpenAlex, registroCrossref } from "../src/core/apis";

const reg = (titulo: string, ano: number, cit: number, refs: string[], extra: Partial<Registro> = {}): Registro => ({ titulo, resumo: "", autores: ["Silva, A."], palavrasAutor: [], palavrasIndice: [], fonte: "J", ano, citacoes: cit, referencias: refs, ...extra });
const base = { minOcorrencias: 1, maxItens: 50 };

describe("acoplamento bibliográfico", () => {
  const regs = [reg("A", 2020, 10, ["W1", "W2", "W3"]), reg("B", 2021, 5, ["W2", "W3", "W4"]), reg("C", 2022, 1, ["W9"]), reg("D", 2019, 7, ["W3", "W5"])];
  it("liga documentos pelo número de referências em comum e descarta isolados", () => {
    const m = mapaBibliografico(regs, { analise: "acoplamento", ...base });
    expect(m.itens).toHaveLength(3); // C não compartilha nada
    const forca = (x: string, y: string) => { const i = m.itens.findIndex((t) => t.docs![0] === regs.findIndex((r) => r.titulo === x)); const j = m.itens.findIndex((t) => t.docs![0] === regs.findIndex((r) => r.titulo === y)); return m.links.find((l) => (l.a === i && l.b === j) || (l.a === j && l.b === i))?.forca; };
    expect(forca("A", "B")).toBe(2);
    expect(forca("A", "D")).toBe(1);
    expect(forca("B", "D")).toBe(1);
  });
  it("usa citações mínimas como corte e guarda o documento de origem", () => {
    const m = mapaBibliografico(regs, { analise: "acoplamento", minOcorrencias: 6, maxItens: 50 });
    expect(m.itens.map((i) => i.docs![0]).sort()).toEqual([0, 3]);
    expect(m.itens[0].pesos["Referências"]).toBeGreaterThan(0);
  });
});

describe("cocitação", () => {
  const regs = [reg("A", 2020, 1, ["W1", "W2", "W3"]), reg("B", 2021, 1, ["W1", "W2"]), reg("C", 2022, 1, ["W2", "W3", "W7"]), reg("W1 doc", 2000, 3, [], { id: "W1", autores: ["Piaget, J."] })];
  it("liga referências citadas juntas e reconhece as que estão no conjunto", () => {
    const m = mapaBibliografico(regs, { analise: "cocitacao", minOcorrencias: 2, maxItens: 50 });
    const nomes = m.itens.map((i) => i.rotulo);
    expect(nomes).toContain("Piaget (2000)"); // W1 reconhecida pelo id
    const i = nomes.indexOf("Piaget (2000)"), j = m.itens.findIndex((t) => t.rotulo === "W2");
    expect(m.links.find((l) => (l.a === i && l.b === j) || (l.a === j && l.b === i))?.forca).toBe(2);
    expect(m.itens.find((t) => t.rotulo === "W2")!.pesos["Citações"]).toBe(3);
  });
});

describe("leitura das referências", () => {
  it("Scopus: coluna References", () => {
    const csv = 'Authors,Title,Year,Cited by,References\n"A","T1",2020,3,"Autor X, Título Y, Revista, 10, pp. 1-5, (2001); Autor Z, Outro, Rev, 3, (1999)"\n';
    const r = lerScopusCsv(csv);
    expect(r[0].referencias).toHaveLength(2);
    expect(rotuloReferencia(r[0].referencias![0])).toMatch(/^Autor X \(2001\)/);
  });
  it("WoS texto simples: tag CR", () => {
    const t = "FN Clarivate\nVR 1.0\nPT J\nAU Silva, A\nTI Titulo\nSO REV\nPY 2020\nCR Piaget J, 1952, ORIGINS INTELLIGEN\n   Fischbein E, 1975, INTUITIVE SOURCES, V1, P1\nER\n";
    const r = lerWosTags(t);
    expect(r[0].referencias).toEqual(["Piaget J, 1952, ORIGINS INTELLIGEN", "Fischbein E, 1975, INTUITIVE SOURCES, V1, P1"]);
    expect(rotuloReferencia(r[0].referencias![0])).toBe("Piaget J 1952, ORIGINS INTELLIGEN");
  });
  it("OpenAlex e Crossref", () => {
    const oa = registroOpenAlex({ display_name: "X", id: "https://openalex.org/W5", referenced_works: ["https://openalex.org/W1", "https://openalex.org/W2"] });
    expect(oa.id).toBe("W5");
    expect(oa.referencias).toEqual(["W1", "W2"]);
    const cr = registroCrossref({ title: ["X"], reference: [{ DOI: "10.1234/AbC" }, { unstructured: "Fulano 2001" }] });
    expect(cr.referencias).toEqual(["10.1234/AbC", "Fulano 2001"]);
    expect(chaveReferencia("https://doi.org/10.1234/ABC.")).toBe("doi:10.1234/abc");
    expect(chaveReferencia("10.1234/abc")).toBe(chaveReferencia("DOI 10.1234/ABC"));
  });
});

import { resolverRotulosOpenAlex } from "../src/core/apis";
describe("rótulos das referências do OpenAlex", () => {
  it("busca em lotes só as mais citadas e usa Autor (ano)", async () => {
    const regs = [reg("A", 2020, 1, ["W1", "W2"]), reg("B", 2021, 1, ["W1", "W3"]), reg("C", 2022, 1, ["W1", "W2"])];
    const chamadas: string[] = [];
    const falso = (async (u: URL) => { chamadas.push(String(u)); return { ok: true, json: async () => ({ results: [{ id: "https://openalex.org/W1", display_name: "Origem", publication_year: 1952, authorships: [{ author: { display_name: "Jean Piaget" } }] }, { id: "https://openalex.org/W2", display_name: "Outro", publication_year: 1975, authorships: [{ author: { display_name: "Fischbein, E." } }] }] }) }; }) as unknown as typeof fetch;
    const r = await resolverRotulosOpenAlex(regs, 10, { buscar: falso });
    expect(chamadas).toHaveLength(1);
    expect(chamadas[0]).toContain("W1%7CW2"); // W3 só aparece uma vez e fica de fora
    expect(r).toEqual({ W1: "Piaget (1952)", W2: "Fischbein (1975)" });
  });
  it("devolve vazio se a API falhar", async () => {
    const r = await resolverRotulosOpenAlex([reg("A", 2020, 1, ["W1"]), reg("B", 2020, 1, ["W1"])], 5, { buscar: (async () => ({ ok: false })) as unknown as typeof fetch });
    expect(r).toEqual({});
  });
});
