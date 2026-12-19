<script setup lang="ts">
import { computed, ref } from "vue";
import { withBase } from "vitepress";

interface Termo {
  termo: string;
  categoria: "Mapa" | "Cálculo" | "Interface" | "Dados";
  curto: string;
  texto: string;
  pagina?: string;
  link?: string;
}

const termos: Termo[] = [
  { termo: "Documento", categoria: "Dados", curto: "Um registro do corpus.", texto: "Cada linha do seu arquivo: um artigo, capítulo, livro ou anotação. No LitSpace, o documento reúne título, autores, ano, fonte, palavras-chave, resumo, citações e referências.", pagina: "/conceitos/documentos-itens-ligacoes", link: "Documentos, itens e ligações" },
  { termo: "Item", categoria: "Mapa", curto: "Um nó do mapa.", texto: "O que vira círculo no mapa: um autor, uma palavra-chave, um país, uma instituição, um documento (no acoplamento) ou uma referência citada (na cocitação).", pagina: "/conceitos/documentos-itens-ligacoes", link: "Documentos, itens e ligações" },
  { termo: "Nó", categoria: "Mapa", curto: "Um item desenhado no mapa.", texto: "No desenho da rede, cada item é um nó — um círculo. O raio é proporcional ao peso e a cor indica o cluster. Em uma rede, item e nó são sinônimos; o nó não é o documento: um documento pode dar origem a vários itens.", pagina: "/conceitos/elementos-rede", link: "Elementos de uma rede" },
  { termo: "Aresta", categoria: "Mapa", curto: "Uma ligação entre dois nós.", texto: "A linha desenhada entre dois nós; na interface aparece como ligação. A espessura é proporcional à força, que depende da medida (contagem, cosseno, Jaccard, Dice) e da análise.", pagina: "/conceitos/elementos-rede", link: "Elementos de uma rede" },
  { termo: "Grau", categoria: "Cálculo", curto: "Quantas ligações um nó tem.", texto: "Número de arestas incidentes no nó; aparece como a coluna Ligações na tabela. Grau é diferente de força total: o grau conta ligações, a força total soma as forças delas. Um nó com 3 ligações de força 1 tem grau 3 e força total 3.", pagina: "/conceitos/elementos-rede", link: "Elementos de uma rede" },
  { termo: "Grau ponderado (força total)", categoria: "Cálculo", curto: "Soma das forças das ligações.", texto: "Também chamado de força total das ligações: soma das forças de todas as arestas incidentes no nó. Está nos detalhes do item e na tabela; na densidade, contribui para a altura da mancha.", pagina: "/conceitos/elementos-rede", link: "Elementos de uma rede" },
  { termo: "Vizinhança", categoria: "Mapa", curto: "Nós ligados diretamente.", texto: "Conjunto dos vizinhos de um nó — os itens ligados a ele por uma aresta. Clicar em um nó destaca sua vizinhança e escurece o restante da rede.", pagina: "/conceitos/elementos-rede", link: "Elementos de uma rede" },
  { termo: "Caminho", categoria: "Cálculo", curto: "Sequência de ligações entre dois nós.", texto: "Para ir de um nó a outro, o LitSpace soma 1 ÷ força em cada ligação; o caminho mais curto é o de menor soma. A intermediação (itens-ponte) conta quantos desses caminhos passam por cada item.", pagina: "/conceitos/elementos-rede", link: "Elementos de uma rede" },
  { termo: "Componente", categoria: "Cálculo", curto: "Grupo de nós conectados.", texto: "Conjunto de nós ligados entre si por algum caminho. Itens sem nenhuma ligação são descartados ao montar o mapa, então os componentes têm pelo menos dois itens. A opção Só o maior conjunto descarta todos os componentes menores.", pagina: "/conceitos/elementos-rede", link: "Elementos de uma rede" },
  { termo: "Hub", categoria: "Mapa", curto: "Nó central dentro de um cluster.", texto: "Item com muitas ligações e força total alta dentro do próprio cluster. Um hub organiza o grupo, mas não necessariamente liga clusters diferentes; para isso existe o item-ponte.", pagina: "/conceitos/elementos-rede", link: "Elementos de uma rede" },
  { termo: "Famílias de análise", categoria: "Mapa", curto: "As cinco relações do mapa.", texto: "Coautoria, Coocorrência, Citação, Acoplamento e Cocitação. A família define como dois itens se ligam; a unidade define o que é o item (autores, fontes, países, instituições, documentos, referências...).", pagina: "/conceitos/analises-unidades", link: "Famílias de análise e unidades" },
  { termo: "Citação direta", categoria: "Cálculo", curto: "Documentos que citam outros do corpus.", texto: "Na família Citação, dois documentos do conjunto se ligam quando um cita o outro (reconhecido por identificador, DOI ou título). Em fontes, autores, instituições e países, a força é o número de citações diretas entre documentos das duas unidades.", pagina: "/conceitos/analises-unidades", link: "Famílias de análise e unidades" },
  { termo: "Ligação", categoria: "Mapa", curto: "Uma linha entre dois itens.", texto: "A relação entre dois itens, com uma força. Na coautoria é o número de documentos assinados em conjunto; nas palavras-chave, o número de documentos em que aparecem juntas.", pagina: "/conceitos/documentos-itens-ligacoes", link: "Documentos, itens e ligações" },
  { termo: "Força da ligação", categoria: "Cálculo", curto: "O peso de uma linha.", texto: "Valor que mede a relação entre dois itens. Na medida Contagem é o número de coocorrências; Cosseno, Jaccard e Dice dividem esse número pelo tamanho dos itens. A espessura da linha é proporcional à força.", pagina: "/conceitos/forca-normalizacao", link: "Força e normalização" },
  { termo: "Peso do item", categoria: "Cálculo", curto: "O tamanho do círculo.", texto: "O total de ocorrências do item: documentos para autores, palavras-chave e países; número de documentos para itens de acoplamento e cocitação. Define o raio do círculo, o tamanho do rótulo e a altura da barra na tabela.", pagina: "/conceitos/documentos-itens-ligacoes", link: "Documentos, itens e ligações" },
  { termo: "Ocorrências mínimas", categoria: "Interface", curto: "Corta itens raros.", texto: "Só entram no mapa os itens presentes em pelo menos esse número de documentos. Aumentar o mínimo limpa a rede e reduz o número de itens e ligações.", pagina: "/ajustes/analise", link: "Aba Análise" },
  { termo: "Máximo de itens", categoria: "Interface", curto: "Mantém só os maiores.", texto: "Limite de itens no mapa, escolhidos pelo peso. Use para redes grandes ficarem legíveis e rápidas.", pagina: "/ajustes/analise", link: "Aba Análise" },
  { termo: "Contagem fracionada", categoria: "Cálculo", curto: "Divide o crédito entre coautores.", texto: "Em coautoria, um documento com k autores contribui com 1/k para cada autor. Reduz o peso de quem publica em equipes grandes e aproxima a leitura da contribuição efetiva.", pagina: "/ajustes/analise", link: "Aba Análise" },
  { termo: "Poda", categoria: "Cálculo", curto: "Enxuga as ligações.", texto: "Pathfinder mantém só as ligações que nenhum caminho alternativo mais forte supera; a Árvore geradora mantém o mínimo de ligações para conectar todos os itens. As duas limpam o emaranhado sem apagar itens.", pagina: "/ajustes/analise", link: "Aba Análise" },
  { termo: "Só o maior conjunto", categoria: "Cálculo", curto: "Mantém o componente gigante.", texto: "Descarta itens desconectados do maior grupo ligado do mapa. Útil para redes de palavras-chave ou cocitação, em que muitas ilhas pequenas atrapalham a leitura.", pagina: "/ajustes/analise", link: "Aba Análise" },
  { termo: "Top por ano", categoria: "Cálculo", curto: "Cota de itens por ano.", texto: "Em acoplamento e cocitação, limita quantos documentos ou referências entram por ano de publicação, evitando que anos mais produtivos dominem o mapa.", pagina: "/ajustes/analise", link: "Aba Análise" },
  { termo: "Cluster", categoria: "Mapa", curto: "Um grupo de itens.", texto: "Agrupamento calculado pela força das ligações: itens muito conectados entre si tendem ao mesmo cluster. No mapa, cada cluster tem uma cor e um número; a legenda isola um clique.", pagina: "/conceitos/clusters", link: "Clusters" },
  { termo: "Resolução", categoria: "Cálculo", curto: "Controla o número de clusters.", texto: "Parâmetro do agrupamento por modularidade. Valores maiores produzem mais clusters e menores; valores menores juntam grupos.", pagina: "/conceitos/clusters", link: "Clusters" },
  { termo: "Modularidade (Q)", categoria: "Cálculo", curto: "Qualidade da partição.", texto: "Mede o quanto as ligações ficam dentro dos clusters em vez de entre eles. Valores acima de 0,3 sugerem estrutura comunitária clara; perto de 0, sem estrutura.", pagina: "/analises/qualidade-pontes", link: "Qualidade e pontes" },
  { termo: "Silhueta", categoria: "Cálculo", curto: "Coesão de cada item no cluster.", texto: "Compara a força das ligações de um item com os itens do próprio cluster e com os do cluster vizinho mais próximo. Varia de −1 a 1; perto de 1 indica item bem colocado.", pagina: "/analises/qualidade-pontes", link: "Qualidade e pontes" },
  { termo: "Item-ponte", categoria: "Cálculo", curto: "Liga clusters diferentes.", texto: "Item com intermediação alta (muitos caminhos mais curtos passam por ele) e ligações para dois ou mais clusters. Costuma ser o elo entre áreas do mapa.", pagina: "/analises/qualidade-pontes", link: "Qualidade e pontes" },
  { termo: "Intermediação", categoria: "Cálculo", curto: "Caminhos que passam pelo item.", texto: "Centralidade de intermediariedade de Brandes, calculada com distância 1 ÷ força da ligação. Valores altos indicam itens que conectam partes da rede.", pagina: "/analises/qualidade-pontes", link: "Qualidade e pontes" },
  { termo: "Autovetor", categoria: "Cálculo", curto: "Central por se ligar a itens centrais.", texto: "Centralidade de autovetor da rede ponderada, de 0 a 1, calculada em cada componente conexo. Destaca o núcleo coeso do mapa. Aparece na Tabela, no CSV e na tela Pontes.", pagina: "/analises/qualidade-pontes", link: "Qualidade e pontes" },
  { termo: "PageRank", categoria: "Cálculo", curto: "Probabilidade de um passeio aleatório.", texto: "Probabilidade de um passeio aleatório pela rede (amortecimento 0,85, ponderado pela força) estar no item. A soma dos itens é 1, então os valores individuais são pequenos.", pagina: "/analises/qualidade-pontes", link: "Qualidade e pontes" },
  { termo: "Timeline por cluster", categoria: "Interface", curto: "Uma faixa por cluster, itens por ano.", texto: "Vista da janela Tempo, no estilo do CiteSpace: faixas por cluster, círculos no ano de origem, arcos entre itens ligados e anéis vermelhos nos picos. Há também as vistas Zonas de tempo e Por item.", pagina: "/analises/tempo-picos", link: "Tempo e picos" },
  { termo: "Atração", categoria: "Cálculo", curto: "Puxa itens ligados.", texto: "Força que aproxima itens ligados durante o layout. Aumentar a atração deixa os grupos mais compactos; diminuir espalha.", pagina: "/conceitos/layout", link: "Layout" },
  { termo: "Repulsão", categoria: "Cálculo", curto: "Empurra todos os itens.", texto: "Força que afasta os itens entre si, evitando que se empilhem. O LitSpace impede que a repulsão supere a atração, para o mapa não se desfazer.", pagina: "/conceitos/layout", link: "Layout" },
  { termo: "Normalização", categoria: "Cálculo", curto: "Corrige o layout por tamanho.", texto: "Força de associação (padrão) usa s = 2m·w ÷ (kᵢ·kⱼ), dividindo a ligação pelo peso esperado dos itens; fracionamento usa s = w·(1/kᵢ + 1/kⱼ); nenhuma usa a força bruta. Atua só no layout, não nos números da ligação.", pagina: "/conceitos/forca-normalizacao", link: "Força e normalização" },
  { termo: "Layout", categoria: "Mapa", curto: "A posição dos itens.", texto: "Posição calculada por atração e repulsão a partir das ligações. Itens ligados ficam perto; o algoritmo é determinístico com a mesma semente e roda em segundo plano ao recriar o mapa.", pagina: "/conceitos/layout", link: "Layout" },
  { termo: "Sobreposição", categoria: "Mapa", curto: "Cor por pontuação.", texto: "Visão em que cada item recebe cor conforme uma pontuação (ano médio, citações médias, autores etc.), do azul ao vermelho. Serve para ver tendências sem mudar as posições.", pagina: "/conceitos/sobreposicao-densidade", link: "Sobreposição e densidade" },
  { termo: "Densidade", categoria: "Mapa", curto: "Mapa de calor dos itens.", texto: "Visão que suaviza o peso dos itens com uma gaussiana e colore do azul ao vermelho. O peso pode ser itens ou ocorrências, e o tamanho do item aumenta a mancha.", pagina: "/conceitos/sobreposicao-densidade", link: "Sobreposição e densidade" },
  { termo: "Áreas dos clusters", categoria: "Interface", curto: "Halos coloridos.", texto: "Manchas suaves atrás dos itens de cada cluster, com o nome do cluster opcionalmente exibido. Facilitam ver a fronteira dos grupos.", pagina: "/ajustes/visual", link: "Aba Aparência" },
  { termo: "Rótulos", categoria: "Interface", curto: "Nomes junto aos itens.", texto: "Interruptor na aba Aparência. Desligar os rótulos deixa o mapa mais limpo para explorar a estrutura das ligações, e a preferência fica salva.", pagina: "/ajustes/visual", link: "Aba Aparência" },
  { termo: "Acoplamento bibliográfico", categoria: "Cálculo", curto: "Referências em comum.", texto: "Os itens são documentos do corpus e dois documentos se ligam quando citam as mesmas referências. A força é o número de referências em comum. A mesma ideia vale para fontes, autores, instituições e países: a unidade reúne os documentos e compara as referências deles.", pagina: "/conceitos/analises-unidades", link: "Famílias de análise e unidades" },
  { termo: "Cocitação", categoria: "Cálculo", curto: "Citadas juntas.", texto: "Os itens são referências citadas pelos documentos do corpus; duas referências se ligam quando aparecem na lista de referências do mesmo documento. A unidade também pode ser fontes ou autores citados.", pagina: "/conceitos/analises-unidades", link: "Famílias de análise e unidades" },
  { termo: "Mapa-múndi da colaboração", categoria: "Mapa", curto: "Países pintados e arcos de coautoria.", texto: "Figura da aba Colaboração em Métricas do corpus. Cada país é pintado conforme o número de documentos (mais escuro = mais produção) e os arcos ligam países que publicaram juntos, com espessura pelo número de documentos em coautoria. O seletor Arcos controla o corte mínimo; arcos mais fracos são omitidos para a figura ficar legível.", pagina: "/analises/mapa-mundi", link: "Mapa-múndi e colaboração" },
  { termo: "Diagrama de cordas", categoria: "Mapa", curto: "Arcos externos e fitas de coautoria.", texto: "Cada arco externo é um país ou instituição, com tamanho proporcional à produção (entre parênteses, o número de documentos). As fitas ligam quem publicou junto e são mais largas quanto mais documentos em coautoria.", pagina: "/analises/mapa-mundi", link: "Mapa-múndi e colaboração" },
  { termo: "Colaboração internacional", categoria: "Cálculo", curto: "Documentos com mais de um país.", texto: "Percentual de documentos com mais de um país nas afiliações, sobre o total de documentos do corpus. Aparece no resumo das Métricas do corpus e ajuda a contextualizar o mapa-múndi.", pagina: "/analises/corpus", link: "Métricas do corpus" },
  { termo: "Índice h", categoria: "Cálculo", curto: "h documentos com h citações.", texto: "Maior h tal que pelo menos h documentos do corpus têm h ou mais citações. Calculado só com os documentos carregados no LitSpace: não é o índice h do autor nem o da revista.", pagina: "/analises/corpus", link: "Métricas do corpus" },
  { termo: "Índice g", categoria: "Cálculo", curto: "Peso extra para muito citados.", texto: "Maior g tal que os g documentos mais citados somam pelo menos g² citações. Dá mais peso a trabalhos muito citados do que o índice h.", pagina: "/analises/corpus", link: "Métricas do corpus" },
  { termo: "Linha do tempo", categoria: "Mapa", curto: "Itens por cluster e ano.", texto: "Tela Tempo: cada cluster é uma faixa, cada item é uma linha em ordem de primeira aparição, as bolhas marcam os anos em que o item aparece (tamanho = documentos) e um traço liga o primeiro ao último ano.", pagina: "/analises/tempo-picos", link: "Tempo e picos" },
  { termo: "Tabela", categoria: "Interface", curto: "Itens e documentos em linhas.", texto: "Tela Tabela (tecla T): lista os itens do mapa com cluster, pesos, pontuações, ligações e força total, e os documentos do corpus; permite filtrar, ordenar, exportar em CSV e editar itens direto nas linhas.", pagina: "/analises/tabela", link: "Tabela de itens e documentos" },
  { termo: "Clusters separados", categoria: "Mapa", curto: "Um quadro ampliado por cluster.", texto: "Tela que mostra cada cluster em seu próprio quadro, ampliado, só com os itens e as ligações internas. Clicar em um quadro isola o cluster no mapa; cada quadro pode ser exportado em PNG, SVG e CSV.", pagina: "/conceitos/clusters", link: "Clusters" },
  { termo: "Período", categoria: "Interface", curto: "Recorte de anos.", texto: "Filtro de ano inicial e final na aba Análise. Os documentos fora do intervalo não entram no mapa; os filtros de mínimo e máximo são aplicados depois do recorte.", pagina: "/ajustes/periodo", link: "Período" },
  { termo: "Apelidos e exclusões", categoria: "Interface", curto: "Vocabulário controlado.", texto: "Apelidos unem variantes num mesmo item (principal#variante); exclusões removem termos, com * como curinga. Aplicados antes da contagem e salvos no navegador.", pagina: "/ajustes/vocabulario", link: "Vocabulário" },
  { termo: "Picos de Kleinberg", categoria: "Cálculo", curto: "Rajadas de um termo.", texto: "Detecta períodos em que a frequência de um item sobe muito em relação ao total de documentos do ano. A sensibilidade (γ) e o salto (s) controlam quão exigente é a detecção.", pagina: "/analises/tempo-picos", link: "Tempo e picos" },
  { termo: "Receita do mapa", categoria: "Interface", curto: "Método em texto.", texto: "Texto gerado a partir do estado atual do mapa, com análise, filtros e aparência, pronto para colar no método de um artigo ou num caderno de análise.", pagina: "/exportar/exportar", link: "Exportar e documentar" },
];

const busca = ref("");
const categoria = ref<"Todas" | Termo["categoria"]>("Todas");
const categorias: ("Todas" | Termo["categoria"])[] = ["Todas", "Mapa", "Cálculo", "Interface", "Dados"];

const semAcento = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();

const filtrados = computed(() => {
  const q = semAcento(busca.value.trim());
  return termos.filter((t) => {
    if (categoria.value !== "Todas" && t.categoria !== categoria.value) return false;
    if (!q) return true;
    return semAcento(`${t.termo} ${t.curto} ${t.texto}`).includes(q);
  });
});
</script>

<template>
  <div class="lab lab-glossario">
    <div class="lab-topo">
      <label class="glossario-busca">
        <span class="lab-rot">Filtrar termos</span>
        <input v-model="busca" type="search" placeholder="ex.: cluster, silhueta, poda, peso…" aria-label="Filtrar termos do glossário" />
      </label>
      <div class="lab-grupo" role="group" aria-label="Categoria">
        <button
          v-for="c in categorias"
          :key="c"
          type="button"
          class="lab-chip"
          :class="{ ativo: categoria === c }"
          :aria-pressed="categoria === c"
          @click="categoria = c"
        >
          {{ c }}
        </button>
      </div>
    </div>

    <p class="glossario-conta" aria-live="polite">
      {{ filtrados.length }} de {{ termos.length }} termos
      <button v-if="busca || categoria !== 'Todas'" type="button" class="lab-btn lab-btn-mini" @click="busca = ''; categoria = 'Todas'">Limpar filtro</button>
    </p>

    <dl class="glossario-lista">
      <div v-for="t in filtrados" :key="t.termo" class="glossario-item">
        <dt>
          <span class="glossario-termo">{{ t.termo }}</span>
          <span class="glossario-cat">{{ t.categoria }}</span>
        </dt>
        <dd>
          <p class="glossario-curto">{{ t.curto }}</p>
          <p>{{ t.texto }}</p>
          <a v-if="t.pagina" :href="withBase(t.pagina + '.html')" class="glossario-link">Ler em {{ t.link }} <span class="lit-seta">→</span></a>
        </dd>
      </div>
    </dl>
    <p v-if="!filtrados.length" class="glossario-vazio">
      Nenhum termo com “{{ busca }}”. Tente uma palavra mais curta ou limpe o filtro.
    </p>
  </div>
</template>
