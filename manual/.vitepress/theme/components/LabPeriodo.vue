<script setup lang="ts">
import { computed, ref, watch } from "vue";
import MapaPalco from "./MapaPalco.vue";
import {
  ANOS,
  NOME_ANALISE,
  REGISTROS,
  docsPorAno,
  estatisticasDoMapa,
  fmtNum,
  useLab,
  type AnaliseLab,
} from "../lib/lab";

const props = withDefaults(defineProps<{ analise?: AnaliseLab; min?: number; altura?: number }>(), {
  analise: "palavras-chave",
  min: 3,
  altura: 450,
});

const primeiro = ANOS[0];
const ultimo = ANOS[ANOS.length - 1];
const de = ref(primeiro);
const ate = ref(ultimo);
const analiseSel = ref<AnaliseLab>(props.analise);
const selecionado = ref<number | null>(null);
const rotulos = ref(true);

const { cfg, mapa, pronto, calculando } = useLab({
  analise: props.analise,
  minOcorrencias: props.min,
  maxItens: 60,
  anoDe: de.value,
  anoAte: ate.value,
});

const analises: AnaliseLab[] = ["palavras-chave", "coautoria", "paises"];
const MIN_PADRAO: Record<string, number> = { "palavras-chave": 3, coautoria: 2, paises: 2 };

const serie = computed(() => {
  const arr = docsPorAno(REGISTROS);
  const max = Math.max(...arr.map((b) => b.n), 1);
  return arr.map((b) => ({ ...b, alt: Math.max(4, Math.round((b.n / max) * 100)), dentro: b.ano >= de.value && b.ano <= ate.value }));
});
const maxAno = computed(() => serie.value.reduce((m, b) => (b.n > m.n ? b : m), serie.value[0] ?? { ano: 0, n: 0 }));
const docsPeriodo = computed(() => REGISTROS.filter((r) => r.ano !== undefined && r.ano >= de.value && r.ano <= ate.value).length);
const stats = computed(() => estatisticasDoMapa(mapa.value));
const itemSel = computed(() => {
  const m = mapa.value;
  const s = selecionado.value;
  return m && s !== null && m.itens[s] ? m.itens[s] : null;
});
const pctPeriodo = computed(() => Math.round((docsPeriodo.value / REGISTROS.length) * 100));

function preset(a: number, b: number) {
  de.value = Math.max(primeiro, a);
  ate.value = Math.min(ultimo, b);
}
function trocarAnalise(ev: Event) {
  const v = (ev.target as HTMLSelectElement).value as AnaliseLab;
  analiseSel.value = v;
}

watch(de, (v) => {
  if (v > ate.value) ate.value = v;
});
watch(ate, (v) => {
  if (v < de.value) de.value = v;
});
watch([de, ate], () => {
  cfg.anoDe = de.value;
  cfg.anoAte = ate.value;
});
watch(analiseSel, (v) => {
  cfg.analise = v;
  cfg.minOcorrencias = MIN_PADRAO[v] ?? 2;
  cfg.maxItens = 60;
  selecionado.value = null;
});
const prontoApos = computed(() => pronto.value);
void prontoApos;
</script>

<template>
  <div class="lab lab-periodo">
    <div class="periodo-topo">
      <div class="lab-grupo" role="group" aria-label="Atalhos de período">
        <button type="button" class="lab-chip" :class="{ ativo: de === primeiro && ate === ultimo }" @click="preset(primeiro, ultimo)">Tudo</button>
        <button type="button" class="lab-chip" :class="{ ativo: de === primeiro && ate === 2016 }" @click="preset(primeiro, 2016)">Até 2016</button>
        <button type="button" class="lab-chip" :class="{ ativo: de === 2017 && ate === ultimo }" @click="preset(2017, ultimo)">De 2017 em diante</button>
        <button type="button" class="lab-chip" :class="{ ativo: de === 2019 && ate === ultimo }" @click="preset(2019, ultimo)">De 2019 em diante</button>
      </div>
      <div class="lab-grupo">
        <label class="lab-select">
          <span class="lab-rot">Análise</span>
          <select :value="analiseSel" @change="trocarAnalise">
            <option v-for="a in analises" :key="a" :value="a">{{ NOME_ANALISE[a] }}</option>
          </select>
        </label>
        <label class="lab-check lab-check-topo">
          <input v-model="rotulos" type="checkbox" />
          <span>Rótulos</span>
        </label>
      </div>
    </div>

    <div class="periodo-grafico" role="img" :aria-label="`Documentos por ano no corpus; selecionados ${de} a ${ate}: ${docsPeriodo} documentos`">
      <div class="periodo-barras">
        <div
          v-for="b in serie"
          :key="b.ano"
          class="periodo-barra"
          :class="{ dentro: b.dentro, pico: b.n === maxAno.n }"
          :style="{ height: b.alt + '%' }"
          :title="`${b.ano}: ${b.n} documentos`"
        >
          <span class="periodo-n">{{ b.n }}</span>
        </div>
      </div>
      <div class="periodo-eixo" aria-hidden="true">
        <span v-for="a in ANOS" :key="a">{{ a }}</span>
      </div>
    </div>

    <div class="lab-controles">
      <label class="lab-range">
        <span class="lab-rot">De</span>
        <input v-model.number="de" type="range" :min="primeiro" :max="ultimo" step="1" />
        <output>{{ de }}</output>
      </label>
      <label class="lab-range">
        <span class="lab-rot">Até</span>
        <input v-model.number="ate" type="range" :min="primeiro" :max="ultimo" step="1" />
        <output>{{ ate }}</output>
      </label>
      <span class="periodo-resumo">
        <b>{{ docsPeriodo }}</b> de {{ REGISTROS.length }} documentos ({{ pctPeriodo }}%) entram no recorte
      </span>
    </div>

    <div class="lab-palco-area">
      <MapaPalco
        :mapa="mapa"
        vista="rede"
        :rotulos="rotulos"
        :altura="altura"
        :selecionado="selecionado"
        :mostrar-legenda="false"
        @selecionar="selecionado = $event"
      />
    </div>

    <div class="lab-rodape">
      <div class="lab-stats" aria-live="polite">
        <span><b>{{ stats.itens }}</b> itens</span>
        <span><b>{{ stats.clusters }}</b> clusters</span>
        <span><b>{{ stats.links }}</b> ligações</span>
        <span><b>{{ docsPeriodo }}</b> documentos no período</span>
        <span v-if="calculando" class="lab-calc">recalculando…</span>
      </div>
    </div>

    <p v-if="itemSel" class="lab-nota lab-nota-item">
      Selecionado: <strong>{{ itemSel.rotulo }}</strong> · Cluster {{ itemSel.cluster ?? "—" }} · Documentos no período:
      {{ fmtNum(itemSel.pesos[mapa?.nomesPesos[0] ?? "Documentos"] ?? 0) }}
      <template v-if="itemSel.pontuacoes['Ano médio de publicação'] !== undefined"> · Ano médio: {{ fmtNum(itemSel.pontuacoes["Ano médio de publicação"]) }}</template>
    </p>
  </div>
</template>
