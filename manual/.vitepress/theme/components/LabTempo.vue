<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { mapaBibliografico, type OpcoesBib } from "@core/bibliografia";
import { agrupar } from "@core/cluster";
import type { Mapa } from "@core/tipos";
import { PALETAS, css, type RGB } from "@ui/paletas";
import { ANOS, REGISTROS, fmtNum, truncar } from "../lib/lab";

const m = mapaBibliografico(REGISTROS, {
  analise: "palavras-chave",
  minOcorrencias: 3,
  maxItens: 60,
} as OpcoesBib);
const cl = agrupar(m.itens.length, m.links, { resolucao: 1, semente: 0, inicios: 10, tamanhoMinimo: 1, juntarPequenos: true });
m.itens.forEach((it, i) => (it.cluster = cl[i]));

const a0 = ANOS[0];
const a1 = ANOS[ANOS.length - 1];
const totalPorAno = ANOS.map((a) => REGISTROS.filter((r) => r.ano === a).length);
const porAno = m.itens.map((it) => {
  const v = new Array<number>(ANOS.length).fill(0);
  for (const d of it.docs ?? []) {
    const a = REGISTROS[d]?.ano;
    if (a !== undefined) v[a - a0]++;
  }
  return v;
});
const media = porAno.map((v) => {
  const t = v.reduce((x, y) => x + y, 0);
  return t ? v.reduce((s, c, k) => s + c * ANOS[k], 0) / t : null;
});
const peso = (i: number) => m.itens[i].pesos[m.nomesPesos[0]] ?? 1;
const primeiro = (i: number) => {
  const k = porAno[i].findIndex((n) => n > 0);
  return k < 0 ? Infinity : ANOS[k];
};

const paleta = PALETAS.Tinta as RGB[];
const clusters = [...new Set(m.itens.map((i) => i.cluster).filter((c): c is number => c !== undefined))].sort((a, b) => a - b);
const corDe = (c: number) => css(paleta[(c - 1) % paleta.length]);

const porCluster = ref(14);
const clusterFoco = ref<number | null>(null);
const bolhaSel = ref<{ i: number; ano: number; n: number } | null>(null);
const bolhaHover = ref<{ i: number; ano: number; n: number } | null>(null);

const W = 1100;
const ml = 220;
const mr = 28;
const topo = 36;
const lin = 20;
const gapFaixa = 8;

const bandas = computed(() => {
  const lim = porCluster.value;
  const out: { c: number; idx: number[]; y0: number; alt: number; cor: string; total: number }[] = [];
  let y = topo;
  for (const c of clusters) {
    const todos = m.itens
      .map((_, i) => i)
      .filter((i) => m.itens[i].cluster === c && media[i] !== null);
    if (!todos.length) continue;
    const idx = todos
      .sort((p, q) => peso(q) - peso(p))
      .slice(0, lim)
      .sort((p, q) => primeiro(p) - primeiro(q) || peso(q) - peso(p));
    const alt = 30 + idx.length * lin;
    out.push({ c, idx, y0: y, alt, cor: corDe(c), total: todos.length });
    y += alt + gapFaixa;
  }
  return out;
});

const H = computed(() => {
  const bs = bandas.value;
  return bs.length ? bs[bs.length - 1].y0 + bs[bs.length - 1].alt + 12 : 260;
});

const maxN = computed(() => Math.max(1, ...bandas.value.flatMap((f) => f.idx.flatMap((i) => porAno[i]))));
const raio = (n: number) => 2.4 + 5.4 * Math.sqrt(n / maxN.value);

const xDe = (ano: number) => ml + ((ano - a0 + 0.5) / (a1 - a0 + 1)) * (W - ml - mr);
const passo = Math.max(1, Math.ceil((a1 - a0 + 1) / 16));
const ticks = computed(() => {
  const out: { ano: number; x: number }[] = [];
  for (let a = a0; a <= a1; a += passo) out.push({ ano: a, x: xDe(a) });
  return out;
});

interface Bolha {
  i: number;
  ano: number;
  n: number;
  x: number;
  y: number;
  r: number;
  cor: string;
}

const conteudo = computed(() =>
  bandas.value.map((f) => {
    const itens = f.idx.map((i, k) => {
      const yy = f.y0 + 28 + k * lin + lin / 2 - 2;
      const bolhas: Bolha[] = [];
      porAno[i].forEach((n, j) => {
        if (n > 0) bolhas.push({ i, ano: ANOS[j], n, x: xDe(ANOS[j]), y: yy, r: Math.max(2.2, raio(n)), cor: f.cor });
      });
      const ativos = porAno[i].map((n, j) => (n > 0 ? ANOS[j] : null)).filter((a): a is number => a !== null);
      const ini = ativos[0] ?? ANOS[0];
      const fim = ativos[ativos.length - 1] ?? ANOS[0];
      return { i, yy, rotulo: truncar(m.itens[i].rotulo, 30), bolhas, ini, fim };
    });
    return { ...f, itens };
  }),
);

const textoFoco = computed(() => {
  const b = bolhaHover.value ?? bolhaSel.value;
  if (!b) return `Passe o mouse ou toque em uma bolha: cada bolha mostra quantos documentos do item saíram naquele ano. Total do corpus: ${REGISTROS.length} documentos entre ${a0} e ${a1}.`;
  const t = totalPorAno[ANOS.indexOf(b.ano)] ?? 0;
  const pct = t ? Math.round((b.n / t) * 100) : 0;
  return `${m.itens[b.i].rotulo} em ${b.ano}: ${b.n} ${b.n === 1 ? "documento" : "documentos"} (${pct}% dos ${t} documentos do ano).`;
});

const maxMedia = computed(() => Math.max(...media.filter((v): v is number => v !== null), 1));
const fmtAno = (v: number) => fmtNum(v, 1);

function fixar(b: Bolha) {
  if (bolhaSel.value && bolhaSel.value.i === b.i && bolhaSel.value.ano === b.ano) bolhaSel.value = null;
  else bolhaSel.value = { i: b.i, ano: b.ano, n: b.n };
}

function aoEsc(ev: KeyboardEvent) {
  if (ev.key !== "Escape") return;
  clusterFoco.value = null;
  bolhaSel.value = null;
}
onMounted(() => window.addEventListener("keydown", aoEsc));
onBeforeUnmount(() => window.removeEventListener("keydown", aoEsc));
</script>

<template>
  <div class="lab lab-tempo">
    <div class="lab-topo">
      <div class="lab-grupo" role="group" aria-label="Clusters">
        <button
          v-for="f in bandas"
          :key="f.c"
          type="button"
          class="lab-cluster"
          :class="{ ativo: clusterFoco === f.c }"
          :aria-pressed="clusterFoco === f.c"
          @click="clusterFoco = clusterFoco === f.c ? null : f.c"
        >
          <i :style="{ background: f.cor }" />
          Cluster {{ f.c }}
          <small>{{ f.total }}</small>
        </button>
        <button v-if="clusterFoco !== null" type="button" class="lab-btn lab-btn-mini" @click="clusterFoco = null">Mostrar todos</button>
      </div>
      <label class="lab-select">
        <span class="lab-rot">Itens por cluster</span>
        <select v-model.number="porCluster">
          <option :value="8">8</option>
          <option :value="14">14</option>
          <option :value="30">30</option>
        </select>
      </label>
    </div>

    <div class="tempo-area">
      <svg
        class="tempo-svg"
        :viewBox="`0 0 ${W} ${H}`"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="Linha do tempo por cluster: uma faixa por cluster, uma linha por item e bolhas nos anos em que o item aparece"
        @click="bolhaSel = null"
      >
        <rect x="0" y="0" :width="W" :height="H" fill="#ffffff" />

        <g class="tempo-eixo" aria-hidden="true">
          <template v-for="t in ticks" :key="t.ano">
            <line :x1="t.x" :y1="topo - 6" :x2="t.x" :y2="H - 4" stroke="#e8ecf1" />
            <text :x="t.x" :y="topo - 14" text-anchor="middle" font-size="11" fill="#5c6b78">{{ t.ano }}</text>
          </template>
        </g>

        <g
          v-for="f in conteudo"
          :key="f.c"
          :opacity="clusterFoco === null || clusterFoco === f.c ? 1 : 0.14"
          :class="{ 'tempo-faixa-foco': clusterFoco === f.c }"
        >
          <rect :x="0" :y="f.y0" :width="W" :height="f.alt" rx="8" :fill="f.cor" fill-opacity="0.065" />
          <rect :x="0" :y="f.y0" width="4" :height="f.alt" rx="2" :fill="f.cor" />
          <text x="16" :y="f.y0 + 20" font-size="12.5" font-weight="650" :fill="f.cor">
            Cluster {{ f.c }}
          </text>
          <text :x="W - mr" :y="f.y0 + 20" font-size="11" text-anchor="end" fill="#5c6b78">
            {{ f.total > f.idx.length ? `${f.idx.length} de ${f.total} itens` : `${f.total} itens` }}
          </text>

          <g v-for="it in f.itens" :key="it.i">
            <text :x="ml - 10" :y="it.yy + 4" font-size="11.5" text-anchor="end" fill="#263744">
              {{ it.rotulo }}
            </text>
            <line :x1="xDe(a0 - 0.5)" :x2="xDe(a1 + 0.5)" :y1="it.yy" :y2="it.yy" stroke="#edf0f3" />
            <line
              v-if="it.fim > it.ini"
              :x1="xDe(it.ini)"
              :x2="xDe(it.fim)"
              :y1="it.yy"
              :y2="it.yy"
              :stroke="f.cor"
              stroke-opacity="0.45"
              stroke-width="2"
              stroke-linecap="round"
            />
            <g
              v-for="b in it.bolhas"
              :key="b.ano"
              :transform="`translate(${b.x.toFixed(2)} ${b.y.toFixed(2)})`"
            >
              <circle
                :r="b.r"
                :fill="b.cor"
                fill-opacity="0.88"
                stroke="#ffffff"
                stroke-width="1"
              >
                <title>{{ m.itens[b.i].rotulo }}, {{ b.ano }}: {{ b.n }} {{ b.n === 1 ? "documento" : "documentos" }}</title>
              </circle>
              <circle
                :r="Math.max(9, b.r + 5)"
                fill="transparent"
                tabindex="0"
                role="button"
                :aria-label="`${m.itens[b.i].rotulo}, ${b.ano}: ${b.n} ${b.n === 1 ? 'documento' : 'documentos'}`"
                style="cursor: pointer"
                @pointerenter="bolhaHover = { i: b.i, ano: b.ano, n: b.n }"
                @pointerleave="bolhaHover && bolhaHover.i === b.i && bolhaHover.ano === b.ano && (bolhaHover = null)"
                @focus="bolhaHover = { i: b.i, ano: b.ano, n: b.n }"
                @blur="bolhaHover && bolhaHover.i === b.i && bolhaHover.ano === b.ano && (bolhaHover = null)"
                @click.stop="fixar(b)"
                @keydown.enter.prevent="fixar(b)"
                @keydown.space.prevent="fixar(b)"
              />
            </g>
          </g>
        </g>
      </svg>
    </div>

    <div class="lab-rodape">
      <div class="lab-stats" aria-live="polite">
        <span><b>{{ m.itens.length }}</b> itens</span>
        <span><b>{{ clusters.length }}</b> clusters</span>
        <span><b>{{ REGISTROS.length }}</b> documentos</span>
        <span>anos <b>{{ a0 }}–{{ a1 }}</b></span>
        <span v-if="clusterFoco !== null" class="lab-calc">Esc limpa o foco do cluster</span>
      </div>
    </div>

    <p class="tempo-foco" aria-live="polite">{{ textoFoco }}</p>

    <p class="lab-nota">
      Em cada cluster, os itens de maior peso (até {{ porCluster }}; a amostra tem {{ m.itens.length }} itens no total). A linha horizontal liga o primeiro ao último ano em que o
      item aparece; o tamanho da bolha é o número de documentos no ano. A média de anos por item vai de {{ fmtAno(Math.min(...media.filter((v): v is number => v !== null))) }} a
      {{ fmtAno(maxMedia) }}.
    </p>
  </div>
</template>
