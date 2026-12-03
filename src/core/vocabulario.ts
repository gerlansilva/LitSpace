/**
 * Vocabulário controlado do mapa: apelidos (variantes de um mesmo item) e exclusões.
 *
 * Formato dos textos (um por linha; linhas vazias e as que começam com // são ignoradas):
 *   apelidos:  principal#variante1#variante2
 *   exclusões: termo exato; dados* = começa com; *dados = termina com; *dados* = contém
 * A comparação ignora maiúsculas, acentos e espaços repetidos.
 */
export interface Vocabulario {
  /** forma normalizada da variante → rótulo principal (como digitado) */
  apelidos: Map<string, string>;
  excluir: Set<string>;
  curingas: { prefixo?: string; sufixo?: string; contem?: string }[];
}

export const normalizarTermo = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

const linhasUteis = (t: string) => t.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("//"));

export function lerVocabulario(apelidosTexto = "", excluirTexto = ""): Vocabulario {
  const apelidos = new Map<string, string>();
  for (const l of linhasUteis(apelidosTexto)) {
    const [principal, ...vars] = l.split("#").map((p) => p.trim()).filter(Boolean);
    if (!principal) continue;
    for (const v of vars) apelidos.set(normalizarTermo(v), principal);
  }
  const excluir = new Set<string>();
  const curingas: Vocabulario["curingas"] = [];
  for (const l of linhasUteis(excluirTexto)) {
    const ini = l.startsWith("*");
    const fim = l.endsWith("*");
    const miolo = normalizarTermo(l.replace(/^\*|\*$/g, ""));
    if (!miolo) continue;
    if (fim && !ini) curingas.push({ prefixo: miolo });
    else if (ini && !fim) curingas.push({ sufixo: miolo });
    else if (ini && fim) curingas.push({ contem: miolo });
    else excluir.add(miolo);
  }
  return { apelidos, excluir, curingas };
}

export const vocabularioVazio = (v?: Vocabulario) => !v || (v.apelidos.size === 0 && v.excluir.size === 0 && v.curingas.length === 0);

/** Rótulo a usar para o termo, ou null se ele estiver excluído. Apelido vale antes da exclusão do apelido, e a exclusão vale sobre o principal. */
export function aplicarVocabulario(v: Vocabulario | undefined, termo: string): string | null {
  if (!v) return termo;
  const principal = v.apelidos.get(normalizarTermo(termo)) ?? termo;
  const n = normalizarTermo(principal);
  if (v.excluir.has(n)) return null;
  for (const c of v.curingas) {
    if (c.contem !== undefined ? n.includes(c.contem) : c.prefixo !== undefined ? n.startsWith(c.prefixo) : n.endsWith(c.sufixo!)) return null;
  }
  return principal;
}
