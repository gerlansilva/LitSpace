---
title: Tabela de itens e documentos
---

# Tabela de itens e documentos

O mapa mostra a estrutura; a **Tabela** mostra os números. A tela abre pela tecla **T** ou pelo botão **Tabela** em "Análises do corpus", no painel esquerdo, e tem duas abas: **Itens** e **Documentos**. Tudo o que ela lista vem do mesmo corpus e do mesmo recorte que gerou o mapa.

## Aba Itens

Cada linha é um item do mapa atual. No aplicativo, as colunas são **Item**, **Cluster**, os **pesos** e as **pontuações** da análise (por exemplo, *Documentos*, *Citações*, *Ano médio de publicação* e *Citações médias* em palavras-chave) e a coluna **Força total dos links**, que é a soma das forças das ligações do item — o grau ponderado de [Elementos de uma rede](../conceitos/elementos-rede).

- Clique no título de uma coluna para ordenar; clique de novo para inverter.
- Use **Filtrar** para procurar pelo nome do item.
- Clique em uma linha para selecionar o item; no mapa e no painel de detalhes ele fica destacado.
- Com a edição ativa, dá para renomear, trocar o cluster, mesclar sinônimos ou excluir um item direto na linha. O mapa, os detalhes e as métricas se atualizam na hora, e **Ctrl+Z** desfaz. As regras estão em [Renomear, mesclar e excluir](../mapa/limpar).
- O botão de CSV exporta a tabela exibida, com a ordenação e o filtro atuais.

No laboratório abaixo, a tabela usa as palavras-chave da amostra (mínimo 3). Além das colunas do aplicativo, mostramos **Ligações** (o grau: quantas arestas o item tem) e **Força total** lado a lado, para comparar quantidade de ligações com soma das forças.

<div class="lab">
  <p class="lab-intro">Laboratório ao vivo · tabela de itens e documentos · palavras-chave, mínimo 3</p>
</div>

<LabTabela />

## Aba Documentos

A aba **Documentos** lista os documentos do corpus com **Título**, **Autores**, **Ano**, **Fonte**, **Citações** e **DOI** (com link para `doi.org`). O filtro procura no título e nos autores; as colunas também ordenam por clique.

Se houver um item selecionado no mapa, aparece a caixa **Só documentos de "…"**. Marque para ver apenas os documentos em que aquele item aparece — é o caminho mais rápido para conferir por que uma palavra-chave, um autor ou um país tem determinado peso. Sem a marcação, a tabela mostra todos os documentos do corpus.

No laboratório, selecione uma linha na aba **Itens** e clique em **Ver documentos** para fazer o mesmo filtro; use a caixa para voltar a todos os documentos.

## Exportar e editar

- **CSV:** cada aba tem o seu arquivo; a de itens exporta as linhas visíveis na ordenação atual, e a de documentos exporta os documentos filtrados.
- **Edição inline:** na aba Itens do aplicativo, as ações de cada linha permitem renomear, mover para outro cluster, mesclar com um sinônimo ou excluir. As edições entram no histórico e são desfeitas com **Ctrl+Z**.
- **Sincronia:** excluir ou mesclar um item na tabela muda os pesos dos vizinhos, a força total, os clusters quando recalculados e a receita do mapa. Se você exportar depois, a figura sai com o estado editado.

Para uma tabela pronta para o artigo, prefira o **CSV** e trate os números numa planilha; para conferir rapidamente os itens mais fortes ou os documentos mais citados, a tabela do LitSpace já basta. Veja também [Métricas do corpus](./corpus), que traz rankings e os documentos mais citados com os mesmos documentos.
