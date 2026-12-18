<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from "vue";
import MapaPalco from "./MapaPalco.vue";
import { estatisticasDoMapa, montarMapa, useLab } from "../lib/lab";

const apelidos = ref("");
const excluir = ref("");
const rotulos = ref(true);
const selecionado = ref<number | null>(null);

const { cfg, mapa, calculando } = useLab({
  analise: "palavras-chave",
  minOcorrencias: 2,
  maxItens: 120,
  apelidos: "",
  excluir: "",
});

const baseline = shallowRef<{ itens: number; links: number } | null>(null);
onMounted(() => {
  const m = montarMapa({ ...cfg, apelidos: "", excluir: "" });
  baseline.value = { itens: m.itens.length, links: m.links.length };
});

watch(apelidos, (v) => (cfg.apelidos = v));
watch(excluir, (v) => (cfg.excluir = v));

const stats = computed(() => estatisticasDoMapa(mapa.value));
const delta = computed(() => {
  if (!baseline.value) return "";
  const d = stats.value.itens - baseline.value.itens;
  if (d === 0) return "mesmo número de itens";
  return `${d > 0 ? "+" : ""}${d} ${Math.abs(d) === 1 ? "item" : "itens"} em relação a`;
});

const exemplos = [
  { rotulo: "Juntar singular e plural", campo: "apelidos" as const, valor: "mathematical working space#mathematical working spaces" },
  { rotulo: "Juntar geometrical working space(s)", campo: "apelidos" as const, valor: "geometrical working space#geometrical working spaces" },
  { rotulo: "Excluir teaching*", campo: "excluir" as const, valor: "teaching*" },
  { rotulo: "Excluir geometry*", campo: "excluir" as const, valor: "geometry*" },
];

function aplicar(e: (typeof exemplos)[number]) {
  if (e.campo === "apelidos") apelidos.value = apelidos.value === e.valor ? "" : e.valor;
  else excluir.value = excluir.value === e.valor ? "" : e.valor;
}

const itemSel = computed(() => {
  const m = mapa.value;
  const s = selecionado.value;
  return m && s !== null && m.itens[s] ? m.itens[s] : null;
});
</script>

<template>
  <div class="lab lab-vocab">
    <div class="vocab-caixas">
      <label class="vocab-campo">
        <span class="lab-rot">Apelidos <small>principal#variante#variante</small></span>
        <textarea v-model="apelidos" rows="4" spellcheck="false" placeholder="mathematical working space#mathematical working spaces" aria-label="Apelidos"></textarea>
      </label>
      <label class="vocab-campo">
        <span class="lab-rot">Termos a excluir <small>um por linha; use * como curinga</small></span>
        <textarea v-model="excluir" rows="4" spellcheck="false" placeholder="teaching*" aria-label="Termos a excluir"></textarea>
      </label>
    </div>

    <div class="vocab-exemplos">
      <span class="lab-rot">Experimente:</span>
      <div class="lab-grupo">
        <button
          v-for="e in exemplos"
          :key="e.rotulo"
          type="button"
          class="lab-chip vocab-exemplo"
          :class="{ ativo: (e.campo === 'apelidos' ? apelidos : excluir) === e.valor }"
          @click="aplicar(e)"
        >
          {{ e.rotulo }}
        </button>
      </div>
    </div>

    <div class="lab-palco-area">
      <MapaPalco
        :mapa="mapa"
        vista="rede"
        :rotulos="rotulos"
        :halos="true"
        :altura="440"
        :selecionado="selecionado"
        @selecionar="selecionado = $event"
      />
    </div>

    <div class="lab-rodape">
      <div class="lab-stats" aria-live="polite">
        <span><b>{{ stats.itens }}</b> itens</span>
        <span><b>{{ stats.clusters }}</b> clusters</span>
        <span><b>{{ stats.links }}</b> ligações</span>
        <span v-if="baseline">({{ delta }} {{ baseline.itens }})</span>
        <span v-if="calculando" class="lab-calc">recalculando…</span>
      </div>
      <label class="lab-check">
        <input v-model="rotulos" type="checkbox" />
        <span>Rótulos</span>
      </label>
    </div>

    <p v-if="itemSel" class="lab-nota lab-nota-item">
      Selecionado: <strong>{{ itemSel.rotulo }}</strong> · Cluster {{ itemSel.cluster ?? "—" }} ·
      {{ itemSel.pesos["Documentos"] ?? itemSel.pesos[Object.keys(itemSel.pesos)[0]] }} documentos
    </p>

    <p class="vocab-dica">
      O texto é aplicado antes da contagem: um apelido junta os documentos das variantes num único item (e o rótulo exibido é o principal). As exclusões removem o termo do mapa inteiro. As duas listas ficam salvas no LitSpace e valem para os próximos mapas.
    </p>
  </div>
</template>
