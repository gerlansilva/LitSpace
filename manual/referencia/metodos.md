---
title: Métodos e fórmulas
---

# Métodos e fórmulas

O LitSpace implementa os algoritmos a partir dos artigos publicados; nenhum código do VOSviewer foi usado. Esta página resume cada método e liga às referências. O código correspondente fica em `src/core/`.

## 1. Extração de termos

Usada na análise **Termos do texto** e disponível ao criar mapas de texto livre.

1. Título e resumo de cada documento são divididos em frases e palavras.
2. Formam-se candidatos de 1 a 3 palavras, descartando os que começam ou terminam em palavra vazia (artigos, preposições, verbos auxiliares e termos genéricos de resumos acadêmicos).
3. Listas de palavras vazias do português e do inglês valem juntas, porque bases reais misturam as duas línguas. Heurísticas descartam advérbios em *-mente*, verbos no infinitivo e no gerúndio, e particípios.
4. Lematização aproximada: singular e plural são agrupados sob a mesma chave; o rótulo exibido é a forma mais frequente.
5. Contagem binária por padrão (um termo conta uma vez por documento); a contagem completa também está disponível.
6. **Relevância:** para cada termo, mede-se o quanto sua distribuição de coocorrência diverge da distribuição geral (divergência de Kullback-Leibler). Mantém-se a fração mais relevante (padrão 0,6) e um limite opcional corta o excedente.
7. Mantém-se apenas o maior conjunto de itens conectados, para que termos isolados não deformem o mapa.

Parâmetros: idioma, mínimo de ocorrências (padrão 3), fração de termos mantidos (0,6), tipo de contagem e máximo de palavras por termo (3).

## 2. Matriz de coocorrência

Para cada documento, a lista de itens (palavras-chave, termos ou autores) é reduzida a um conjunto; cada par de itens do mesmo documento soma 1 à ligação. Itens abaixo do mínimo saem; os `maxItens` mais frequentes ficam. Cada item guarda os índices dos seus documentos, o que permite painel de detalhes, mesclagem exata e comparação de períodos.

Pesos e pontuações:

- **Documentos:** número de documentos em que o item aparece.
- **Ano médio de publicação** e **Citações médias:** médias sobre os documentos do item.

Na coautoria, documentos com mais autores que o limite (25, padrão) são ignorados.

### Medidas de ligação

Com `a` e `b` documentos de cada item e `c` documentos em comum:

| Medida | Fórmula |
|---|---|
| Contagem | `c` |
| Cosseno | `c ÷ √(a · b)` |
| Jaccard | `c ÷ (a + b − c)` |
| Dice | `2c ÷ (a + b)` |

### Contagem fracionada

Em coautoria, países, instituições e palavras-chave, cada documento contribui com `1 / k` para cada um dos `k` participantes, em vez de 1.

## 3. Citação, acoplamento e cocitação {#citacao-acoplamento-e-cocitacao}

As três famílias usam as referências citadas pelos documentos, mas partem de objetos diferentes.

**Citação direta.** Um documento do corpus cita outro documento do corpus quando o citado aparece na lista de referências do citante, reconhecido por identificador (OpenAlex), DOI em minúsculas ou título normalizado. Na unidade **Documentos**, cada item é um documento; a força entre dois documentos é 1 (um cita o outro), e o peso traz *Documentos*, *Citações* e *Citações no corpus* (quantos documentos do conjunto o citam). Nas unidades **Fontes**, **Autores**, **Instituições** e **Países**, cada item reúne os documentos daquela unidade, e a força entre duas unidades é o número de pares ordenados (citante, citado) entre documentos delas. Só entram documentos com referências; se nenhum documento do conjunto cita outro, a análise fica vazia.

**Acoplamento bibliográfico** (Kessler, 1963). Na unidade **Documentos**, os itens são os documentos do conjunto e a força do link entre dois documentos é o número de referências citadas em comum. São selecionados documentos com referências e ao menos o mínimo de citações (o corte só vale se a base traz citações), em ordem decrescente de citações, até o máximo de itens. Pesos: *Citações* e *Referências*. Pontuações: *Ano de publicação* e *Citações*. Rótulo: Sobrenome (ano), com o início do título quando há repetição. Nas unidades **Fontes**, **Autores**, **Instituições** e **Países**, o conjunto de referências de uma unidade é a união das referências dos seus documentos; a força entre duas unidades é o número de referências em comum, e o peso traz *Documentos* e *Referências*.

**Cocitação** (Small, 1973). Na unidade **Referências**, os itens são as referências citadas; a força do link entre duas referências é o número de documentos do corpus que citam as duas. O peso é *Citações* (número de documentos do conjunto que citam a referência) e a pontuação é o *Ano médio dos documentos citantes*. Referências que também estão no corpus usam o rótulo do documento. Nas unidades **Fontes** e **Autores**, o item é a fonte ou o primeiro autor extraído do texto de cada referência; o peso é o número de documentos distintos do corpus que citam ao menos uma referência daquela unidade, e a força entre duas unidades é o número de documentos que citam referências de ambas.

**Identidade das referências.** A chave de uma referência é o identificador do OpenAlex, o DOI em minúsculas ou o texto normalizado. Não há resolução de variantes de grafia entre referências em texto; grafias diferentes contam como distintas. Nas unidades agregadas, a chave da fonte ou do autor é a forma normalizada (minúsculas, sem acentos) do texto extraído.

## 4. Posicionamento (método VOS)

O método VOS (van Eck e Waltman, 2007, 2010) posiciona os itens minimizando

> E = Σᵢ<ⱼ sᵢⱼ · dᵢⱼᵃ / a − Σᵢ<ⱼ dᵢⱼʳ / r

em que `sᵢⱼ` é a similaridade normalizada e `dᵢⱼ` a distância entre os itens. Padrões: atração `a = 2`, repulsão `r = 1`. O LitSpace mantém `r < a`.

- **Normalização** (van Eck e Waltman, 2009): força de associação (padrão), fracionamento ou nenhuma.
- **Modo exato** (até 400 itens, ou sempre que escolhido): usa todos os pares de itens. No arquivo de exemplo do projeto, as distâncias reproduzem as do VOSviewer (correlação 1,0000 entre as matrizes).
- **Modo aproximado** (acima de 400 itens, no modo automático): a atração usa só as ligações existentes e a repulsão usa uma árvore quaternária de Barnes e Hut (1986), com θ = 0,7. Em 300 itens, a correlação com o modo exato é 0,98. Acima de 3000 itens, a distância média é estimada por amostragem.
- A semente é fixa: o mesmo mapa sai igual a cada execução.
- **Compactar** e **evitar sobreposição** são acabamentos posteriores ao equilíbrio.

## 5. Agrupamento

Agrupamento por **modularidade** com otimização local e agregação em passos, no estilo Louvain (Blondel et al., 2008; Waltman, van Eck e Noyons, 2010), com parâmetro de resolução (padrão 1), tamanho mínimo de cluster e opção de juntar clusters pequenos a vizinhos. No exemplo de periódicos do projeto, o resultado são 5 clusters de 109, 44, 33, 26 e 20 itens, idênticos aos do VOSviewer.

A modularidade de uma partição é

> Q = Σ꜀ [ interno꜀ / 2m − γ · (total꜀ / 2m)² ]

com `interno꜀` a soma das forças internas ao cluster, `total꜀` a soma dos graus dos seus itens, `m` a soma das forças de todas as ligações e `γ` a resolução.

### Poda

- **Pathfinder (r = ∞, q = n − 1):** mantém uma ligação só se não existir caminho alternativo com todas as ligações mais fortes; ligações de força igual são avaliadas juntas.
- **Árvore geradora:** Kruskal sobre as ligações em ordem decrescente de força, mantendo uma ligação por conexão essencial.

### Qualidade e pontes

- **Silhueta:** para cada item, `(b − a) ÷ max(a, b)`, com `a` a força média com o próprio cluster e `b` a força média com o cluster vizinho mais próximo. A silhueta geral é a média dos itens.
- **Intermediação (Brandes):** centralidade de betweenness com distância `1 ÷ força` por ligação.
- **Autovetor:** vetor principal da matriz de adjacência ponderada, por iteração de potência em cada componente conexo, normalizado para que o maior valor seja 1 (item isolado vale 0).
- **PageRank:** passeio aleatório com amortecimento 0,85 na rede ponderada e não direcionada; itens sem ligações repartem a massa por igual. A soma dos itens é 1.
- **Itens-ponte:** itens com intermediação positiva e ligações diretas para dois ou mais clusters, em ordem decrescente de intermediação.

## 6. Densidade

A densidade de cada ponto é a soma de núcleos gaussianos centrados nos itens, ponderados pelo peso do item, com largura controlada pela **Largura do kernel**. A grade é calculada em baixa resolução e ampliada; os valores passam por uma curva de potência (0,8) antes de virar cor. No modo **por cluster**, a cor de cada região vem do cluster dominante.

## 7. Picos de atividade

Detecção de rajadas de Kleinberg (2002). Para cada item, a série anual de documentos que o mencionam (`r[t]`) é comparada com a série do total de documentos do corpus (`d[t]`). A taxa basal é `p₀ = Σr / Σd`; o modelo de dois estados usa taxas `p₀` (basal) e `p₀ · s` (pico). Cada ano tem custo de verossimilhança binomial negativa; entrar em estado de pico custa `γ · ln n` por degrau. O caminho de menor custo é escolhido por Viterbi. São reportados apenas períodos com ganho de verossimilhança (`peso`) de pelo menos 1,5 e pelo menos dois documentos do item. Quanto maiores `γ` e `s`, mais exigente a detecção.

## 8. Comparação de períodos

Os documentos são divididos pelo ano de corte; cada período gera seu próprio mapa, com a mesma configuração do original e posicionamento e agrupamento independentes. Um item é "só no período A", "só no B" ou "nos dois" conforme aparece nos mapas. A posição não é comparável entre os dois mapas.

## 9. Linha do tempo, mapa-múndi e diagramas

**Linha do tempo.** Para cada item, conta-se quantos documentos do recorte o item tem em cada ano. Cada cluster vira uma faixa; entram até 14 itens por faixa (os de maior peso), ordenados pela primeira aparição e, no empate, pelo peso. O raio da bolha de um ano é `2,2 + 5,6 · √(n ÷ n_max)`, com `n` o número de documentos do item no ano e `n_max` o maior valor entre os itens exibidos. O traço horizontal vai do primeiro ao último ano com `n > 0`. O ano médio de publicação é outra pontuação — a média ponderada dos anos dos documentos do item — usada na sobreposição e nos detalhes.

**Timeline por cluster e zonas de tempo.** O ano de cada item é o da primeira aparição nos documentos do recorte (em cocitação de referências, o ano do rótulo). Na timeline, cada cluster é uma faixa, os itens do mesmo ano se empilham e até 600 ligações (as mais fortes) viram arcos; na vista por zonas há uma coluna por ano, a posição vertical vem de um relaxamento determinístico que aproxima itens ligados e evita sobreposição, e entram até 800 ligações. Os anéis vermelhos usam os picos de Kleinberg da seção 7.

**Matriz de colaboração.** Para países ou instituições, cada documento soma 1 a cada par de unidades distintos presentes nas afiliações; a diagonal fica zerada. O seletor Top mantém as unidades com mais documentos. Cada par é o número de documentos em que as duas aparecem juntas.

**Mapa-múndi.** Usa o mapa-base de 110 m (`world-atlas`, TopoJSON) projetado em Natural Earth. Cada país pintado tem cor proporcional à raiz quadrada do número de documentos, numa escala sequencial da paleta; países sem produção ficam no fundo neutro. Os arcos ligam os pares com colaboração acima do corte mínimo (`minPar`) e espessura proporcional à força. No modo automático escolhe-se o maior corte que deixa até 30 arcos; arcos abaixo do corte são omitidos e contados. Países pequenos recebem coordenadas manuais; os não encontrados no mapa-base são listados e ficam sem arco.

**Diagrama de cordas.** Cada unidade ocupa um arco de comprimento proporcional a `max(documentos, soma de coautorias)`; cada fita entre duas unidades tem largura proporcional ao número de documentos em comum e é desenhada como uma curva de Bézier fechada. As cores vêm da paleta de clusters.

**Métricas do corpus.** Índice h e índice g seguem as definições usuais (h-index de Hirsch; g-index de Egghe), calculados sobre os documentos do corpus. Citações por documento é a média aritmética das citações do conjunto. O crescimento anual é `(exp(slope) − 1) · 100`, com `slope` a regressão de `ln(documentos)` sobre o ano; a colaboração internacional é a fração de documentos com mais de um país nas afiliações.

## 10. Validação e limites

Os testes automatizados do projeto cobrem a leitura de cada formato, o agrupamento, o posicionamento (inclusive a comparação com o resultado do VOSviewer nos arquivos de exemplo), a extração de termos, a mesclagem, as chamadas às APIs (com respostas simuladas) e o acoplamento e a cocitação.

Limites conhecidos:

- O acoplamento, a cocitação e a citação direta foram validados com dados sintéticos e amostras pequenas de Scopus e Web of Science.
- A extração de termos em português ainda deixa passar algum ruído ("fora", "tela", "finalidade").
- O mapa mostra só o maior conjunto conectado.
- O índice de termos e o cargo de país/instituição dependem de como a base preenche as colunas.
- No mapa-múndi, países sem correspondência no mapa-base ficam sem arco; o diagrama de cordas e o mapa usam só as unidades do Top escolhido, então os totais da figura podem ser menores que os do corpus.

## 11. Referências

Conferir os dados bibliográficos antes de citar.

- Barnes, J., & Hut, P. (1986). A hierarchical O(N log N) force-calculation algorithm. *Nature*, 324, 446–449.
- Blondel, V. D., Guillaume, J.-L., Lambiotte, R., & Lefebvre, E. (2008). Fast unfolding of communities in large networks. *Journal of Statistical Mechanics*, P10008.
- Brandes, U. (2001). A faster algorithm for betweenness centrality. *Journal of Mathematical Sociology*, 25(2), 163–177.
- Kessler, M. M. (1963). Bibliographic coupling between scientific papers. *American Documentation*, 14(1), 10–25.
- Kleinberg, J. (2002). Bursty and hierarchical structure in streams. *Proceedings of KDD 2002*, 91–101.
- Rousseeuw, P. J. (1987). Silhouettes: a graphical aid to the interpretation and validation of cluster analysis. *Journal of Computational and Applied Mathematics*, 20, 53–65.
- Small, H. (1973). Co-citation in the scientific literature: a measure of the relationship between two documents. *Journal of the American Society for Information Science*, 24(4), 265–269.
- van Eck, N. J., & Waltman, L. (2007). VOS: a new method for visualizing similarities between objects. Em *Advances in Data Analysis* (pp. 299–306). Springer.
- van Eck, N. J., & Waltman, L. (2009). How to normalize cooccurrence data? An analysis of some well-known similarity measures. *JASIST*, 60(8), 1635–1651.
- van Eck, N. J., & Waltman, L. (2010). Software survey: VOSviewer, a computer program for bibliometric mapping. *Scientometrics*, 84(2), 523–538.
- van Eck, N. J., & Waltman, L. (2011). Text mining and visualization using VOSviewer. *ISSI Newsletter*, 7(3), 50–54.
- Waltman, L., van Eck, N. J., & Noyons, E. C. M. (2010). A unified approach to mapping and clustering of bibliometric networks. *Journal of Informetrics*, 4(4), 629–635.
