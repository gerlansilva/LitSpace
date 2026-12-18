---
title: Comparar dois períodos
---

# Comparar dois períodos

O que era central há dez anos continua central hoje? Que temas apareceram só nos últimos anos? A tela **Comparar períodos** divide os documentos pelo ano de corte, constrói um mapa para cada lado e mostra quais itens existem só no período A, só no B ou nos dois.

No laboratório abaixo, arraste o ano de corte e o mínimo de ocorrências. Os dois mapas são calculados ao vivo com a mesma configuração; as listas no pé comparam os itens de cada recorte.

<div class="lab">
  <p class="lab-intro">Laboratório ao vivo · dois mapas independentes + classificação dos itens</p>
</div>

<LabComparar />

## Como cada período é construído

1. Os documentos são separados pelo **ano de corte**: o período A reúne os documentos com ano até o corte; o período B, os publicados depois.
2. Cada período gera um mapa próprio, com a mesma análise e os mesmos filtros — mínimo de ocorrências, máximo de itens, medida, poda e resolução.
3. Cada mapa tem agrupamento e posicionamento **independentes**.
4. Ao final, os rótulos dos itens de cada mapa são comparados: "só no A", "só no B" ou "nos dois". As listas trazem os itens mais frequentes de cada categoria.

Por isso, as posições dos dois mapas não são comparáveis entre si. Um item pode estar à esquerda no mapa A e à direita no B; o que se compara é a presença, o peso e os parceiros de cada item dentro do seu período.

## O que observar

- **Itens exclusivos do período B.** Temas que surgiram ou cresceram o bastante para passar o mínimo. Bons candidatos a tendência recente — desde que o número de documentos do período não seja muito maior que o do A.
- **Itens exclusivos do período A.** Temas que esfriaram ou mudaram de nome. Cuidado: um termo pode ter desaparecido só porque foi unificado em outro pelo vocabulário.
- **Itens presentes nos dois.** O que permanece pode mudar de posição relativa e de cluster; a lista mostra o peso somado.
- **Tamanho dos períodos.** Confira a contagem de documentos de cada lado. Períodos muito desiguais produzem mapas de tamanhos diferentes e mudam quais itens passam no mínimo.

## No aplicativo

A tela **Comparar períodos** fica no menu **Arquivo**. Ela funciona com qualquer mapa criado a partir de documentos e herda a configuração do mapa atual (análise, filtros, aparência). O ano de corte é escolhido na tela; o mínimo pode ser diferente do mapa original.

Se o seu objetivo é só mudar o mapa atual para um recorte, use [Período](../ajustes/periodo). Para ver a série anual de um item específico, use [Tempo e picos](./tempo-picos).

Os detalhes do método estão em [Métodos e fórmulas](../referencia/metodos).
