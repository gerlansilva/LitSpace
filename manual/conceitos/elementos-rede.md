---
title: Elementos de uma rede
---

# Elementos de uma rede

Antes de interpretar o mapa, vale nomear o que está no desenho. Uma rede é formada por **nós** e **arestas**; no LitSpace, o nó é o que a interface chama de **item**, e a aresta é o que ela chama de **ligação**. Documento, peso, força, grau, caminho, componente e cluster completam o vocabulário.

- Um **nó** (ou **item**) é um círculo no mapa: um autor, uma palavra-chave, um país, uma instituição, um documento ou uma referência citada, conforme a análise.
- Uma **aresta** (ou **ligação**) é uma linha entre dois nós. Ela existe quando os dois itens aparecem juntos, se citam ou compartilham referências, conforme a análise.
- O **peso do nó** é o número de documentos do item (ou outro peso, como *Citações* no acoplamento e na cocitação). Define o tamanho do círculo e do rótulo.
- A **força da aresta** é o valor da relação entre os dois itens — na coocorrência e na coautoria, o número de documentos em que aparecem juntos. Define a espessura da linha.

Atenção a uma confusão comum: **nó não é documento**. Na coocorrência de palavras-chave, um único artigo alimenta vários nós (cada palavra-chave dele) e várias arestas (cada par de palavras do artigo). Já no acoplamento e na citação de documentos, cada documento do corpus vira um nó.

## Nó, peso, grau e força total

Cada nó tem propriedades que não são a mesma coisa:

- **Peso:** quantos documentos trazem o item (ou o peso principal da análise). É o que dá o tamanho do círculo.
- **Grau:** quantas ligações o nó tem no mapa — quantos vizinhos diretos. Aparece como a coluna **Ligações** na tabela.
- **Força total** (grau ponderado): soma das forças de todas as ligações do nó. Aparece nos detalhes do item e na coluna **Força total** da tabela.

Um item pode ter grau alto e força total baixa: muitas ligações fracas. Outro pode ter grau baixo e força total alta: poucas ligações, mas fortes. Um item com grau 4 e forças 3, 1, 1, 1 tem grau 4 e força total 6; outro com grau 2 e forças 5 e 4 tem grau 2 e força total 9.

Grau e força total também dependem do que entrou no mapa: mudar o mínimo de ocorrências, a poda ou o período muda as ligações e, com elas, esses números.

## Aresta, força e medida

A aresta é o resultado de uma conta entre dois itens. Na **Contagem**, a força é o número de documentos em que os dois aparecem juntos. Nas medidas **Cosseno**, **Jaccard** e **Dice**, esse número é dividido pelo tamanho dos itens; por isso a força pode ser fracionária e a aresta mais fina. Na **coautoria**, a aresta liga quem assina o mesmo documento; na **coocorrência**, quem aparece no mesmo documento; no **acoplamento**, quem cita as mesmas referências; na **cocitação**, quem é citado pelos mesmos documentos.

A aresta não tem direção no mapa: a ligação entre "problem solving" e "mathematics education" é uma só, mesmo que os dois apareçam juntos em vários documentos. As setas de citação do fluxo de influência são outro assunto — veja a família **Citação** em [Famílias de análise e unidades](./analises-unidades).

## Vizinhança, caminho e componente

- **Vizinhança** de um nó é o conjunto dos nós ligados diretamente a ele. Passe o mouse ou clique em um nó no laboratório para destacar a vizinhança e esmaecer o resto.
- **Caminho** é uma sequência de ligações que leva de um nó a outro. O LitSpace mede a distância de cada ligação como `1 ÷ força`; o **caminho mais curto** é o de menor soma. É essa distância que a intermediação usa para achar [itens-ponte](../analises/qualidade-pontes): um item-ponte aparece em muitos caminhos curtos entre clusters.
- **Componente** é um grupo de nós ligados entre si por algum caminho. Itens sem nenhuma ligação não entram no mapa (o motor os descarta ao montar a rede); o que aparece são componentes com pelo menos dois itens. A opção **Só o maior conjunto**, na aba Análise, mantém apenas o maior componente e descarta os demais.

Dois nós de componentes diferentes não têm caminho entre si: mudar a análise, baixar o mínimo de ocorrências ou remover a poda pode ligá-los. No laboratório, escolha **Caminho** e troque a origem ou o destino para ver o caminho ser recalculado — ou a mensagem de que não existe caminho.

## Hub, ponte e cluster

- **Hub** é um nó com muitas ligações e força total alta dentro do próprio cluster. Ele organiza o grupo, mas não necessariamente conecta grupos diferentes.
- **Ponte** (ou item-ponte) é um nó que liga clusters: tem intermediação alta e vizinhos em dois ou mais clusters. A tela [Qualidade e pontes](../analises/qualidade-pontes) calcula isso.
- **Cluster** não é um elemento da rede como o nó e a aresta; é uma propriedade atribuída a cada nó pelo agrupamento. A cor do nó indica o cluster, e a legenda do rodapé mostra quantos itens há em cada um.

## Laboratório ao vivo

O mapa abaixo é uma rede de palavras-chave da amostra (mínimo 3 de ocorrências), calculada pelo motor do LitSpace. No controle **Rede**, troque para **Coautoria de autores** ou **Acoplamento de documentos** — na coautoria e no acoplamento aparecem vários componentes separados, e dá para testar o que acontece ao pedir um caminho entre itens de componentes diferentes. Escolha um elemento no topo e clique no mapa. Em **Nó**, veja peso, grau, força total e vizinhos; em **Aresta**, inspecione a força de uma linha; em **Caminho**, percorra a rota de menor custo entre dois itens; em **Componente**, destaque um grupo ligado. Pressione **Esc** ou clique no fundo para limpar a seleção.

<div class="lab">
  <p class="lab-intro">Laboratório ao vivo · palavras-chave, coautoria e acoplamento · nó, aresta, caminho e componente</p>
</div>

<LabElementosRede />

## Onde esses números aparecem no LitSpace

- **Dica do mouse:** sobre um nó, mostra cluster, pesos e pontuações. No laboratório acima, também mostra grau e força total.
- **Painel de detalhes:** ao clicar em um item no mapa, lista pesos, pontuações, vizinhos mais fortes e documentos mais citados.
- **Tabela (tecla T):** traz as colunas Item, Cluster, Documentos, Citações, pontuações, **Ligações** (grau) e **Força total** — veja [Tabela de itens e documentos](../analises/tabela).
- **Exportações:** o CSV de itens traz pesos, pontuações, ligações e força total; o GraphML guarda nós e arestas com os mesmos valores.
- **Densidade:** o mapa de calor soma o peso dos nós com um núcleo gaussiano; nós mais pesados e mais próximos formam manchas mais intensas.

Para ver como os itens viram nós e as ligações viram arestas em cada tipo de análise, siga para [Famílias de análise e unidades](./analises-unidades). Para entender por que a força da aresta não é a mesma coisa que a normalização do layout, veja [Força e normalização](./forca-normalizacao).
