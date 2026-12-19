# Roadmap

## Já funciona
Veja o [guia de uso](guia-de-uso.md): leitura de mapas e redes do VOSviewer, criação a partir de Scopus, Web of Science, RIS, OpenAlex e Crossref, rede, sobreposição, densidade, clusters separados, comparação de períodos, mesclagem, tabela de documentos, exportação PNG e SVG, acoplamento bibliográfico e cocitação, coautoria por autores, instituições e países, citação direta, timeline por cluster e zonas de tempo, picos, qualidade dos clusters, itens-ponte com autovetor e PageRank e estatísticas descritivas do corpus.

## Limitações conhecidas
- Rótulos ainda não comparados lado a lado com o VOSviewer real.
- Acoplamento e cocitação testados só com dados sintéticos; Scopus e Web of Science, só com amostras pequenas feitas à mão.
- Resíduos de ruído em termos em português ("fora", "tela", "finalidade").
- Renomeações e mesclagens não são gravadas nos arquivos de mapa do VOSviewer (use o arquivo de projeto `.litspace`).
- Desenho de rótulos e linhas lento com milhares de itens.
- `tauri build`, assinatura ad hoc e o fluxo de empacotamento não foram testados em Mac, Windows e Linux reais.
- Política de segurança de conteúdo (`csp`) do Tauri ainda desligada.
- Licença não definida.

## Próximos passos
1. Validar com dados reais (busca online no OpenAlex, rodando no Mac).
2. ~~Lista de exclusão de termos editável~~ e lista de apelidos: feitas (assistente Criar, grupo "Vocabulário").
   Ideias vindas do estudo de outros programas do gênero (reimplementadas a partir de métodos publicados): rótulos de cluster por razão de verossimilhança com silhueta, detecção de rajadas de termos, centralidades, seleção por g-index, poda Pathfinder.
4. Percentis na sobreposição.
5. Leiden e estabilidade dos clusters.
6. Desempenho de desenho em mapas grandes.
7. Conferir a legibilidade do favicon de 32 px.

Ideias ainda não feitas: rota principal, incerteza dos clusters, rede híbrida termo-artigo, categorias de assunto, mapa duplo e zonas de tempo por fuso (UTC) dos países.
