<script setup lang="ts">
import { computed, ref } from "vue";
import { mapaBibliografico, type OpcoesBib } from "@core/bibliografia";
import { picosKleinberg } from "@core/analises";
import { ANOS, REGISTROS, fmtNum } from "../lib/lab";

const m = mapaBibliografico(REGISTROS, {
  analise: "palavras-chave",
  minOcorrencias: 3,
  maxItens: 60,
  similaridade: "contagem",
} as OpcoesBib);

const itens = [...m.itens].sort((a, b) => (b.pesos["Documentos"] ?? 0) - (a.pesos["Documentos"] ?? 0));
const idxInicial = Math.max(0, itens.findIndex((it) => /problem solving/i.test(it.rotulo)));
const idx = ref(idxInicial);
const item = computed(() => itens[idx.value] ?? itens[0]);
const gama = ref(0.5);
const s = ref(2);
const anoFoco = ref<number | null>(null);

const totalPorAno = computed(() => {
  const mapa = new Map<number, number>();
  for (const r of REGISTROS) if (r.ano !== undefined) mapa.set(r.ano, (mapa.get(r.ano) ?? 0) + 1);
  return ANOS.map((a) => mapa.get(a) ?? 0);
});
const itemPorAno = computed(() => {
  const mapa = new Map<number, number>();
  const regs = REGISTROS;
  for (const d of item.value.docs ?? []) {
    const a = regs[d]?.ano;
    if (a !== undefined) mapa.set(a, (mapa.get(a) ?? 0) + 1);
  }
  return ANOS.map((a) => mapa.get(a) ?? 0);
});

const picos = computed(() => picosKleinberg(ANOS, itemPorAno.value, totalPorAno.value, { gama: gama.value, s: s.value }));

const serie = computed(() => {
  const emPico = new Set<number>();
  for (const p of picos.value) for (let a = p.inicio; a <= p.fim; a++) emPico.add(a);
  const mt = Math.max(...totalPorAno.value, 1);
  const mi = Math.max(...itemPorAno.value, 1);
  return ANOS.map((ano, k) => ({
    ano,
    total: totalPorAno.value[k],
    item: itemPorAno.value[k],
    altTotal: Math.max(1.5, Math.round((totalPorAno.value[k] / mt) * 100)),
    altItem: Math.max(0, Math.round((itemPorAno.value[k] / mi) * 100)),
    pico: emPico.has(ano),
  }));
});

const resumoAno = computed(() => {
  const ano = anoFoco.value;
  if (ano === null) {
    const totalItens = itemPorAno.value.reduce((a, b) => a + b, 0);
    return `${item.value.rotulo} aparece em ${totalItens} documentos do corpus, entre ${ANOS[0]} e ${ANOS[ANOS.length - 1]}. Passe o mouse sobre um ano para ver os números.`;
  }
  const total = totalPorAno.value[ANOS.indexOf(ano)] ?? 0;
  const n = itemPorAno.value[ANOS.indexOf(ano)] ?? 0;
  const pct = total ? Math.round((n / total) * 100) : 0;
  return `${ano}: ${n} de ${total} documentos do corpus mencionam o item (${pct}%).`;
});
</script>

<template>
  <div class="lab lab-picos">
    <div class="lab-controles lab-controles-topo">
      <label class="lab-select">
        <span class="lab-rot">Item</span>
        <select v-model.number="idx">
          <option v-for="(it, k) in itens" :key="it.id" :value="k">{{ it.rotulo }} ({{ it.pesos["Documentos"] ?? 0 }})</option>
        </select>
      </label>
      <label class="lab-range">
        <span class="lab-rot">Custo de subida (γ)</span>
        <input v-model.number="gama" type="range" min="0.1" max="1.5" step="0.05" />
        <output>{{ fmtNum(gama) }}</output>
      </label>
      <label class="lab-range">
        <span class="lab-rot">Salto (s)</span>
        <input v-model.number="s" type="range" min="1.2" max="3" step="0.1" />
        <output>{{ fmtNum(s) }}</output>
      </label>
    </div>

    <div class="picos-grafico" @mouseleave="anoFoco = null">
      <div class="picos-legenda">
        <span><i class="lg-total"></i> documentos no corpus</span>
        <span><i class="lg-item"></i> documentos com o item</span>
        <span><i class="lg-pico"></i> período de pico</span>
      </div>
      <div class="picos-barras" role="img" :aria-label="`Documentos por ano para ${item.rotulo}`">
        <button
          v-for="b in serie"
          :key="b.ano"
          type="button"
          class="pico-ano"
          :class="{ pico: b.pico, foco: anoFoco === b.ano }"
          :title="`${b.ano}: ${b.item} de ${b.total} documentos`"
          :aria-label="`${b.ano}: ${b.item} de ${b.total} documentos`"
          @mouseenter="anoFoco = b.ano"
          @focus="anoFoco = b.ano"
          @blur="anoFoco = null"
        >
          <span class="pico-colunas">
            <i class="barra-total" :style="{ height: b.altTotal + '%' }"></i>
            <i v-if="b.item > 0" class="barra-item" :style="{ height: Math.max(2, b.altItem) + '%' }"></i>
          </span>
          <span class="pico-rot">{{ b.ano }}</span>
        </button>
      </div>
      <p class="picos-resumo" aria-live="polite">{{ resumoAno }}</p>
    </div>

    <div class="picos-resultado">
      <span class="lab-detalhe-rot">Picos detectados</span>
      <template v-if="picos.length">
        <span v-for="(p, k) in picos" :key="k" class="pico-item">
          <strong>{{ p.inicio }}–{{ p.fim }}</strong>
          <small>força {{ fmtNum(p.peso) }} · nível {{ p.nivel }}</small>
        </span>
      </template>
      <span v-else class="pico-vazio">
        Nenhum pico com estes parâmetros. Experimente valores menores de custo de subida (γ) ou de salto (s), ou escolha outro item.
      </span>
    </div>
  </div>
</template>
