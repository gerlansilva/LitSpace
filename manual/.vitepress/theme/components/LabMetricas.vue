<script setup lang="ts">
import { computed, ref } from "vue";
import {
  maisCitados,
  paraCsv,
  palavrasPorAno,
  resumoCorpus,
  tabelaMetricas,
  type Dimensao,
  type Ordem,
} from "@core/metricas";
import type { Registro } from "@core/bibliografia";
import { ANOS, REGISTROS, fmtNum } from "../lib/lab";

const regs = REGISTROS as Registro[];
const resumo = resumoCorpus(regs);
const anos = resumo.anos;
const docs = resumo.documentos;
const pctIntl = docs ? (100 * resumo.comColaboracaoInternacional) / docs : 0;

const metrica = ref<"documentos" | "citacoes">("documentos");
const anoFoco = ref<number | null>(null);

const serie = computed(() => {
  const max = Math.max(...anos.map((b) => b[metrica.value]), 1);
  return anos.map((b) => ({ ...b, alt: Math.max(2, Math.round((b[metrica.value] / max) * 100)) }));
});
const resumoAno = computed(() => {
  const b = anoFoco.value !== null ? anos.find((x) => x.ano === anoFoco.value) : null;
  if (!b) return `${docs} documentos entre ${ANOS[0]} e ${ANOS[ANOS.length - 1]}. Passe o mouse sobre as barras para explorar cada ano.`;
  return `${b.ano}: ${b.documentos} ${b.documentos === 1 ? "documento" : "documentos"} e ${b.citacoes} citações recebidas no corpus (${b.acumulado} documentos acumulados até o ano).`;
});

type Aba = Dimensao | "citados";
const abas: { id: Aba; nome: string }[] = [
  { id: "instituicoes", nome: "Instituições" },
  { id: "paises", nome: "Países" },
  { id: "autores", nome: "Autores" },
  { id: "periodicos", nome: "Periódicos" },
  { id: "palavras", nome: "Palavras-chave" },
  { id: "citados", nome: "Mais citados" },
];
const PLURAL: Record<Dimensao, string> = {
  paises: "países",
  instituicoes: "instituições",
  autores: "autores",
  periodicos: "periódicos",
  palavras: "palavras-chave",
};
const NOME_DIM: Record<Dimensao, string> = {
  paises: "País",
  instituicoes: "Instituição",
  autores: "Autor",
  periodicos: "Periódico",
  palavras: "Palavra-chave",
};
const ORDENS: { v: Ordem; nome: string }[] = [
  { v: "documentos", nome: "Documentos" },
  { v: "citacoes", nome: "Citações" },
  { v: "media", nome: "Citações por documento" },
  { v: "h", nome: "Índice h" },
];
const aba = ref<Aba>("instituicoes");
const ordem = ref<Ordem>("documentos");
const minDocs = ref(1);
const topo = ref(10);

const linhas = computed(() => (aba.value === "citados" ? [] : tabelaMetricas(regs, aba.value, topo.value, ordem.value, minDocs.value)));
const citados = computed(() => (aba.value === "citados" ? maisCitados(regs, topo.value) : []));
const palavrasAno = computed(() => (aba.value === "palavras" ? palavrasPorAno(regs, 15) : []));

const resumoLista = computed(() => {
  const total = aba.value === "citados" ? regs.length : tabelaMetricas(regs, aba.value, 100000, ordem.value, minDocs.value).length;
  const mostrados = aba.value === "citados" ? citados.value.length : linhas.value.length;
  const rot = aba.value === "citados" ? "documentos" : PLURAL[aba.value];
  if (aba.value === "citados") return `Os ${mostrados} documentos mais citados do corpus (de ${total} documentos).`;
  return `${mostrados} ${rot} de ${total} com pelo menos ${minDocs.value} ${minDocs.value === 1 ? "documento" : "documentos"}, entre os ${topo.value} primeiros por ${ORDENS.find((o) => o.v === ordem.value)?.nome.toLowerCase()}.`;
});

function baixar(nome: string, texto: string) {
  const blob = new Blob([texto], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function baixarCsv() {
  if (aba.value === "citados") {
    const cab = ["#", "Citações", "Ano", "Autores", "Título", "Fonte", "DOI"];
    const corpo = citados.value.map((x, i) => [i + 1, x.citacoes, x.ano ?? "", x.autores, x.titulo, x.fonte, x.doi ?? ""]);
    baixar("metricas-mais-citados.csv", paraCsv(cab, corpo));
    return;
  }
  const dim = aba.value;
  const cab = ["#", NOME_DIM[dim], "Documentos", "Citações", "Citações por documento", "h", "g", "Período"];
  const corpo = linhas.value.map((x, i) => [
    i + 1,
    x.nome,
    x.documentos,
    x.citacoes,
    x.media,
    x.h,
    x.g,
    x.de === undefined ? "" : x.de === x.ate ? String(x.de) : `${x.de}–${x.ate}`,
  ]);
  baixar(`metricas-${dim}.csv`, paraCsv(cab, corpo));
}
</script>

<template>
  <div class="lab lab-metricas">
    <div class="metricas-numeros">
      <div><strong>{{ docs }}</strong><span>documentos</span></div>
      <div><strong>{{ ANOS[0] }}–{{ ANOS[ANOS.length - 1] }}</strong><span>período</span></div>
      <div><strong>{{ resumo.periodicosUnicos }}</strong><span>{{ resumo.periodicosUnicos === 1 ? "periódico" : "periódicos" }}</span></div>
      <div><strong>{{ resumo.autoresUnicos }}</strong><span>autores únicos</span></div>
      <div><strong>{{ fmtNum(resumo.mediaCitacoes, 2) }}</strong><span>citações por documento</span></div>
      <div><strong>{{ resumo.h }} / {{ resumo.g }}</strong><span>índices h / g do corpus</span></div>
      <div><strong>{{ Math.round(pctIntl) }}%</strong><span>documentos com colaboração internacional</span></div>
      <div><strong>{{ resumo.paisesUnicos }}</strong><span>países</span></div>
      <div><strong>{{ resumo.instituicoesUnicas }}</strong><span>instituições</span></div>
      <div><strong>{{ fmtNum(resumo.autoresPorDoc, 2) }}</strong><span>autores por documento</span></div>
      <div v-if="resumo.crescimentoAnual !== null"><strong>{{ fmtNum(resumo.crescimentoAnual, 2) }}%</strong><span>crescimento anual (tendência)</span></div>
      <div><strong>{{ resumo.citacoesTotal }}</strong><span>citações recebidas</span></div>
    </div>

    <div class="metricas-grafico">
      <div class="metricas-grafico-topo">
        <span class="lab-detalhe-rot">Produção anual</span>
        <div class="lab-grupo" role="group" aria-label="Métrica das barras">
          <button type="button" class="lab-chip" :class="{ ativo: metrica === 'documentos' }" :aria-pressed="metrica === 'documentos'" @click="metrica = 'documentos'">Documentos</button>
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
          :title="`${b.ano}: ${b.documentos} documentos, ${b.citacoes} citações`"
          :aria-label="`${b.ano}: ${b.documentos} documentos e ${b.citacoes} citações`"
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
      <div class="metricas-barra-topo">
        <div class="lab-grupo metricas-abas" role="tablist" aria-label="Rankings e listas do corpus">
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
        <button type="button" class="lab-btn lab-btn-mini" @click="baixarCsv">Baixar CSV</button>
      </div>

      <div class="lab-controles metricas-controles">
        <label v-if="aba !== 'citados'" class="lab-select">
          <span class="lab-rot">Ordem</span>
          <select v-model="ordem">
            <option v-for="o in ORDENS" :key="o.v" :value="o.v">{{ o.nome }}</option>
          </select>
        </label>
        <label v-if="aba !== 'citados'" class="lab-select">
          <span class="lab-rot">Mín. docs</span>
          <select v-model.number="minDocs">
            <option :value="1">1</option>
            <option :value="2">2</option>
            <option :value="3">3</option>
            <option :value="5">5</option>
          </select>
        </label>
        <label class="lab-select">
          <span class="lab-rot">Top</span>
          <select v-model.number="topo">
            <option :value="10">10</option>
            <option :value="20">20</option>
            <option :value="50">50</option>
            <option :value="100">100</option>
          </select>
        </label>
      </div>

      <p class="tabela-conta" aria-live="polite">{{ resumoLista }}</p>

      <div v-if="aba !== 'citados'" class="tabela-rolagem-lab metricas-rolagem">
        <table class="tabela-lab">
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">{{ NOME_DIM[aba] }}</th>
              <th scope="col" class="num">Documentos</th>
              <th scope="col" class="num">Citações</th>
              <th scope="col" class="num">Cit./doc</th>
              <th scope="col" class="num">h</th>
              <th scope="col" class="num">g</th>
              <th scope="col">Período</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(l, k) in linhas" :key="l.nome">
              <td class="num met-pos">{{ k + 1 }}</td>
              <td class="tabela-item-nome">{{ l.nome }}</td>
              <td class="num">{{ l.documentos }}</td>
              <td class="num">{{ l.citacoes }}</td>
              <td class="num">{{ fmtNum(l.media, 2) }}</td>
              <td class="num">{{ l.h }}</td>
              <td class="num">{{ l.g }}</td>
              <td>{{ l.de !== undefined ? (l.de === l.ate ? l.de : `${l.de}–${l.ate}`) : "—" }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else class="tabela-rolagem-lab metricas-rolagem">
        <table class="tabela-lab tabela-lab-docs">
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col" class="num">Citações</th>
              <th scope="col" class="num">Ano</th>
              <th scope="col">Autores</th>
              <th scope="col">Título</th>
              <th scope="col">Fonte</th>
              <th scope="col">DOI</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(x, k) in citados" :key="k">
              <td class="num met-pos">{{ k + 1 }}</td>
              <td class="num"><b>{{ x.citacoes }}</b></td>
              <td class="num">{{ x.ano ?? "—" }}</td>
              <td>{{ x.autores }}</td>
              <td class="tabela-titulo">{{ x.titulo }}</td>
              <td>{{ x.fonte }}</td>
              <td>
                <a v-if="x.doi" :href="`https://doi.org/${encodeURIComponent(x.doi)}`" target="_blank" rel="noopener noreferrer">{{ x.doi }}</a>
                <span v-else>—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <details v-if="aba === 'palavras' && palavrasAno.length" class="metricas-detalhe">
        <summary>Palavras-chave por ano · {{ palavrasAno.length }} pares mais frequentes</summary>
        <div class="tabela-rolagem-lab metricas-rolagem-curta">
          <table class="tabela-lab">
            <thead>
              <tr>
                <th scope="col" class="num">Ano</th>
                <th scope="col">Palavra-chave</th>
                <th scope="col" class="num">Ocorrências</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(x, k) in palavrasAno" :key="k">
                <td class="num">{{ x.ano }}</td>
                <td>{{ x.palavra }}</td>
                <td class="num">{{ x.n }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>

      <p class="lab-nota">
        Os índices h e g são calculados só com os documentos deste corpus, não são os do Scopus nem os dos autores. Documentos com vários países, instituições ou
        autores contam uma vez para cada um. Em <em>Palavras-chave</em>, o laboratório soma palavras de autor e de índice sem aplicar vocabulário.
      </p>
    </div>
  </div>
</template>
