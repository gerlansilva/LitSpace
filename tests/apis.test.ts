import { describe, expect, it } from "vitest";
import { buscarCrossref, buscarOpenAlex, lerJsonApi, registroCrossref, resumoOpenAlex } from "../src/core/apis";

const resp = (corpo: unknown) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(corpo) } as Response);

describe("OpenAlex e Crossref", () => {
  it("reconstrói o resumo do índice invertido", () => {
    expect(resumoOpenAlex({ ensino: [0, 3], de: [1], estatística: [2] })).toBe("ensino de estatística ensino");
    expect(resumoOpenAlex(null)).toBe("");
  });
  it("converte item do Crossref", () => {
    const r = registroCrossref({ title: ["T"], abstract: "<jats:p>Olá &amp; mundo</jats:p>", author: [{ given: "Ana", family: "Silva" }], subject: ["Educação"], "container-title": ["Rev"], issued: { "date-parts": [[2004, 1]] }, "is-referenced-by-count": 6 });
    expect(r).toMatchObject({ titulo: "T", resumo: "Olá & mundo", autores: ["Silva, Ana"], fonte: "Rev", ano: 2004, citacoes: 6 });
  });
  it("lê JSON salvo das duas APIs", () => {
    expect(lerJsonApi(JSON.stringify({ results: [{ display_name: "A", publication_year: 2020 }] }))?.[0].titulo).toBe("A");
    expect(lerJsonApi(JSON.stringify({ message: { items: [{ title: ["B"] }] } }))?.[0].titulo).toBe("B");
    expect(lerJsonApi("texto livre")).toBeNull();
  });
  it("pagina OpenAlex até o máximo", async () => {
    let chamadas = 0;
    const f = ((u: URL) => {
      chamadas++;
      const pg = Number(u.searchParams.get("page"));
      return resp({ meta: { count: 5 }, results: pg === 1 ? [{ display_name: "a" }, { display_name: "b" }, { display_name: "c" }] : [{ display_name: "d" }, { display_name: "e" }] });
    }) as unknown as typeof fetch;
    const r = await buscarOpenAlex({ consulta: "x", max: 100, buscar: f });
    expect(r.length).toBe(5);
    expect(chamadas).toBe(2);
  });
  it("pagina Crossref por cursor", async () => {
    const cursores: string[] = [];
    const f = ((u: URL) => {
      const c = u.searchParams.get("cursor")!;
      cursores.push(c);
      return resp(c === "*" ? { message: { items: [{ title: ["a"] }], "next-cursor": "K1", "total-results": 2 } } : { message: { items: [{ title: ["b"] }], "next-cursor": "K2", "total-results": 2 } });
    }) as unknown as typeof fetch;
    const r = await buscarCrossref({ consulta: "x", max: 2, buscar: f });
    expect(r.map((x) => x.titulo)).toEqual(["a", "b"]);
    expect(cursores).toEqual(["*", "K1"]);
  });
});
