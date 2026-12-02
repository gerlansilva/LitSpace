/// <reference lib="webworker" />
import { calcularLayout, type OpcoesLayout } from "./layout";
import type { Link } from "./tipos";

export interface PedidoLayout {
  n: number;
  links: Link[];
  opcoes: Partial<OpcoesLayout>;
}

self.onmessage = (e: MessageEvent<PedidoLayout>) => {
  const { n, links, opcoes } = e.data;
  try {
    const r = calcularLayout(n, links, opcoes);
    (self as unknown as Worker).postMessage({ ok: true, x: r.x, y: r.y }, [r.x.buffer, r.y.buffer]);
  } catch (err) {
    (self as unknown as Worker).postMessage({ ok: false, erro: String(err) });
  }
};
