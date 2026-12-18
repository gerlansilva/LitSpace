---
title: Famílias de análise e unidades
---

# Famílias de análise e unidades

O LitSpace não tem um mapa só: tem **cinco famílias de análise** e, dentro de cada uma, **unidades** diferentes. A família diz **como dois itens se ligam**; a unidade diz **o que é o item**. Trocar de família ou de unidade refaz o mapa com os mesmos documentos, sem reimportar nada.

No painel esquerdo do aplicativo, cada família aparece como um grupo expansível com um botão **?** que explica a relação. Clicar em uma unidade recalcula o mapa na hora; parâmetros como mínimo, máximo de itens, medida e poda continuam valendo, mas cada análise tem seus padrões.

## As cinco famílias

| Família | O que liga os itens | Unidades disponíveis |
|---|---|---|
| **Coautoria** | Itens que assinam os mesmos documentos | Autores, Instituições, Países |
| **Coocorrência** | Itens que aparecem juntos no mesmo documento | Palavras-chave (autor + índice), Palavras-chave do autor, Termos de título e resumo |
| **Citação** | Documentos do corpus em que um cita o outro (citação direta) | Documentos, Fontes, Autores, Instituições, Países |
| **Acoplamento** | Itens cujos documentos citam as mesmas referências | Documentos, Fontes, Autores, Instituições, Países |
| **Cocitação** | Itens citados juntos pelos mesmos documentos do corpus | Referências, Fontes, Autores |

### Coautoria

Os itens são os **autores** (ou as instituições, ou os países das filiações) e a força da ligação é o número de documentos assinados em conjunto. Em **Contagem**, dois autores que assinam 3 artigos juntos têm ligação de força 3. Documentos com mais de 25 autores são ignorados na coautoria de autores, para que artigos com equipes gigantes não distorçam o mapa. Países e instituições vêm das afiliações e só existem quando a base traz esses campos — o Scopus traz.

### Coocorrência

Os itens são **palavras-chave** (de autor e de índice, somadas), apenas as **palavras-chave do autor** ou **termos de título e resumo** extraídos automaticamente. A força é o número de documentos em que os dois itens aparecem juntos, com contagem binária: repetir a mesma palavra no mesmo artigo não aumenta o peso. É a família que mostra os assuntos do campo.

### Citação

Aqui os itens podem ser documentos, fontes, autores, instituições ou países, mas a relação é sempre a mesma: **um documento do corpus cita outro documento do corpus**. O reconhecimento do citado usa identificador, DOI ou título do documento citado; referências que não correspondem a nenhum documento do conjunto não entram.

- Em **Documentos**, cada item é um documento; dois documentos se ligam quando um cita o outro. O peso traz *Documentos*, *Citações* e *Citações no corpus* (quantos documentos do próprio conjunto o citam).
- Em **Fontes**, **Autores**, **Instituições** e **Países**, o item é a unidade e a força entre duas unidades é o número de pares citante–citado entre documentos delas. Duas instituições que têm cinco documentos citando documentos da outra ficam ligadas com força 5.

A família Citação só funciona quando os documentos trazem as referências citadas — e quando existe ao menos uma citação entre documentos do próprio conjunto. Se ninguém do corpus cita ninguém do corpus, o mapa fica vazio. Isso é diferente de **cocitação**, em que a relação vem de referências externas ao conjunto.

### Acoplamento bibliográfico

Os itens são documentos (ou fontes, autores, instituições, países) e a ligação é o **número de referências citadas em comum**. Em **Documentos**, dois artigos que citam as mesmas 7 referências têm ligação de força 7. Em **Fontes**, o conjunto de referências de um periódico é a união das referências dos seus documentos; duas fontes se ligam quando citam as mesmas referências. É a análise de Kessler (1963) e funciona mesmo quando os documentos não se citam entre si.

### Cocitação

Os itens são as **referências citadas** (ou as fontes citadas, ou os primeiros autores citados extraídos do texto das referências). O peso, chamado *Citações*, é o número de documentos do corpus que citam aquele item; a força entre dois itens é o número de documentos do corpus que citam os dois juntos. É a análise de Small (1973): mostra as bases intelectuais compartilhadas pelo campo.

No acoplamento, na cocitação e em suas unidades, o **mínimo** é de citações — não de ocorrências — e a amostra do manual usa as 12 primeiras referências de cada documento.

## O que muda ao trocar de unidade

Mesmo dentro de uma família, a leitura muda:

- **Unidade menor (documento, referência):** mais itens, mapa mais específico, rótulos com sobrenome e ano ou autor e fonte.
- **Unidade maior (autor, instituição, país, fonte):** menos itens, mapa mais agregado; nomes de instituições e autores dependem de como a base normaliza as grafias, e países vêm das afiliações.
- **Peso exibido:** na coautoria e na coocorrência o peso principal é *Documentos*; em acoplamento de unidades é *Documentos* + *Referências*; em acoplamento de documentos, *Citações* + *Referências*; em cocitação, *Citações*.

Os clusters são recalculados do zero a cada troca de família ou unidade. Um grupo de palavras-chave não tem relação direta com um grupo de autores ou de países.

## Laboratório ao vivo

O laboratório abaixo reproduz o painel de análises do aplicativo. Escolha uma **família** e uma **unidade**; o mapa é recalculado com as mesmas funções do LitSpace. Use o controle de mínimo e o interruptor de rótulos para ver a rede mudar. Clique em um item para ver pesos, pontuações e vizinhos.

Das 19 unidades, 17 formam mapa com a amostra do manual. As duas unidades **Fontes** — em Citação e em Acoplamento — ficam vazias porque todos os 242 documentos da amostra são da mesma revista: as duas análises ligam fontes diferentes entre si, e não há par de fontes distintas para ligar. (A cocitação de fontes funciona porque ali as fontes são as *referências citadas*, não as revistas do corpus.)

<div class="lab">
  <p class="lab-intro">Laboratório ao vivo · as cinco famílias e as dezenove unidades · amostra Scopus de 242 documentos</p>
</div>

<LabFamilias />

## Requisitos por análise

- **Referências citadas:** necessárias para Citação, Acoplamento e Cocitação (e suas unidades). O RIS e o texto simples não trazem referências; Scopus, Web of Science e OpenAlex, quando exportados com o campo, trazem. Para cocitação de fontes e autores, o LitSpace extrai o primeiro autor e a fonte do texto de cada referência.
- **Países e instituições:** exigem as colunas de afiliação; sem elas, essas unidades ficam indisponíveis.
- **Palavras-chave:** separam-se em autor e índice; se o arquivo só traz um dos tipos, as duas unidades trazem o que houver.
- **Termos:** dependem de título e resumo.

Se uma unidade aparecer desabilitada no aplicativo, o botão mostra o motivo: faltam referências, países, instituições, autores, palavras-chave ou resumo no arquivo carregado.

## Explicação dos métodos

As fórmulas da citação direta, do acoplamento de unidades e da cocitação de fontes e autores estão em [Métodos e fórmulas](../referencia/metodos#citacao-acoplamento-e-cocitacao). Para ver como os itens viram nós e as ligações viram arestas em cada tipo de análise, volte a [Elementos de uma rede](./elementos-rede).
