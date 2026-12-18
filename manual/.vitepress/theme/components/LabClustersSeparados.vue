<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import MapaPalco from "./MapaPalco.vue";
import { limites, pesosRelativos, raioItem } from "@ui/desenho";
import { PALETAS, css, type RGB } from "@ui/paletas";
import type { Mapa } from "@core/tipos";
import { truncar, useLab } from "../lib/lab";

const { mapa, calculando, erro } = useLab({ analise: "palavras-chave", minOcorrencias: 3, maxItens: 45 });
const paleta = PALETAS.Tinta as RGB[];
const MW = 360;
const MH = 228;

const foco = ref<number | null>(null);
const selecionado = ref<number | null>(null);

const pesos = computed(() => {
  const m = mapa.value;
  if (!m) return [];
  const nome = m.nomesPesos[0];
  return m.itens.map((it) => (nome ? it.pesos[nome] ?? 0 : 1));
});
const nrm = computed(() => pesosRelativos(pesos.value));

interface MiniNo {
  x: number;
  y: number;
  r: number;
  cor: string;
  rotulo: string;
  rot: { x: number; y: number; txt: string; anchor: "middle" | "start" | "end" } | null;
}
interface MiniAresta {
  d: string;
  w: number;
  op: number;
}
interface Mini {
  c: number;
  cor: string;
  n: number;
  nLinks: number;
  top: string;
  arestas: MiniAresta[];
  nos: MiniNo[];
  sub: Mapa;
}

function subMapa(m: Mapa, c: number): { sub: Mapa; idx: number[] } {
  const idx = m.itens.map((_, i) => i).filter((i) => m.itens[i].cluster === c);
  const novo = new Map(idx.map((i, k) => [i, k]));
  const sub: Mapa = {
    itens: idx.map((i) => ({ ...m.itens[i] })),
    links: m.links
      .filter((l) => novo.has(l.a) && novo.has(l.b))
      .map((l) => ({ ...l, a: novo.get(l.a)!, b: novo.get(l.b)! })),
    nomesPesos: m.nomesPesos,
    nomesPontuacoes: m.nomesPontuacoes,
  };
  return { sub, idx };
}

const minis = computed<Mini[]>(() => {
  const m = mapa.value;
  if (!m) return [];
  const cs = [...new Set(m.itens.map((i) => i.cluster).filter((c): c is number => c !== undefined))].sort((a, b) => a - b);
  return cs.map((c) => {
    const { sub, idx } = subMapa(m, c);
    const cor = css(paleta[(c - 1) % paleta.length]);
    const b = limites(sub);
    const mx = 54;
    const my = 34;
    const pw = MW - 2 * mx;
    const ph = MH - 2 * my;
    const px = Math.min(pw / Math.max(1e-9, b.x1 - b.x0), ph / Math.max(1e-9, b.y1 - b.y0));
    const cx = (b.x0 + b.x1) / 2;
    const cy = (b.y0 + b.y1) / 2;
    const pos = sub.itens.map((it): [number, number] => [MW / 2 + ((it.x ?? 0) - cx) * px, MH / 2 - ((it.y ?? 0) - cy) * px]);

    const fMax = Math.max(...sub.links.map((l) => l.forca), 1);
    const arestas: MiniAresta[] = sub.links.map((l) => {
      const [x1, y1] = pos[l.a];
      const [x2, y2] = pos[l.b];
      return {
        d: `M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}`,
        w: 0.7 + 2.1 * Math.sqrt(l.forca / fMax),
        op: 0.3,
      };
    });

    const ordem = sub.itens
      .map((_, k) => k)
      .sort((a, b2) => (sub.itens[b2].pesos[sub.nomesPesos[0]] ?? 0) - (sub.itens[a].pesos[sub.nomesPesos[0]] ?? 0));
    const raios = sub.itens.map((_, k) => Math.max(3, Math.min(9, raioItem(nrm.value[idx[k]] ?? 0, 0.5, 0.62))));
    const caixas: [number, number, number, number][] = [];
    const colide = (x0: number, y0: number, x1: number, y1: number) => caixas.some(([a, b2, c2, d2]) => x0 < c2 && x1 > a && y0 < d2 && y1 > b2);

    const rotulos = new Map<number, MiniNo["rot"]>();
    ordem.forEach((k, posOrdem) => {
      if (posOrdem >= 7) return;
      const [x, y] = pos[k];
      const r = raios[k];
      const txt = truncar(sub.itens[k].rotulo, 22);
      const fs = 10;
      const w = txt.length * fs * 0.54 + 4;
      const h = fs + 2;
      const tentativas: [number, number, "middle" | "start" | "end"][] = [
        [x, y + r + 11, "middle"],
        [x, y - r - 4, "middle"],
        [x + r + 4, y + 3.5, "start"],
        [x - r - 4, y + 3.5, "end"],
      ];
      for (const [tx, ty, anchor] of tentativas) {
        const x0 = anchor === "middle" ? tx - w / 2 : anchor === "end" ? tx - w : tx;
        const x1 = x0 + w;
        const y0 = ty - h + 2;
        const y1 = ty + 2;
        if (x0 < 2 || x1 > MW - 2 || y0 < 2 || y1 > MH - 2) continue;
        if (colide(x0, y0, x1, y1)) continue;
        caixas.push([x0, y0, x1, y1]);
        rotulos.set(k, { x: tx, y: ty, txt, anchor });
        break;
      }
    });

    const nos: MiniNo[] = sub.itens.map((it, k) => ({
      x: pos[k][0],
      y: pos[k][1],
      r: raios[k],
      cor,
      rotulo: it.rotulo,
      rot: rotulos.get(k) ?? null,
    }));
    const top = sub.itens[ordem[0]]?.rotulo ?? "";
    return { c, cor, n: sub.itens.length, nLinks: sub.links.length, top, arestas, nos, sub };
  });
});

watch(mapa, () => {
  foco.value = null;
  selecionado.value = null;
});

const miniFoco = computed(() => (foco.value !== null ? minis.value.find((x) => x.c === foco.value) ?? null : null));
const totalLinksInternos = computed(() => minis.value.reduce((s, x) => s + x.nLinks, 0));

function alternar(c: number) {
  foco.value = foco.value === c ? null : c;
  selecionado.value = null;
}

function aoEsc(ev: KeyboardEvent) {
  if (ev.key === "Escape" && foco.value !== null) {
    foco.value = null;
    selecionado.value = null;
  }
}
onMounted(() => window.addEventListener("keydown", aoEsc));
onBeforeUnmount(() => window.removeEventListener("keydown", aoEsc));
</script>

<template>
  <div class="lab lab-separados">
    <p class="lab-descricao">
      Cada quadro mostra um cluster ampliado, só com os itens e as ligações internas. Clique em um quadro para vê-lo no mapa grande; clique de novo, em
      <em>Mostrar todos</em> ou pressione <kbd>Esc</kbd> para voltar.
    </p>

    <div v-if="calculando && !mapa" class="colab-carregando">Calculando os clusters…</div>
    <div v-else-if="erro" class="palco-vazio">{{ erro }}</div>
    <template v-else-if="mapa && mapa.itens.length">
      <section v-if="miniFoco" class="separados-foco" aria-label="Cluster ampliado">
        <header class="separados-foco-topo">
          <span class="separados-ponto" :style="{ background: miniFoco.cor }" />
          <strong>Cluster {{ miniFoco.c }}</strong>
          <small>{{ miniFoco.n }} itens · {{ miniFoco.nLinks }} ligações internas · maior item: {{ miniFoco.top }}</small>
          <button type="button" class="lab-btn lab-btn-mini" @click="alternar(miniFoco.c)">Mostrar todos</button>
        </header>
        <MapaPalco
          :mapa="miniFoco.sub"
          vista="rede"
          :rotulos="true"
          :halos="true"
          paleta="Tinta"
          :altura="430"
          :selecionado="selecionado"
          @selecionar="selecionado = $event"
        />
      </section>

      <div class="separados-grade-lab">
        <button
          v-for="mi in minis"
          :key="mi.c"
          type="button"
          class="separados-item"
          :class="{ ativo: foco === mi.c }"
          :aria-pressed="foco === mi.c"
          :aria-label="`Cluster ${mi.c}, ${mi.n} itens. Clique para ampliar.`"
          @click="alternar(mi.c)"
        >
          <span class="separados-cab">
            <i :style="{ background: mi.cor }" />
            <strong>Cluster {{ mi.c }}</strong>
            <small>{{ mi.n }} itens · {{ mi.nLinks }} ligações internas</small>
          </span>
          <svg class="separados-svg" :viewBox="`0 0 ${MW} ${MH}`" role="img" :aria-label="`Mapa do cluster ${mi.c}`">
            <rect x="0" y="0" :width="MW" :height="MH" fill="#ffffff" />
            <path
              v-for="(a, k) in mi.arestas"
              :key="k"
              :d="a.d"
              fill="none"
              :stroke="mi.cor"
              :stroke-width="a.w"
              :stroke-opacity="a.op"
              stroke-linecap="round"
            />
            <g v-for="(n, k) in mi.nos" :key="k" :transform="`translate(${n.x.toFixed(1)} ${n.y.toFixed(1)})`">
              <circle :r="n.r" :fill="n.cor" fill-opacity="0.82" stroke="#ffffff" stroke-width="0.8">
                <title>{{ n.rotulo }}</title>
              </circle>
            </g>
            <text
              v-for="(n, k) in mi.nos.filter((x) => x.rot)"
              :key="'r' + k"
              :x="n.rot!.x"
              :y="n.rot!.y"
              :text-anchor="n.rot!.anchor"
              font-size="10"
              fill="#263744"
              style="pointer-events: none"
            >
              {{ n.rot!.txt }}
            </text>
          </svg>
          <span class="separados-maior">maior item: {{ mi.top }}</span>
        </button>
      </div>
    </template>

    <div class="lab-rodape">
      <div class="lab-stats" aria-live="polite">
        <span><b>{{ mapa?.itens.length ?? 0 }}</b> itens</span>
        <span><b>{{ minis.length }}</b> clusters</span>
        <span><b>{{ totalLinksInternos }}</b> ligações internas</span>
        <span><b>{{ mapa?.links.length ?? 0 }}</b> ligações no mapa</span>
      </div>
    </div>

    <p class="lab-nota">
      Palavras-chave da amostra, mínimo 3. As ligações entre clusters diferentes aparecem no mapa completo, mas não nos quadros separados. No aplicativo, cada
      quadro também é exportado em PNG, SVG e CSV do cluster.
    </p>
  </div>
</template>
