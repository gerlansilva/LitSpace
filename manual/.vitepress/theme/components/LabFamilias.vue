<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import MapaPalco from "./MapaPalco.vue";
import { PALETAS, css, type RGB } from "@ui/paletas";
import {
  DESCRICAO_ANALISE,
  FAMILIAS,
  MIN_PADRAO,
  REGISTROS,
  analiseDeReferencia,
  estatisticasDoMapa,
  fmtNum,
  useLab,
  type AnaliseLab,
} from "../lib/lab";

const props = withDefaults(
  defineProps<{
    analise?: AnaliseLab;
    altura?: number;
  }>(),
  { analise: "coautoria", altura: 480 },
);

const familiaInicial = FAMILIAS.find((f) => f.unidades.some((u) => u.analise === props.analise)) ?? FAMILIAS[0];
const familia = ref(familiaInicial.nome);

const { cfg, mapa, pronto, calculando, erro, reconstruir } = useLab({
  analise: props.analise,
  minOcorrencias: MIN_PADRAO[props.analise],
  maxItens: 60,
});
const selecionado = ref<number | null>(null);
const rotulos = ref(true);

const familiaAtiva = computed(() => FAMILIAS.find((f) => f.nome === familia.value) ?? FAMILIAS[0]);
const stats = computed(() => estatisticasDoMapa(mapa.value));
const clusters = computed(() => {
  const mp = mapa.value;
  const cs = new Set<number>();
  mp?.itens.forEach((it) => it.cluster !== undefined && cs.add(it.cluster));
  return cs.size;
});

const itemSel = computed(() => {
  const mp = mapa.value;
  const s = selecionado.value;
  return mp && s !== null && mp.itens[s] ? mp.itens[s] : null;
});
const vizinhosSel = computed(() => {
  const mp = mapa.value;
  const s = selecionado.value;
  if (!mp || s === null) return [];
  return mp.links
    .filter((l) => l.a === s || l.b === s)
    .map((l) => ({ i: l.a === s ? l.b : l.a, forca: l.forca }))
    .sort((a, b) => b.forca - a.forca)
    .slice(0, 6)
    .map((v) => ({ ...v, rotulo: mp.itens[v.i].rotulo }));
});
const corSel = computed(() => {
  const it = itemSel.value;
  if (!it || it.cluster === undefined) return "#888";
  const pal = PALETAS.Tinta as RGB[];
  return css(pal[(it.cluster - 1) % pal.length]);
});

function abrirAnalise(a: AnaliseLab) {
  cfg.analise = a;
  cfg.minOcorrencias = MIN_PADRAO[a];
  cfg.maxItens = 60;
  cfg.anoDe = null;
  cfg.anoAte = null;
  selecionado.value = null;
  reconstruir();
}

function trocarFamilia(nome: string) {
  const f = FAMILIAS.find((x) => x.nome === nome);
  if (!f) return;
  familia.value = f.nome;
  abrirAnalise(f.unidades[0].analise);
}

function aoEsc(ev: KeyboardEvent) {
  if (ev.key === "Escape" && selecionado.value !== null) selecionado.value = null;
}
onMounted(() => window.addEventListener("keydown", aoEsc));
onBeforeUnmount(() => window.removeEventListener("keydown", aoEsc));

watch(mapa, (mp) => {
  if (mp && selecionado.value !== null && !mp.itens[selecionado.value]) selecionado.value = null;
});

defineExpose({ cfg, mapa, selecionado });
</script>

<template>
  <div class="lab lab-familias">
    <div class="lab-topo">
      <div class="lab-grupo" role="group" aria-label="Família de análise">
        <button
          v-for="f in FAMILIAS"
          :key="f.nome"
          type="button"
          class="lab-chip"
          :class="{ ativo: familia === f.nome }"
          :aria-pressed="familia === f.nome"
          :title="f.descricao"
          @click="trocarFamilia(f.nome)"
        >
          {{ f.nome }}
        </button>
      </div>
      <label class="lab-check lab-check-topo">
        <input v-model="rotulos" type="checkbox" />
        <span>Rótulos</span>
      </label>
    </div>

    <div class="familia-unidades">
      <span class="lab-rot">Unidade</span>
      <div class="lab-grupo" role="group" :aria-label="`Unidades de ${familiaAtiva.nome}`">
        <button
          v-for="u in familiaAtiva.unidades"
          :key="u.analise"
          type="button"
          class="lab-chip lab-chip-linha"
          :class="{ ativo: cfg.analise === u.analise }"
          :aria-pressed="cfg.analise === u.analise"
          @click="abrirAnalise(u.analise)"
        >
          {{ u.nome }}
        </button>
      </div>
    </div>

    <p class="lab-descricao">
      <strong>{{ familiaAtiva.nome }}.</strong> {{ familiaAtiva.descricao }}
      <span class="familia-detalhe">{{ DESCRICAO_ANALISE[cfg.analise] }}</span>
    </p>

    <div class="lab-controles">
      <label class="lab-range">
        <span class="lab-rot">{{ analiseDeReferencia(cfg.analise) ? "Mín. de citações" : "Mín. de ocorrências" }}</span>
        <input v-model.number="cfg.minOcorrencias" type="range" min="1" max="6" step="1" />
        <output>{{ cfg.minOcorrencias }}</output>
      </label>
      <span v-if="analiseDeReferencia(cfg.analise)" class="lab-nota familia-nota">A amostra usa as 12 primeiras referências de cada documento.</span>
    </div>

    <div class="lab-palco-area">
      <MapaPalco
        :mapa="mapa"
        vista="rede"
        :rotulos="rotulos"
        paleta="Tinta"
        :altura="altura"
        :selecionado="selecionado"
        @selecionar="selecionado = $event"
      />
    </div>

    <div class="lab-rodape">
      <div class="lab-stats" aria-live="polite">
        <span><b>{{ stats.itens }}</b> itens</span>
        <span><b>{{ clusters }}</b> clusters</span>
        <span><b>{{ stats.links }}</b> ligações</span>
        <span><b>{{ REGISTROS.length }}</b> documentos</span>
        <span v-if="!pronto || calculando" class="lab-calc">recalculando…</span>
        <span v-if="erro" class="lab-erro">{{ erro }}</span>
      </div>
    </div>

    <div v-if="!stats.itens && !calculando" class="familia-vazio">
      <template v-if="cfg.analise === 'citacao-fontes' || cfg.analise === 'acoplamento-fontes'">
        A amostra do manual tem uma única fonte — os 242 documentos são da mesma revista. Como Citação e Acoplamento de Fontes ligam fontes
        diferentes entre si, esta unidade fica sem itens aqui; num corpus com vários periódicos ela funciona como as demais.
      </template>
      <template v-else>
        Nenhum item passa com mínimo {{ cfg.minOcorrencias }} nesta análise. Baixe o mínimo para {{ Math.max(1, cfg.minOcorrencias - 1) }} ou escolha outra unidade.
      </template>
    </div>

    <div v-if="itemSel" class="lab-detalhe">
      <div class="lab-detalhe-topo">
        <span class="lab-detalhe-cor" :style="{ background: corSel }" />
        <strong>{{ itemSel.rotulo }}</strong>
        <span class="lab-detalhe-meta">
          <template v-if="itemSel.cluster !== undefined">Cluster {{ itemSel.cluster }} · </template>
          <template v-for="(v, k) in itemSel.pesos" :key="k">{{ k }}: <b>{{ fmtNum(v) }}</b> · </template>
          <template v-for="(v, k) in itemSel.pontuacoes" :key="k">{{ k }}: <b>{{ fmtNum(v) }}</b> · </template>
        </span>
        <button type="button" class="lab-fechar" aria-label="Fechar detalhes do item" @click="selecionado = null">×</button>
      </div>
      <div v-if="vizinhosSel.length" class="lab-detalhe-linha">
        <span class="lab-detalhe-rot">Ligado a:</span>
        <button v-for="v in vizinhosSel" :key="v.i" type="button" class="lab-vizinho" @click="selecionado = v.i">
          {{ v.rotulo }} <small>{{ fmtNum(v.forca) }}</small>
        </button>
      </div>
    </div>
  </div>
</template>
