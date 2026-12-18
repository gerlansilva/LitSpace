<script setup lang="ts">
import { computed, ref } from "vue";
import MapaPalco from "./MapaPalco.vue";
import { useLab, fmtNum } from "../lib/lab";
import { clustersCsv, itensCsv, paraGraphml } from "@core/exportacao";
import { receitaDoMapa } from "@ui/receita";
import { OPCOES_PADRAO, type Estado } from "@ui/estado";
import { ESQUEMAS } from "@ui/paletas";

const { cfg, mapa, calculando } = useLab({ analise: "palavras-chave", minOcorrencias: 3, maxItens: 60 });
const vista = ref<"rede" | "sobreposicao">("rede");
const rotulos = ref(true);
const halos = ref(true);
const nomesCluster = ref(false);
const esquema = ref("Maré");
const selecionado = ref<number | null>(null);
const palco = ref<InstanceType<typeof MapaPalco> | null>(null);
const status = ref("");

const esquemas = Object.keys(ESQUEMAS);
const stats = computed(() => (mapa.value ? { itens: mapa.value.itens.length, links: mapa.value.links.length } : { itens: 0, links: 0 }));

const receita = computed(() => {
  const mp = mapa.value;
  if (!mp) return "";
  const est = {
    mapa: mp,
    nomeArquivo: "amostra",
    aba: vista.value,
    opcoes: OPCOES_PADRAO(),
    vista: { zoom: 1, cx: 0, cy: 0 },
    hover: null,
    selecionado: null,
    clusterFoco: null,
    nomesCluster: new Map(),
  } as unknown as Estado;
  return receitaDoMapa(est).texto;
});

function baixar(nome: string, dados: BlobPart, tipo: string) {
  const blob = dados instanceof Blob ? dados : new Blob([dados], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function baixarSvg() {
  const svg = palco.value?.obterSvg();
  if (!svg) return;
  baixar("mapa-litspace.svg", svg, "image/svg+xml;charset=utf-8");
  status.value = "SVG baixado — vetor com os nomes atuais dos itens.";
}

async function baixarPng() {
  const svg = palco.value?.obterSvg();
  if (!svg) return;
  status.value = "Gerando PNG…";
  try {
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
    const img = new Image();
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error("Não foi possível converter o SVG em imagem."));
      img.src = url;
    });
    const w = img.naturalWidth || 1000;
    const h = img.naturalHeight || 560;
    const k = 2;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(w * k);
    canvas.height = Math.round(h * k);
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.scale(k, k);
      ctx.drawImage(img, 0, 0, w, h);
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/png"));
      if (blob) baixar("mapa-litspace.png", blob, "image/png");
      status.value = "PNG baixado em resolução dobrada (2×).";
    }
    URL.revokeObjectURL(url);
  } catch (e) {
    status.value = e instanceof Error ? e.message : "Falha ao gerar o PNG.";
  }
}

function baixarCsvItens() {
  if (!mapa.value) return;
  baixar("itens.csv", itensCsv(mapa.value), "text/csv;charset=utf-8");
  status.value = "CSV dos itens baixado (ponto e vírgula, abre no Excel em português).";
}

function baixarCsvClusters() {
  if (!mapa.value) return;
  baixar("clusters.csv", clustersCsv(mapa.value), "text/csv;charset=utf-8");
  status.value = "CSV dos clusters baixado.";
}

function baixarGraphml() {
  if (!mapa.value) return;
  baixar("rede.graphml", paraGraphml(mapa.value), "application/xml;charset=utf-8");
  status.value = "GraphML baixado — abre no Gephi, Cytoscape, yEd ou NetworkX.";
}

async function copiarReceita() {
  const txt = receita.value;
  if (!txt) return;
  try {
    await navigator.clipboard.writeText(txt);
    status.value = "Receita copiada para a área de transferência.";
  } catch {
    const ta = document.createElement("textarea");
    ta.value = txt;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      status.value = "Receita copiada.";
    } catch {
      status.value = "Não foi possível copiar automaticamente; selecione o texto abaixo.";
    }
    ta.remove();
  }
}
</script>

<template>
  <div class="lab lab-exportar">
    <div class="lab-topo">
      <div class="lab-grupo" role="group" aria-label="Visualização">
        <button type="button" class="lab-chip" :class="{ ativo: vista === 'rede' }" :aria-pressed="vista === 'rede'" @click="vista = 'rede'">Rede</button>
        <button type="button" class="lab-chip" :class="{ ativo: vista === 'sobreposicao' }" :aria-pressed="vista === 'sobreposicao'" @click="vista = 'sobreposicao'">Sobreposição</button>
      </div>
      <div class="lab-grupo export-opcoes">
        <label class="lab-check"><input v-model="rotulos" type="checkbox" /><span>Rótulos</span></label>
        <label class="lab-check"><input v-model="halos" type="checkbox" /><span>Áreas dos clusters</span></label>
        <label class="lab-check"><input v-model="nomesCluster" type="checkbox" /><span>Nomes dos clusters</span></label>
      </div>
    </div>

    <div class="lab-controles">
      <label class="lab-range">
        <span class="lab-rot">Mín. de ocorrências</span>
        <input v-model.number="cfg.minOcorrencias" type="range" min="1" max="8" step="1" />
        <output>{{ cfg.minOcorrencias }}</output>
      </label>
      <label v-if="vista === 'sobreposicao'" class="lab-select">
        <span class="lab-rot">Cores da sobreposição</span>
        <select v-model="esquema">
          <option v-for="e in esquemas" :key="e" :value="e">{{ e }}</option>
        </select>
      </label>
      <span v-if="calculando" class="lab-calc">recalculando…</span>
    </div>

    <MapaPalco
      ref="palco"
      :mapa="mapa"
      :vista="vista"
      :rotulos="rotulos"
      :halos="halos && vista === 'rede'"
      :nomes-cluster="nomesCluster && halos && vista === 'rede'"
      :esquema="esquema"
      :altura="420"
      :selecionado="selecionado"
      @selecionar="selecionado = $event"
    />

    <div class="export-acoes">
      <button type="button" class="lab-btn" @click="baixarSvg">Baixar SVG</button>
      <button type="button" class="lab-btn" @click="baixarPng">Baixar PNG (2×)</button>
      <button type="button" class="lab-btn" @click="baixarCsvItens">Itens (CSV)</button>
      <button type="button" class="lab-btn" @click="baixarCsvClusters">Clusters (CSV)</button>
      <button type="button" class="lab-btn" @click="baixarGraphml">GraphML</button>
      <button type="button" class="lab-btn" @click="copiarReceita">Copiar receita</button>
      <span class="export-status" aria-live="polite">{{ status }}</span>
    </div>

    <div class="export-stats lab-stats">
      <span><b>{{ stats.itens }}</b> itens</span>
      <span><b>{{ stats.links }}</b> ligações</span>
      <span>palavras-chave · mínimo {{ cfg.minOcorrencias }} · {{ vista === "rede" ? "rede" : "sobreposição" }} · {{ rotulos ? "com rótulos" : "sem rótulos" }}</span>
    </div>

    <div class="export-receita-area">
      <span class="lab-detalhe-rot">Receita deste mapa (texto pronto para o método)</span>
      <p class="export-receita">{{ receita }}</p>
    </div>
    <p class="lab-nota">
      Prévia com {{ fmtNum(stats.itens) }} itens e {{ fmtNum(stats.links) }} ligações. Os botões baixam arquivos gerados agora, a partir do mapa que está na tela: é o mesmo motor de exportação do LitSpace. Na janela Exportar do aplicativo também há PNG em 8,5 cm e 17 cm a 300 dpi, fundo transparente, título e o formato VOSviewer.
    </p>
  </div>
</template>
