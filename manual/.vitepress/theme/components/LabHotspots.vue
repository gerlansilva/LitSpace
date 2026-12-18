<script setup lang="ts">
import { computed, ref } from "vue";
import { withBase } from "vitepress";

interface Ponto {
  id: string;
  x: number;
  y: number;
  kicker: string;
  titulo: string;
  texto: string;
  href: string;
  link: string;
}

const pontos: Ponto[] = [
  {
    id: "fita",
    x: 33.5,
    y: 3.2,
    kicker: "Fita de opções",
    titulo: "Uma linha para comandar tudo",
    texto: "À esquerda ficam o botão do painel lateral e as abas Arquivo, Visualização e Exportar. Em Arquivo estão Criar…, Abrir…, Exemplo, Comparar, Projeto e Salvar mapa e rede. Em Exportar ficam os formatos de figura e dados. Os ícones de desfazer e refazer ficam no canto direito.",
    href: "/comecando/tela",
    link: "Ver a tela e os painéis",
  },
  {
    id: "vistas",
    x: 27,
    y: 7.9,
    kicker: "Visualização",
    titulo: "Rede, Sobreposição e Densidade",
    texto: "As três visões usam o mesmo mapa: a posição dos itens não muda. Rede colore por cluster; Sobreposição colore por uma pontuação (como ano médio ou citações médias); Densidade mostra onde se concentram os itens de maior peso. O botão ativo mostra o nome da visão.",
    href: "/mapa/como-ler",
    link: "Como ler cada visão",
  },
  {
    id: "legenda",
    x: 76,
    y: 7.9,
    kicker: "Legenda de clusters",
    titulo: "Um clique isola, duplo clique renomeia",
    texto: "A legenda no alto do mapa lista os clusters com a contagem de itens. Um clique mostra só aquele cluster e ajusta o zoom; use as teclas 1 a 9 ou [ e ] para passar de um a outro. Duplo clique renomeia o cluster.",
    href: "/conceitos/clusters",
    link: "Entender os clusters",
  },
  {
    id: "minimapa",
    x: 10,
    y: 6,
    kicker: "Painel esquerdo",
    titulo: "Miniatura e grupos de análise",
    texto: "A miniatura no alto mostra a vista inteira: clique ou arraste para mover o mapa. Abaixo, cada família de análise (Coautoria, Coocorrência, Citação, Acoplamento, Cocitação) lista suas unidades como botões — trocar de análise não reimporta os dados. No fim ficam as Análises do corpus: Tempo, Picos, Qualidade, Pontes, Tabela, Clusters separados e Métricas do corpus.",
    href: "/ajustes/analise",
    link: "Trocar de análise e ajustar filtros",
  },
  {
    id: "mapa",
    x: 51,
    y: 48,
    kicker: "Área central",
    titulo: "O mapa é o ambiente de trabalho",
    texto: "Círculo = item; tamanho do círculo e do texto = peso; distância = força da relação; cor = cluster; linha = ligação. Passe o mouse para destacar vizinhos, clique num item para ver documentos e pesos, use a roda do mouse ou pinça para zoom e arraste para mover a vista.",
    href: "/mapa/como-ler",
    link: "Roteiro para ler o mapa",
  },
  {
    id: "abas",
    x: 86.5,
    y: 3.6,
    kicker: "Painel direito",
    titulo: "Uma aba para cada assunto",
    texto: "Cada ícone no alto do painel abre uma seção curta: Aparência, Linhas, Clusters, Cores, Itens, Layout e Análise. As setas do teclado trocam de aba; o botão à esquerda recolhe o painel inteiro para dar mais espaço ao mapa.",
    href: "/ajustes/visual",
    link: "Aparência, linhas, clusters e cores",
  },
  {
    id: "analise",
    x: 90,
    y: 28,
    kicker: "Aba Análise",
    titulo: "Recriar o mapa sem reimportar",
    texto: "Mínimo de ocorrências, máximo de itens, período, topo por ano, medida de ligação, poda, contagem fracionada e só o maior conjunto ficam aqui. O cartão mostra na hora quantos itens passam pelos filtros; Aplicar recria o mapa e o Layout roda em segundo plano. Ctrl+Z desfaz.",
    href: "/ajustes/analise",
    link: "Todos os filtros, ao vivo",
  },
  {
    id: "stats",
    x: 8.5,
    y: 97.8,
    kicker: "Rodapé",
    titulo: "O tamanho da rede em três números",
    texto: "A barra inferior resume o mapa atual: número de itens, de clusters e de ligações. A força total dos links aparece nos detalhes do mapa e na receita.",
    href: "/conceitos/documentos-itens-ligacoes",
    link: "Documentos, itens e ligações",
  },
  {
    id: "zoom",
    x: 79,
    y: 87,
    kicker: "Canto do mapa",
    titulo: "Zoom e enquadramento",
    texto: "Os botões +, − e de ajuste controlam a vista, como as teclas +, − e 0. Perto do canto também fica a seta para baixo que abre a janela Exportar com todos os formatos.",
    href: "/referencia/atalhos",
    link: "Todos os atalhos",
  },
];

const ativoId = ref("mapa");
const ativo = computed(() => pontos.find((p) => p.id === ativoId.value) ?? pontos[0]);
</script>

<template>
  <div class="lab lab-hotspots">
    <div class="hotspots-grade">
      <figure class="hotspots-figura">
        <img :src="withBase('/img/interface.webp')" alt="Tela do LitSpace com um mapa de coautoria aberto, painel de análises à esquerda e painel de ajustes à direita" width="1440" height="900" loading="lazy" />
        <button
          v-for="(p, k) in pontos"
          :key="p.id"
          type="button"
          class="hotspot"
          :class="{ ativo: ativoId === p.id }"
          :style="{ left: p.x + '%', top: p.y + '%' }"
          :aria-label="`Ponto ${k + 1}: ${p.titulo}`"
          :aria-pressed="ativoId === p.id"
          @mouseenter="ativoId = p.id"
          @focus="ativoId = p.id"
          @click="ativoId = p.id"
        >
          <span>{{ k + 1 }}</span>
        </button>
      </figure>
      <aside class="hotspots-painel" aria-live="polite">
        <span class="lit-kicker">{{ ativo.kicker }}</span>
        <h3>{{ ativo.titulo }}</h3>
        <p>{{ ativo.texto }}</p>
        <a :href="withBase(ativo.href + '.html')" class="hotspots-link">{{ ativo.link }} <span class="lit-seta">→</span></a>
        <p class="hotspots-conta">{{ pontos.length }} pontos para explorar. Passe o mouse ou toque nos números sobre a tela; clique para fixar.</p>
      </aside>
    </div>
  </div>
</template>
