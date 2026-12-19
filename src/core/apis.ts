import { chaveReferencia, normalizarTipo, rotuloDocumento, type Registro } from "./bibliografia";

/** Reconstrói o resumo a partir do índice invertido do OpenAlex ({palavra: [posições]}). */
export function resumoOpenAlex(idx: Record<string, number[]> | null | undefined): string {
  if (!idx) return "";
  const pal: string[] = [];
  for (const [w, pos] of Object.entries(idx)) for (const p of pos) pal[p] = w;
  return pal.filter((x) => x !== undefined).join(" ");
}

interface TrabalhoOA {
  display_name?: string | null;
  title?: string | null;
  abstract_inverted_index?: Record<string, number[]> | null;
  authorships?: { author?: { display_name?: string } }[];
  keywords?: { display_name?: string }[];
  topics?: { display_name?: string }[];
  primary_location?: { source?: { display_name?: string } | null } | null;
  publication_year?: number | null;
  cited_by_count?: number | null;
  id?: string;
  referenced_works?: string[];
}

export function registroOpenAlex(w: TrabalhoOA): Registro {
  return {
    titulo: w.display_name ?? w.title ?? "",
    resumo: resumoOpenAlex(w.abstract_inverted_index),
    autores: (w.authorships ?? []).map((a) => a.author?.display_name ?? "").filter(Boolean),
    palavrasAutor: (w.keywords ?? []).map((k) => k.display_name ?? "").filter(Boolean),
    palavrasIndice: (w.topics ?? []).map((k) => k.display_name ?? "").filter(Boolean),
    fonte: w.primary_location?.source?.display_name ?? "",
    ano: w.publication_year ?? undefined,
    citacoes: w.cited_by_count ?? undefined,
    doi: ((w as { doi?: string }).doi ?? "").replace(/^https?:\/\/(dx\.)?doi\.org\//i, "") || undefined,
    tipo: normalizarTipo((w as { type?: string }).type),
    id: w.id ? w.id.replace(/^.*\//, "") : undefined,
    referencias: w.referenced_works?.length ? w.referenced_works.map((x) => x.replace(/^.*\//, "")) : undefined,
  };
}

interface ItemCR {
  title?: string[];
  abstract?: string;
  author?: { given?: string; family?: string; name?: string }[];
  subject?: string[];
  "container-title"?: string[];
  issued?: { "date-parts"?: (number | null)[][] };
  "is-referenced-by-count"?: number;
  reference?: { DOI?: string; unstructured?: string; key?: string }[];
}

const semTags = (s: string) => s.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();

export function registroCrossref(i: ItemCR): Registro {
  return {
    titulo: i.title?.[0] ?? "",
    resumo: i.abstract ? semTags(i.abstract) : "",
    autores: (i.author ?? []).map((a) => a.name ?? [a.family, a.given].filter(Boolean).join(", ")).filter(Boolean),
    palavrasAutor: [],
    palavrasIndice: i.subject ?? [],
    fonte: i["container-title"]?.[0] ?? "",
    ano: i.issued?.["date-parts"]?.[0]?.[0] ?? undefined,
    citacoes: i["is-referenced-by-count"],
    doi: (i as { DOI?: string }).DOI || undefined,
    tipo: normalizarTipo((i as { type?: string }).type),
    referencias: i.reference?.length ? i.reference.map((r) => r.DOI ?? r.unstructured ?? "").filter(Boolean) : undefined,
  };
}

/** Lê arquivos JSON salvos das duas APIs. */
export function lerJsonApi(texto: string): Registro[] | null {
  try {
    const j = JSON.parse(texto);
    if (Array.isArray(j?.results)) return j.results.map(registroOpenAlex);
    if (Array.isArray(j?.message?.items)) return j.message.items.map(registroCrossref);
  } catch {
    /* não é JSON */
  }
  return null;
}

type Progresso = (n: number, total: number) => void;
type Busca = typeof fetch;

export interface OpcoesBusca {
  consulta: string;
  max: number;
  email?: string;
  chave?: string;
  progresso?: Progresso;
  sinal?: AbortSignal;
  buscar?: Busca;
}

/** OpenAlex: paginação simples (até 10.000 resultados sem cursor). */
export async function buscarOpenAlex(o: OpcoesBusca): Promise<Registro[]> {
  const f = o.buscar ?? fetch;
  const max = Math.min(o.max, 10000);
  const porPagina = 200;
  const saida: Registro[] = [];
  const select = "id,doi,display_name,abstract_inverted_index,authorships,keywords,topics,primary_location,publication_year,cited_by_count,referenced_works,type";
  for (let pg = 1; saida.length < max; pg++) {
    const u = new URL("https://api.openalex.org/works");
    u.searchParams.set("search", o.consulta);
    u.searchParams.set("per-page", String(Math.min(porPagina, max - saida.length)));
    u.searchParams.set("page", String(pg));
    u.searchParams.set("select", select);
    if (o.email) u.searchParams.set("mailto", o.email);
    if (o.chave) u.searchParams.set("api_key", o.chave);
    const r = await f(u, { signal: o.sinal });
    if (!r.ok) throw new Error(`OpenAlex respondeu ${r.status}${r.status === 429 || r.status === 403 ? " (limite de uso ou chave necessária)" : ""}.`);
    const j = await r.json();
    const lote: TrabalhoOA[] = j.results ?? [];
    saida.push(...lote.map(registroOpenAlex));
    o.progresso?.(Math.min(saida.length, max), Math.min(j.meta?.count ?? max, max));
    if (lote.length === 0 || saida.length >= (j.meta?.count ?? Infinity)) break;
  }
  return saida.slice(0, max);
}

/** Crossref: paginação por cursor. */
export async function buscarCrossref(o: OpcoesBusca): Promise<Registro[]> {
  const f = o.buscar ?? fetch;
  const saida: Registro[] = [];
  let cursor = "*";
  const select = "DOI,title,abstract,author,subject,container-title,issued,is-referenced-by-count,reference,type";
  while (saida.length < o.max) {
    const u = new URL("https://api.crossref.org/works");
    u.searchParams.set("query", o.consulta);
    u.searchParams.set("rows", String(Math.min(1000, o.max - saida.length)));
    u.searchParams.set("cursor", cursor);
    u.searchParams.set("select", select);
    if (o.email) u.searchParams.set("mailto", o.email);
    const r = await f(u, { signal: o.sinal });
    if (!r.ok) throw new Error(`Crossref respondeu ${r.status}.`);
    const j = await r.json();
    const itens: ItemCR[] = j.message?.items ?? [];
    saida.push(...itens.map(registroCrossref));
    o.progresso?.(Math.min(saida.length, o.max), Math.min(j.message?.["total-results"] ?? o.max, o.max));
    cursor = j.message?.["next-cursor"];
    if (!itens.length || !cursor) break;
  }
  return saida.slice(0, o.max);
}

/**
 * Resolve rótulos legíveis (Autor (ano)) para as referências do OpenAlex mais citadas no conjunto.
 * Consulta em lotes de 50; em caso de falha devolve o que já obteve (os demais ficam com o identificador).
 */
export async function resolverRotulosOpenAlex(regs: Registro[], limite: number, o: { email?: string; chave?: string; sinal?: AbortSignal; buscar?: Busca; progresso?: Progresso } = {}): Promise<Record<string, string>> {
  const f = o.buscar ?? fetch;
  const cont = new Map<string, number>();
  for (const r of regs) for (const k of new Set((r.referencias ?? []).map(chaveReferencia))) if (/^W\d+$/.test(k)) cont.set(k, (cont.get(k) ?? 0) + 1);
  const ids = [...cont.entries()].filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1]).slice(0, limite).map(([k]) => k);
  const saida: Record<string, string> = {};
  for (let i = 0; i < ids.length; i += 50) {
    const lote = ids.slice(i, i + 50);
    const u = new URL("https://api.openalex.org/works");
    u.searchParams.set("filter", "openalex:" + lote.join("|"));
    u.searchParams.set("per-page", "50");
    u.searchParams.set("select", "id,display_name,publication_year,authorships");
    if (o.email) u.searchParams.set("mailto", o.email);
    if (o.chave) u.searchParams.set("api_key", o.chave);
    try {
      const r = await f(u, { signal: o.sinal });
      if (!r.ok) break;
      const j = await r.json();
      for (const w of (j.results ?? []) as TrabalhoOA[]) {
        const k = w.id ? w.id.replace(/^.*\//, "") : "";
        if (k) saida[k] = rotuloDocumento(registroOpenAlex(w));
      }
    } catch {
      break;
    }
    o.progresso?.(Math.min(i + 50, ids.length), ids.length);
  }
  return saida;
}
