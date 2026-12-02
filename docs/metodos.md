# Métodos

Todos os algoritmos foram implementados a partir dos artigos publicados. Nenhum código do VOSviewer foi usado.

## Sumário

1. [Extração de termos](#1-extração-de-termos)
2. [Matriz de co-ocorrência](#2-matriz-de-co-ocorrência)
3. [Acoplamento bibliográfico e cocitação](#3-acoplamento-bibliográfico-e-cocitação)
4. [Posicionamento (método VOS)](#4-posicionamento-método-vos)
5. [Agrupamento](#5-agrupamento)
6. [Densidade](#6-densidade)
7. [Comparação de períodos](#7-comparação-de-períodos)
8. [Validação](#8-validação)
9. [Referências](#9-referências)

## 1. Extração de termos

Código: `src/core/termos.ts`.

1. O texto de cada documento (título e resumo) é dividido em frases e palavras.
2. Formam-se candidatos de **1 a 3 palavras** (padrão), descartando os que começam ou terminam em palavra vazia (artigos, preposições, verbos auxiliares e termos genéricos de resumos acadêmicos).
3. **Idiomas.** As listas de palavras vazias do português e do inglês valem juntas nos dois idiomas, porque bases reais misturam as duas línguas. Há heurísticas para descartar advérbios em *-mente*, verbos no infinitivo e no gerúndio e particípios.
4. **Lematização aproximada.** Singular e plural são agrupados sob a mesma chave; o rótulo exibido é a forma mais frequente.
5. **Contagem binária** (padrão): um termo conta uma vez por documento. A contagem completa também está disponível.
6. **Relevância.** Para cada termo, mede-se o quanto sua distribuição de co-ocorrência diverge da distribuição geral (divergência de Kullback-Leibler). Mantém-se a fração mais relevante dos termos (padrão 0,6), e um limite opcional de itens corta o excedente.
7. Mantém-se apenas o **maior conjunto de itens conectados** (`src/core/componentes.ts`), para que termos isolados não deformem o mapa.

Parâmetros: idioma, mínimo de ocorrências (padrão 3), fração de termos mantidos (0,6), tipo de contagem e máximo de palavras por termo (3).

## 2. Matriz de co-ocorrência

Código: `src/core/bibliografia.ts`, função `mapaDeCoocorrencia`.

Para cada documento, a lista de itens (palavras-chave, termos ou autores) é reduzida a conjuntos; cada par de itens do mesmo documento soma 1 à ligação. Itens abaixo do mínimo de ocorrências saem, e os `maxItens` mais frequentes ficam. Cada item guarda os índices dos seus documentos, o que permite o painel de detalhes, a mesclagem exata e a comparação de períodos. Pesos e pontuações:

- **Documentos:** número de documentos em que o item aparece.
- **Ano médio de publicação** e **Citações médias:** médias sobre os documentos do item.

Na coautoria, documentos com mais autores que o limite (25, padrão) são ignorados.

## 3. Acoplamento bibliográfico e cocitação

Código: `src/core/bibliografia.ts`, funções `mapaAcoplamento` e `mapaCocitacao`.

**Acoplamento bibliográfico** (Kessler, 1963). Os itens são os **documentos** do conjunto; a força do link entre dois documentos é o número de referências que citam em comum. Seleção: documentos com referências e com ao menos o mínimo de citações (esse corte só vale se a base traz citações), em ordem decrescente de citações, até o máximo de itens. Pesos: *Citações* e *Referências*. Pontuações: *Ano de publicação* e *Citações*. Rótulo: Sobrenome (ano), com o início do título quando há repetição.

**Cocitação** (Small, 1973). Os itens são as **referências citadas**; a força do link entre duas referências é o número de documentos que citam as duas. O peso é *Citações* (número de documentos do conjunto que citam a referência) e a pontuação é o *Ano médio dos documentos citantes*. Referências que também estão no conjunto de documentos usam o rótulo do documento.

**Identidade das referências.** A chave de uma referência é o identificador do OpenAlex, o DOI em minúsculas ou o texto normalizado. Não há resolução de variantes de grafia entre referências em texto; referências que diferem na escrita contam como distintas.

## 4. Posicionamento (método VOS)

Código: `src/core/layout.ts`; executa num Web Worker (`src/core/trabalhador.ts`).

O método VOS (van Eck e Waltman, 2007; 2010) posiciona os itens minimizando

> E = Σᵢ<ⱼ sᵢⱼ · dᵢⱼ^a / a − Σᵢ<ⱼ dᵢⱼ^r / r

em que sᵢⱼ é a similaridade normalizada e dᵢⱼ a distância entre os itens. Padrões: atração a = 2, repulsão r = 1.

- **Normalização** (van Eck e Waltman, 2009): *força de associação* (padrão), fracionamento, LinLog/modularidade ou nenhuma.
- **Modo exato** (até 400 itens, ou sempre que escolhido): usa todos os pares de itens. No arquivo de exemplo, as distâncias calculadas reproduzem as do VOSviewer (correlação 1,0000 entre as matrizes de distância).
- **Modo aproximado** (acima de 400 itens, no modo automático): a atração usa só as ligações existentes e a repulsão usa uma árvore quaternária de Barnes e Hut (1986), com θ = 0,7. Em 300 itens, a correlação com o modo exato é 0,98. Acima de 3000 itens, a distância média é estimada por amostragem.
- A semente é fixa, então o mesmo mapa sai igual a cada execução.

## 5. Agrupamento

Código: `src/core/cluster.ts`.

Agrupamento por **modularidade** com otimização local e agregação em passos, no estilo de Louvain (Blondel et al., 2008; Waltman, van Eck e Noyons, 2010), com parâmetro de **resolução** (padrão 1), **tamanho mínimo** de cluster e opção de juntar clusters pequenos a vizinhos. No exemplo de periódicos, o resultado são 5 clusters de 109, 44, 33, 26 e 20 itens, idênticos aos do VOSviewer.

## 6. Densidade

Código: `src/ui/desenho.ts`, função `desenharDensidade`.

A densidade de cada ponto é a soma de núcleos gaussianos centrados nos itens, ponderados pelo peso do item, com largura controlada por **Largura do kernel**. A grade é calculada em baixa resolução e ampliada, e os valores passam por uma curva de potência (0,8) antes de virar cor. No modo de **densidade de clusters**, a cor de cada região vem do cluster dominante.

## 7. Comparação de períodos

Código: `src/ui/comparar.ts`.

Os documentos são divididos pelo ano de corte; cada período gera seu próprio mapa (com a mesma configuração do original), com posicionamento e agrupamento independentes. Um termo é "só no período A", "só no B" ou "nos dois" conforme aparece nos mapas. A posição não é comparável entre os dois mapas.

## 8. Validação

Os testes (`tests/`, 43 no total) cobrem a leitura de cada formato, o agrupamento, o posicionamento (inclusive a comparação com o resultado do VOSviewer nos arquivos de exemplo), a extração de termos, a mesclagem, as chamadas às APIs (com respostas simuladas) e o acoplamento e a cocitação.

**Limites conhecidos:** o acoplamento e a cocitação foram validados só com dados sintéticos e amostras pequenas dos formatos Scopus e Web of Science; a extração de termos em português ainda deixa passar algum ruído ("fora", "tela", "finalidade"); o mapa mostra só o maior conjunto conectado.

## 9. Referências

Conferir os dados bibliográficos antes de citar.

- Barnes, J., & Hut, P. (1986). A hierarchical O(N log N) force-calculation algorithm. *Nature*, 324, 446–449.
- Blondel, V. D., Guillaume, J.-L., Lambiotte, R., & Lefebvre, E. (2008). Fast unfolding of communities in large networks. *Journal of Statistical Mechanics*, P10008.
- Kessler, M. M. (1963). Bibliographic coupling between scientific papers. *American Documentation*, 14(1), 10–25.
- Small, H. (1973). Co-citation in the scientific literature: a new measure of the relationship between two documents. *Journal of the American Society for Information Science*, 24(4), 265–269.
- van Eck, N. J., & Waltman, L. (2007). VOS: a new method for visualizing similarities between objects. Em *Advances in Data Analysis* (pp. 299–306). Springer.
- van Eck, N. J., & Waltman, L. (2009). How to normalize cooccurrence data? An analysis of some well-known similarity measures. *Journal of the American Society for Information Science and Technology*, 60(8), 1635–1651.
- van Eck, N. J., & Waltman, L. (2010). Software survey: VOSviewer, a computer program for bibliometric mapping. *Scientometrics*, 84(2), 523–538.
- van Eck, N. J., & Waltman, L. (2011). Text mining and visualization using VOSviewer. *ISSI Newsletter*, 7(3), 50–54.
- Waltman, L., van Eck, N. J., & Noyons, E. C. M. (2010). A unified approach to mapping and clustering of bibliometric networks. *Journal of Informetrics*, 4(4), 629–635.
