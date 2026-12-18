<script setup lang="ts">
import { computed, ref } from "vue";
import { REGISTROS } from "../lib/lab";

const anos = [...new Set(REGISTROS.map((r) => r.ano).filter((a): a is number => a !== undefined))].sort((a, b) => a - b);
const docs = REGISTROS.length;
const fontes = new Set(REGISTROS.map((r) => r.fonte).filter(Boolean));
const autoresUnicos = new Set(REGISTROS.flatMap((r) => r.autores));
const totalCit = REGISTROS.reduce((s, r) => s + (r.citacoes ?? 0), 0);
const mediaCit = docs ? totalCit / docs : 0;
const citsOrd = REGISTROS.map((r) => r.citacoes ?? 0).sort((a, b) => b - a);
const hIndex = citsOrd.reduce((h, c, i) => (c >= i + 1 ? i + 1 : h), 0);
let gAcum = 0;
let gIndex = 0;
citsOrd.forEach((c, i) => {
  gAcum += c;
  if (gAcum >= (i + 1) ** 2) gIndex = i + 1;
});
const comPaises = REGISTROS.filter((r) => (r.paises?.length ?? 0) > 0);
const internacionais = comPaises.filter((r) => (r.paises?.length ?? 0) > 1).length;
const pctIntl = comPaises.length ? Math.round((internacionais / comPaises.length) * 100) : 0;
const mediaAutores = docs ? REGISTROS.reduce((s, r) => s + r.autores.length, 0) / docs : 0;

const metrica = ref<"docs" | "citacoes">("docs");
const anoFoco = ref<number | null>(null);

const porAno = computed(() =>
  anos.map((ano) => {
    const rs = REGISTROS.filter((r) => r.ano === ano);
    return { ano, docs: rs.length, citacoes: rs.reduce((s, r) => s + (r.citacoes ?? 0), 0) };
  }),
);
const serie = computed(() => {
  const arr = porAno.value;
  const max = Math.max(...arr.map((b) => b[metrica.value]), 1);
  return arr.map((b) => ({ ...b, alt: Math.max(2, Math.round((b[metrica.value] / max) * 100)) }));
});
const resumoAno = computed(() => {
  const b = anoFoco.value !== null ? porAno.value.find((x) => x.ano === anoFoco.value) : porAno.value.reduce((m, x) => (x.docs > m.docs ? x : m), porAno.value[0]);
  if (!b) return "";
  return `${b.ano}: ${b.docs} documentos e ${b.citacoes} citações recebidas no corpus. Passe o mouse sobre as barras para explorar cada ano.`;
});

type Aba = "fontes" | "autores" | "palavras" | "paises" | "citados";
const aba = ref<Aba>("fontes");
const abas: { id: Aba; nome: string }[] = [
  { id: "fontes", nome: "Periódicos" },
  { id: "autores", nome: "Autores" },
  { id: "palavras", nome: "Palavras-chave" },
  { id: "paises", nome: "Países" },
  { id: "citados", nome: "Mais citados" },
];

interface Linha {
  nome: string;
  valor: string;
  num: number;
  extra?: string;
  href?: string;
}

const linhas = computed<Linha[]>(() => {
  const agrega = (chave: (r: (typeof REGISTROS)[number]) => string[] | string) => {
    const m = new Map<string, { docs: number; cit: number }>();
    for (const r of REGISTROS) {
      const ks = chave(r);
      const lista = Array.isArray(ks) ? [...new Set(ks)] : [ks];
      for (const k of lista) {
        if (!k) continue;
        const x = m.get(k) ?? { docs: 0, cit: 0 };
        x.docs++;
        x.cit += r.citacoes ?? 0;
        m.set(k, x);
      }
    }
    return [...m.entries()].sort((a, b) => b[1].docs - a[1].docs || b[1].cit - a[1].cit).slice(0, 10);
  };
  if (aba.value === "fontes") {
    const top = agrega((r) => r.fonte);
    const max = top[0]?.[1].docs ?? 1;
    return top.map(([nome, v]) => ({ nome, valor: `${v.docs} docs`, num: v.docs / max, extra: `${v.cit} citações` }));
  }
  if (aba.value === "autores") {
    const top = agrega((r) => r.autores);
    const max = top[0]?.[1].docs ?? 1;
    return top.map(([nome, v]) => ({ nome, valor: `${v.docs} docs`, num: v.docs / max, extra: `${v.cit} citações` }));
  }
  if (aba.value === "palavras") {
    const top = agrega((r) => [...r.palavrasAutor, ...r.palavrasIndice]);
    const max = top[0]?.[1].docs ?? 1;
    return top.map(([nome, v]) => ({ nome, valor: `${v.docs} docs`, num: v.docs / max, extra: `${v.cit} citações` }));
  }
  if (aba.value === "paises") {
    const top = agrega((r) => r.paises ?? []);
    const max = top[0]?.[1].docs ?? 1;
    return top.map(([nome, v]) => ({ nome, valor: `${v.docs} docs`, num: v.docs / max, extra: `${v.cit} citações` }));
  }
  return [...REGISTROS]
    .sort((a, b) => (b.citacoes ?? 0) - (a.citacoes ?? 0))
    .slice(0, 8)
    .map((r, i, arr) => ({
      nome: r.titulo || "(sem título)",
      valor: `${r.citacoes ?? 0} citações`,
      num: (r.citacoes ?? 0) / Math.max(arr[0]?.citacoes ?? 1, 1),
      extra: [r.autores[0] ? r.autores[0] + (r.autores.length > 1 ? " et al." : "") : "", r.fonte, r.ano].filter(Boolean).join(" · "),
      href: r.doi ? `https://doi.org/${encodeURIComponent(r.doi)}` : undefined,
    }));
});
</script>

<template>
  <div class="lab lab-metricas">
    <div class="metricas-numeros">
      <div><strong>{{ docs }}</strong><span>documentos</span></div>
      <div><strong>{{ anos[0] }}–{{ anos[anos.length - 1] }}</strong><span>período</span></div>
      <div><strong>{{ fontes.size }}</strong><span>{{ fontes.size === 1 ? "periódico" : "periódicos" }}</span></div>
      <div><strong>{{ autoresUnicos.size }}</strong><span>autores únicos</span></div>
      <div><strong>{{ mediaCit.toFixed(1).replace(".", ",") }}</strong><span>citações por documento</span></div>
      <div><strong>{{ hIndex }} / {{ gIndex }}</strong><span>índices h / g do corpus</span></div>
      <div><strong>{{ pctIntl }}%</strong><span>documentos com colaboração internacional</span></div>
    </div>

    <div class="metricas-grafico">
      <div class="metricas-grafico-topo">
        <span class="lab-detalhe-rot">Produção anual</span>
        <div class="lab-grupo" role="group" aria-label="Métrica das barras">
          <button type="button" class="lab-chip" :class="{ ativo: metrica === 'docs' }" :aria-pressed="metrica === 'docs'" @click="metrica = 'docs'">Documentos</button>
          <button type="button" class="lab-chip" :class="{ ativo: metrica === 'citacoes' }" :aria-pressed="metrica === 'citacoes'" @click="metrica = 'citacoes'">Citações</button>
        </div>
      </div>
      <div class="metricas-barras" @mouseleave="anoFoco = null">
        <button
          v-for="b in serie"
          :key="b.ano"
          type="button"
          class="metrica-ano"
          :class="{ foco: anoFoco === b.ano }"
          :title="`${b.ano}: ${b.docs} documentos, ${b.citacoes} citações`"
          :aria-label="`${b.ano}: ${b.docs} documentos e ${b.citacoes} citações`"
          @mouseenter="anoFoco = b.ano"
          @focus="anoFoco = b.ano"
          @blur="anoFoco = null"
        >
          <i :style="{ height: b.alt + '%' }"></i>
          <span>{{ b.ano }}</span>
        </button>
      </div>
      <p class="metricas-resumo" aria-live="polite">{{ resumoAno }}</p>
    </div>

    <div class="metricas-tabela">
      <div class="lab-grupo metricas-abas" role="tablist" aria-label="Rankings do corpus">
        <button
          v-for="a in abas"
          :key="a.id"
          type="button"
          role="tab"
          class="lab-chip"
          :class="{ ativo: aba === a.id }"
          :aria-selected="aba === a.id"
          @click="aba = a.id"
        >
          {{ a.nome }}
        </button>
      </div>
      <ol class="metricas-lista">
        <li v-for="(l, k) in linhas" :key="k">
          <span class="metrica-pos">{{ k + 1 }}</span>
          <span class="metrica-nome">
            <a v-if="l.href" :href="l.href" target="_blank" rel="noopener noreferrer">{{ l.nome }}</a>
            <template v-else>{{ l.nome }}</template>
            <small v-if="l.extra">{{ l.extra }}</small>
          </span>
          <span class="metrica-barra"><i :style="{ width: Math.max(3, Math.round(l.num * 100)) + '%' }"></i></span>
          <span class="metrica-valor">{{ l.valor }}</span>
        </li>
      </ol>
      <p class="lab-nota">Médias de {{ mediaAutores.toFixed(1).replace(".", ",") }} autores por documento. Os índices h e g valem só para os {{ docs }} documentos desta amostra; países e instituições vêm das afiliações do Scopus.</p>
    </div>
  </div>
</template>
