<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { PALETAS, css, type RGB } from "@ui/paletas";
import { limites, pesosRelativos, raioItem, tamanhoRotulo } from "@ui/desenho";
import { REGISTROS, analiseDeReferencia, fmtNum, truncar, useLab } from "../lib/lab";

const props = withDefaults(defineProps<{ altura?: number }>(), { altura: 500 });

type Tipo = "palavras-chave" | "coautoria" | "acoplamento";
const TIPOS: Record<Tipo, { nome: string; min: number; max: number; nota: string }> = {
  "palavras-chave": {
    nome: "Palavras-chave",
    min: 3,
    max: 45,
    nota: "Cada ligação é o número de documentos em que as duas palavras-chave aparecem juntas.",
  },
  coautoria: {
    nome: "Coautoria de autores",
    min: 2,
    max: 60,
    nota: "Cada ligação é o número de documentos assinados em conjunto pelos dois autores.",
  },
  acoplamento: {
    nome: "Acoplamento de documentos",
    min: 2,
    max: 60,
    nota: "Cada ligação é o número de referências citadas em comum pelos dois documentos.",
  },
};
const tipo = ref<Tipo>("palavras-chave");

const { cfg, mapa, calculando, erro } = useLab({
  analise: "palavras-chave",
  minOcorrencias: TIPOS["palavras-chave"].min,
  maxItens: TIPOS["palavras-chave"].max,
});

function trocarTipo(t: Tipo) {
  if (t === tipo.value) return;
  tipo.value = t;
  cfg.analise = t;
  cfg.minOcorrencias = TIPOS[t].min;
  cfg.maxItens = TIPOS[t].max;
  cfg.anoDe = null;
  cfg.anoAte = null;
  hover.value = null;
}

const W = 1040;
const A = computed(() => props.altura);
const paleta = PALETAS.Tinta as RGB[];

type Modo = "no" | "aresta" | "caminho" | "componente";
const modo = ref<Modo>("no");
const noSel = ref<number | null>(null);
const arestaSel = ref<{ k: number; a: number; b: number; forca: number } | null>(null);
const compSel = ref(0);
const origem = ref<number | null>(null);
const destino = ref<number | null>(null);
const hover = ref<{ tipo: "no" | "aresta"; i: number } | null>(null);

interface Grafo {
  grau: number[];
  forcaTotal: number[];
  adj: { j: number; forca: number; link: number }[][];
  comp: number[];
  componentes: { itens: number[]; links: number[] }[];
  forcaMax: number;
}

const grafo = computed<Grafo | null>(() => {
  const m = mapa.value;
  if (!m || !m.itens.length) return null;
  const n = m.itens.length;
  const grau = new Array<number>(n).fill(0);
  const forcaTotal = new Array<number>(n).fill(0);
  const adj: { j: number; forca: number; link: number }[][] = Array.from({ length: n }, () => []);
  m.links.forEach((l, k) => {
    if (!(l.forca > 0)) return;
    grau[l.a]++;
    grau[l.b]++;
    forcaTotal[l.a] += l.forca;
    forcaTotal[l.b] += l.forca;
    adj[l.a].push({ j: l.b, forca: l.forca, link: k });
    adj[l.b].push({ j: l.a, forca: l.forca, link: k });
  });
  const compRaw = new Array<number>(n).fill(-1);
  const grupos: number[][] = [];
  for (let i = 0; i < n; i++) {
    if (compRaw[i] >= 0) continue;
    const g = grupos.length;
    const fila = [i];
    compRaw[i] = g;
    for (let h = 0; h < fila.length; h++) {
      const v = fila[h];
      for (const e of adj[v]) if (compRaw[e.j] < 0) { compRaw[e.j] = g; fila.push(e.j); }
    }
    grupos.push(fila);
  }
  const ordem = grupos.map((itens, g) => ({ itens, g })).sort((a, b) => b.itens.length - a.itens.length);
  const comp = new Array<number>(n).fill(0);
  const componentes = ordem.map((o, novo) => {
    o.itens.forEach((i) => (comp[i] = novo));
    return { itens: [...o.itens].sort((a, b) => (m.itens[b].pesos[m.nomesPesos[0]] ?? 0) - (m.itens[a].pesos[m.nomesPesos[0]] ?? 0)), links: [] as number[] };
  });
  m.links.forEach((l, k) => {
    if (comp[l.a] === comp[l.b]) componentes[comp[l.a]].links.push(k);
  });
  return { grau, forcaTotal, adj, comp, componentes, forcaMax: Math.max(...m.links.map((l) => l.forca), 1) };
});

const pesos = computed(() => {
  const m = mapa.value;
  if (!m) return [];
  const nome = m.nomesPesos[0];
  return m.itens.map((it) => (nome ? it.pesos[nome] ?? 0 : 1));
});
const nrm = computed(() => pesosRelativos(pesos.value));
const raioDe = (i: number) => Math.max(5, raioItem(nrm.value[i] ?? 0, 0.55, 0.92));
const tamDe = (i: number) => Math.max(9.5, tamanhoRotulo(nrm.value[i] ?? 0, 0.5, 0.78));
const corDoNo = (i: number) => {
  const c = mapa.value?.itens[i]?.cluster;
  return c === undefined ? "#64748b" : css(paleta[(c - 1) % paleta.length]);
};

const pos = computed<[number, number][]>(() => {
  const m = mapa.value;
  if (!m) return [];
  const b = limites(m);
  const mx = 92;
  const my = 54;
  const pw = W - 2 * mx;
  const ph = Math.max(120, A.value - 2 * my);
  const px = Math.min(pw / Math.max(1e-9, b.x1 - b.x0), ph / Math.max(1e-9, b.y1 - b.y0));
  const cx = (b.x0 + b.x1) / 2;
  const cy = (b.y0 + b.y1) / 2;
  return m.itens.map((it): [number, number] => [W / 2 + ((it.x ?? 0) - cx) * px, A.value / 2 - ((it.y ?? 0) - cy) * px]);
});

const opcoesItens = computed(() =>
  (mapa.value?.itens ?? [])
    .map((it, i) => ({ i, rotulo: it.rotulo }))
    .sort((a, b) => a.rotulo.localeCompare(b.rotulo, "pt-BR")),
);

function parPadrao(): [number, number] {
  const g = grafo.value;
  if (!g) return [0, 0];
  const comp0 = g.componentes[0]?.itens ?? [];
  if (comp0.length < 2) return [comp0[0] ?? 0, comp0[0] ?? 0];
  let best: [number, number] = [comp0[0], comp0[1]];
  let bestD = -1;
  for (const s of comp0) {
    const dist = new Array<number>(g.grau.length).fill(-1);
    dist[s] = 0;
    const fila = [s];
    for (let h = 0; h < fila.length; h++) {
      const v = fila[h];
      for (const e of g.adj[v]) if (dist[e.j] < 0) { dist[e.j] = dist[v] + 1; fila.push(e.j); }
    }
    for (const v of comp0) if (dist[v] > bestD) { bestD = dist[v]; best = [s, v]; }
  }
  return best;
}

function resetSelecao() {
  noSel.value = null;
  arestaSel.value = null;
  compSel.value = 0;
  const [a, b] = parPadrao();
  origem.value = a;
  destino.value = b;
}

watch(mapa, () => resetSelecao(), { immediate: true });

function selecionarMaiorAresta() {
  const m = mapa.value;
  if (!m || !m.links.length) return;
  let best = 0;
  m.links.forEach((l, k) => {
    if (l.forca > m.links[best].forca) best = k;
  });
  const l = m.links[best];
  arestaSel.value = { k: best, a: l.a, b: l.b, forca: l.forca };
}

function mudarModo(m: Modo) {
  modo.value = m;
  hover.value = null;
  if (m === "no") {
    arestaSel.value = null;
  } else if (m === "aresta") {
    noSel.value = null;
    if (!arestaSel.value) selecionarMaiorAresta();
  } else if (m === "caminho") {
    if (origem.value === null || destino.value === null) {
      const [a, b] = parPadrao();
      origem.value = a;
      destino.value = b;
    }
  } else {
    const total = grafo.value?.componentes.length ?? 1;
    compSel.value = Math.min(compSel.value, Math.max(0, total - 1));
  }
}

function selecionarNo(i: number) {
  if (modo.value === "caminho") {
    if (origem.value === null || destino.value !== null) {
      origem.value = i;
      destino.value = null;
    } else if (i !== origem.value) {
      destino.value = i;
    } else {
      origem.value = i;
      destino.value = null;
    }
  } else if (modo.value === "componente") {
    compSel.value = grafo.value?.comp[i] ?? 0;
  } else {
    modo.value = "no";
    arestaSel.value = null;
    noSel.value = i;
  }
}

function selecionarAresta(k: number) {
  const l = mapa.value?.links[k];
  if (!l) return;
  modo.value = "aresta";
  noSel.value = null;
  arestaSel.value = { k, a: l.a, b: l.b, forca: l.forca };
}

const caminho = computed<{ nos: number[]; links: number[]; custo: number; forcaMin: number } | null>(() => {
  const m = mapa.value;
  const g = grafo.value;
  const o = origem.value;
  const d = destino.value;
  if (!m || !g || o === null || d === null || o === d) return null;
  const n = m.itens.length;
  const dist = new Array<number>(n).fill(Infinity);
  const prevNo = new Array<number>(n).fill(-1);
  const prevLink = new Array<number>(n).fill(-1);
  const feito = new Array<boolean>(n).fill(false);
  dist[o] = 0;
  for (let it = 0; it < n; it++) {
    let v = -1;
    let melhor = Infinity;
    for (let i = 0; i < n; i++) if (!feito[i] && dist[i] < melhor) { melhor = dist[i]; v = i; }
    if (v < 0 || v === d) break;
    feito[v] = true;
    for (const e of g.adj[v]) {
      const nd = dist[v] + 1 / e.forca;
      if (nd < dist[e.j] - 1e-12) {
        dist[e.j] = nd;
        prevNo[e.j] = v;
        prevLink[e.j] = e.link;
      }
    }
  }
  if (!Number.isFinite(dist[d])) return null;
  const nos: number[] = [d];
  const links: number[] = [];
  let atual = d;
  while (atual !== o) {
    const p = prevNo[atual];
    if (p < 0) return null;
    links.push(prevLink[atual]);
    nos.push(p);
    atual = p;
  }
  nos.reverse();
  links.reverse();
  const forcaMin = Math.min(...links.map((k) => m.links[k].forca));
  return { nos, links, custo: dist[d], forcaMin };
});

const destaque = computed<{ nos: Set<number> | null; arestas: Set<number> | null }>(() => {
  const m = mapa.value;
  const g = grafo.value;
  if (!m || !g) return { nos: null, arestas: null };
  if (modo.value === "no") {
    if (noSel.value === null || !m.itens[noSel.value]) return { nos: null, arestas: null };
    const ns = new Set<number>([noSel.value]);
    const ls = new Set<number>();
    for (const e of g.adj[noSel.value]) {
      ns.add(e.j);
      ls.add(e.link);
    }
    return { nos: ns, arestas: ls };
  }
  if (modo.value === "aresta") {
    const a = arestaSel.value;
    if (!a) return { nos: null, arestas: null };
    return { nos: new Set([a.a, a.b]), arestas: new Set([a.k]) };
  }
  if (modo.value === "caminho") {
    const p = caminho.value;
    if (p) return { nos: new Set(p.nos), arestas: new Set(p.links) };
    const es = new Set<number>();
    if (origem.value !== null) es.add(origem.value);
    if (destino.value !== null) es.add(destino.value);
    return es.size ? { nos: es, arestas: new Set<number>() } : { nos: null, arestas: null };
  }
  const c = g.componentes[compSel.value];
  if (!c) return { nos: null, arestas: null };
  return { nos: new Set(c.itens), arestas: new Set(c.links) };
});

const anelNos = computed<Set<number>>(() => {
  const s = new Set<number>();
  if (modo.value === "no" && noSel.value !== null) s.add(noSel.value);
  if (modo.value === "aresta" && arestaSel.value) {
    s.add(arestaSel.value.a);
    s.add(arestaSel.value.b);
  }
  if (modo.value === "caminho" && caminho.value) {
    s.add(caminho.value.nos[0]);
    s.add(caminho.value.nos[caminho.value.nos.length - 1]);
  }
  return s;
});

const nos = computed(() => {
  const m = mapa.value;
  if (!m) return [];
  const p = pos.value;
  const dz = destaque.value;
  return m.itens.map((it, i) => {
    const [x, y] = p[i] ?? [0, 0];
    const emFoco = !dz.nos || dz.nos.has(i);
    return {
      i,
      x,
      y,
      r: raioDe(i),
      cor: corDoNo(i),
      op: emFoco ? 1 : 0.2,
      rotulo: it.rotulo,
      cluster: it.cluster,
      anel: anelNos.value.has(i),
    };
  });
});

const arestas = computed(() => {
  const m = mapa.value;
  const g = grafo.value;
  if (!m || !g) return [];
  const p = pos.value;
  const dz = destaque.value;
  const ativo = dz.arestas !== null;
  return m.links
    .map((l, k) => {
      const [x1, y1] = p[l.a] ?? [0, 0];
      const [x2, y2] = p[l.b] ?? [0, 0];
      const dx = x2 - x1;
      const dy = y2 - y1;
      const qx = (x1 + x2) / 2 - dy * 0.14;
      const qy = (y1 + y2) / 2 + dx * 0.14;
      const d = `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${qx.toFixed(1)} ${qy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      const midX = x1 / 4 + qx / 2 + x2 / 4;
      const midY = y1 / 4 + qy / 2 + y2 / 4;
      const emFoco = dz.arestas ? dz.arestas.has(k) : false;
      const base = 0.7 + 2.1 * Math.sqrt(l.forca / g.forcaMax);
      return {
        k,
        d,
        midX,
        midY,
        a: l.a,
        b: l.b,
        forca: l.forca,
        cor: emFoco ? "#0b6e8a" : "#9aa6b2",
        w: emFoco ? base + 0.7 : base,
        op: ativo ? (emFoco ? 0.95 : 0.06) : 0.5,
      };
    })
    .sort((u, v) => u.w - v.w);
});

interface Rotulo {
  i: number;
  txt: string;
  x: number;
  y: number;
  tam: number;
  anchor: "middle" | "start" | "end";
  op: number;
  peso: number;
}

const rotulos = computed<Rotulo[]>(() => {
  const m = mapa.value;
  if (!m) return [];
  const p = pos.value;
  const dz = destaque.value;
  const ordem = m.itens
    .map((_, i) => i)
    .sort((a, b) => Number(anelNos.value.has(b)) - Number(anelNos.value.has(a)) || (dz.nos ? Number(dz.nos.has(b)) - Number(dz.nos.has(a)) : 0) || nrm.value[b] - nrm.value[a]);
  const caixas: [number, number, number, number][] = [];
  const out: Rotulo[] = [];
  const colide = (x0: number, y0: number, x1: number, y1: number) => caixas.some(([a, b, c, d]) => x0 < c && x1 > a && y0 < d && y1 > b);
  for (const i of ordem) {
    const emFoco = !dz.nos || dz.nos.has(i);
    if (!emFoco) continue;
    const [x, y] = p[i] ?? [0, 0];
    const r = raioDe(i);
    const tam = anelNos.value.has(i) ? Math.max(11, tamDe(i)) : tamDe(i);
    const txt = truncar(m.itens[i].rotulo, 30);
    const w = txt.length * tam * 0.55 + 6;
    const h = tam + 2;
    const tentativas: [number, number, "middle" | "start" | "end"][] = [
      [x, y + r + tam * 0.9, "middle"],
      [x, y - r - 3, "middle"],
      [x + r + 5, y + tam * 0.32, "start"],
      [x - r - 5, y + tam * 0.32, "end"],
    ];
    const prioridade = anelNos.value.has(i);
    for (const [tx, ty, anchor] of tentativas) {
      const x0 = anchor === "middle" ? tx - w / 2 : anchor === "end" ? tx - w : tx;
      const x1 = x0 + w;
      const y0 = ty - h + 3;
      const y1 = ty + 3;
      if (x0 < 4 || x1 > W - 4 || y0 < 2 || y1 > A.value - 2) continue;
      if (colide(x0, y0, x1, y1)) continue;
      caixas.push([x0, y0, x1, y1]);
      out.push({ i, txt, x: tx, y: ty, tam, anchor, op: 1, peso: anelNos.value.has(i) || prioridade ? 700 : 400 });
      break;
    }
  }
  return out;
});

const dica = computed(() => {
  const m = mapa.value;
  const g = grafo.value;
  const h = hover.value;
  if (!m || !g || !h) return null;
  if (h.tipo === "no") {
    const it = m.itens[h.i];
    const [x, y] = pos.value[h.i] ?? [0, 0];
    if (!it) return null;
    const linhas: { k: string; v: string }[] = [];
    if (it.cluster !== undefined) linhas.push({ k: "Cluster", v: String(it.cluster) });
    for (const nome of m.nomesPesos) if (it.pesos[nome] !== undefined) linhas.push({ k: nome, v: fmtNum(it.pesos[nome]) });
    linhas.push({ k: "Grau", v: `${g.grau[h.i]} ligações` });
    linhas.push({ k: "Força total", v: fmtNum(g.forcaTotal[h.i]) });
    return { xPct: (x / W) * 100, yPct: (y / A.value) * 100, titulo: it.rotulo, linhas, esquerda: x > W * 0.68, abaixo: y < 96 };
  }
  const l = m.links[h.i];
  if (!l) return null;
  const [x1, y1] = pos.value[l.a] ?? [0, 0];
  const [x2, y2] = pos.value[l.b] ?? [0, 0];
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  return {
    xPct: (mx / W) * 100,
    yPct: (my / A.value) * 100,
    titulo: `${m.itens[l.a].rotulo} × ${m.itens[l.b].rotulo}`,
    linhas: [
      { k: "Força", v: fmtNum(l.forca) },
      { k: "Clusters", v: `${m.itens[l.a].cluster ?? "—"} e ${m.itens[l.b].cluster ?? "—"}` },
    ],
    esquerda: mx > W * 0.68,
    abaixo: my < 96,
  };
});

const itemNo = computed(() => {
  const m = mapa.value;
  return m && noSel.value !== null ? m.itens[noSel.value] ?? null : null;
});
const vizinhosNo = computed(() => {
  const m = mapa.value;
  const g = grafo.value;
  const s = noSel.value;
  if (!m || !g || s === null) return [];
  return g.adj[s]
    .slice()
    .sort((a, b) => b.forca - a.forca)
    .slice(0, 8)
    .map((e) => ({ i: e.j, forca: e.forca, rotulo: m.itens[e.j].rotulo }));
});
const ligacaoMaisForteDoNo = computed(() => {
  const v = vizinhosNo.value[0];
  return v ? { rotulo: v.rotulo, forca: v.forca } : null;
});
const itemAresta = computed(() => {
  const m = mapa.value;
  const a = arestaSel.value;
  if (!m || !a) return null;
  return { a: m.itens[a.a], b: m.itens[a.b], forca: a.forca };
});
const percentualForca = computed(() => {
  const g = grafo.value;
  const a = arestaSel.value;
  if (!g || !a) return 0;
  return Math.round((a.forca / g.forcaMax) * 100);
});
const compDoNo = computed(() => {
  const g = grafo.value;
  const s = noSel.value;
  if (!g || s === null || !g.componentes[g.comp[s]]) return null;
  return g.componentes[g.comp[s]];
});
const componenteSel = computed(() => grafo.value?.componentes[compSel.value] ?? null);
const mesmoItem = computed(() => origem.value !== null && origem.value === destino.value);

function mudarSelect(lado: "origem" | "destino", ev: Event) {
  const v = (ev.target as HTMLSelectElement).value;
  const n = v === "" ? null : Number(v);
  if (lado === "origem") origem.value = n;
  else destino.value = n;
  hover.value = null;
}

function clicouFundo() {
  hover.value = null;
  if (modo.value === "no") noSel.value = null;
  else if (modo.value === "aresta") arestaSel.value = null;
}

const stats = computed(() => {
  const g = grafo.value;
  const m = mapa.value;
  return {
    itens: m?.itens.length ?? 0,
    links: m?.links.length ?? 0,
    componentes: g?.componentes.length ?? 0,
    grauMedio: g && g.grau.length ? (2 * m!.links.length) / g.grau.length : 0,
    maior: g?.componentes[0]?.itens.length ?? 0,
  };
});

const descricoes: Record<Modo, string> = {
  no: "Nó é cada item do mapa — um círculo. O tamanho é o peso; a cor é o cluster. Clique em um círculo para ver peso, grau, força total e vizinhos.",
  aresta: "Aresta é cada ligação entre dois itens. A espessura é a força. Clique em uma linha para ver os dois itens e a força que os une.",
  caminho: "Caminho é a sequência de ligações entre dois itens. A distância de cada ligação é 1 ÷ força; o caminho destacado é o de menor custo. Use os menus ou clique em dois itens.",
  componente: "Componente é um grupo de itens ligados entre si por algum caminho. Itens sem ligação não entram no mapa, e componentes separados não têm caminho entre si. Clique em um item ou em um chip para destacar um componente.",
};

const notaForca = computed(() => TIPOS[tipo.value].nota);
const opcoesTipo = (Object.keys(TIPOS) as Tipo[]).map((id) => ({ id, nome: TIPOS[id].nome }));
</script>

<template>
  <div class="lab lab-elementos">
    <div class="lab-topo">
      <div class="lab-grupo" role="group" aria-label="Elemento da rede">
        <button type="button" class="lab-chip" :class="{ ativo: modo === 'no' }" :aria-pressed="modo === 'no'" @click="mudarModo('no')">Nó</button>
        <button type="button" class="lab-chip" :class="{ ativo: modo === 'aresta' }" :aria-pressed="modo === 'aresta'" @click="mudarModo('aresta')">Aresta</button>
        <button type="button" class="lab-chip" :class="{ ativo: modo === 'caminho' }" :aria-pressed="modo === 'caminho'" @click="mudarModo('caminho')">Caminho</button>
        <button type="button" class="lab-chip" :class="{ ativo: modo === 'componente' }" :aria-pressed="modo === 'componente'" @click="mudarModo('componente')">Componente</button>
      </div>
    </div>

    <div class="lab-controles el-tipos">
      <span class="lab-rot">Rede</span>
      <div class="lab-grupo" role="group" aria-label="Tipo de rede">
        <button
          v-for="t in opcoesTipo"
          :key="t.id"
          type="button"
          class="lab-chip"
          :class="{ ativo: tipo === t.id }"
          :aria-pressed="tipo === t.id"
          @click="trocarTipo(t.id)"
        >
          {{ t.nome }}
        </button>
      </div>
      <label class="lab-range lab-range-topo">
        <span class="lab-rot">{{ analiseDeReferencia(cfg.analise) ? "Mín. de citações" : "Mín. de ocorrências" }}</span>
        <input v-model.number="cfg.minOcorrencias" type="range" min="1" max="6" step="1" />
        <output>{{ cfg.minOcorrencias }}</output>
      </label>
    </div>

    <p class="lab-descricao">{{ descricoes[modo] }}</p>

    <div v-if="modo === 'caminho'" class="el-controles">
      <label class="lab-select">
        <span class="lab-rot">De</span>
        <select :value="origem ?? ''" @change="mudarSelect('origem', $event)">
          <option value="">Escolha…</option>
          <option v-for="o in opcoesItens" :key="o.i" :value="o.i">{{ o.rotulo }}</option>
        </select>
      </label>
      <label class="lab-select">
        <span class="lab-rot">Para</span>
        <select :value="destino ?? ''" @change="mudarSelect('destino', $event)">
          <option value="">Escolha…</option>
          <option v-for="o in opcoesItens" :key="o.i" :value="o.i">{{ o.rotulo }}</option>
        </select>
      </label>
      <span class="lab-nota">A distância soma 1 ÷ força em cada ligação; é a mesma usada na intermediação.</span>
    </div>

    <div v-else-if="modo === 'componente'" class="el-controles el-componentes">
      <button
        v-for="(c, k) in grafo?.componentes ?? []"
        :key="k"
        type="button"
        class="lab-cluster"
        :class="{ ativo: compSel === k }"
        :aria-pressed="compSel === k"
        :title="k === 0 ? 'Maior componente' : `Componente ${k + 1}`"
        @click="compSel = k"
      >
        {{ k === 0 ? "Maior" : "Componente " + (k + 1) }}
        <small>{{ c.itens.length }} {{ c.itens.length === 1 ? "item" : "itens" }}</small>
      </button>
    </div>

    <div class="el-palco">
      <div v-if="!mapa || !mapa.itens.length" class="palco-vazio">
        {{ calculando ? "Calculando a rede…" : "Nenhum item atende a esses critérios. Reduza o mínimo de ocorrências." }}
      </div>
      <template v-else>
        <svg
          class="el-svg"
          :viewBox="`0 0 ${W} ${A}`"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label="Rede de palavras-chave interativa: escolha nó, aresta, caminho ou componente para explorar os elementos da rede"
          @click="clicouFundo"
        >
          <rect x="0" y="0" :width="W" :height="A" fill="#ffffff" />

          <g class="el-arestas">
            <path
              v-for="a in arestas"
              :key="'v' + a.k"
              :d="a.d"
              fill="none"
              :stroke="a.cor"
              :stroke-width="a.w"
              :stroke-opacity="a.op"
              stroke-linecap="round"
            />
          </g>

          <g class="el-arestas-hit">
            <path
              v-for="a in arestas"
              :key="'h' + a.k"
              :d="a.d"
              fill="none"
              stroke="transparent"
              stroke-width="14"
              pointer-events="stroke"
              style="cursor: pointer"
              @pointerenter="hover = { tipo: 'aresta', i: a.k }"
              @pointerleave="hover?.tipo === 'aresta' && hover.i === a.k && (hover = null)"
              @click.stop="selecionarAresta(a.k)"
            >
              <title>{{ mapa.itens[a.a].rotulo }} × {{ mapa.itens[a.b].rotulo }}: {{ fmtNum(a.forca) }}</title>
            </path>
          </g>

          <g class="el-nos">
            <g v-for="n in nos" :key="n.i" :transform="`translate(${n.x.toFixed(2)} ${n.y.toFixed(2)})`">
              <circle v-if="n.anel" :r="n.r + 4.5" fill="none" stroke="#0b6e8a" stroke-width="2.2" />
              <circle :r="n.r" :fill="n.cor" :fill-opacity="n.op" :stroke="n.op < 1 ? '#ffffff' : undefined" stroke-width="0.8" />
              <circle
                :r="Math.max(13, n.r + 7)"
                fill="transparent"
                tabindex="0"
                role="button"
                :aria-label="`${n.rotulo}${n.cluster !== undefined ? ', cluster ' + n.cluster : ''}`"
                style="cursor: pointer"
                @pointerenter="hover = { tipo: 'no', i: n.i }"
                @pointerleave="hover?.tipo === 'no' && hover.i === n.i && (hover = null)"
                @focus="hover = { tipo: 'no', i: n.i }"
                @blur="hover?.tipo === 'no' && hover.i === n.i && (hover = null)"
                @click.stop="selecionarNo(n.i)"
                @keydown.enter.prevent="selecionarNo(n.i)"
                @keydown.space.prevent="selecionarNo(n.i)"
              />
            </g>
          </g>

          <g class="el-rotulos" style="pointer-events: none">
            <text
              v-for="r in rotulos"
              :key="r.i"
              :x="r.x"
              :y="r.y"
              :text-anchor="r.anchor"
              :font-size="r.tam"
              :font-weight="r.peso"
              :fill="r.peso === 700 ? '#0b2430' : '#263744'"
            >
              {{ r.txt }}
            </text>
          </g>
        </svg>

        <div
          v-if="dica"
          class="palco-dica el-dica"
          :class="{ 'dica-esquerda': dica.esquerda, 'dica-abaixo': dica.abaixo }"
          :style="{ left: dica.xPct + '%', top: dica.yPct + '%' }"
          role="status"
        >
          <strong>{{ dica.titulo }}</strong>
          <span v-for="l in dica.linhas" :key="l.k"><i>{{ l.k }}</i> {{ l.v }}</span>
        </div>
      </template>
    </div>

    <div class="lab-rodape">
      <div class="lab-stats" aria-live="polite">
        <span><b>{{ stats.itens }}</b> itens</span>
        <span><b>{{ stats.links }}</b> ligações</span>
        <span><b>{{ stats.componentes }}</b> {{ stats.componentes === 1 ? "componente" : "componentes" }}</span>
        <span v-if="stats.componentes === 1" class="lab-nota">todos os itens estão ligados entre si</span>
        <span>grau médio <b>{{ fmtNum(stats.grauMedio) }}</b></span>
        <span v-if="calculando" class="lab-calc">recalculando…</span>
        <span v-if="erro" class="lab-erro">{{ erro }}</span>
      </div>
    </div>

    <div class="el-painel" aria-live="polite">
      <template v-if="modo === 'no'">
        <template v-if="itemNo">
          <div class="lab-detalhe-topo">
            <span class="lab-detalhe-cor" :style="{ background: corDoNo(noSel!) }" />
            <strong>{{ itemNo.rotulo }}</strong>
            <span class="lab-detalhe-meta">
              <template v-if="itemNo.cluster !== undefined">Cluster {{ itemNo.cluster }} · </template>
              <template v-for="(v, k) in itemNo.pesos" :key="k">{{ k }}: <b>{{ fmtNum(v) }}</b> · </template>
              <template v-for="(v, k) in itemNo.pontuacoes" :key="k">{{ k }}: <b>{{ fmtNum(v) }}</b> · </template>
            </span>
            <button type="button" class="lab-fechar" aria-label="Limpar seleção" @click="noSel = null">×</button>
          </div>
          <dl class="el-metricas">
            <div>
              <dt>Grau</dt>
              <dd>{{ grafo?.grau[noSel!] ?? 0 }}</dd>
              <small>nº de ligações do item</small>
            </div>
            <div>
              <dt>Força total</dt>
              <dd>{{ fmtNum(grafo?.forcaTotal[noSel!] ?? 0) }}</dd>
              <small>soma das forças das ligações</small>
            </div>
            <div v-if="ligacaoMaisForteDoNo">
              <dt>Ligação mais forte</dt>
              <dd>{{ fmtNum(ligacaoMaisForteDoNo.forca) }}</dd>
              <small>com {{ ligacaoMaisForteDoNo.rotulo }}</small>
            </div>
            <div>
              <dt>Componente</dt>
              <dd>{{ compDoNo?.itens.length ?? 0 }}</dd>
              <small>itens no mesmo grupo ligado</small>
            </div>
          </dl>
          <div v-if="vizinhosNo.length" class="lab-detalhe-linha">
            <span class="lab-detalhe-rot">Ligado a:</span>
            <button v-for="v in vizinhosNo" :key="v.i" type="button" class="lab-vizinho" @click="noSel = v.i">
              {{ v.rotulo }} <small>{{ fmtNum(v.forca) }}</small>
            </button>
          </div>
        </template>
        <p v-else class="el-instrucao">
          Clique em um item do mapa. O círculo selecionado e seus vizinhos ficam destacados; os demais esmaecem.
        </p>
      </template>

      <template v-else-if="modo === 'aresta'">
        <template v-if="itemAresta && arestaSel">
          <div class="lab-detalhe-topo">
            <span class="lab-detalhe-cor" :style="{ background: '#0b6e8a' }" />
            <strong>{{ itemAresta.a.rotulo }} × {{ itemAresta.b.rotulo }}</strong>
            <button type="button" class="lab-fechar" aria-label="Limpar seleção" @click="arestaSel = null">×</button>
          </div>
          <dl class="el-metricas">
            <div>
              <dt>Força da ligação</dt>
              <dd>{{ fmtNum(itemAresta.forca) }}</dd>
              <small>{{ notaForca }}</small>
            </div>
            <div>
              <dt>Força relativa</dt>
              <dd>{{ percentualForca }}%</dd>
              <small>da ligação mais forte do mapa</small>
            </div>
            <div>
              <dt>Cluster de {{ itemAresta.a.rotulo }}</dt>
              <dd>{{ itemAresta.a.cluster ?? "—" }}</dd>
              <small>peso: {{ fmtNum(itemAresta.a.pesos[mapa?.nomesPesos[0] ?? ""] ?? 0) }}</small>
            </div>
            <div>
              <dt>Cluster de {{ itemAresta.b.rotulo }}</dt>
              <dd>{{ itemAresta.b.cluster ?? "—" }}</dd>
              <small>peso: {{ fmtNum(itemAresta.b.pesos[mapa?.nomesPesos[0] ?? ""] ?? 0) }}</small>
            </div>
          </dl>
          <div class="lab-detalhe-linha">
            <span class="lab-detalhe-rot">Trocar de aresta:</span>
            <button type="button" class="lab-btn lab-btn-mini" @click="selecionarMaiorAresta">Ver a ligação mais forte</button>
            <button type="button" class="lab-vizinho" @click="modo = 'no'; noSel = arestaSel!.a; arestaSel = null">Ver o nó {{ itemAresta.a.rotulo }}</button>
            <button type="button" class="lab-vizinho" @click="modo = 'no'; noSel = arestaSel!.b; arestaSel = null">Ver o nó {{ itemAresta.b.rotulo }}</button>
          </div>
        </template>
        <p v-else class="el-instrucao">
          Clique em uma linha do mapa. Se preferir, comece pela ligação mais forte:
          <button type="button" class="lab-btn lab-btn-mini" @click="selecionarMaiorAresta">Ver a ligação mais forte</button>
        </p>
      </template>

      <template v-else-if="modo === 'caminho'">
        <template v-if="mesmoItem">
          <p class="el-instrucao">Origem e destino são o mesmo item. Escolha dois itens diferentes para ver o caminho entre eles.</p>
        </template>
        <template v-else-if="caminho">
          <div class="el-caminho">
            <template v-for="(n, k) in caminho.nos" :key="n">
              <button type="button" class="lab-vizinho" :title="`Cluster ${mapa?.itens[n].cluster ?? '—'}`" @click="modo = 'no'; noSel = n">{{ mapa?.itens[n].rotulo }}</button>
              <span v-if="k < caminho.nos.length - 1" class="el-seta" aria-hidden="true">→</span>
            </template>
          </div>
          <dl class="el-metricas">
            <div>
              <dt>Ligações no caminho</dt>
              <dd>{{ caminho.links.length }}</dd>
              <small>{{ caminho.links.length === 1 ? "ligação direta" : "saltos entre itens" }}</small>
            </div>
            <div>
              <dt>Distância</dt>
              <dd>{{ fmtNum(caminho.custo, 3) }}</dd>
              <small>soma de 1 ÷ força em cada ligação</small>
            </div>
            <div>
              <dt>Ligação mais fraca do caminho</dt>
              <dd>{{ fmtNum(caminho.forcaMin) }}</dd>
              <small>força mínima percorrida</small>
            </div>
          </dl>
        </template>
        <p v-else-if="origem === null || destino === null" class="el-instrucao">
          Escolha a origem e o destino nos menus acima, ou clique em dois itens do mapa.
        </p>
        <p v-else class="el-instrucao">
          <strong>{{ mapa?.itens[origem]?.rotulo }}</strong> e <strong>{{ mapa?.itens[destino]?.rotulo }}</strong> estão em componentes diferentes: não existe caminho
          entre eles, só ligando itens de outra análise ou reduzindo o mínimo de ocorrências.
        </p>
      </template>

      <template v-else>
        <template v-if="componenteSel">
          <div class="lab-detalhe-topo">
            <span class="lab-detalhe-cor" :style="{ background: '#0b6e8a' }" />
            <strong>{{ compSel === 0 ? "Maior componente" : "Componente " + (compSel + 1) }}</strong>
            <span class="lab-detalhe-meta">{{ componenteSel.itens.length }} {{ componenteSel.itens.length === 1 ? "item" : "itens" }} · {{ componenteSel.links.length }} {{ componenteSel.links.length === 1 ? "ligação" : "ligações" }} · {{ stats.componentes }} {{ stats.componentes === 1 ? "componente" : "componentes" }} no mapa</span>
          </div>
          <div class="lab-detalhe-linha">
            <span class="lab-detalhe-rot">Itens:</span>
            <button
              v-for="i in componenteSel.itens.slice(0, 12)"
              :key="i"
              type="button"
              class="lab-vizinho"
              @click="modo = 'no'; noSel = i"
            >
              {{ mapa?.itens[i].rotulo }}
            </button>
            <span v-if="componenteSel.itens.length > 12" class="lab-nota">e mais {{ componenteSel.itens.length - 12 }} itens</span>
          </div>
          <p v-if="stats.componentes === 1" class="el-instrucao">
            Nesta rede todos os itens estão ligados entre si: há um só componente. Troque para Coautoria de autores ou Acoplamento de documentos
            no controle Rede para ver vários componentes.
          </p>
        </template>
        <p v-else class="el-instrucao">Nenhum item para mostrar neste componente.</p>
      </template>
    </div>

    <p class="lab-nota el-nota">
      {{ TIPOS[tipo].nome }} · amostra de {{ REGISTROS.length }} documentos. Itens abaixo do mínimo de {{ cfg.minOcorrencias }} ficam de fora.
      Em coautoria, documentos com mais de 25 autores são ignorados; no acoplamento, entram só documentos com referências citadas.
    </p>
  </div>
</template>
