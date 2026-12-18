<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { paraCsv } from "@core/metricas";
import type { Registro } from "@core/bibliografia";
import { REGISTROS, fmtNum, useLab } from "../lib/lab";

const { cfg, mapa, calculando, erro } = useLab({ analise: "palavras-chave", minOcorrencias: 3, maxItens: 45 });

type Aba = "itens" | "docs";
const aba = ref<Aba>("itens");
const filtroItens = ref("");
const filtroDocs = ref("");
const itemSel = ref<number | null>(null);
const soSel = ref(true);

const semAcento = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const baixar = (nome: string, texto: string, tipo: string) => {
  const blob = new Blob([texto], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
};

const grafo = computed(() => {
  const m = mapa.value;
  const n = m?.itens.length ?? 0;
  const grau = new Array<number>(n).fill(0);
  const forca = new Array<number>(n).fill(0);
  m?.links.forEach((l) => {
    grau[l.a]++;
    grau[l.b]++;
    forca[l.a] += l.forca;
    forca[l.b] += l.forca;
  });
  return { grau, forca };
});

type ColItens = "rotulo" | "cluster" | "docs" | "cit" | "ano" | "citMed" | "grau" | "forca";
interface LinhaItem {
  i: number;
  rotulo: string;
  cluster: number | undefined;
  docs: number;
  cit: number;
  ano: number | undefined;
  citMed: number | undefined;
  grau: number;
  forca: number;
}
const colunasItens: { col: ColItens; nome: string; num: boolean; dica?: string }[] = [
  { col: "rotulo", nome: "Item", num: false },
  { col: "cluster", nome: "Cluster", num: true },
  { col: "docs", nome: "Documentos", num: true },
  { col: "cit", nome: "Citações", num: true },
  { col: "ano", nome: "Ano médio", num: true, dica: "Ano médio de publicação dos documentos do item" },
  { col: "citMed", nome: "Citações médias", num: true, dica: "Média de citações dos documentos do item" },
  { col: "grau", nome: "Ligações", num: true, dica: "Número de ligações do item (grau)" },
  { col: "forca", nome: "Força total", num: true, dica: "Soma das forças das ligações do item" },
];
const ordemItens = ref<{ col: ColItens; asc: boolean }>({ col: "docs", asc: false });

const linhasItens = computed<LinhaItem[]>(() => {
  const m = mapa.value;
  if (!m) return [];
  const g = grafo.value;
  const temCit = m.nomesPesos.includes("Citações");
  return m.itens.map((it, i) => ({
    i,
    rotulo: it.rotulo,
    cluster: it.cluster,
    docs: it.docs?.length ?? it.pesos["Documentos"] ?? 0,
    cit: temCit ? it.pesos["Citações"] ?? 0 : it.docs?.reduce((s, d) => s + (REGISTROS[d]?.citacoes ?? 0), 0) ?? 0,
    ano: it.pontuacoes["Ano médio de publicação"],
    citMed: it.pontuacoes["Citações médias"],
    grau: g.grau[i] ?? 0,
    forca: g.forca[i] ?? 0,
  }));
});

function cmp(a: unknown, b: unknown, asc: boolean): number {
  if (a === b) return 0;
  if (a === undefined || a === null) return 1;
  if (b === undefined || b === null) return -1;
  const r = typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b), "pt-BR");
  return asc ? r : -r;
}

const itensFiltrados = computed(() => {
  const q = semAcento(filtroItens.value.trim());
  const { col, asc } = ordemItens.value;
  return linhasItens.value
    .filter((l) => !q || semAcento(l.rotulo).includes(q))
    .sort((a, b) => cmp(a[col], b[col], asc) || a.rotulo.localeCompare(b.rotulo, "pt-BR"));
});

function ordenarItens(col: ColItens, num: boolean) {
  if (ordemItens.value.col === col) ordemItens.value = { col, asc: !ordemItens.value.asc };
  else ordemItens.value = { col, asc: !num };
}

const itemSelObj = computed(() => {
  const m = mapa.value;
  const s = itemSel.value;
  return m && s !== null ? m.itens[s] ?? null : null;
});

type ColDocs = "titulo" | "autores" | "ano" | "fonte" | "citacoes" | "doi";
interface LinhaDoc {
  d: number;
  titulo: string;
  autores: string;
  autoresCompletos: string;
  ano: number | undefined;
  fonte: string;
  citacoes: number;
  doi: string | undefined;
}
const colunasDocs: { col: ColDocs; nome: string; num: boolean }[] = [
  { col: "titulo", nome: "Título", num: false },
  { col: "autores", nome: "Autores", num: false },
  { col: "ano", nome: "Ano", num: true },
  { col: "fonte", nome: "Fonte", num: false },
  { col: "citacoes", nome: "Citações", num: true },
  { col: "doi", nome: "DOI", num: false },
];
const ordemDocs = ref<{ col: ColDocs; asc: boolean }>({ col: "citacoes", asc: false });

const linhasDocs = computed<LinhaDoc[]>(() =>
  (REGISTROS as Registro[]).map((r, d) => ({
    d,
    titulo: r.titulo || "(sem título)",
    autores: r.autores.slice(0, 3).join("; ") + (r.autores.length > 3 ? " et al." : ""),
    autoresCompletos: r.autores.join("; "),
    ano: r.ano,
    fonte: r.fonte || "",
    citacoes: r.citacoes ?? 0,
    doi: r.doi,
  })),
);

const docsBase = computed(() => {
  const it = itemSelObj.value;
  if (soSel.value && it?.docs?.length) {
    const set = new Set(it.docs);
    return linhasDocs.value.filter((l) => set.has(l.d));
  }
  return linhasDocs.value;
});

const docsFiltrados = computed(() => {
  const q = semAcento(filtroDocs.value.trim());
  const { col, asc } = ordemDocs.value;
  return docsBase.value
    .filter((l) => !q || semAcento(`${l.titulo} ${l.autoresCompletos}`).includes(q))
    .sort((a, b) => cmp(a[col], b[col], asc) || a.titulo.localeCompare(b.titulo, "pt-BR"));
});

function ordenarDocs(col: ColDocs, num: boolean) {
  if (ordemDocs.value.col === col) ordemDocs.value = { col, asc: !ordemDocs.value.asc };
  else ordemDocs.value = { col, asc: !num };
}

function verDocsDoItem() {
  aba.value = "docs";
  soSel.value = true;
  filtroDocs.value = "";
  ordemDocs.value = { col: "citacoes", asc: false };
}

function trocarAba(a: Aba) {
  aba.value = a;
}

function baixarCsv() {
  if (aba.value === "itens") {
    const cab = colunasItens.map((c) => c.nome);
    const linhas = itensFiltrados.value.map((l) => [l.rotulo, l.cluster ?? "", l.docs, l.cit, l.ano ?? "", l.citMed ?? "", l.grau, l.forca]);
    baixar("tabela-itens.csv", paraCsv(cab, linhas), "text/csv;charset=utf-8");
  } else {
    const cab = ["Título", "Autores", "Ano", "Fonte", "Citações", "DOI"];
    const linhas = docsFiltrados.value.map((l) => [l.titulo, l.autoresCompletos, l.ano ?? "", l.fonte, l.citacoes, l.doi ?? ""]);
    baixar("tabela-documentos.csv", paraCsv(cab, linhas), "text/csv;charset=utf-8");
  }
}

watch(mapa, () => {
  if (itemSel.value !== null && !mapa.value?.itens[itemSel.value]) itemSel.value = null;
});
</script>

<template>
  <div class="lab lab-tabela">
    <div class="lab-topo">
      <div class="lab-grupo" role="tablist" aria-label="Tabela">
        <button
          type="button"
          role="tab"
          class="lab-chip"
          :class="{ ativo: aba === 'itens' }"
          :aria-selected="aba === 'itens'"
          @click="trocarAba('itens')"
        >
          Itens · {{ linhasItens.length }}
        </button>
        <button
          type="button"
          role="tab"
          class="lab-chip"
          :class="{ ativo: aba === 'docs' }"
          :aria-selected="aba === 'docs'"
          @click="trocarAba('docs')"
        >
          Documentos · {{ linhasDocs.length }}
        </button>
      </div>
      <label class="lab-range lab-range-topo">
        <span class="lab-rot">Mín. de ocorrências</span>
        <input v-model.number="cfg.minOcorrencias" type="range" min="3" max="6" step="1" />
        <output>{{ cfg.minOcorrencias }}</output>
      </label>
    </div>

    <div class="tabela-controles">
      <label class="tabela-busca">
        <span class="lab-rot">Filtrar</span>
        <input
          v-if="aba === 'itens'"
          v-model="filtroItens"
          type="search"
          placeholder="palavra-chave…"
          aria-label="Filtrar itens"
        />
        <input
          v-else
          v-model="filtroDocs"
          type="search"
          placeholder="título ou autor…"
          aria-label="Filtrar documentos"
        />
      </label>
      <button type="button" class="lab-btn lab-btn-mini" @click="baixarCsv">Baixar CSV</button>
      <span v-if="aba === 'docs' && itemSelObj" class="tabela-so">
        <label class="lab-check">
          <input v-model="soSel" type="checkbox" />
          <span>Só documentos de “{{ itemSelObj.rotulo }}”</span>
        </label>
      </span>
      <span v-if="aba === 'itens' && itemSelObj" class="tabela-sel">
        <span class="lab-detalhe-rot">Selecionado:</span>
        <strong>{{ itemSelObj.rotulo }}</strong>
        <button type="button" class="lab-btn lab-btn-mini" @click="verDocsDoItem">Ver documentos</button>
        <button type="button" class="lab-btn lab-btn-mini" @click="itemSel = null">Limpar</button>
      </span>
    </div>

    <p class="tabela-conta" aria-live="polite">
      <template v-if="aba === 'itens'">{{ itensFiltrados.length }} de {{ linhasItens.length }} itens · ordenado por {{ colunasItens.find((c) => c.col === ordemItens.col)?.nome.toLowerCase() }}</template>
      <template v-else>{{ docsFiltrados.length }} de {{ linhasDocs.length }} documentos{{ soSel && itemSelObj ? " de “" + itemSelObj.rotulo + "”" : "" }} · ordenado por {{ colunasDocs.find((c) => c.col === ordemDocs.col)?.nome.toLowerCase() }}</template>
      <span v-if="calculando" class="lab-calc">recalculando…</span>
    </p>

    <div v-if="erro" class="palco-vazio">{{ erro }}</div>
    <div v-else-if="aba === 'itens'" class="tabela-rolagem-lab">
      <table class="tabela-lab">
        <thead>
          <tr>
            <th
              v-for="c in colunasItens"
              :key="c.col"
              scope="col"
              :title="c.dica"
              :aria-sort="ordemItens.col === c.col ? (ordemItens.asc ? 'ascending' : 'descending') : 'none'"
            >
              <button type="button" :class="{ num: c.num }" @click="ordenarItens(c.col, c.num)">
                {{ c.nome }}<span v-if="ordemItens.col === c.col" aria-hidden="true">{{ ordemItens.asc ? " ▲" : " ▼" }}</span>
              </button>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="l in itensFiltrados"
            :key="l.i"
            :class="{ sel: itemSel === l.i }"
            tabindex="0"
            @click="itemSel = itemSel === l.i ? null : l.i"
            @keydown.enter.prevent="itemSel = itemSel === l.i ? null : l.i"
            @keydown.space.prevent="itemSel = itemSel === l.i ? null : l.i"
          >
            <td class="tabela-item-nome">{{ l.rotulo }}</td>
            <td class="num">{{ l.cluster ?? "—" }}</td>
            <td class="num">{{ fmtNum(l.docs) }}</td>
            <td class="num">{{ fmtNum(l.cit) }}</td>
            <td class="num">{{ l.ano !== undefined ? fmtNum(l.ano) : "—" }}</td>
            <td class="num">{{ l.citMed !== undefined ? fmtNum(l.citMed) : "—" }}</td>
            <td class="num">{{ l.grau }}</td>
            <td class="num">{{ fmtNum(l.forca) }}</td>
          </tr>
        </tbody>
      </table>
      <p v-if="!itensFiltrados.length" class="tabela-vazia">Nenhum item com “{{ filtroItens }}”. Limpe o filtro ou baixe o mínimo de ocorrências.</p>
    </div>

    <div v-else class="tabela-rolagem-lab">
      <table class="tabela-lab tabela-lab-docs">
        <thead>
          <tr>
            <th
              v-for="c in colunasDocs"
              :key="c.col"
              scope="col"
              :aria-sort="ordemDocs.col === c.col ? (ordemDocs.asc ? 'ascending' : 'descending') : 'none'"
            >
              <button type="button" :class="{ num: c.num }" @click="ordenarDocs(c.col, c.num)">
                {{ c.nome }}<span v-if="ordemDocs.col === c.col" aria-hidden="true">{{ ordemDocs.asc ? " ▲" : " ▼" }}</span>
              </button>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="l in docsFiltrados" :key="l.d">
            <td class="tabela-titulo">{{ l.titulo }}</td>
            <td>{{ l.autores }}</td>
            <td class="num">{{ l.ano ?? "—" }}</td>
            <td>{{ l.fonte }}</td>
            <td class="num">{{ l.citacoes }}</td>
            <td>
              <a v-if="l.doi" :href="`https://doi.org/${encodeURIComponent(l.doi)}`" target="_blank" rel="noopener noreferrer">{{ l.doi }}</a>
              <span v-else>—</span>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-if="!docsFiltrados.length" class="tabela-vazia">Nenhum documento com “{{ filtroDocs }}”. Limpe o filtro ou desmarque “Só documentos de”.</p>
    </div>

    <div class="lab-rodape">
      <div class="lab-stats" aria-live="polite">
        <span><b>{{ mapa?.itens.length ?? 0 }}</b> itens no mapa</span>
        <span><b>{{ mapa?.links.length ?? 0 }}</b> ligações</span>
        <span><b>{{ REGISTROS.length }}</b> documentos no corpus</span>
      </div>
    </div>

    <p class="lab-nota">
      Palavras-chave da amostra, mínimo {{ cfg.minOcorrencias }}. Clique no cabeçalho de uma coluna para ordenar e em uma linha de item para selecioná-lo e ver
      os documentos dele. No aplicativo, a tabela abre pela tecla <kbd>T</kbd> ou pelo painel esquerdo em Tabela.
    </p>
  </div>
</template>
