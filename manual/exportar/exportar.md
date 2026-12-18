---
title: Exportar mapas, dados e receita
---

# Exportar mapas, dados e receita

Do LitSpace sai figura para o artigo, dados para outros programas e um texto de método pronto para colar. Tudo é gerado a partir do mapa que está na tela — não há arquivo intermediário.

O laboratório abaixo exporta um mapa real da amostra. Ajuste o mínimo, troque a visão ou a aparência e clique nos botões: os arquivos são os mesmos que o aplicativo gera.

<div class="lab">
  <p class="lab-intro">Laboratório ao vivo · downloads reais gerados pelo motor de exportação</p>
</div>

<LabExportar />

## Figuras

- **SVG.** Vetor da visão atual (rede ou sobreposição), com os nomes atuais dos clusters e os rótulos visíveis. Pode ser retocado no Inkscape ou Illustrator e abre em qualquer navegador.
- **PNG em 2×.** O mapa na resolução dobrada, com a legenda de clusters. Na janela **Exportar** do aplicativo há tamanhos para figura de uma coluna (8,5 cm) e de duas colunas (17 cm), ambos a **300 dpi**, com o dpi gravado no arquivo para Word e LaTeX mostrarem o tamanho real.
- **Fundo transparente e título.** Na janela Exportar, "Aparência da figura" permite colocar um título e usar fundo transparente nos PNGs e SVGs.
- **Densidade.** A visão de densidade também é exportada como imagem; o mapa de calor é desenhado na própria figura.

## Dados

- **Itens (CSV).** Uma linha por item: rótulo, cluster, pesos, pontuações, ligações e posição. Separado por ponto e vírgula, abre direto no Excel em português; números usam vírgula decimal.
- **Clusters (CSV).** Uma linha por cluster, com nome, contagem de itens e itens principais.
- **GraphML.** Rede completa com nós, ligações e atributos, para abrir no Gephi, Cytoscape, yEd, NetworkX ou igraph.
- **Salvar mapa e rede…** (no menu Arquivo). Grava os dois arquivos de texto no formato do **VOSviewer** (`map.txt` e `network.txt`), que podem ser abertos no VOSviewer ou reabertos no LitSpace.

O CSV de itens é a maneira mais precisa de citar números no texto: os pesos e forças exportados são exatamente os que o mapa usa.

## Receita do mapa

A **receita** é um texto curto que descreve o mapa em linguagem de método: base, número de documentos, análise, medida, filtros, normalização, atração e repulsão, resolução, clusterização, layout, vocabulário e aparência. É o que a janela **Como ler** (tecla **?**) mostra com o botão **Copiar receita**.

Exemplo de chamada na interface:

- Abra o mapa que quer documentar.
- Pressione **?** ou clique em "Como ler este mapa".
- Clique em **Copiar receita** e cole no método do artigo, no caderno de análise ou nos materiais suplementares.

A receita muda quando você muda os filtros ou a aparência: ela descreve o estado **atual** do mapa. Se você gerar duas figuras diferentes, copie a receita de cada uma.

## Tabela e projeto

- **Tabela.** A tecla **T** abre a tabela de itens e documentos, com filtro e ordenação; cada tabela pode ser exportada em CSV.
- **Projeto (.litspace).** Salva a sessão completa — mapa, corpus e opções — para reabrir e continuar depois. Reabrir um projeto restaura as opções, as cores e o histórico de análise guardado.
- **Sessão no navegador.** Sem salvar o projeto, o LitSpace ainda guarda as opções e cores da sessão no navegador ou no aplicativo e restaura na próxima abertura.

## Um fluxo de trabalho sugerido

1. Ajuste o mapa final na aba Análise e na Aparência.
2. Copie a receita com **Copiar receita** e guarde junto com o rascunho.
3. Exporte o SVG para edição fina e o PNG de 8,5 ou 17 cm para a submissão.
4. Exporte o CSV de itens para citar números exatos.
5. Se a revista pedir estrutura de rede, exporte GraphML ou formato VOSviewer.
6. Salve o `.litspace` para permitir reabrir e refazer a figura.

Os formatos de arquivo e as colunas de cada CSV estão descritos em [Formatos de arquivo](../referencia/formatos). As fórmulas por trás das opções da receita estão em [Métodos e fórmulas](../referencia/metodos).
