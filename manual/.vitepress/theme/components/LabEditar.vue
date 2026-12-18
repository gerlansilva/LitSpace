<script setup lang="ts">
import { computed, ref, shallowRef, watch } from "vue";
import MapaPalco from "./MapaPalco.vue";
import { mapaBibliografico, type OpcoesBib } from "@core/bibliografia";
import { agrupar } from "@core/cluster";
import { calcularLayout } from "@core/layout";
import { mesclarItens } from "@core/mesclar";
import { nomesParecidos, renomearNoMapa, removerItens, type MotivoParecido, type NomeParecido } from "@core/editar";
import { PALETAS, css } from "@ui/paletas";
import type { Mapa } from "@core/tipos";
import { REGISTROS, estatisticasDoMapa } from "../lib/lab";

function organizar(m: Mapa): Mapa {
  if (!m.itens.length) return m;
  const cl = agrupar(m.itens.length, m.links, { resolucao: 1, semente: 0 });
  m.itens.forEach((it, i) => (it.cluster = cl[i]));
  const lay = calcularLayout(m.itens.length, m.links, { semente: 0, iteracoesMax: 260, inicios: 1, compactar: true, evitarSobreposicao: true });
  m.itens.forEach((it, i) => {
    it.x = lay.x[i];
    it.y = lay.y[i];
  });
  return m;
}

function clonar(m: Mapa): Mapa {
  return {
    ...m,
    itens: m.itens.map((it) => ({ ...it, pesos: { ...it.pesos }, pontuacoes: { ...it.pontuacoes }, docs: it.docs ? [...it.docs] : undefined })),
    links: m.links.map((l) => ({ ...l })),
  };
}

const base = mapaBibliografico(REGISTROS, {
  analise: "palavras-chave",
  minOcorrencias: 1,
  maxItens: 30,
  similaridade: "contagem",
} as OpcoesBib);
const mapa = shallowRef<Mapa>(organizar(base));
const selecionado = ref<number | null>(null);
const novoNome = ref("");
const outro = ref("");
const aviso = ref("Clique em um item do mapa para renomear, mesclar ou excluir.");
const undo = ref<Mapa[]>([]);
const redo = ref<Mapa[]>([]);

const pal = PALETAS.Tinta;
const corDe = (c: number | undefined) => (c === undefined ? "#888" : css(pal[(c - 1) % pal.length]));
const stats = computed(() => estatisticasDoMapa(mapa.value));
const itemSel = computed(() => {
  const m = mapa.value;
  const s = selecionado.value;
  return m && s !== null && s >= 0 && s < m.itens.length ? m.itens[s] : null;
});
const outros = computed(() => {
  const s = selecionado.value;
  return mapa.value.itens
    .map((it, i) => ({ i, r: it.rotulo }))
    .filter((x) => x.i !== s)
    .sort((a, b) => a.r.localeCompare(b.r, "pt-BR"));
});

const parecidos = computed<NomeParecido[]>(() => {
  const m = mapa.value;
  const s = selecionado.value;
  const nome = novoNome.value.trim();
  if (!m || s === null || !nome || nome === m.itens[s]?.rotulo) return [];
  return nomesParecidos(m, s, nome, 3);
});

const motivoTexto: Record<MotivoParecido, string> = {
  igual: "nome idêntico",
  plural: "singular/plural",
  contido: "um nome contém o outro",
  parecido: "grafia muito parecida",
};

watch(selecionado, (s) => {
  const m = mapa.value;
  novoNome.value = s !== null && m.itens[s] ? m.itens[s].rotulo : "";
  outro.value = "";
});

function escolher(i: number | null) {
  selecionado.value = i;
  const m = mapa.value;
  if (i !== null && m.itens[i]) aviso.value = `Selecionado: “${m.itens[i].rotulo}”. Renomeie, mescle ou exclua no painel ao lado.`;
}

function registrar(novo: Mapa, msg: string, reorganizar = true) {
  undo.value.push(clonar(mapa.value));
  redo.value = [];
  mapa.value = reorganizar ? organizar(novo) : novo;
  selecionado.value = null;
  aviso.value = msg;
}

function renomear(forcar = false) {
  const m = mapa.value;
  const s = selecionado.value;
  if (!m || s === null) return;
  const nome = novoNome.value.trim();
  if (!nome || nome === m.itens[s].rotulo) return;
  if (parecidos.value.length && !forcar) {
    aviso.value = "Confira o aviso de nome parecido antes de renomear.";
    return;
  }
  const antes = m.itens[s].rotulo;
  const novo = renomearNoMapa(m, s, nome);
  undo.value.push(clonar(m));
  redo.value = [];
  mapa.value = novo;
  aviso.value = `“${antes}” agora se chama “${nome}”. As ligações não mudaram.`;
  novoNome.value = nome;
}

function mesclar(i: number | null, j: number | null) {
  const m = mapa.value;
  if (!m || i === null || j === null || Number.isNaN(j) || i === j) return;
  const a = m.itens[i]?.rotulo;
  const b = m.itens[j]?.rotulo;
  if (!a || !b) return;
  const mesclado = mesclarItens(m, [i, j], a);
  registrar(mesclado, `“${a}” e “${b}” viraram um só item: documentos unidos, pesos e ligações recalculados.`);
  outro.value = "";
}

function excluir() {
  const m = mapa.value;
  const s = selecionado.value;
  if (!m || s === null) return;
  const nome = m.itens[s].rotulo;
  registrar(removerItens(m, [s]), `“${nome}” saiu do mapa (os documentos continuam no corpus).`);
}

function desfazer() {
  const prev = undo.value.pop();
  if (!prev) return;
  redo.value.push(clonar(mapa.value));
  mapa.value = prev;
  selecionado.value = null;
  aviso.value = "Última ação desfeita.";
}

function refazer() {
  const prox = redo.value.pop();
  if (!prox) return;
  undo.value.push(clonar(mapa.value));
  mapa.value = prox;
  selecionado.value = null;
  aviso.value = "Ação refeita.";
}
</script>

<template>
  <div class="lab lab-editar">
    <div class="editor-topo">
      <div class="lab-grupo">
        <button type="button" class="lab-btn" :disabled="!undo.length" @click="desfazer">↶ Desfazer</button>
        <button type="button" class="lab-btn" :disabled="!redo.length" @click="refazer">↷ Refazer</button>
      </div>
      <span class="editor-aviso" aria-live="polite">{{ aviso }}</span>
    </div>

    <div class="editor-grade">
      <div class="editor-mapa">
        <MapaPalco
          :mapa="mapa"
          vista="rede"
          :rotulos="true"
          :halos="true"
          :altura="430"
          :selecionado="selecionado"
          @selecionar="escolher"
        />
        <div class="lab-rodape">
          <div class="lab-stats">
            <span><b>{{ stats.itens }}</b> itens</span>
            <span><b>{{ stats.clusters }}</b> clusters</span>
            <span><b>{{ stats.links }}</b> ligações</span>
          </div>
          <span class="lab-nota lab-nota-inline">palavras-chave · top 30</span>
        </div>
      </div>

      <aside class="editor-painel">
        <template v-if="itemSel && selecionado !== null">
          <div class="editor-sel">
            <i :style="{ background: corDe(itemSel.cluster) }"></i>
            <div>
              <strong>{{ itemSel.rotulo }}</strong>
              <small>Cluster {{ itemSel.cluster ?? "—" }} · {{ itemSel.pesos["Documentos"] ?? "—" }} documentos</small>
            </div>
          </div>

          <label class="editor-campo">
            <span class="lab-rot">Renomear item</span>
            <input v-model="novoNome" type="text" spellcheck="false" @keydown.enter.prevent="renomear(false)" />
          </label>
          <button type="button" class="lab-btn" @click="renomear(false)">Renomear</button>

          <div v-if="parecidos.length" class="editor-alerta" role="alert">
            <p v-if="parecidos[0].motivo === 'igual'">
              Já existe um item com este nome: <strong>{{ parecidos[0].rotulo }}</strong>.
            </p>
            <p v-else>
              Nome parecido com <strong>{{ parecidos[0].rotulo }}</strong> ({{ motivoTexto[parecidos[0].motivo] }}).
            </p>
            <p class="lab-nota">
              Mesclar une os documentos dos dois itens e recalcula pesos e ligações; só renomear mantém os dois itens separados, agora com nomes iguais ou parecidos.
            </p>
            <div class="editor-botoes">
              <button type="button" class="lab-btn editor-primario" @click="mesclar(selecionado, parecidos[0].indice)">Mesclar com {{ parecidos[0].rotulo }}</button>
              <button type="button" class="lab-btn" @click="renomear(true)">Só renomear</button>
            </div>
          </div>

          <label class="editor-campo">
            <span class="lab-rot">Mesclar com outro item</span>
            <select v-model="outro">
              <option value="">Escolha um item…</option>
              <option v-for="o in outros" :key="o.i" :value="String(o.i)">{{ o.r }}</option>
            </select>
          </label>
          <button type="button" class="lab-btn" :disabled="outro === ''" @click="mesclar(selecionado, outro === '' ? null : Number(outro))">Mesclar os dois</button>

          <button type="button" class="lab-btn editor-excluir" @click="excluir">Excluir do mapa</button>
        </template>
        <p v-else class="editor-vazio">
          Clique em um item no mapa para abrir as ações de limpeza. Experimente renomear <strong>Teaching</strong> para <strong>Teaching and learning</strong> ou excluir um item: o mapa recalcula as posições na hora e dá para desfazer tudo.
        </p>
      </aside>
    </div>
  </div>
</template>
