<script setup lang="ts">
import { ref } from "vue";

interface Atalho {
  id: string;
  teclas: string[];
  acao: string;
  descricao: string;
}

const atalhos: Atalho[] = [
  { id: "ajuda", teclas: ["?"], acao: "Como ler este mapa", descricao: "Abre a explicação da leitura, a receita da rede e o botão Copiar receita." },
  { id: "tabela", teclas: ["T"], acao: "Abrir a tabela", descricao: "Abre a tabela de itens e de documentos, com filtro, ordenação e exportação em CSV." },
  { id: "mais", teclas: ["+", "="], acao: "Aumentar o zoom", descricao: "Aproxima a vista do mapa em 25%." },
  { id: "menos", teclas: ["−"], acao: "Diminuir o zoom", descricao: "Afasta a vista do mapa em 25%." },
  { id: "centro", teclas: ["0"], acao: "Centralizar o mapa", descricao: "Volta ao enquadramento inicial, com todos os itens visíveis." },
  { id: "cluster", teclas: ["1", "…", "9"], acao: "Ver só um cluster", descricao: "Mostra apenas o cluster daquela posição na legenda e ajusta o zoom a ele." },
  { id: "proximo", teclas: ["]", "PageDown"], acao: "Próximo cluster", descricao: "Com um cluster visível, passa ao seguinte na ordem da legenda." },
  { id: "anterior", teclas: ["[", "PageUp"], acao: "Cluster anterior", descricao: "Com um cluster visível, volta ao anterior." },
  { id: "esc", teclas: ["Esc"], acao: "Mostrar todos / fechar", descricao: "Volta a mostrar todos os clusters; sem foco em cluster, fecha os detalhes do item selecionado." },
  { id: "desfazer", teclas: ["Ctrl", "Z"], acao: "Desfazer", descricao: "Desfaz renomear, mesclar, excluir, girar, espelhar, reagrupar e atualizar o layout. No Mac, use Cmd." },
  { id: "refazer", teclas: ["Ctrl", "Shift", "Z"], acao: "Refazer", descricao: "Refaz a última ação desfeita. No Mac, use Cmd." },
  { id: "abrir", teclas: ["Ctrl", "O"], acao: "Abrir arquivos", descricao: "Abre o seletor de arquivos de mapa, rede, projeto ou base bibliográfica. No Mac, use Cmd." },
  { id: "buscar", teclas: ["Ctrl", "F"], acao: "Buscar item", descricao: "Abre a aba Itens do painel lateral e foca o campo de busca. No Mac, use Cmd." },
  { id: "setas", teclas: ["←", "→", "↑", "↓"], acao: "Mover a vista", descricao: "Desloca o mapa em passos de 40 px na direção da seta." },
];

const ativo = ref(false);
const palco = ref<HTMLElement | null>(null);
const tecla = ref("");
const id = ref<string | null>(null);
const mensagem = ref("Clique aqui e pressione uma tecla para ver o que ela faz no mapa.");
const semAtalho = ref(false);

function focar() {
  palco.value?.focus();
}

function rotuloTecla(k: string) {
  const mapa: Record<string, string> = { " ": "Espaço", ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓", PageDown: "PageDown", PageUp: "PageUp", Escape: "Esc" };
  return mapa[k] ?? k;
}

function aoTeclar(ev: KeyboardEvent) {
  const k = ev.key;
  const mod = ev.ctrlKey || ev.metaKey;
  let achou: string | null = null;
  if (mod) {
    const l = k.toLowerCase();
    if (l === "z") achou = ev.shiftKey ? "refazer" : "desfazer";
    else if (l === "o") achou = "abrir";
    else if (l === "f") achou = "buscar";
  } else if (!ev.altKey) {
    if (k === "?") achou = "ajuda";
    else if (k === "t" || k === "T") achou = "tabela";
    else if (k === "+" || k === "=") achou = "mais";
    else if (k === "-" || k === "_") achou = "menos";
    else if (k === "0") achou = "centro";
    else if (k === "Escape") achou = "esc";
    else if (k === "]" || k === "PageDown") achou = "proximo";
    else if (k === "[" || k === "PageUp") achou = "anterior";
    else if (/^[1-9]$/.test(k)) achou = "cluster";
    else if (k.startsWith("Arrow")) achou = "setas";
  }

  const partes: string[] = [];
  if (ev.metaKey) partes.push("⌘");
  if (ev.ctrlKey && !ev.metaKey) partes.push("Ctrl");
  if (ev.shiftKey && (k === "?" || k.length > 1 || mod)) partes.push("Shift");
  partes.push(rotuloTecla(k));
  tecla.value = partes.join(" + ");
  id.value = achou;
  semAtalho.value = achou === null;
  if (achou) {
    const a = atalhos.find((x) => x.id === achou)!;
    mensagem.value = a.descricao;
    if (ev.preventDefault) ev.preventDefault();
  } else if (mod || ev.altKey) {
    mensagem.value = "Essa combinação não tem atalho no mapa.";
  } else {
    mensagem.value = "Essa tecla não tem atalho no mapa. Tente T, ?, 1, 0, +, − ou as setas.";
    if (k.startsWith("Arrow") || k === " ") {
      // deixa a página rolar normalmente
    }
  }
}

function aoFocar() {
  ativo.value = true;
}
function aoSair() {
  ativo.value = false;
}
</script>

<template>
  <div class="lab lab-atalhos">
    <div
      ref="palco"
      class="atalho-palco"
      :class="{ ativo, sem: semAtalho }"
      tabindex="0"
      role="application"
      aria-label="Teste de atalhos de teclado do LitSpace"
      @keydown="aoTeclar"
      @focus="aoFocar"
      @blur="aoSair"
    >
      <div class="atalho-display" aria-live="polite">
        <span class="atalho-dito">{{ tecla ? "Você pressionou" : "Teste os atalhos" }}</span>
        <kbd class="atalho-tecla" :class="{ vazia: !tecla }">{{ tecla || "?" }}</kbd>
        <p class="atalho-msg">{{ mensagem }}</p>
      </div>
      <button v-if="!ativo" type="button" class="lab-btn atalho-focar" @click="focar">Ativar teclado</button>
      <span v-else class="atalho-ativo">Teclado ativo — pressione uma tecla</span>
    </div>

    <div class="atalhos-tabela" role="table" aria-label="Atalhos de teclado">
      <div v-for="a in atalhos" :key="a.id" class="atalho" :class="{ ativo: id === a.id }" role="row">
        <span class="atalho-combo" role="cell">
          <template v-for="(t, k) in a.teclas" :key="k">
            <span v-if="t === '…'" class="atalho-etc">…</span>
            <kbd v-else>{{ t }}</kbd>
          </template>
        </span>
        <span class="atalho-acao" role="cell">{{ a.acao }}</span>
        <span class="atalho-desc" role="cell">{{ a.descricao }}</span>
      </div>
    </div>
    <p class="lab-nota">Os atalhos valem quando o foco não está num campo de texto (exceto Ctrl+F, que funciona em qualquer lugar, e Esc). No Mac, Ctrl corresponde a Cmd (⌘).</p>
  </div>
</template>
