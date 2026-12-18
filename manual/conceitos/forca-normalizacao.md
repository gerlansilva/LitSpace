---
title: Força e normalização
---

# Força e normalização

Há dois lugares em que o número de uma ligação é transformado antes de virar desenho. Primeiro, é possível trocar a **medida de ligação** — contagem, cosseno, Jaccard ou Dice — para compensar o peso natural de itens muito frequentes. Depois, na hora de posicionar os itens, a **normalização** do layout divide a atração pelo tamanho esperado dos itens. As duas coisas são diferentes, e confundi-las é o erro mais comum.

## A medida de ligação

Na aba **Análise**, o campo **Medida** (disponível em coocorrência e coautorias) define como a força é calculada a partir de dois números: `a` e `b`, os documentos de cada item, e `c`, os documentos em que ambos aparecem.

Selecione um par no laboratório abaixo e troque a medida. O tamanho dos círculos é o número de documentos de cada item; a linha entre eles muda de espessura conforme a medida escolhida.

<LabForca />

| Medida | Fórmula | Faixa | Quando usar |
|---|---|---|---|
| **Contagem** | `c` | inteiro | Leitura literal do corpus; é o padrão do LitSpace e do VOSviewer. |
| **Cosseno** | `c ÷ √(a · b)` | 0 a 1 | Reduz o peso de itens muito frequentes sem descartá-los. |
| **Jaccard** | `c ÷ (a + b − c)` | 0 a 1 | Enfatiza pares que quase sempre andam juntos. |
| **Dice** | `2c ÷ (a + b)` | 0 a 1 | Parecido com Jaccard, com valores mais altos. |

A medida escolhida vale para toda a rede e também alimenta a espessura das linhas, a densidade e o layout — a atração usa a força já reponderada. Repare no laboratório que um par com força bruta alta, formado por dois itens gigantes, pode cair para perto de zero em cosseno quando raramente aparecem juntos.

## A normalização do layout

A força da ligação diz *quanto* dois itens aparecem juntos. Para posicioná-los, o método VOS (van Eck e Waltman, 2007) resolve um equilíbrio entre **atração** — proporcional à similaridade entre os itens — e **repulsão** — que empurra todos os pares. A normalização define qual é essa similaridade:

- **Força de associação** (padrão). `sᵢⱼ = 2m · wᵢⱼ ÷ (kᵢ · kⱼ)`, em que `wᵢⱼ` é a força da ligação, `kᵢ` e `kⱼ` são os graus ponderados dos dois itens (soma das forças das suas ligações) e `m` é a soma de todas as forças. Equivale a dividir a força pelo peso esperado se os itens fossem independentes.
- **Fracionamento**. `sᵢⱼ = wᵢⱼ · (1/kᵢ + 1/kⱼ)`. A força é dividida pelo peso dos dois itens por partes iguais; itens de peso muito diferente não se atraem desproporcionalmente.
- **Nenhuma**. Usa a força bruta. Itens muito frequentes puxam os vizinhos com intensidade desproporcional.

Essa normalização pertence à aba **Layout**, não à aba Análise, e atua só no posicionamento: os números de força que aparecem nos detalhes e na tabela continuam sendo os da medida escolhida.

<div class="lab">
  <p class="lab-intro">Laboratório ao vivo · compare a mesma rede com cada normalização</p>
</div>

<LabMapa
  analise="palavras-chave"
  :analises="['palavras-chave']"
  :min="3"
  :max-itens="40"
  :mostrar-analise="true"
  :mostrar-layout="true"
  :mostrar-detalhe="false"
  :altura="480"
/>

## Poda: mexer nas linhas sem mexer nos itens

A **Poda** fica na aba Análise e reduz o número de ligações, sem apagar itens nem mudar forças:

- **Nenhuma**. Mantém todas as ligações contadas.
- **Pathfinder**. Mantém uma ligação só se não existir um caminho alternativo formado apenas por ligações mais fortes do que ela. Empatadas permanecem juntas. É um bom equilíbrio entre limpeza e estrutura.
- **Árvore geradora**. Mantém o conjunto mínimo de ligações que conecta todos os itens, pelas mais fortes primeiro (algoritmo de Kruskal). O mapa fica limpo, mas perde os ciclos.

No laboratório acima, troque a poda para **Árvore geradora** e veja o número de ligações no rodapé despencar enquanto os itens permanecem. A poda acontece antes do agrupamento e do layout; por isso, mudá-la também pode alterar levemente as posições e os clusters.

## Contagem fracionada

Em coautoria, países e instituições, a contagem tradicional dá crédito inteiro a cada participante: um documento com quatro autores soma 1 para cada um. A **contagem fracionada** divide 1 pelo número de autores, somando 1/4 para cada. O peso de quem publica em equipes grandes cai, e autores que trabalham em grupos menores ganham destaque relativo. A opção fica na aba Análise e só aparece nas análises em que faz sentido.

## Resumo prático

1. A **medida** muda os números de força de cada ligação.
2. A **poda** escolhe quais ligações sobrevivem.
3. A **normalização** muda só a geometria do layout.
4. A **contagem fracionada** muda os pesos dos itens antes de tudo isso.

Cada uma dessas escolhas aparece na [receita do mapa](../exportar/exportar) e na aba correspondente do painel; não há combinação escondida. As fórmulas completas estão na página de [métodos](../referencia/metodos).
