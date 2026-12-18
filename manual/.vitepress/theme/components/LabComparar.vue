<script setup lang="ts">
import { computed, ref } from "vue";
import MapaPalco from "./MapaPalco.vue";
import { mapaBibliografico, type OpcoesBib, type Registro } from "@core/bibliografia";
import { agrupar } from "@core/cluster";
import { calcularLayout } from "@core/layout";
import type { Mapa } from "@core/tipos";
import { ANOS, NOME_ANALISE, REGISTROS, estatisticasDoMapa, type AnaliseLab } from "../lib/lab";

const analises: AnaliseLab[] = ["palavras-chave", "coautoria", "paises"];
const analise = ref<AnaliseLab>("palavras-chave");
const corte = ref(2016);
const minimo = ref(2);
const rotulos = ref(true);
const selA = ref<number | null>(null);
const selB = ref<number | null>(null);

function construir(regs: Registro[], a: AnaliseLab, min: number): Mapa | null {
  const m = mapaBibliografico(regs, { analise: a, minOcorrencias: min, maxItens: 60 } as OpcoesBib);
  if (!m.itens.length) return null;
  const cl = agrupar(m.itens.length, m.links, { resolucao: 1, semente: 0 });
  m.itens.forEach((it, i) => (it.cluster = cl[i]));
  const lay = calcularLayout(m.itens.length, m.links, { semente: 0, iteracoesMax: 260, inicios: 1, compactar: true, evitarSobreposicao: true });
  m.itens.forEach((it, i) => {
    it.x = lay.x[i];
    it.y = lay.y[i];
  });
  return m;
}

const regsA = computed(() => REGISTROS.filter((r) => r.ano !== undefined && r.ano <= corte.value));
const regsB = computed(() => REGISTROS.filter((r) => r.ano !== undefined && r.ano > corte.value));
const mapaA = computed(() => construir(regsA.value, analise.value, minimo.value));
const mapaB = computed(() => construir(regsB.value, analise.value, minimo.value));
const statsA = computed(() => estatisticasDoMapa(mapaA.value));
const statsB = computed(() => estatisticasDoMapa(mapaB.value));

const classificacao = computed(() => {
  const sa = new Map((mapaA.value?.itens ?? []).map((it) => [it.rotulo, it.pesos["Documentos"] ?? it.pesos[Object.keys(it.pesos)[0]] ?? 0]));
  const sb = new Map((mapaB.value?.itens ?? []).map((it) => [it.rotulo, it.pesos["Documentos"] ?? it.pesos[Object.keys(it.pesos)[0]] ?? 0]));
  const soA = [...sa.entries()].filter(([r]) => !sb.has(r)).map(([r, w]) => ({ r, w })).sort((x, y) => y.w - x.w);
  const soB = [...sb.entries()].filter(([r]) => !sa.has(r)).map(([r, w]) => ({ r, w })).sort((x, y) => y.w - x.w);
  const ambos = [...sa.keys()].filter((r) => sb.has(r)).map((r) => ({ r, w: (sa.get(r) ?? 0) + (sb.get(r) ?? 0) })).sort((x, y) => y.w - x.w);
  return { soA, soB, ambos };
});

function trocarAnalise(a: AnaliseLab) {
  analise.value = a;
  selA.value = null;
  selB.value = null;
}
</script>

<template>
  <div class="lab lab-comparar">
    <div class="lab-topo">
      <div class="lab-grupo" role="group" aria-label="Análise">
        <button
          v-for="a in analises"
          :key="a"
          type="button"
          class="lab-chip"
          :class="{ ativo: analise === a }"
          :aria-pressed="analise === a"
          @click="trocarAnalise(a)"
        >
          {{ NOME_ANALISE[a] }}
        </button>
      </div>
      <label class="lab-check lab-check-topo">
        <input v-model="rotulos" type="checkbox" />
        <span>Rótulos</span>
      </label>
    </div>

    <div class="lab-controles">
      <label class="lab-range">
        <span class="lab-rot">Ano de corte</span>
        <input v-model.number="corte" type="range" :min="ANOS[1]" :max="ANOS[ANOS.length - 2]" step="1" />
        <output>{{ corte }}</output>
      </label>
      <label class="lab-range">
        <span class="lab-rot">Mín. de ocorrências</span>
        <input v-model.number="minimo" type="range" min="2" max="5" step="1" />
        <output>{{ minimo }}</output>
      </label>
    </div>

    <div class="comparar-grade">
      <section class="comparar-lado">
        <header>
          <span class="lit-kicker">Período A</span>
          <h4>{{ ANOS[0] }}–{{ corte }}</h4>
          <p><b>{{ regsA.length }}</b> documentos · <b>{{ statsA.itens }}</b> itens · <b>{{ statsB.itens ? statsA.links : statsA.links }}</b> ligações</p>
        </header>
        <MapaPalco
          :mapa="mapaA"
          vista="rede"
          :rotulos="rotulos"
          :halos="true"
          :altura="350"
          :selecionado="selA"
          :mostrar-legenda="false"
          @selecionar="selA = $event"
        />
      </section>
      <section class="comparar-lado">
        <header>
          <span class="lit-kicker">Período B</span>
          <h4>{{ corte + 1 }}–{{ ANOS[ANOS.length - 1] }}</h4>
          <p><b>{{ regsB.length }}</b> documentos · <b>{{ statsB.itens }}</b> itens · <b>{{ statsB.links }}</b> ligações</p>
        </header>
        <MapaPalco
          :mapa="mapaB"
          vista="rede"
          :rotulos="rotulos"
          :halos="true"
          :altura="350"
          :selecionado="selB"
          :mostrar-legenda="false"
          @selecionar="selB = $event"
        />
      </section>
    </div>

    <div class="comparar-cats">
      <div class="comparar-cat cat-a">
        <span class="cat-tit"><i></i> Só no período A <b>{{ classificacao.soA.length }}</b></span>
        <span v-for="x in classificacao.soA.slice(0, 10)" :key="x.r" class="cat-item">{{ x.r }} <small>{{ x.w }}</small></span>
        <small v-if="classificacao.soA.length > 10" class="cat-mais">+ {{ classificacao.soA.length - 10 }} itens</small>
        <small v-if="!classificacao.soA.length" class="cat-mais">nenhum item exclusivo</small>
      </div>
      <div class="comparar-cat cat-ambos">
        <span class="cat-tit"><i></i> Nos dois períodos <b>{{ classificacao.ambos.length }}</b></span>
        <span v-for="x in classificacao.ambos.slice(0, 10)" :key="x.r" class="cat-item">{{ x.r }} <small>{{ x.w }}</small></span>
        <small v-if="classificacao.ambos.length > 10" class="cat-mais">+ {{ classificacao.ambos.length - 10 }} itens</small>
        <small v-if="!classificacao.ambos.length" class="cat-mais">nenhum item em comum</small>
      </div>
      <div class="comparar-cat cat-b">
        <span class="cat-tit"><i></i> Só no período B <b>{{ classificacao.soB.length }}</b></span>
        <span v-for="x in classificacao.soB.slice(0, 10)" :key="x.r" class="cat-item">{{ x.r }} <small>{{ x.w }}</small></span>
        <small v-if="classificacao.soB.length > 10" class="cat-mais">+ {{ classificacao.soB.length - 10 }} itens</small>
        <small v-if="!classificacao.soB.length" class="cat-mais">nenhum item exclusivo</small>
      </div>
    </div>
    <p class="lab-nota">
      Cada período tem o próprio posicionamento e agrupamento; as posições não são comparáveis entre os dois mapas, só a presença e a força dos itens. O período A reúne documentos publicados até {{ corte }} e o B, a partir de {{ corte + 1 }}.
    </p>
  </div>
</template>
