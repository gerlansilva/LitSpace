<script setup lang="ts">
import { computed, ref } from "vue";
import MapaPalco from "./MapaPalco.vue";
import { mapaBibliografico, type OpcoesBib } from "@core/bibliografia";
import { silhueta, itensPonte } from "@core/analises";
import { agrupar, modularidade } from "@core/cluster";
import { calcularLayout } from "@core/layout";
import { PALETAS, css } from "@ui/paletas";
import { REGISTROS } from "../lib/lab";

const m = mapaBibliografico(REGISTROS, {
  analise: "palavras-chave",
  minOcorrencias: 3,
  maxItens: 60,
  similaridade: "contagem",
} as OpcoesBib);
const cl = agrupar(m.itens.length, m.links, { resolucao: 1, semente: 0 });
m.itens.forEach((it, i) => {
  it.cluster = cl[i];
  it.x = 0;
  it.y = 0;
});
const lay = calcularLayout(m.itens.length, m.links, { semente: 0, iteracoesMax: 300, inicios: 1, compactar: true, evitarSobreposicao: true });
m.itens.forEach((it, i) => {
  it.x = lay.x[i];
  it.y = lay.y[i];
});

const sil = silhueta(m);
const pontes = itensPonte(m, 8);
const q = modularidade(
  m.links,
  m.itens.map((it) => it.cluster ?? 0),
  1,
);
const pal = PALETAS.Tinta;
const corDe = (c: number | undefined) => (c === undefined ? "#888" : css(pal[(c - 1) % pal.length]));

const porCluster = computed(() =>
  [...sil.porCluster.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([c, v]) => ({ c, ...v, cor: corDe(c) })),
);
const leitura = computed(() => {
  const g = sil.geral;
  if (g >= 0.6) return "Clusters coesos e bem separados.";
  if (g >= 0.35) return "Agrupamento razoável, com alguma mistura nas fronteiras.";
  if (g >= 0.15) return "Fronteiras pouco nítidas: vale rever a resolução ou o mínimo de ocorrências.";
  return "Clusters fracos ou sobrepostos neste recorte.";
});
const pct = (v: number) => `${Math.max(0, Math.min(100, Math.round(v * 100)))}%`;

const selecionado = ref<number | null>(null);
const selecionadoItem = computed(() => {
  const s = selecionado.value;
  return s !== null ? m.itens[s] : null;
});
</script>

<template>
  <div class="lab lab-qualidade">
    <div class="qualidade-topo">
      <div class="qualidade-num">
        <span class="lit-kicker">Silhueta geral</span>
        <strong>{{ sil.geral.toFixed(2) }}</strong>
        <span>{{ leitura }}</span>
      </div>
      <div class="qualidade-barras">
        <span class="lab-detalhe-rot">Silhueta por cluster</span>
        <div v-for="c in porCluster" :key="c.c" class="qualidade-cluster">
          <i :style="{ background: c.cor }"></i>
          <span class="qc-nome">Cluster {{ c.c }} <small>({{ c.itens }})</small></span>
          <span class="qc-barra"><b :style="{ width: pct(c.media), background: c.cor }"></b></span>
          <output>{{ c.media.toFixed(2) }}</output>
        </div>
        <p class="lab-nota">
          Modularidade Q = <b>{{ q.toFixed(3) }}</b> · a silhueta compara cada item com o próprio cluster e com o cluster vizinho mais próximo; valores perto de 1 indicam grupos coesos e separados. A silhueta usa a força dos links; Q usa a partição atual com resolução 1.
        </p>
      </div>
    </div>

    <MapaPalco
      :mapa="m"
      vista="rede"
      :rotulos="true"
      :halos="true"
      :altura="430"
      :selecionado="selecionado"
      @selecionar="selecionado = $event"
    />

    <div class="rodape-mapa">
      <span class="lab-detalhe-rot">Palavras-chave · mínimo 3 ocorrências · resolução 1</span>
      <span v-if="selecionadoItem" class="lab-nota-item">
        Selecionado: <strong>{{ selecionadoItem.rotulo }}</strong> · Cluster {{ selecionadoItem.cluster ?? "—" }}
      </span>
    </div>

    <div class="pontes">
      <span class="lab-detalhe-rot">Itens-ponte por intermediação — clique para destacar no mapa</span>
      <div class="pontes-lista">
        <button
          v-for="p in pontes"
          :key="p.indice"
          type="button"
          class="ponte"
          :class="{ ativo: selecionado === p.indice }"
          @click="selecionado = selecionado === p.indice ? null : p.indice"
          @mouseenter="selecionado = p.indice"
        >
          <i :style="{ background: corDe(m.itens[p.indice].cluster) }"></i>
          <span>
            <strong>{{ m.itens[p.indice].rotulo }}</strong>
            <small>Cluster {{ m.itens[p.indice].cluster ?? "—" }} · interm. {{ p.intermediacao.toFixed(2) }} · liga {{ p.clustersLigados }} clusters</small>
          </span>
        </button>
      </div>
      <p class="lab-nota">
        Intermediação (Brandes) mede quantos caminhos mais curtos passam pelo item, usando distância 1 ÷ força da ligação. Itens com valor alto e ligações para dois ou mais clusters aparecem aqui.
      </p>
    </div>
  </div>
</template>
