---
title: Do arquivo ao mapa
---

# Do arquivo ao mapa

O LitSpace transforma uma lista de documentos em um mapa: cada autor, palavra-chave, país, documento ou referência vira um item; itens que aparecem juntos ficam ligados e, no desenho final, próximos. Você pode começar com um arquivo exportado do Scopus, Web of Science ou RIS, um JSON do OpenAlex ou do Crossref, ou até uma lista de títulos.

Esta página acompanha o caminho inteiro — do arquivo aberto ao primeiro mapa — usando uma amostra real de 242 documentos do Scopus que alimenta todos os laboratórios deste manual.

## O que é preciso ter em mãos

O mínimo é um arquivo com títulos. Quanto mais colunas, mais análises ficam disponíveis:

- **Autores e afiliações** habilitam coautoria, países e instituições.
- **Palavras-chave** (do autor e de índice) e **resumo** alimentam coocorrência e termos do texto.
- **Ano** permite recorte por período, sobreposição por ano médio, linha do tempo e picos.
- **Referências citadas** são obrigatórias para acoplamento bibliográfico e cocitação.
- **Citações recebidas** entram nas métricas do corpus, no topo por ano e na sobreposição.

## O assistente Criar mapa

No LitSpace, clique em **Criar…** na fita superior. O assistente tem três decisões:

1. **Origem dos dados.** Arquivo, busca no OpenAlex ou busca no Crossref. As buscas rodam direto do navegador, sem servidor intermediário.
2. **Tipo de análise.** É o que define o que cada item do mapa representa. Trocar de análise depois, no painel esquerdo, não reimporta nada.
3. **Vocabulário opcional.** Apelidos e termos a excluir, aplicados antes de contar.

Os filtros finos — mínimo de ocorrências, máximo de itens, poda, medida de ligação, contagem fracionada e recorte de período — ficam na aba **Análise**, à direita do mapa, e podem ser mudados a qualquer momento. A seguir, um mapa real da amostra: troque a análise e veja o que muda.

<div class="lab">
  <p class="lab-intro">Laboratório ao vivo · amostra Scopus · 242 documentos · motor real do LitSpace</p>
</div>

<LabMapa
  analise="palavras-chave"
  :analises="['palavras-chave', 'palavras-chave-autor', 'coautoria', 'paises', 'instituicoes', 'acoplamento', 'cocitacao', 'termos']"
  :min="3"
  :max-itens="60"
  :mostrar-max="true"
  :mostrar-analise="true"
  :mostrar-periodo="true"
  :mostrar-clusters="true"
  :mostrar-detalhe="true"
  :altura="520"
/>

## O que acontece quando você clica em Criar mapa

O cálculo tem quatro etapas, sempre nesta ordem:

1. **Leitura e contagem.** Cada documento é lido uma vez; os itens elegíveis (pelo mínimo de ocorrências) e as ligações entre eles são contados. Nesta etapa entram o recorte de período, o topo por ano, a contagem fracionada e o vocabulário.
2. **Medida e poda.** As forças podem ser recalculadas por cosseno, Jaccard ou Dice, e as ligações podem ser enxugadas por Pathfinder ou árvore geradora. A opção "Só o maior conjunto" descarta itens desconectados do grupo principal.
3. **Agrupamento.** O algoritmo de modularidade (estilo Louvain) distribui os itens em clusters, com resolução 1 por padrão.
4. **Layout.** O método VOS posiciona os itens por atração e repulsão. Roda em segundo plano, então a interface continua respondendo. O mesmo mapa sai igual a cada execução: a semente é fixa.

Ao final, o rodapé do mapa resume itens, clusters e ligações. A partir daí, tudo o que você mudar no mapa — aparência, clusters, layout ou os próprios filtros da aba Análise — atualiza o desenho sem tocar no corpus guardado.

## Depois do primeiro mapa

Com um mapa aberto, os próximos passos naturais são:

- Aprender a [ler o mapa](../mapa/como-ler) e a diferenciar as visões **Rede**, **Sobreposição** e **Densidade**.
- Ajustar a [aba Análise](../ajustes/analise) para ver o efeito de cada filtro — o cartão mostra quantos itens passam antes de você aplicar.
- Limpar o [vocabulário](../ajustes/vocabulario) para juntar variantes e remover ruído.
- Documentar o método com a [receita do mapa](../exportar/exportar), que acompanha cada configuração.

::: tip Dica
Comece com o mínimo de ocorrências um pouco mais alto do que o padrão e vá baixando. Redes pequenas são mais fáceis de ler e de explicar no artigo; os termos raros entram quando você já entendeu a estrutura.
:::
