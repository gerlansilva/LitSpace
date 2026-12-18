<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { matrizColaboracao } from "@core/metricas";
import { svgCordas } from "@ui/cordas";
import { svgMapaMundi } from "@ui/mapamundi";
import { REGISTROS } from "../lib/lab";

type Dimensao = "paises" | "instituicoes";
type Figura = "mapa" | "cordas";

const dim = ref<Dimensao>("paises");
const figura = ref<Figura>("mapa");
const topo = ref(20);
const minPar = ref(0);
const titulo = ref("");
const detalhe = ref("");
const svgMapa = ref("");
const carregando = ref(false);
const semMapa = ref<string[]>([]);
const omitidos = ref(0);
const minParUsado = ref(1);
const erro = ref("");
let gerarId = 0;
let cliente = false;

const matriz = computed(() => matrizColaboracao(REGISTROS, dim.value, topo.value));
const cordasSvg = computed(() => svgCordas(matriz.value.nomes, matriz.value.docs, matriz.value.m, { titulo: titulo.value || undefined }));
const svgAtual = computed(() => (figura.value === "mapa" && dim.value === "paises" ? svgMapa.value : cordasSvg.value));
const pares = computed(() => {
  const m = matriz.value.m;
  let n = 0;
  for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) if (m[i][j] > 0) n++;
  return n;
});

const nota = computed(() => {
  if (figura.value === "mapa" && dim.value === "paises") {
    const partes = [
      "Cada país é pintado conforme o nº de documentos (mais escuro = mais produção). Os arcos ligam os países que publicaram juntos e são mais espessos quanto mais documentos em coautoria.",
    ];
    if (omitidos.value > 0) partes.push(`Foram omitidos ${omitidos.value} arcos mais fracos para a figura ficar legível (use "Arcos" para mostrar todos).`);
    partes.push("Passe o mouse para ver os números.");
    if (semMapa.value.length) partes.push(`Sem posição no mapa: ${semMapa.value.join(", ")}.`);
    return partes.join(" ");
  }
  const unidade = dim.value === "paises" ? "um país" : "uma instituição";
  return `Cada arco é ${unidade}, com tamanho proporcional à produção (entre parênteses, nº de documentos). As fitas ligam quem publicou junto e são mais largas quanto mais documentos em coautoria. Passe o mouse para ver os números.`;
});

async function gerarMapa() {
  if (dim.value !== "paises" || figura.value !== "mapa") {
    carregando.value = false;
    return;
  }
  const id = ++gerarId;
  carregando.value = true;
  erro.value = "";
  try {
    const r = await svgMapaMundi(matriz.value.nomes, matriz.value.docs, matriz.value.m, {
      titulo: titulo.value || undefined,
      minPar: minPar.value || undefined,
    });
    if (id !== gerarId) return;
    // o manual usa fundo branco em todos os laboratórios; o mapa-múndi do aplicativo usa um cinza-azulado claro
    svgMapa.value = r.svg.replace('fill="#f7f8fb"', 'fill="#ffffff"');
    semMapa.value = r.semMapa;
    omitidos.value = r.omitidos;
    minParUsado.value = r.minPar;
  } catch (e) {
    if (id === gerarId) erro.value = e instanceof Error ? e.message : "Não foi possível desenhar o mapa-múndi.";
  }
  if (id === gerarId) carregando.value = false;
}

function trocarDim(d: Dimensao) {
  if (d === dim.value) return;
  dim.value = d;
  detalhe.value = "";
  if (d === "instituicoes" && figura.value === "mapa") figura.value = "cordas";
}

function trocarFigura(f: Figura) {
  if (f === figura.value) return;
  figura.value = f;
  detalhe.value = "";
}

function aoHover(ev: Event) {
  const alvo = ev.target as Element | null;
  const t = alvo?.querySelector?.("title")?.textContent?.trim();
  detalhe.value = t || "";
}

onMounted(() => {
  cliente = true;
  void gerarMapa();
});

watch([matriz, minPar, titulo, figura, dim], () => {
  if (!cliente) return;
  detalhe.value = "";
  void gerarMapa();
});
</script>

<template>
  <div class="lab lab-colab">
    <div class="lab-topo">
      <div class="lab-grupo" role="group" aria-label="Unidade">
        <button type="button" class="lab-chip" :class="{ ativo: dim === 'paises' }" :aria-pressed="dim === 'paises'" @click="trocarDim('paises')">Países</button>
        <button type="button" class="lab-chip" :class="{ ativo: dim === 'instituicoes' }" :aria-pressed="dim === 'instituicoes'" @click="trocarDim('instituicoes')">Instituições</button>
      </div>
      <div class="lab-grupo" role="group" aria-label="Figura">
        <button v-if="dim === 'paises'" type="button" class="lab-chip" :class="{ ativo: figura === 'mapa' }" :aria-pressed="figura === 'mapa'" @click="trocarFigura('mapa')">Mapa-múndi</button>
        <button type="button" class="lab-chip" :class="{ ativo: figura === 'cordas' }" :aria-pressed="figura === 'cordas'" @click="trocarFigura('cordas')">Diagrama de cordas</button>
      </div>
    </div>

    <div class="lab-controles">
      <label class="lab-select">
        <span class="lab-rot">Top</span>
        <select v-model.number="topo">
          <option :value="10">10</option>
          <option :value="15">15</option>
          <option :value="20">20</option>
          <option :value="30">30</option>
          <option :value="40">40</option>
        </select>
      </label>
      <label v-if="figura === 'mapa' && dim === 'paises'" class="lab-select">
        <span class="lab-rot">Arcos</span>
        <select v-model.number="minPar">
          <option :value="0">Automático (até 30)</option>
          <option :value="1">Todos</option>
          <option :value="2">Só ≥ 2 documentos</option>
          <option :value="3">Só ≥ 3</option>
          <option :value="5">Só ≥ 5</option>
        </select>
      </label>
      <label class="lab-select colab-titulo">
        <span class="lab-rot">Título</span>
        <input v-model="titulo" type="text" placeholder="opcional" aria-label="Título opcional da figura" @change="gerarMapa" />
      </label>
    </div>

    <div class="colab-fig" :class="{ 'colab-fig-cordas': figura === 'cordas' }" @pointerover="aoHover" @pointerleave="detalhe = ''">
      <div v-if="erro" class="palco-vazio">{{ erro }}</div>
      <div v-else-if="figura === 'mapa' && dim === 'paises' && !svgMapa" class="colab-carregando">
        {{ carregando ? "Carregando o mapa-múndi…" : "Sem mapa para mostrar." }}
      </div>
      <div v-else class="colab-svg" v-html="svgAtual"></div>
    </div>

    <div class="lab-rodape">
      <div class="lab-stats" aria-live="polite">
        <span><b>{{ matriz.nomes.length }}</b> {{ dim === "paises" ? (matriz.nomes.length === 1 ? "país" : "países") : matriz.nomes.length === 1 ? "instituição" : "instituições" }}</span>
        <span><b>{{ REGISTROS.length }}</b> documentos</span>
        <span><b>{{ pares }}</b> {{ pares === 1 ? "par em coautoria" : "pares em coautoria" }}</span>
        <span v-if="figura === 'mapa' && dim === 'paises' && minParUsado > 1">arcos a partir de <b>{{ minParUsado }}</b> {{ minParUsado === 1 ? "documento" : "documentos" }}</span>
        <span v-if="carregando && figura === 'mapa' && dim === 'paises'" class="lab-calc">desenhando…</span>
      </div>
    </div>

    <p class="colab-detalhe" aria-live="polite">
      {{ detalhe || "Passe o mouse sobre um país, um arco ou uma fita para ver o número de documentos." }}
    </p>
    <p class="lab-nota">{{ nota }}</p>
  </div>
</template>
