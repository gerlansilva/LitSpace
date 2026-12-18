---
title: Recorte por período
---

# Recorte por período

Ciência muda com o tempo. Uma palavra-chave pode dominar uma década e sumir na seguinte; um autor pode publicar só nos primeiros anos do corpus. O **Período** da aba Análise permite cortar os documentos por ano sem reimportar nada — e o mapa se reconstrói só com o que sobrou.

No laboratório abaixo, arraste os anos inicial e final, clique em um atalho ou troque a análise. As barras mostram a produção anual da amostra: as coloridas estão dentro do recorte; a barra laranja é o ano mais produtivo. A linha de estatísticas informa quantos documentos entraram no mapa.

<div class="lab">
  <p class="lab-intro">Laboratório ao vivo · arraste os anos e veja a rede se refazer</p>
</div>

<LabPeriodo analise="palavras-chave" :min="3" :altura="450" />

## O que o filtro faz

O recorte é aplicado **antes de tudo**:

1. Só documentos com ano dentro do intervalo (inclusive) entram na contagem de itens, ligações, pesos e pontuações.
2. O mínimo de ocorrências, o máximo de itens e o topo por ano valem sobre esse subconjunto.
3. Clusters e layout são recalculados do zero.

Documentos sem ano preenchido ficam de fora quando algum dos campos está preenchido. Com os dois campos em branco, todos entram.

O corte é feito sobre o ano de publicação do documento. Em cocitação, os documentos citantes são filtrados pelo ano, mas o peso de uma referência passa a ser quantos documentos **do recorte** a citam. Em acoplamento, os documentos do mapa são apenas os do intervalo.

## Por que o mapa muda tanto

Diferentemente de esconder itens, filtrar por ano pode mudar a própria estrutura. Um item que era hub nos anos antigos pode perder peso; um cluster inteiro pode desaparecer; outros se formam. Por isso, comparar dois recortes não é só comparar "sub-redes": é comparar dois mapas independentes.

Se a sua pergunta é justamente a mudança ao longo do tempo, use o recorte para gerar cada período separadamente e depois a tela [Comparar dois períodos](../analises/comparar). Para o panorama anual de um item específico, use [Tempo e picos](../analises/tempo-picos).

## Efeitos práticos

- **Mínimo de ocorrências fixo.** Com um recorte curto, menos itens atingem o mínimo. Se o mapa ficar pequeno demais, reduza o mínimo na aba Análise para aquele recorte.
- **Máximo de itens.** Em recortes curtos, o limite raramente é atingido; em períodos longos, ele pode cortar itens importantes dos anos recentes.
- **Ano médio e citações médias.** As pontuações são recalculadas sobre os documentos do recorte. Comparar "ano médio" entre recortes diferentes é comparar médias de universos diferentes.
- **Layout e semente.** O layout começa da mesma semente, mas o resultado depende das ligações do recorte. Dois mapas de períodos distintos não têm posições comparáveis.

## Na interface do aplicativo

Na aba **Análise**, os campos **Período (ano)** — ano inicial e final — aceitam qualquer ano da base. O cartão de prévia mostra quantos itens passariam antes de você clicar em **Aplicar**; o recorte é só uma das entradas do recálculo. A tela de **Linha do tempo** usa todos os documentos do mapa para posicionar cada item pelo seu ano médio, enquanto **Picos** e **Comparar** também trabalham sobre a série anual.

Para mudar a série temporal usada nas métricas do corpus, veja [Métricas do corpus](../analises/corpus). Para entender como o tempo colore o mapa, veja [Sobreposição e densidade](../conceitos/sobreposicao-densidade).
