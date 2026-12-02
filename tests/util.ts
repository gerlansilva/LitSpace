import { readFileSync } from "node:fs";
import { join } from "node:path";
import { montarMapa } from "../src/core/leitura";

export const lerTexto = (nome: string) => readFileSync(join(__dirname, nome), "utf8");
export const mapaDiario = () => montarMapa(lerTexto("journal_map.txt"), lerTexto("journal_network_sparse.txt"));

/** Índice de Rand ajustado entre dois agrupamentos. */
export function iraj(a: number[], b: number[]): number {
  const n = a.length;
  const tab = new Map<string, number>();
  const ra = new Map<number, number>();
  const rb = new Map<number, number>();
  for (let i = 0; i < n; i++) {
    tab.set(`${a[i]}|${b[i]}`, (tab.get(`${a[i]}|${b[i]}`) ?? 0) + 1);
    ra.set(a[i], (ra.get(a[i]) ?? 0) + 1);
    rb.set(b[i], (rb.get(b[i]) ?? 0) + 1);
  }
  const c2 = (x: number) => (x * (x - 1)) / 2;
  const soma = (m: Map<unknown, number>) => [...m.values()].reduce((s, x) => s + c2(x), 0);
  const idx = soma(tab);
  const sa = soma(ra);
  const sb = soma(rb);
  const esperado = (sa * sb) / c2(n);
  return (idx - esperado) / ((sa + sb) / 2 - esperado);
}
