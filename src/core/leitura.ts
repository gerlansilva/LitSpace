import type { Item, Link, Mapa } from "./tipos";

/** Remove BOM e normaliza quebras de linha. */
function limpar(texto: string): string {
  return texto.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
}

/** Detecta o separador (tab, ponto e vírgula ou vírgula) pela linha de cabeçalho. */
export function detectarSeparador(linha: string): string {
  const tabs = (linha.match(/\t/g) ?? []).length;
  const pv = (linha.match(/;/g) ?? []).length;
  const vg = (linha.match(/,/g) ?? []).length;
  if (tabs >= pv && tabs >= vg && tabs > 0) return "\t";
  if (pv >= vg && pv > 0) return ";";
  if (vg > 0) return ",";
  return "\t";
}

/** Divide uma linha respeitando campos entre aspas duplas. */
export function dividirLinha(linha: string, sep: string): string[] {
  const campos: string[] = [];
  let atual = "";
  let aspas = false;
  for (let i = 0; i < linha.length; i++) {
    const c = linha[i];
    if (aspas) {
      if (c === '"') {
        if (linha[i + 1] === '"') {
          atual += '"';
          i++;
        } else aspas = false;
      } else atual += c;
    } else if (c === '"') aspas = true;
    else if (c === sep) {
      campos.push(atual);
      atual = "";
    } else atual += c;
  }
  campos.push(atual);
  return campos;
}

function linhasNaoVazias(texto: string): string[] {
  return limpar(texto)
    .split("\n")
    .filter((l) => l.trim() !== "");
}

function numero(v: string | undefined): number | undefined {
  if (v === undefined || v.trim() === "") return undefined;
  const n = Number(v.trim().replace(",", "."));
  return Number.isFinite(n) ? n : undefined;
}

/** Lê um arquivo de mapa do VOSviewer (colunas: id, label, x, y, cluster, weight<...>, score<...>...). */
export function lerArquivoMapa(texto: string): { itens: Item[]; nomesPesos: string[]; nomesPontuacoes: string[] } {
  const linhas = linhasNaoVazias(texto);
  if (linhas.length === 0) throw new Error("Arquivo de mapa vazio.");
  const sep = detectarSeparador(linhas[0]);
  const cab = dividirLinha(linhas[0], sep).map((c) => c.trim().toLowerCase());

  const col = (nome: string) => cab.indexOf(nome);
  const iId = col("id");
  const iRotulo = col("label");
  if (iId < 0 && iRotulo < 0) throw new Error("O arquivo de mapa precisa de uma coluna 'id' ou 'label'.");

  const colunasPeso: { nome: string; i: number }[] = [];
  const colunasPont: { nome: string; i: number }[] = [];
  const original = dividirLinha(linhas[0], sep).map((c) => c.trim());
  original.forEach((c, i) => {
    const m = /^(weight|score)(?:<(.*)>)?$/i.exec(c);
    if (!m) return;
    const tipo = m[1].toLowerCase();
    const nome = m[2] ?? (tipo === "weight" ? "Peso" : "Pontuação");
    (tipo === "weight" ? colunasPeso : colunasPont).push({ nome, i });
  });
  const iPesoNorm = col("normalized weight");
  if (iPesoNorm >= 0) colunasPeso.push({ nome: "Peso normalizado", i: iPesoNorm });

  const [iSub, iDesc, iUrl, iX, iY, iCl, iR, iG, iB] = [
    "sublabel",
    "description",
    "url",
    "x",
    "y",
    "cluster",
    "red",
    "green",
    "blue",
  ].map(col);

  const itens: Item[] = [];
  for (const linha of linhas.slice(1)) {
    const c = dividirLinha(linha, sep);
    const id = (iId >= 0 ? c[iId] : c[iRotulo])?.trim() ?? "";
    const item: Item = {
      id,
      rotulo: (iRotulo >= 0 ? c[iRotulo] : id)?.trim() ?? id,
      pesos: {},
      pontuacoes: {},
    };
    if (iSub >= 0 && c[iSub]) item.subrotulo = c[iSub];
    if (iDesc >= 0 && c[iDesc]) item.descricao = c[iDesc];
    if (iUrl >= 0 && c[iUrl]) item.url = c[iUrl];
    if (iX >= 0 && iY >= 0) {
      item.x = numero(c[iX]);
      item.y = numero(c[iY]);
    }
    if (iCl >= 0) {
      const cl = numero(c[iCl]);
      if (cl !== undefined) item.cluster = Math.round(cl);
    }
    if (iR >= 0 && iG >= 0 && iB >= 0) {
      const rgb = [c[iR], c[iG], c[iB]].map(numero);
      if (rgb.every((v) => v !== undefined)) item.rgb = rgb as [number, number, number];
    }
    for (const { nome, i } of colunasPeso) {
      const v = numero(c[i]);
      if (v !== undefined) item.pesos[nome] = Math.max(0, v);
    }
    for (const { nome, i } of colunasPont) {
      const v = numero(c[i]);
      if (v !== undefined) item.pontuacoes[nome] = v;
    }
    itens.push(item);
  }
  return {
    itens,
    nomesPesos: colunasPeso.map((c) => c.nome),
    nomesPontuacoes: colunasPont.map((c) => c.nome),
  };
}

/**
 * Lê um arquivo de rede (formato esparso: id1 id2 [força]; ou completo: matriz de adjacência
 * com os IDs na primeira coluna). Links duplicados somam; a rede é não direcionada.
 */
export function lerArquivoRede(texto: string, indicePorId: Map<string, number>): Link[] {
  const linhas = linhasNaoVazias(texto);
  if (linhas.length === 0) return [];
  const sep = detectarSeparador(linhas[0]);
  const primeira = dividirLinha(linhas[0], sep);
  const completo = primeira.length > 3;
  const acumulado = new Map<number, number>();
  const chave = (a: number, b: number, n: number) => (a < b ? a * n + b : b * n + a);
  const n = indicePorId.size;

  const somar = (a: number, b: number, f: number) => {
    if (a === b || !(f > 0)) return;
    const k = chave(a, b, n);
    acumulado.set(k, (acumulado.get(k) ?? 0) + f);
  };

  if (!completo) {
    for (const linha of linhas) {
      const c = dividirLinha(linha, sep);
      const a = indicePorId.get(c[0].trim());
      const b = indicePorId.get(c[1]?.trim() ?? "");
      if (a === undefined || b === undefined) continue;
      somar(a, b, c[2] !== undefined ? (numero(c[2]) ?? 1) : 1);
    }
  } else {
    const ids = linhas.map((l) => dividirLinha(l, sep)[0].trim());
    const m = new Map<string, number>();
    linhas.forEach((l, i) => {
      const c = dividirLinha(l, sep);
      for (let j = 1; j < c.length; j++) m.set(`${i}:${j - 1}`, numero(c[j]) ?? 0);
    });
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const f = ((m.get(`${i}:${j}`) ?? 0) + (m.get(`${j}:${i}`) ?? 0)) / 2;
        const a = indicePorId.get(ids[i]);
        const b = indicePorId.get(ids[j]);
        if (a !== undefined && b !== undefined) somar(a, b, f);
      }
    }
  }

  const links: Link[] = [];
  for (const [k, forca] of acumulado) {
    links.push({ a: Math.floor(k / n), b: k % n, forca });
  }
  links.sort((x, y) => y.forca - x.forca || x.a - y.a || x.b - y.b);
  return links;
}

/** Diz se o texto parece um arquivo de mapa (tem cabeçalho com id/label) ou de rede. */
export function classificarArquivo(texto: string): "mapa" | "rede" {
  const primeira = linhasNaoVazias(texto)[0] ?? "";
  const sep = detectarSeparador(primeira);
  const campos = dividirLinha(primeira, sep).map((c) => c.trim().toLowerCase());
  return campos.includes("id") || campos.includes("label") ? "mapa" : "rede";
}

/** Monta um mapa a partir dos textos dos arquivos de mapa e (opcionalmente) de rede. */
export function montarMapa(textoMapa: string, textoRede?: string): Mapa {
  const { itens, nomesPesos, nomesPontuacoes } = lerArquivoMapa(textoMapa);
  const indicePorId = new Map<string, number>();
  itens.forEach((it, i) => indicePorId.set(it.id, i));
  const links = textoRede ? lerArquivoRede(textoRede, indicePorId) : [];
  const mapa: Mapa = { itens, links, nomesPesos: [...nomesPesos], nomesPontuacoes };
  adicionarPesosPadrao(mapa);
  return mapa;
}

/** Acrescenta os pesos padrão "Links" e "Força total dos links" quando há links. */
export function adicionarPesosPadrao(mapa: Mapa): void {
  if (mapa.links.length === 0) {
    if (mapa.nomesPesos.length === 0) {
      mapa.nomesPesos.push("Peso");
      for (const it of mapa.itens) it.pesos["Peso"] = 1;
    }
    return;
  }
  const nl = new Array<number>(mapa.itens.length).fill(0);
  const fl = new Array<number>(mapa.itens.length).fill(0);
  for (const l of mapa.links) {
    nl[l.a]++;
    nl[l.b]++;
    fl[l.a] += l.forca;
    fl[l.b] += l.forca;
  }
  mapa.itens.forEach((it, i) => {
    if (!("Links" in it.pesos)) it.pesos["Links"] = nl[i];
    if (!("Força total dos links" in it.pesos)) it.pesos["Força total dos links"] = fl[i];
  });
  for (const nome of ["Links", "Força total dos links"]) {
    if (!mapa.nomesPesos.includes(nome)) mapa.nomesPesos.push(nome);
  }
}

export function estatisticas(mapa: Mapa) {
  const clusters = new Set(mapa.itens.map((i) => i.cluster).filter((c): c is number => c !== undefined));
  return {
    itens: mapa.itens.length,
    clusters: clusters.size,
    links: mapa.links.length,
    forcaTotal: mapa.links.reduce((s, l) => s + l.forca, 0),
  };
}
