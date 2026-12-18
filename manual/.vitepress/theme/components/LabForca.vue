<script setup lang="ts">
import { computed, ref } from "vue";
import { mapaBibliografico, type OpcoesBib } from "@core/bibliografia";
import { reponderarLinks, type Similaridade } from "@core/poda";
import { REGISTROS, fmtNum } from "../lib/lab";

const m = mapaBibliografico(REGISTROS, {
  analise: "palavras-chave",
  minOcorrencias: 3,
  maxItens: 60,
  similaridade: "contagem",
} as OpcoesBib);

const pares = computed(() =>
  [...m.links]
    .filter((l) => l.forca >= 2)
    .sort((a, b) => b.forca - a.forca)
    .slice(0, 12)
    .map((l, k) => ({ k, a: m.itens[l.a].rotulo, b: m.itens[l.b].rotulo, c: l.forca })),
);

const idx = ref(0);
const medida = ref<Similaridade>("contagem");

const nomesMedida: { id: Similaridade; nome: string; formula: string; texto: string }[] = [
  { id: "contagem", nome: "Contagem", formula: "força = c", texto: "O número de documentos em que os dois itens aparecem juntos. É o padrão do LitSpace e do VOSviewer." },
  { id: "cosseno", nome: "Cosseno", formula: "força = c ÷ √(a · b)", texto: "Divide a coocorrência pelo tamanho dos dois itens. Fica entre 0 e 1 e reduz o peso de itens muito frequentes." },
  { id: "jaccard", nome: "Jaccard", formula: "força = c ÷ (a + b − c)", texto: "Proporção de documentos em que os dois aparecem juntos entre os que trazem pelo menos um deles. Fica entre 0 e 1." },
  { id: "dice", nome: "Dice", formula: "força = 2c ÷ (a + b)", texto: "Média harmônica das proporções; também fica entre 0 e 1 e costuma dar valores maiores que o Jaccard." },
];

const link = computed(() => {
  const l = m.links[idx.value] ?? m.links[0];
  return l;
});
const A = computed(() => m.itens[link.value.a]);
const B = computed(() => m.itens[link.value.b]);
const a = computed(() => A.value.pesos["Documentos"] ?? 1);
const b = computed(() => B.value.pesos["Documentos"] ?? 1);
const c = computed(() => link.value.forca);

const valores = computed<Record<Similaridade, number>>(() => {
  const ca = c.value;
  const oa = Math.max(a.value, ca);
  const ob = Math.max(b.value, ca);
  return {
    contagem: ca,
    cosseno: ca / Math.sqrt(oa * ob),
    jaccard: ca / (oa + ob - ca),
    dice: (2 * ca) / (oa + ob),
  };
});

const reponderado = computed(() => reponderarLinks(m, medida.value));
const maxMedida = computed(() => Math.max(...reponderado.value.links.map((l) => l.forca), 1e-9));
const forcaRel = computed(() => {
  const l = reponderado.value.links[idx.value];
  return l ? l.forca / maxMedida.value : 0;
});

const docsComuns = computed(() => {
  const da = new Set(A.value.docs ?? []);
  const db = new Set(B.value.docs ?? []);
  const regs = m.registros ?? [];
  return [...da]
    .filter((d) => db.has(d))
    .sort((x, y) => (regs[y].citacoes ?? -1) - (regs[x].citacoes ?? -1))
    .slice(0, 4)
    .map((d) => regs[d]);
});

const medAtual = computed(() => nomesMedida.find((x) => x.id === medida.value)!);
const rConexao = computed(() => 2 + 9 * Math.sqrt(forcaRel.value));
const rA = computed(() => 16 + 8 * Math.sqrt(a.value / 8));
const rB = computed(() => 16 + 8 * Math.sqrt(b.value / 8));
</script>

<template>
  <div class="lab lab-forca">
    <div class="forca-grade">
      <div class="forca-pares" role="listbox" aria-label="Pares de itens mais ligados">
        <p class="lab-rot forca-titulo">Pares mais ligados <small>(palavras-chave)</small></p>
        <button
          v-for="p in pares"
          :key="p.k"
          type="button"
          role="option"
          class="forca-par"
          :class="{ ativo: idx === p.k }"
          :aria-selected="idx === p.k"
          @click="idx = p.k"
        >
          <span class="forca-par-nomes">{{ p.a }} <i>·</i> {{ p.b }}</span>
          <span class="forca-par-c">{{ p.c }}</span>
        </button>
      </div>

      <div class="forca-palco">
        <svg class="forca-diagrama" viewBox="0 0 440 190" role="img" :aria-label="`Ligação entre ${A.rotulo} e ${B.rotulo}: força ${fmtNum(valores[medida])}`">
          <line x1="130" y1="95" :x2="310" y2="95" stroke="currentColor" stroke-opacity="0.18" :stroke-width="rConexao" stroke-linecap="round" class="forca-linha" />
          <circle cx="130" cy="95" :r="rA" fill="var(--vp-c-brand-1)" fill-opacity="0.78" />
          <circle cx="310" cy="95" :r="rB" fill="var(--lit-amber)" fill-opacity="0.8" />
          <text x="130" y="160" text-anchor="middle" class="forca-rot">{{ A.rotulo }}</text>
          <text x="130" y="174" text-anchor="middle" class="forca-sub">{{ a }} documentos</text>
          <text x="310" y="160" text-anchor="middle" class="forca-rot">{{ B.rotulo }}</text>
          <text x="310" y="174" text-anchor="middle" class="forca-sub">{{ b }} documentos</text>
          <text x="220" y="86" text-anchor="middle" class="forca-valor">{{ fmtNum(valores[medida]) }}</text>
        </svg>

        <div class="forca-medidas" role="group" aria-label="Medida de força">
          <button
            v-for="x in nomesMedida"
            :key="x.id"
            type="button"
            class="lab-chip"
            :class="{ ativo: medida === x.id }"
            :aria-pressed="medida === x.id"
            @click="medida = x.id"
          >
            {{ x.nome }}
          </button>
        </div>

        <p class="forca-formula"><code>{{ medAtual.formula }}</code></p>
        <p class="forca-texto">
          {{ medAtual.texto }}
          <template v-if="medida === 'contagem'">Aqui c = {{ c }} (documentos com os dois), a = {{ a }} e b = {{ b }}.</template>
          <template v-else>Aqui c = {{ c }}, a = {{ a }} e b = {{ b }}.</template>
        </p>

        <div v-if="docsComuns.length" class="forca-docs">
          <span class="lab-detalhe-rot">Documentos em comum ({{ c }})</span>
          <span v-for="(d, k) in docsComuns" :key="k" class="lab-doc">
            {{ d.titulo || "(sem título)" }}
            <small>{{ [d.fonte, d.ano, d.citacoes !== undefined ? d.citacoes + " citações" : ""].filter(Boolean).join(" · ") }}</small>
          </span>
          <small v-if="c > docsComuns.length" class="forca-mais">… e mais {{ c - docsComuns.length }} documentos.</small>
        </div>
      </div>
    </div>
  </div>
</template>
