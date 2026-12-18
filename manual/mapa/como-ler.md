---
title: Como ler o mapa
---

# Como ler o mapa

Ler um mapa bibliométrico não é decorar cores. É fazer perguntas em ordem: primeiro a estrutura geral, depois os grupos, depois os itens que importam e, por fim, as pontas soltas. Esta página propõe um roteiro — e o laboratório abaixo serve de mapa para praticar cada passo.

<LabMapa
  analise="palavras-chave"
  :analises="['palavras-chave']"
  :min="3"
  :max-itens="50"
  :mostrar-max="true"
  :mostrar-clusters="true"
  :mostrar-detalhe="true"
  :altura="520"
/>

## 1. Leia o rodapé antes do desenho

Os três números do rodapé — itens, clusters e ligações — dizem que tipo de rede você tem. Muitos itens e poucas ligações: rede esparsa, cada item fala mais sozinho do que em conjunto. Poucos clusters para muitos itens: temas amplos e conectados. Muitos clusters pequenos: especialização, ou um mínimo de ocorrências baixo demais.

Confira também o descritor da análise: no laboratório acima, ele lembra que os itens são palavras-chave e a ligação é o número de documentos em que aparecem juntas. Um mesmo desenho de coautoria tem leitura completamente diferente.

## 2. Comece pelos itens maiores

Tamanho do círculo e tamanho do rótulo são proporcionais ao peso (documentos, na maioria das análises). Os rótulos maiores são os temas ou autores mais frequentes do recorte. Pergunte: quais são os três ou quatro itens centrais? Eles pertencem ao mesmo cluster ou a clusters diferentes? Se os maiores estão em clusters distintos, a área é fragmentada; se estão juntos, há um núcleo comum.

## 3. Depois, os clusters

Cada cor é um grupo calculado pela força das ligações. Clique em um nome da legenda para isolar o cluster e leia seus itens principais. Dê um nome descritivo para cada grupo — não precisa ser o mesmo do algoritmo. Um bom teste: se você tivesse que escrever um parágrafo sobre o cluster só com os rótulos visíveis, qual seria o título?

Desligue temporariamente as linhas ou os rótulos na aba Aparência se o mapa estiver carregado. Ver a mancha de cores primeiro e os nomes depois ajuda a não se perder.

## 4. Procure as pontes

Itens localizados entre dois clusters — ligados a ambos — costumam render as melhores frases de análise. Passe o mouse sobre eles: o destaque mostra as ligações e o painel de detalhes lista os vizinhos mais fortes. A tela de [Qualidade e pontes](../analises/qualidade-pontes) calcula a intermediação de cada item e lista os itens-ponte em ordem.

No laboratório, clique em um item perto da fronteira entre duas cores e veja seus vizinhos. Se ele lista vizinhos de dois clusters, ali está uma ponte.

## 5. Confira o detalhe do item

Clique em um item para abrir o painel de detalhes. Ele mostra o rótulo, o cluster, os pesos, as pontuações (como ano médio e citações médias) e documentos representativos. Use o detalhe para checar se o rótulo faz sentido: um item com nome genérico e documentos sobre assuntos diferentes pode ser ruído de vocabulário — veja [apelidos e exclusões](../ajustes/vocabulario).

## 6. Pergunte pela distribuição

O desenho diz onde cada item está, mas não diz se aquilo é estável. Duas perguntas ajudam:

- **É sensível aos parâmetros?** Volte à aba Análise, mude levemente o mínimo de ocorrências e veja se os grupos permanecem.
- **O tempo explica a estrutura?** Troque para a visão Sobreposição com ano médio de publicação. Clusters organizados por década indicam tradições distintas; clusters misturando anos indicam temas ativos.

## O que não concluir do mapa

- Distância não é causalidade nem hierarquia. Dois itens próximos coocorrem, não necessariamente um deriva do outro.
- Cluster não é tema oficial. É uma partição calculada sobre o recorte atual.
- Item ausente não é item inexistente: pode ter ficado abaixo do mínimo, fora do período ou excluído pelo vocabulário.
- Tamanho do círculo reflete frequência no **seu corpus**, não importância científica universal.

## O botão "Como ler"

No aplicativo, a tecla **?** abre uma explicação do mapa atual com a mesma lógica desta página e inclui a **receita do mapa**, um texto pronto para o método do artigo. Vale conferir antes de exportar uma figura: ele resume a análise, os filtros e a aparência que produziram o desenho.

Para aprender a ajustar nomes, mesclar itens parecidos e apagar ruído, siga para [Renomear, mesclar e excluir](./limpar).
