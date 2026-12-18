---
title: Aparência, linhas, clusters e cores
---

# Aparência, linhas, clusters e cores

O painel direito do LitSpace tem uma aba para cada família de ajustes visuais. Nenhum deles muda os números do mapa: são escolhas de desenho para ler melhor e para gerar figuras limpas. O laboratório abaixo concentra os principais controles das quatro abas, com o mesmo comportamento do aplicativo.

<div class="lab">
  <p class="lab-intro">Laboratório ao vivo · palavras-chave · mínimo 3 · todos os ajustes de aparência</p>
</div>

<LabMapa
  analise="palavras-chave"
  :analises="['palavras-chave']"
  :min="3"
  :max-itens="45"
  :mostrar-vistas="true"
  :mostrar-clusters="true"
  :mostrar-paleta="true"
  :mostrar-aparencia="true"
  :mostrar-detalhe="false"
  :altura="500"
/>

## Aparência

- **Escala.** Aumenta ou reduz conjuntamente o tamanho dos círculos e dos rótulos, sem mudar as proporções entre itens. Útil quando o mapa tem muitos itens pequenos.
- **Tamanho dos itens e pesos.** Qual peso define o tamanho dos círculos e rótulos (documentos, citações, ocorrências).
- **Forma.** Círculos (padrão) ou caixas.
- **Máximo de caracteres.** Trunca rótulos longos para evitar sobreposição; o nome completo continua no detalhe e nas exportações de dados.
- **Variação do tamanho do texto.** Quanto o tamanho da fonte acompanha o peso do item. Em 0, todos os rótulos têm o mesmo tamanho; em 1, a diferença é máxima.
- **Contorno do texto.** Adiciona um contorno claro (ou escuro) atrás das letras para leitura sobre áreas coloridas e na visão de densidade.
- **Rótulos.** Liga ou desliga os nomes dos itens no mapa, na densidade e nas exportações. A preferência fica salva. Desligar é o melhor primeiro passo para olhar a estrutura das linhas ou das manchas de densidade.

## Linhas

Disponível nas visões **Rede** e **Sobreposição**:

- **Espessura.** Escala geral da largura das linhas.
- **Força mínima.** Oculta ligações abaixo de um valor de força, limpando visualmente redes densas sem alterar o cálculo.
- **Máximo de linhas.** Mostra apenas as ligações mais fortes até o limite.
- **Linhas coloridas.** Coloridas pelos clusters ou num cinza neutro.
- **Curvas.** Ligações em arco (padrão) ou retas.
- **Mostrar.** Todas as ligações, só as internas de cada cluster ou apenas as mais fortes de cada item.

## Clusters

- **Áreas.** Halos suaves que envolvem os itens de cada cluster e ajudam a ver fronteiras.
- **Nomes no mapa.** Exibe o nome de cada cluster junto à sua região; os nomes podem ser editados com duplo clique na legenda.
- **Ícone de etiqueta.** Sugere nomes automáticos para os clusters com base nos termos e nas posições.
- **Resolução, tamanho mínimo, juntar pequenos e Aplicar.** Recalculam o agrupamento. Veja [Clusters](../conceitos/clusters) para o efeito de cada um.

## Cores

- **Fundo preto.** Troca o fundo para preto, útil para projetores e para combinar com figuras de periódicos.
- **Paleta.** Conjunto de cores dos clusters: Clássica, Aurora, Terra, Tinta (padrão no laboratório) e Noite. A paleta não altera os clusters, só a cor de cada um.
- **Daltonismo.** Substitui a paleta por combinações seguras para as formas mais comuns de daltonismo.
- **Cor de cada cluster.** Clique em um cluster para trocar sua cor individualmente.
- **Esquema (Sobreposição e Densidade).** Gradiente contínuo da escala: Maré (padrão), Brasa, Jade, Viridis, Plasma, Inferno, Magma, Cividis, Azul-Verde-Amarelo, Frio-Quente, Azul-Tijolo (divergente) e Cinza-Azul-Vermelho. Na densidade, o interruptor **Por cluster** colore cada região pela cor do cluster dominante.
- **Faixa de valores (Sobreposição).** Limita os valores mínimo e máximo da escala, para destacar uma faixa de anos ou de citações.

## Itens

A aba **Itens** lista os itens do mapa com busca. Clicar em um item da lista é equivalente a clicar no mapa: ele fica selecionado e o painel de detalhes abre. O botão de camadas alterna o agrupamento da lista por cluster.

## Acessibilidade

Cores sozinhas não devem ser o único código. Se o artigo ou a apresentação for em preto e branco ou para leitores com daltonismo, combine a paleta segura com os **Rótulos**, os **Nomes no mapa** e a legenda da figura. As linhas coloridas ou cinzas e o contorno do texto também ajudam.

Para voltar aos conceitos de força e layout, veja [Força e normalização](../conceitos/forca-normalizacao) e [Layout](../conceitos/layout). Para levar o mapa para fora do LitSpace, siga para [Exportar mapas, dados e receita](../exportar/exportar).
