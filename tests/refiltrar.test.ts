import { describe, expect, it } from "vitest";
import { mapaBibliografico, type OpcoesBib, type Registro } from "../src/core/bibliografia";
import { comParametros, criarContador, herdarClusters, parametrosDe, refiltrar } from "../src/core/refiltrar";
import { agrupar, CLUSTER_PADRAO } from "../src/core/cluster";

const reg = (kw: string[], ano: number, extra: Partial<Registro> = {}): Registro => ({ titulo: kw.join(" "), resumo: kw.join(" ") + " texto", autores: ["A. Silva", "B. Souza"], palavrasAutor: kw, palavrasIndice: [], fonte: "R", ano, citacoes: 3, ...extra });
// "estatística" em todos; "ensino" em 6; "probabilidade" em 4; "letramento" em 3; "raro1" e "raro2" em 1 cada
const regs: Registro[] = [
  ...[0, 1, 2].map((k) => reg(["estatística", "ensino", "probabilidade", "letramento"], 2018 + k)),
  reg(["estatística", "ensino", "probabilidade"], 2021),
  ...[0, 1].map((k) => reg(["estatística", "ensino"], 2022 + k)),
  reg(["estatística", "ensino", "raro1"], 2024),
  reg(["estatística", "raro2"], 2024),
  reg(["estatística", "ensino", "letramento"], 2025),
];
const base: OpcoesBib = { analise: "palavras-chave", minOcorrencias: 1, maxItens: 100 };

describe("refiltrar: contagem barata", () => {
  it("bate com o número de itens do mapa quando ninguém fica isolado", () => {
    const cont = criarContador(regs, base);
    for (const min of [1, 2, 3, 4, 5, 9]) {
      const real = mapaBibliografico(regs, { ...base, minOcorrencias: min }).itens.length;
      expect(cont({ min, maxItens: 100, topPorAno: 0, fracao: 0.6, soMaior: false }).mostrados).toBe(real);
    }
  });
  it("tira os isolados e, se pedido, deixa só o maior conjunto, como o mapa real", () => {
    const rs = [reg(["a", "b"], 2020), reg(["a", "b"], 2020), reg(["c", "d", "e"], 2021), reg(["c", "d", "e"], 2021), reg(["f"], 2022), reg(["f"], 2022)];
    const cont = criarContador(rs, base);
    for (const soMaior of [false, true]) {
      const real = mapaBibliografico(rs, { ...base, soMaior }).itens.length;
      expect(cont({ min: 1, maxItens: 100, topPorAno: 0, fracao: 1, soMaior }).mostrados).toBe(real);
    }
    expect(cont({ min: 1, maxItens: 100, topPorAno: 0, fracao: 1, soMaior: false }).mostrados).toBe(5);
    expect(cont({ min: 1, maxItens: 100, topPorAno: 0, fracao: 1, soMaior: true }).mostrados).toBe(3);
  });
  it("respeita o máximo de itens e informa os elegíveis", () => {
    const r = criarContador(regs, base)({ min: 2, maxItens: 2, topPorAno: 0, fracao: 0.6, soMaior: false });
    expect(r).toEqual({ elegiveis: 4, mostrados: 2 });
    expect(criarContador(regs, base)({ min: 2, maxItens: 1, topPorAno: 0, fracao: 1, soMaior: false }).mostrados).toBe(0); // um item sozinho não tem ligação
  });
  it("mais frequentes por ano", () => {
    const cont = criarContador(regs, base);
    const real = mapaBibliografico(regs, { ...base, topPorAno: 1 }).itens.length;
    expect(cont({ min: 1, maxItens: 100, topPorAno: 1, fracao: 0.6, soMaior: false }).mostrados).toBe(real);
    expect(cont({ min: 1, maxItens: 100, topPorAno: 1, fracao: 0.6, soMaior: false }).mostrados).toBeLessThan(cont({ min: 1, maxItens: 100, topPorAno: 0, fracao: 0.6, soMaior: false }).mostrados);
  });
  it("acoplamento conta documentos com referências e citações mínimas", () => {
    const rs = [1, 2, 3, 4].map((k) => reg(["x"], 2020, { citacoes: k * 10, referencias: ["r1", "r2", k % 2 ? "r3" : "r4"] })).concat([reg(["x"], 2020, { citacoes: 99 })]);
    const cont = criarContador(rs, { ...base, analise: "acoplamento" });
    const real = (min: number, maxItens: number) => mapaBibliografico(rs, { ...base, analise: "acoplamento", minOcorrencias: min, maxItens }).itens.length;
    expect(cont({ min: 25, maxItens: 100, topPorAno: 0, fracao: 1, soMaior: false }).mostrados).toBe(real(25, 100));
    expect(cont({ min: 0, maxItens: 3, topPorAno: 0, fracao: 1, soMaior: false }).mostrados).toBe(real(0, 3));
    expect(real(25, 100)).toBe(2);
  });
  it("cocitação e termos também têm contador", () => {
    const rs = [reg(["x"], 2020, { referencias: ["a, 2000", "b, 2001"] }), reg(["y"], 2021, { referencias: ["a, 2000", "b, 2001", "c, 2002"] })];
    expect(criarContador(rs, { ...base, analise: "cocitacao" })({ min: 2, maxItens: 50, topPorAno: 0, fracao: 1, soMaior: false }).mostrados).toBe(2);
    const t = criarContador(regs, { ...base, analise: "termos", termos: { idioma: "pt", minOcorrencias: 1, fracao: 1, contagem: "binaria", maxPalavras: 1 } });
    const a = t({ min: 1, maxItens: 500, topPorAno: 0, fracao: 1, soMaior: false }).mostrados, b = t({ min: 4, maxItens: 500, topPorAno: 0, fracao: 1, soMaior: false }).mostrados;
    expect(a).toBeGreaterThan(b);
    expect(b).toBeGreaterThan(0);
  });
});

describe("refiltrar: recriar o mapa", () => {
  it("sobe a frequência mínima, mantém os documentos e atualiza a configuração", () => {
    const m = mapaBibliografico(regs, base);
    const p = { ...parametrosDe(m.config!), min: 3 };
    const n = refiltrar(m, p)!;
    expect(n.itens.length).toBeLessThan(m.itens.length);
    expect(n.itens.map((i) => i.rotulo).sort()).toEqual(["ensino", "estatística", "letramento", "probabilidade"]);
    expect(n.registros).toBe(regs);
    expect(n.config!.minOcorrencias).toBe(3);
    expect(m.config!.minOcorrencias).toBe(1); // o mapa antigo não muda (desfazer)
    expect(refiltrar(n, { ...parametrosDe(n.config!), min: 1 })!.itens.length).toBe(m.itens.length);
  });
  it("devolve null para mapas que não vêm de documentos", () => {
    const m = mapaBibliografico(regs, base);
    expect(refiltrar({ ...m, registros: undefined, config: undefined }, parametrosDe(base))).toBeNull();
  });
  it("nos termos, muda o mínimo e o máximo nos dois lugares", () => {
    const c: OpcoesBib = { ...base, analise: "termos", minOcorrencias: 2, maxItens: 50, termos: { idioma: "pt", minOcorrencias: 2, fracao: 0.6, contagem: "binaria", maxPalavras: 1 } };
    expect(parametrosDe(c)).toMatchObject({ min: 2, maxItens: 50, fracao: 0.6 });
    const n = comParametros(c, { ...parametrosDe(c), min: 5, maxItens: 30, fracao: 0.8 });
    expect(n).toMatchObject({ minOcorrencias: 5, maxItens: 30 });
    expect(n.termos).toMatchObject({ minOcorrencias: 5, maxItens: 30, fracao: 0.8, idioma: "pt" });
  });
  it("opções de poda e medida entram na configuração", () => {
    const n = comParametros(base, { ...parametrosDe(base), poda: "pathfinder", similaridade: "cosseno", soMaior: true, topPorAno: 2 });
    expect(n).toMatchObject({ poda: "pathfinder", similaridade: "cosseno", soMaior: true, topPorAno: 2 });
  });
});

describe("refiltrar: recorte por período", () => {
  it("mantém todos os documentos no mapa e só usa os do período na construção", () => {
    const m = mapaBibliografico(regs, { ...base, anoDe: 2021, anoAte: 2024 });
    // 2021 (1 doc), 2022 e 2023 (2 docs cada) e 2024 (2 docs, um com "raro1" e outro com "raro2")
    expect(m.registros).toBe(regs);
    expect(m.config).toMatchObject({ anoDe: 2021, anoAte: 2024 });
    expect(m.itens.map((i) => i.rotulo).sort()).toEqual(["ensino", "estatística", "probabilidade", "raro1", "raro2"]);
    expect(m.itens.every((i) => (i.docs ?? []).every((d) => regs[d].ano! >= 2021 && regs[d].ano! <= 2024))).toBe(true);
    const estat = m.itens.find((i) => i.rotulo === "estatística")!;
    expect(estat.pesos.Documentos).toBe(5);
    expect(estat.docs!.map((d) => regs[d].ano)).toEqual([2021, 2022, 2023, 2024, 2024]);
  });
  it("o contador respeita o período e bate com o mapa", () => {
    for (const [de, ate] of [[2021, 2024], [2018, 2020], [2024, 2024], [null, 2021], [2022, null]] as [number | null, number | null][]) {
      const cfg: OpcoesBib = { ...base, minOcorrencias: 2, ...(de !== null ? { anoDe: de } : {}), ...(ate !== null ? { anoAte: ate } : {}) };
      const real = mapaBibliografico(regs, cfg).itens.length;
      const r = criarContador(regs, cfg)({ min: 2, maxItens: 100, topPorAno: 0, fracao: 0.6, soMaior: false });
      expect(r.mostrados).toBe(real);
      expect(criarContador(regs, cfg)({ min: 1, maxItens: 100, topPorAno: 0, fracao: 0.6, soMaior: false }).elegiveis).toBeGreaterThanOrEqual(r.elegiveis);
    }
  });
  it("refiltrar troca o período e desfazer mantém o mapa original", () => {
    const m = mapaBibliografico(regs, { ...base, minOcorrencias: 2 });
    const n = refiltrar(m, { ...parametrosDe(m.config!), anoDe: 2021, anoAte: 2023 })!;
    expect(n.config).toMatchObject({ anoDe: 2021, anoAte: 2023 });
    expect(n.itens.every((i) => (i.docs ?? []).every((d) => regs[d].ano! <= 2023))).toBe(true);
    expect(m.config!.anoDe).toBeUndefined();
    const volta = refiltrar(n, { ...parametrosDe(n.config!), anoDe: null, anoAte: null })!;
    expect(volta.itens.map((i) => i.rotulo).sort()).toEqual(m.itens.map((i) => i.rotulo).sort());
    expect(volta.config!.anoDe).toBeUndefined();
  });
  it("coocorrência com top por ano e cocitação também respeitam o recorte", () => {
    const rs = regs.map((r, k) => ({ ...r, referencias: k < 6 ? ["comum, 2000", "outra, 2001", `unica${k}, 2002`] : ["comum, 2000"] }));
    for (const analise of ["palavras-chave", "cocitacao"] as const) {
      const cfg: OpcoesBib = { analise, minOcorrencias: 1, maxItens: 100, topPorAno: 2, anoDe: 2020, anoAte: 2023 };
      const m = mapaBibliografico(rs, cfg);
      expect(m.itens.length).toBeGreaterThan(0);
      for (const it of m.itens) for (const d of it.docs ?? []) expect(rs[d].ano!).toBeGreaterThanOrEqual(2020);
      expect(criarContador(rs, cfg)({ ...parametrosDe(cfg), min: 1, maxItens: 100, topPorAno: 2 }).mostrados).toBe(m.itens.length);
    }
  });
});

describe("refiltrar: clusters herdados", () => {
  it("o cluster novo herda o antigo com mais itens em comum", () => {
    const m = mapaBibliografico(regs, base);
    const cl = agrupar(m.itens.length, m.links, CLUSTER_PADRAO);
    m.itens.forEach((it, i) => (it.cluster = cl[i]));
    const n = { ...m, itens: m.itens.map((it) => ({ ...it, cluster: it.cluster !== undefined ? it.cluster + 7 : undefined })) };
    const h = herdarClusters(m, n);
    for (const it of n.itens) expect(h.get(it.cluster!)).toBe(it.cluster! - 7);
  });
  it("não herda quando os grupos quase não coincidem", () => {
    const mk = (rs: string[], c: number[]) => ({ itens: rs.map((r, i) => ({ id: String(i), rotulo: r, pesos: {}, pontuacoes: {}, cluster: c[i] })), links: [], nomesPesos: [], nomesPontuacoes: [] });
    expect(herdarClusters(mk(["a", "b"], [0, 0]), mk(["a", "x", "y", "z"], [3, 3, 3, 3])).size).toBe(0);
  });
});
