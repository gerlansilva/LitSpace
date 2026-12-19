---
title: Qualidade dos clusters e itens-ponte
---

# Qualidade dos clusters e itens-ponte

Um mapa pode ser bonito e, ao mesmo tempo, ter clusters frouxos ou fronteiras arbitrárias. As telas **Qualidade** e **Pontes** respondem a duas perguntas objetivas: os grupos encontrados são coesos? Quais itens conectam grupos diferentes?

## Silhueta: cada item está no grupo certo?

A **silhueta** compara, para cada item, a força média das ligações dele com os itens do próprio cluster (`a`) e com os itens do cluster vizinho mais próximo (`b`). O valor é `(b − a) ÷ max(a, b)` e varia de −1 a 1:

- Perto de **1**: o item é muito mais ligado ao próprio cluster do que aos vizinhos — bem colocado.
- Perto de **0**: o item está na fronteira entre dois clusters.
- **Negativo**: o item parece pertencer mais ao cluster vizinho do que ao seu.

A silhueta geral é a média de todos os itens. Como referência prática: acima de 0,6 indica clusters coesos e bem separados; entre 0,35 e 0,6, agrupamento razoável com alguma mistura; entre 0,15 e 0,35, fronteiras pouco nítidas; abaixo de 0,15, clusters fracos ou sobrepostos.

## Modularidade (Q)

A **modularidade** mede o quanto as ligações ficam dentro dos clusters em vez de entre eles, comparado ao que se esperaria por acaso:

> Q = Σ꜀ [ interno꜀ / 2m − γ · (total꜀ / 2m)² ]

Aqui `interno꜀` é a soma das forças das ligações dentro do cluster `c`, `total꜀` é a soma dos graus dos itens do cluster e `m` é a soma das forças de todas as ligações. O parâmetro `γ` é a resolução. Valores acima de 0,3 costumam indicar estrutura comunitária clara; perto de 0, sem estrutura. Q sempre aumenta quando se aumenta o número de clusters, por isso deve ser lido junto com a resolução e com a silhueta.

## Laboratório ao vivo

O mapa abaixo é calculado com palavras-chave, mínimo 3 e resolução 1. À esquerda, a silhueta geral e a modularidade; as barras mostram a silhueta média de cada cluster. Passe o mouse sobre os itens-ponte para destacá-los no mapa e clique para fixar.

<div class="lab">
  <p class="lab-intro">Laboratório ao vivo · silhueta, modularidade Q e intermediação de Brandes</p>
</div>

<LabQualidadePontes />

## Itens-ponte

O **item-ponte** é aquele que liga comunidades diferentes. O LitSpace combina dois sinais:

1. **Intermediação (betweenness, Brandes).** Para cada par de itens, existe um caminho mais curto na rede; a intermediação de um item é a fração desses caminhos que passa por ele. A distância de uma ligação é `1 ÷ força`, então caminhos por ligações fortes custam menos. Itens por onde passam muitos caminhos têm intermediação alta.
2. **Clusters ligados.** Quantos clusters diferentes o item alcança diretamente. Um item com intermediação alta e ligações para dois ou mais clusters é um elo entre áreas; um item central dentro de um só cluster é um hub, não uma ponte.

No laboratório, os oito itens com maior intermediação e ligações a dois ou mais clusters aparecem listados com o valor de intermediação e o número de clusters ligados.

No aplicativo, a tela **Pontes** mostra também duas medidas de centralidade, que respondem a perguntas diferentes:

- **Autovetor.** Um item é central quando se liga a itens também centrais. Vai de 0 a 1, calculado em cada componente conexo da rede, e destaca o núcleo coeso do mapa.
- **PageRank.** A probabilidade de um passeio aleatório pela rede (com amortecimento 0,85, ponderado pela força das ligações) estar no item. A soma dos itens é 1, e valores pequenos são normais.

As duas colunas, junto com a intermediação, aparecem na **Tabela** e no CSV de itens, e podem ser usadas como **peso** (tamanho do item) ou como **pontuação** (cor, na Sobreposição).

## Usando qualidade no artigo

- **Para justificar os clusters:** informe resolução, silhueta geral, silhueta por cluster e modularidade. Se a silhueta for baixa, discuta o resultado como contínuo em vez de apresentar grupos discretos.
- **Para testar robustez:** compare silhueta e Q com resolução 0,8, 1,0 e 1,2, ou com outro mínimo de ocorrências. Se a estrutura se mantém, os grupos são estáveis.
- **Para discutir interdisciplinaridade:** itens-ponte são bons candidatos a exemplos de conexão entre áreas. Cite a intermediação e os clusters que conectam.
- **Para não superinterpretar:** intermediação e silhueta dependem da rede construída (medida, poda, mínimo). Descreva os parâmetros usados.

As fórmulas e os algoritmos estão detalhados em [Métodos e fórmulas](../referencia/metodos). Para comparar dois recortes do tempo, siga para [Comparar dois períodos](./comparar).
