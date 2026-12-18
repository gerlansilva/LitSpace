---
title: Clusters
---

# Clusters

Um **cluster** é um grupo de itens muito conectados entre si e menos conectados ao restante da rede. O LitSpace encontra esses grupos com otimização de **modularidade** no estilo Louvain (Blondel et al., 2008; Waltman, van Eck e Noyons, 2010): o algoritmo move itens de grupo enquanto o ganho de modularidade for positivo, depois agrega os grupos e repete, até nada mais melhorar.

No mapa em **Rede**, cada cluster recebe uma cor e um número. A legenda lista os clusters com a contagem de itens; a maior parte do trabalho de leitura vem de comparar os grupos e ver o que cada um representa.

## Resolução: quantos grupos você quer

O controle que mais muda os clusters é a **resolução**, na aba **Clusters** do painel (ou nos laboratórios abaixo). Resolução 1 é o padrão. Valores maiores tornam o limiar mais exigente e produzem mais clusters, menores; valores menores juntam grupos.

Arraste a resolução no laboratório e observe o número de clusters no rodapé e as cores no mapa. Perceba que os itens não mudam de lugar só porque foram reagrupados — o layout é recalculado a partir das ligações, não dos clusters.

<div class="lab">
  <p class="lab-intro">Laboratório ao vivo · resolução e cores dos clusters · palavras-chave, mínimo 3</p>
</div>

<LabMapa
  analise="palavras-chave"
  :analises="['palavras-chave']"
  :min="3"
  :max-itens="45"
  :mostrar-clusters="true"
  :mostrar-paleta="true"
  :mostrar-detalhe="false"
  :altura="500"
/>

## Isolar um cluster

Clique em um nome na legenda do rodapé — ou em um quadradinho numerado — para mostrar só aquele cluster. O mapa apaga os demais itens e as ligações que saem do grupo, e o enquadramento se ajusta a ele. Para voltar a ver tudo, clique de novo no nome, use **Mostrar todos** ou pressione **Esc**.

Quando um cluster está isolado, dá para passar ao anterior e ao próximo com **[** e **]**, ou pelas teclas **1** a **9** na ordem da legenda. Isso é útil para descrever um mapa num artigo: isole o cluster, leia os itens principais, tire a conclusão e siga para o seguinte com a mesma vista.

## Clusters separados

Enxergar um cluster isolado no mapa completo ajuda, mas as ligações entre clusters ainda ocupam espaço. A tela **Clusters separados** (também na barra de visualização e no menu "Análises do corpus") mostra um quadro por cluster, cada um com só os itens e as **ligações internas** — como se cada cluster fosse um mapa próprio, na mesma posição relativa do mapa original.

No aplicativo, cada quadro pode ser exportado em PNG, SVG e CSV do cluster, o que facilita montar painéis de figuras. Clicar em um quadro isola aquele cluster no mapa principal; clicar de novo, **Mostrar todos** ou **Esc** volta à visão completa.

<div class="lab">
  <p class="lab-intro">Laboratório ao vivo · clusters separados · palavras-chave, mínimo 3 · clique em um quadro para ampliar</p>
</div>

<LabClustersSeparados />

## Nomes e áreas dos clusters

O LitSpace pode desenhar **áreas coloridas** (halos suaves) atrás dos itens de cada cluster e **nomes no mapa**. O nome de um cluster é editável: clique duas vezes na legenda e digite um rótulo curto que faça sentido para os seus dados, como "Ensino de geometria" ou "Formação de professores".

O ícone de etiqueta na aba **Clusters** sugere nomes automaticamente, com base nos termos mais frequentes e na posição dos itens. Os nomes dados por você têm prioridade e são mantidos quando o mapa é recriado, desde que os grupos continuem parecidos.

## Tamanho mínimo e juntar pequenos

Dois ajustes evitam clusters de um ou dois itens, que poluem a legenda sem dizer nada:

- **Tamanho mínimo** define o menor grupo aceitável. Grupos abaixo do mínimo são absorvidos pelo cluster vizinho mais conectado.
- **Juntar pequenos** faz esse reposicionamento automaticamente para os grupos que ficaram abaixo do mínimo, em vez de deixá-los de fora.

## O que os clusters não são

Clusters não são categorias fixas nem temas oficiais. Eles resultam de uma partição calculada sobre as ligações daquele recorte. Mudar o mínimo de ocorrências, o período, a medida de ligação ou a resolução pode mudar os grupos — e isso é esperado. Se um cluster importa para a sua análise, descreva os itens que o compõem e cite os parâmetros, não apenas a cor.

Para saber se os grupos encontrados são coesos ou apenas um artefato, veja [Qualidade dos clusters e itens-ponte](../analises/qualidade-pontes), onde a silhueta e a modularidade são calculadas ao vivo. Os detalhes do algoritmo estão em [Clusters — métodos](../referencia/metodos).
