<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import MapaPalco from "./MapaPalco.vue";
import { ESQUEMAS, PALETAS, css, type RGB } from "@ui/paletas";
import {
  ANOS,
  DESCRICAO_ANALISE,
  NOME_ANALISE,
  REGISTROS,
  aceitaFracionadaLab,
  analiseDeReferencia,
  estatisticasDoMapa,
  fmtNum,
  useLab,
  type AnaliseLab,
  type LabConfig,
  type VistaLab,
} from "../lib/lab";

const props = withDefaults(
  defineProps<{
    analise?: AnaliseLab;
    vista?: VistaLab;
    analises?: AnaliseLab[];
    min?: number;
    maxItens?: number;
    mostrarMin?: boolean;
    mostrarMax?: boolean;
    mostrarVistas?: boolean;
    mostrarRotulos?: boolean;
    mostrarClusters?: boolean;
    mostrarLayout?: boolean;
    mostrarAnalise?: boolean;
    mostrarPeriodo?: boolean;
    mostrarAparencia?: boolean;
    mostrarDescricao?: boolean;
    mostrarDetalhe?: boolean;
    mostrarPaleta?: boolean;
    altura?: number;
    inicial?: Partial<LabConfig>;
  }>(),
  {
    analise: "coautoria",
    vista: "rede",
    analises: () => ["coautoria", "palavras-chave", "paises"],
    min: undefined,
    maxItens: undefined,
    mostrarMin: true,
    mostrarMax: false,
    mostrarVistas: true,
    mostrarRotulos: true,
    mostrarClusters: false,
    mostrarLayout: false,
    mostrarAnalise: false,
    mostrarPeriodo: false,
    mostrarAparencia: false,
    mostrarDescricao: true,
    mostrarDetalhe: true,
    mostrarPaleta: false,
    altura: 500,
    inicial: () => ({}),
  },
);

const inicialCfg: Partial<LabConfig> = {
  analise: props.analise,
  ...(props.min !== undefined ? { minOcorrencias: props.min } : {}),
  ...(props.maxItens !== undefined ? { maxItens: props.maxItens } : {}),
  ...props.inicial,
};
const { cfg, mapa, pronto, calculando, erro } = useLab(inicialCfg);

const vistaAtual = ref<VistaLab>(props.vista);
const rotulos = ref(true);
const halos = ref(props.mostrarClusters);
const nomesCluster = ref(false);
const selecionado = ref<number | null>(null);
const clusterFoco = ref<number | null>(null);
const pontuacaoSel = ref("");
const esquema = ref("Maré");
const larguraKernel = ref(0.5);
const densidadeClusters = ref(false);
const paleta = ref("Tinta");
const variacaoRotulo = ref(0.5);
const variacaoLinha = ref(0.5);
const escala = ref(1);
const linhas = ref(true);
const linhasColoridas = ref(true);
const curvas = ref(true);
const contorno = ref(false);
const fundoPreto = ref(false);

const stats = computed(() => estatisticasDoMapa(mapa.value));
const docsPeriodo = computed(() => {
  const de = cfg.anoDe;
  const ate = cfg.anoAte;
  if (de === null && ate === null) return REGISTROS.length;
  return REGISTROS.filter((r) => r.ano !== undefined && (de === null || r.ano >= de) && (ate === null || r.ano <= ate)).length;
});

const pontuacoes = computed(() => mapa.value?.nomesPontuacoes ?? []);
const pontuacaoEfetiva = computed(() => {
  const lista = pontuacoes.value;
  return pontuacaoSel.value && lista.includes(pontuacaoSel.value) ? pontuacaoSel.value : lista[0] ?? "";
});
const esquemas = Object.keys(ESQUEMAS);

const clusters = computed(() => {
  const mp = mapa.value;
  if (!mp) return [];
  const cont = new Map<number, { n: number; top: string; topN: number }>();
  const pesoNome = mp.nomesPesos[0];
  mp.itens.forEach((it) => {
    if (it.cluster === undefined) return;
    const w = pesoNome ? it.pesos[pesoNome] ?? 0 : 1;
    const c = cont.get(it.cluster);
    if (!c) cont.set(it.cluster, { n: 1, top: it.rotulo, topN: w });
    else {
      c.n++;
      if (w > c.topN) {
        c.top = it.rotulo;
        c.topN = w;
      }
    }
  });
  const pal = PALETAS[paleta.value] ?? PALETAS.Tinta;
  return [...cont.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([c, v]) => ({ c, n: v.n, top: v.top, cor: css(pal[(c - 1) % pal.length] as RGB) }));
});

const itemSel = computed(() => {
  const mp = mapa.value;
  const s = selecionado.value;
  return mp && s !== null && s >= 0 && s < mp.itens.length ? mp.itens[s] : null;
});
const vizinhosSel = computed(() => {
  const mp = mapa.value;
  const s = selecionado.value;
  if (!mp || s === null) return [];
  return mp.links
    .filter((l) => l.a === s || l.b === s)
    .map((l) => ({ i: l.a === s ? l.b : l.a, forca: l.forca }))
    .sort((a, b) => b.forca - a.forca)
    .slice(0, 6)
    .map((v) => ({ ...v, rotulo: mp.itens[v.i].rotulo }));
});
const docsSel = computed(() => {
  const mp = mapa.value;
  const it = itemSel.value;
  const regs = mp?.registros;
  if (!it?.docs?.length || !regs) return [];
  return [...it.docs]
    .sort((a, b) => (regs[b].citacoes ?? -1) - (regs[a].citacoes ?? -1))
    .slice(0, 4)
    .map((d) => regs[d]);
});
const corSel = computed(() => {
  const mp = mapa.value;
  const it = itemSel.value;
  if (!mp || !it) return "#888";
  const pal = PALETAS[paleta.value] ?? PALETAS.Tinta;
  const c = it.cluster === undefined ? undefined : pal[(it.cluster - 1) % pal.length];
  return c ? css(c) : "#888";
});

const PADROES: Partial<Record<AnaliseLab, { min: number; max: number }>> = {
  coautoria: { min: 2, max: 60 },
  "palavras-chave": { min: 3, max: 60 },
  "palavras-chave-autor": { min: 3, max: 60 },
  paises: { min: 2, max: 60 },
  instituicoes: { min: 3, max: 60 },
  acoplamento: { min: 2, max: 50 },
  cocitacao: { min: 3, max: 50 },
};

function trocarAnalise(a: AnaliseLab) {
  if (a === cfg.analise) return;
  cfg.analise = a;
  const p = PADROES[a] ?? { min: 2, max: 60 };
  cfg.minOcorrencias = p.min;
  cfg.maxItens = p.max;
  selecionado.value = null;
  clusterFoco.value = null;
  pontuacaoSel.value = "";
}

function trocarVista(v: VistaLab) {
  vistaAtual.value = v;
  if (v === "densidade") clusterFoco.value = null;
}

function selecionar(i: number | null) {
  selecionado.value = i;
}

function toggleCluster(c: number) {
  clusterFoco.value = clusterFoco.value === c ? null : c;
}

function mudarAnoDe(ev: Event) {
  const v = (ev.target as HTMLSelectElement).value;
  cfg.anoDe = v === "" ? null : Number(v);
  if (cfg.anoDe !== null && cfg.anoAte !== null && cfg.anoDe > cfg.anoAte) cfg.anoAte = cfg.anoDe;
}
function mudarAnoAte(ev: Event) {
  const v = (ev.target as HTMLSelectElement).value;
  cfg.anoAte = v === "" ? null : Number(v);
  if (cfg.anoDe !== null && cfg.anoAte !== null && cfg.anoDe > cfg.anoAte) cfg.anoDe = cfg.anoAte;
}

function refazerPosicoes() {
  cfg.semente = (cfg.semente + 1) % 1000;
}

function aoEscLab(ev: KeyboardEvent) {
  if (ev.key === "Escape" && clusterFoco.value !== null) clusterFoco.value = null;
}
onMounted(() => window.addEventListener("keydown", aoEscLab));
onBeforeUnmount(() => window.removeEventListener("keydown", aoEscLab));

watch(nomesCluster, (v) => {
  if (v) halos.value = true;
});
watch(
  () => [cfg.atracao, cfg.repulsao] as const,
  ([a, r]) => {
    if (r >= a) cfg.repulsao = Math.max(0.25, Math.round((a - 0.25) * 100) / 100);
  },
);
watch(mapa, (mp) => {
  if (!mp) return;
  if (selecionado.value !== null && !mp.itens[selecionado.value]) selecionado.value = null;
  if (clusterFoco.value !== null && !mp.itens.some((it) => it.cluster === clusterFoco.value)) clusterFoco.value = null;
});

const temControles = computed(
  () =>
    props.mostrarMin ||
    props.mostrarMax ||
    props.mostrarClusters ||
    props.mostrarLayout ||
    props.mostrarAnalise ||
    props.mostrarPeriodo ||
    props.mostrarAparencia ||
    props.mostrarPaleta ||
    vistaAtual.value !== "rede",
);

const analiseCoocorrencia = computed(() => !analiseDeReferencia(cfg.analise) && cfg.analise !== "termos");

defineExpose({ cfg, mapa, selecionado, vista: vistaAtual });
</script>

<template>
  <div class="lab">
    <div v-if="analises.length > 1 || mostrarVistas || (mostrarRotulos && !mostrarAparencia)" class="lab-topo">
      <div v-if="analises.length > 1" class="lab-grupo" role="group" aria-label="Tipo de análise">
        <button
          v-for="a in analises"
          :key="a"
          type="button"
          class="lab-chip"
          :class="{ ativo: cfg.analise === a }"
          :aria-pressed="cfg.analise === a"
          @click="trocarAnalise(a)"
        >
          {{ NOME_ANALISE[a] }}
        </button>
      </div>
      <div v-if="mostrarVistas" class="lab-grupo" role="group" aria-label="Visualização">
        <button type="button" class="lab-chip" :class="{ ativo: vistaAtual === 'rede' }" :aria-pressed="vistaAtual === 'rede'" @click="trocarVista('rede')">Rede</button>
        <button type="button" class="lab-chip" :class="{ ativo: vistaAtual === 'sobreposicao' }" :aria-pressed="vistaAtual === 'sobreposicao'" @click="trocarVista('sobreposicao')">Sobreposição</button>
        <button type="button" class="lab-chip" :class="{ ativo: vistaAtual === 'densidade' }" :aria-pressed="vistaAtual === 'densidade'" @click="trocarVista('densidade')">Densidade</button>
      </div>
      <label v-if="mostrarRotulos && !mostrarAparencia" class="lab-check lab-check-topo">
        <input v-model="rotulos" type="checkbox" />
        <span>Rótulos</span>
      </label>
    </div>

    <p v-if="mostrarDescricao" class="lab-descricao">
      {{ DESCRICAO_ANALISE[cfg.analise] }}
      <span v-if="cfg.analise === 'acoplamento' || cfg.analise === 'cocitacao'" class="lab-nota">Aqui o mínimo é de citações e a amostra usa as 12 primeiras referências de cada documento.</span>
    </p>

    <div v-if="temControles" class="lab-controles">
      <label v-if="mostrarMin" class="lab-range">
        <span class="lab-rot">{{ analiseDeReferencia(cfg.analise) ? "Mín. de citações" : "Mín. de ocorrências" }}</span>
        <input v-model.number="cfg.minOcorrencias" type="range" min="1" max="8" step="1" />
        <output>{{ cfg.minOcorrencias }}</output>
      </label>

      <label v-if="mostrarMax" class="lab-range">
        <span class="lab-rot">Máx. de itens</span>
        <input v-model.number="cfg.maxItens" type="range" min="10" max="120" step="5" />
        <output>{{ cfg.maxItens }}</output>
      </label>

      <template v-if="mostrarAnalise">
        <label v-if="analiseCoocorrencia" class="lab-select">
          <span class="lab-rot">Medida</span>
          <select v-model="cfg.similaridade">
            <option value="contagem">Contagem</option>
            <option value="cosseno">Cosseno</option>
            <option value="jaccard">Jaccard</option>
            <option value="dice">Dice</option>
          </select>
        </label>
        <label class="lab-select">
          <span class="lab-rot">Poda</span>
          <select v-model="cfg.poda">
            <option value="nenhuma">Nenhuma</option>
            <option value="pathfinder">Pathfinder</option>
            <option value="arvore">Árvore geradora</option>
          </select>
        </label>
        <label v-if="analiseCoocorrencia" class="lab-range">
          <span class="lab-rot">Topo por ano</span>
          <input v-model.number="cfg.topPorAno" type="range" min="0" max="10" step="1" />
          <output>{{ cfg.topPorAno === 0 ? "desligado" : cfg.topPorAno }}</output>
        </label>
        <label v-if="aceitaFracionadaLab(cfg.analise)" class="lab-check">
          <input v-model="cfg.fracionada" type="checkbox" />
          <span>Contagem fracionada</span>
        </label>
        <label class="lab-check">
          <input v-model="cfg.soMaior" type="checkbox" />
          <span>Só o maior conjunto</span>
        </label>
      </template>

      <template v-if="mostrarPeriodo">
        <label class="lab-select">
          <span class="lab-rot">De</span>
          <select :value="cfg.anoDe ?? ''" @change="mudarAnoDe">
            <option value="">—</option>
            <option v-for="a in ANOS" :key="a" :value="a">{{ a }}</option>
          </select>
        </label>
        <label class="lab-select">
          <span class="lab-rot">Até</span>
          <select :value="cfg.anoAte ?? ''" @change="mudarAnoAte">
            <option value="">—</option>
            <option v-for="a in ANOS" :key="a" :value="a">{{ a }}</option>
          </select>
        </label>
      </template>

      <template v-if="vistaAtual === 'sobreposicao'">
        <label v-if="pontuacoes.length > 1" class="lab-select">
          <span class="lab-rot">Pontuação</span>
          <select :value="pontuacaoEfetiva" @change="pontuacaoSel = ($event.target as HTMLSelectElement).value">
            <option v-for="p in pontuacoes" :key="p" :value="p">{{ p }}</option>
          </select>
        </label>
        <label class="lab-select">
          <span class="lab-rot">Cores</span>
          <select v-model="esquema">
            <option v-for="e in esquemas" :key="e" :value="e">{{ e }}</option>
          </select>
        </label>
      </template>

      <template v-if="vistaAtual === 'densidade'">
        <label class="lab-range">
          <span class="lab-rot">Largura do kernel</span>
          <input v-model.number="larguraKernel" type="range" min="0.15" max="1.2" step="0.05" />
          <output>{{ fmtNum(larguraKernel) }}</output>
        </label>
        <label class="lab-check">
          <input v-model="densidadeClusters" type="checkbox" />
          <span>Por cluster</span>
        </label>
        <label v-if="!densidadeClusters" class="lab-select">
          <span class="lab-rot">Cores</span>
          <select v-model="esquema">
            <option v-for="e in esquemas" :key="e" :value="e">{{ e }}</option>
          </select>
        </label>
      </template>

      <template v-if="mostrarClusters">
        <label class="lab-range">
          <span class="lab-rot">Resolução</span>
          <input v-model.number="cfg.resolucao" type="range" min="0.2" max="3" step="0.05" />
          <output>{{ fmtNum(cfg.resolucao) }}</output>
        </label>
        <label class="lab-check">
          <input v-model="halos" type="checkbox" />
          <span>Áreas dos clusters</span>
        </label>
        <label class="lab-check">
          <input v-model="nomesCluster" type="checkbox" />
          <span>Nomes no mapa</span>
        </label>
      </template>

      <template v-if="mostrarLayout">
        <label class="lab-select">
          <span class="lab-rot">Normalização</span>
          <select v-model="cfg.normalizacao">
            <option value="forca-associacao">Força de associação</option>
            <option value="fracionamento">Fracionamento</option>
            <option value="nenhuma">Nenhuma</option>
          </select>
        </label>
        <label class="lab-range">
          <span class="lab-rot">Atração</span>
          <input v-model.number="cfg.atracao" type="range" min="0.5" max="4" step="0.25" />
          <output>{{ fmtNum(cfg.atracao) }}</output>
        </label>
        <label class="lab-range">
          <span class="lab-rot">Repulsão</span>
          <input v-model.number="cfg.repulsao" type="range" min="0.25" max="3.5" step="0.25" />
          <output>{{ fmtNum(cfg.repulsao) }}</output>
        </label>
        <button type="button" class="lab-btn" @click="refazerPosicoes">Refazer posições</button>
      </template>

      <template v-if="mostrarAparencia">
        <label class="lab-check">
          <input v-model="rotulos" type="checkbox" />
          <span>Rótulos</span>
        </label>
        <label class="lab-check">
          <input v-model="contorno" type="checkbox" />
          <span>Contorno do texto</span>
        </label>
        <label class="lab-range">
          <span class="lab-rot">Variação do texto</span>
          <input v-model.number="variacaoRotulo" type="range" min="0" max="1" step="0.05" />
          <output>{{ fmtNum(variacaoRotulo) }}</output>
        </label>
        <label class="lab-range">
          <span class="lab-rot">Escala</span>
          <input v-model.number="escala" type="range" min="0.65" max="1.6" step="0.05" />
          <output>{{ fmtNum(escala) }}</output>
        </label>
        <label class="lab-check">
          <input v-model="linhas" type="checkbox" />
          <span>Linhas</span>
        </label>
        <label class="lab-check">
          <input v-model="linhasColoridas" type="checkbox" />
          <span>Linhas coloridas</span>
        </label>
        <label class="lab-check">
          <input v-model="curvas" type="checkbox" />
          <span>Curvas</span>
        </label>
        <label class="lab-range">
          <span class="lab-rot">Espessura das linhas</span>
          <input v-model.number="variacaoLinha" type="range" min="0" max="1" step="0.05" />
          <output>{{ fmtNum(variacaoLinha) }}</output>
        </label>
        <label class="lab-check">
          <input v-model="fundoPreto" type="checkbox" />
          <span>Fundo preto</span>
        </label>
      </template>

      <label v-if="mostrarPaleta || mostrarClusters" class="lab-select">
        <span class="lab-rot">Paleta</span>
        <select v-model="paleta">
          <option v-for="(_, nome) in PALETAS" :key="nome" :value="nome">{{ nome }}</option>
        </select>
      </label>
    </div>

    <div class="lab-palco-area">
      <MapaPalco
        :mapa="mapa"
        :vista="vistaAtual"
        :rotulos="rotulos"
        :nomes-cluster="nomesCluster"
        :halos="halos && vistaAtual === 'rede'"
        :linhas="linhas"
        :linhas-coloridas="linhasColoridas"
        :curvas="curvas"
        :contorno="contorno"
        :pontuacao="pontuacaoEfetiva"
        :esquema="esquema"
        :largura-kernel="larguraKernel"
        :densidade-clusters="densidadeClusters"
        :paleta="paleta"
        :altura="altura"
        :selecionado="selecionado"
        :cluster-foco="vistaAtual === 'densidade' ? null : clusterFoco"
        :fundo-preto="fundoPreto"
        :variacao-rotulo="variacaoRotulo"
        :variacao-linha="variacaoLinha"
        :escala="escala"
        @selecionar="selecionar"
      />
    </div>

    <div class="lab-rodape">
      <div class="lab-stats" aria-live="polite">
        <span><b>{{ stats.itens }}</b> itens</span>
        <span><b>{{ stats.clusters }}</b> clusters</span>
        <span><b>{{ stats.links }}</b> ligações</span>
        <span><b>{{ docsPeriodo }}</b> documentos{{ cfg.anoDe !== null || cfg.anoAte !== null ? " no período" : "" }}</span>
        <span v-if="calculando" class="lab-calc">recalculando…</span>
        <span v-if="erro" class="lab-erro">{{ erro }}</span>
      </div>
      <div v-if="mostrarClusters && clusters.length" class="lab-clusters" aria-label="Clusters">
        <button
          v-for="c in clusters"
          :key="c.c"
          type="button"
          class="lab-cluster"
          :class="{ ativo: clusterFoco === c.c }"
          :title="`${c.n} itens · maior item: ${c.top}`"
          @click="toggleCluster(c.c)"
        >
          <i :style="{ background: c.cor }" />
          Cluster {{ c.c }}
          <small>{{ c.n }}</small>
        </button>
        <button v-if="clusterFoco !== null" type="button" class="lab-btn lab-btn-mini" @click="clusterFoco = null">Mostrar todos</button>
      </div>
    </div>

    <div v-if="mostrarDetalhe !== false && itemSel" class="lab-detalhe">
      <div class="lab-detalhe-topo">
        <span class="lab-detalhe-cor" :style="{ background: corSel }" />
        <strong>{{ itemSel.rotulo }}</strong>
        <span class="lab-detalhe-meta">
          <template v-if="itemSel.cluster !== undefined">Cluster {{ itemSel.cluster }} · </template>
          <template v-for="(v, k) in itemSel.pesos" :key="k">{{ k }}: <b>{{ fmtNum(v) }}</b> · </template>
          <template v-for="(v, k) in itemSel.pontuacoes" :key="k">{{ k }}: <b>{{ fmtNum(v) }}</b> · </template>
        </span>
        <button type="button" class="lab-fechar" aria-label="Fechar detalhes do item" @click="selecionado = null">×</button>
      </div>
      <div v-if="vizinhosSel.length" class="lab-detalhe-linha">
        <span class="lab-detalhe-rot">Ligado a:</span>
        <button v-for="v in vizinhosSel" :key="v.i" type="button" class="lab-vizinho" @click="selecionado = v.i">
          {{ v.rotulo }} <small>{{ fmtNum(v.forca) }}</small>
        </button>
      </div>
      <div v-if="docsSel.length" class="lab-detalhe-linha lab-detalhe-docs">
        <span class="lab-detalhe-rot">Documentos mais citados:</span>
        <span v-for="(d, k) in docsSel" :key="k" class="lab-doc">
          {{ d.titulo || "(sem título)" }}
          <small>{{ [d.fonte, d.ano, d.citacoes !== undefined ? d.citacoes + " citações" : ""].filter(Boolean).join(" · ") }}</small>
        </span>
      </div>
    </div>
  </div>
</template>
