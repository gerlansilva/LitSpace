# Changelog

- **Manual, README e guia de uso atualizados** à interface atual: todas as capturas de tela (docs/img, miniaturas dos exemplos e a imagem do manual) foram refeitas com exemplos públicos; novas capturas de painel, timeline por cluster, zonas de tempo, pontes e estatísticas; manual com a barra acima do mapa, as três visões do Tempo, autovetor, PageRank e estatísticas, e glossário com 52 termos.
- Corrigido: autovetor e PageRank apareciam duas vezes no painel de detalhes e na dica ao passar o mouse.
- **Centralidades de autovetor e PageRank**: calculadas na rede ponderada (autovetor por componente, PageRank com amortecimento 0,85) e disponíveis como colunas da Tabela e do CSV dos itens, na lista de Pontes, no tamanho dos itens (Peso) e na cor por valor da Sobreposição; recalculadas ao mesclar, excluir ou refazer o mapa.
- **Estatísticas descritivas completas**: nova aba **Tipos** (tipo de documento, lido de Scopus, WoS, RIS, OpenAlex e Crossref), coluna de percentual em todos os rankings, ordenação clicando no título das colunas e percentual das citações nos mais citados. O seletor "Ordem" foi removido.
- **Timeline por cluster** na janela Tempo (estilo CiteSpace): uma faixa por cluster com o rótulo "#N nome" à direita, anos no topo, itens empilhados no ano de origem, arcos curvos entre itens ligados (até 600, na cor do item mais antigo), anéis vermelhos nos itens com pico e rótulos dos principais. Dois ícones alternam com a visão por item; exporta PNG 17 cm/300 dpi e SVG.
- **Zonas de tempo** (estilo CiteSpace Timezone) como terceira visão da janela Tempo: uma coluna por ano, itens na zona do ano de origem (posição vertical por relaxamento determinístico, sem sobreposição), até 800 ligações entre colunas, anéis de pico e rótulos dos principais; exporta PNG/SVG.
- **Criar mapa mais limpo**: o assistente deixa de repetir os filtros de construção (mínimo de ocorrências, máximo de itens, topo por ano, poda, medida, contagem fracionada e só o maior conjunto); eles continuam na aba **Análise**, onde podem ser ajustados a qualquer momento sem reimportar. O valor padrão (mínimo 2, máximo 200, sem poda, contagem) é aplicado ao criar.
- **Ocultar os rótulos dos itens**: a caixa **Rótulos** na aba Aparência liga ou desliga os nomes dos itens no mapa (rede, sobreposição e densidade) e nas exportações em PNG e SVG; os nomes dos clusters continuam no controle próprio (Clusters > Nomes no mapa) e a dica ao passar o mouse segue mostrando o item.
- **Aviso ao renomear para nome igual ou parecido**: renomear um item (no painel de detalhes ou na Tabela) para um nome igual, no singular/plural, contido em outro ou com grafia muito próxima abre um aviso com os candidatos e a prévia dos números. Dá para **Mesclar e unir** (une documentos, recalcula links, pesos e análises, herda o cluster existente) ou **Só renomear** (nenhuma métrica muda; itens com o mesmo nome ganham o selo "repetido"). Esc cancela e Ctrl+Z desfaz.
- **Receita do mapa copiável**: "Como ler este mapa" (?) passa a mostrar a receita da rede (análise, documentos, critérios de seleção, similaridade, poda, contagem e o que ficou de fora) com o botão **Copiar receita** em texto corrido para o método.
- **Recorte por período** na aba Análise: ano inicial e final (inclusive) reconstroem o mapa só com os documentos do intervalo, com prévia da contagem; o corpus completo é preservado e dá para ampliar ou limpar depois.
- Removidas exportações pouco usadas (GEXF, Pajek e PNG da tela), o seletor "Modo" do layout e o texto "Análise ativa" sobre o mapa.
- **Desenho do mapa no padrão do VOSviewer Online**: nós e rótulos proporcionais ao peso relativo à média (raio 2,5–8 px e fonte 9–16 px, em vez de 4–15 px e 11–18 px), rótulos em Inter 400 com preto a 80% e sem contorno por padrão, linhas com opacidade 0,4 e largura média 1,5 px, curvas por padrão, esmaecimento misturando com o fundo em vez de sumir, rótulos centralizados também na sobreposição, e menos peso visual na densidade. O layout padrão passa a usar repulsão 1 (como no VOSviewer) e une componentes desconectados por similaridade mínima em vez de encaixá-los em prateleira. Sessões salvas com as opções antigas são descartadas.
- **Exportar clusters**: nova saída **Clusters (CSV)** em Exportar → Dados (uma linha por cluster: id, nome, nº de itens, percentual do total e silhueta média). Em **Clusters separados**, cada quadro ganhou botões **PNG**, **SVG** e **CSV** para baixar a figura daquele cluster ou somente os seus itens, sem passar pelo menu do topo.
- As análises ficam num painel esquerdo fixo, com a miniatura no topo: grupos Coautoria, Coocorrência, Citação, Acoplamento bibliográfico e Cocitação com todas as unidades como chips (o **?** de cada grupo explica a análise) e, abaixo, "Análises do corpus" (Tempo, Picos, Qualidade, Pontes, Métricas). O painel direito abre na aba Análise, com o controle de contagem fracionada.

## Não lançado — análise trocável sobre a mesma base
- Aba **Análises**: ícones de família (coautoria, coocorrência, citação, acoplamento, cocitação) e, na linha de baixo, de unidade; o nome aparece ao passar o mouse. O "?" explica cada família em poucas palavras.
- Trocar de análise não reimporta o arquivo: cada análise já calculada fica na memória, com seus próprios parâmetros, e voltar a ela é instantâneo. Análises que os dados não sustentam (sem referências, países etc.) ficam desabilitadas, com o motivo no tooltip.
- Painel lateral único, à direita, fechado por padrão: aba **Análise** (parâmetros da análise ativa) e as seções de visualização. A legenda de clusters começa recolhida.

## Não lançado — análises por relação e unidade
- Criar mapa agora escolhe **Relação** (coautoria, coocorrência, citação, acoplamento, cocitação) e **Unidade** (autores, instituições, países, fontes, documentos, referências).
- Novas: citação direta (documentos, autores, países, fontes), acoplamento por fonte, autor e país, cocitação de fontes e de autores citados.
- Contagem fracionada em coautoria, países, instituições e palavras-chave.
- O painel lateral começa fechado; o ícone da barra superior (ou Ctrl+F para buscar itens) abre.
- Layout: itens sobrepostos são afastados após o cálculo.

## Não lançado

- **Painel lateral por abas**: uma aba para cada coisa, só com ícones (nome na dica e no título da seção): **Aparência, Linhas, Clusters, Cores, Itens, Layout e Dados**. Acabaram os grupos recolhíveis e as três abas longas; cada aba mostra uma seção curta, sem rolagem. A miniatura fica fixa no alto, as setas do teclado trocam de aba, e Linhas só aparece onde faz sentido (Rede e Sobreposição).
- **Aba Dados** (mapas criados de documentos): muda **ocorrências mínimas** (ou citações mínimas), **máx. de itens**, top por ano, medida de ligação, poda, só o maior conjunto e, nos termos, a fração mantida, **depois** de importar. Mostra ao vivo quantos itens passam e **Aplicar** recria mapa, agrupamento e layout a partir dos mesmos documentos, mantendo as opções visuais e os nomes e cores dos clusters que continuam parecidos. Entra no histórico (Ctrl+Z) e atualiza a configuração do mapa para exportar, salvar projeto e Comparar. Novo `src/core/refiltrar.ts` com testes.

- **Layout**: em mapas pequenos (até 120 itens) o cálculo agora faz 5 partidas aleatórias e fica com a de menor energia. Comparei o layout com a biblioteca `networkanalysis` usada pelo VOSviewer Online (mesmo algoritmo VOS): as topologias coincidem.

- **Métricas**: nova aba **Painel** com cartões de ranking (autores, instituições, países, periódicos, palavras-chave; barras de documentos) e tabela **Palavras-chave por ano** na aba Palavras. Cartões com um só item não aparecem.

- **Interface compacta**: sistema visual com botões de ícone de 28 px (ícone de 16 px, traço de 1,6) e dica em todos. A fita passou de duas linhas (109 px) para uma só (40 px), com as abas e os ícones lado a lado e rótulo só onde o ícone é ambíguo. Painel lateral mais estreito (256 px) com abas em ícones, miniatura menor, rótulos de uma ou duas palavras (a descrição completa fica na dica), e botões largos substituídos por ícones: restaurar, aplicar, girar, espelhar na horizontal e na vertical, nomear clusters, agrupar a lista de itens. Legenda de clusters recolhível, zoom em grupo vertical e rodapé de 26 px.
- Janelas mais enxutas: o ícone "i" mostra ou esconde as explicações longas, o "×" fecha (e o botão "Fechar" repetido saiu), as saídas de figura e tabela são grupos de ícones (PNG, SVG, CSV, copiar) na linha das abas, a janela Exportar virou uma grade de ladrilhos sem texto de apoio, e o assistente Criar traz os campos de vocabulário recolhidos e rótulos curtos. A tela inicial ganhou textos menores.

- **Picos de atividade** agora geram uma figura no estilo "Top 25 com os maiores picos de citação" (referência, ano, força, início, fim e linha do tempo com o pico em vermelho), exportável em PNG 17 cm/300 dpi, SVG e CSV. Em redes de cocitação, mostra as referências mais citadas em surtos.

- **Interface enxuta**: removidas a aba Ajuda (o "?" fica ao lado de desfazer), o botão Painel repetido, a caixa de busca flutuante (a busca é a da aba Itens; Ctrl+F abre), as dicas do estado vazio e dois contadores do rodapé. A fita de Exportar mostra só os formatos principais (o resto fica em Opções).

- Redes de coautoria de **países** e de **instituições** (lidas do campo de afiliações do Scopus).
- Janela **Métricas do corpus** (ícone de gráfico na barra do mapa): produção anual com crescimento, tabelas por país, instituição, autor, periódico e palavra-chave (10, 20, 50 ou 100; ordenadas por documentos, citações, média ou índice h; com h e g), documentos mais citados e **diagrama de cordas** da colaboração entre países ou instituições. Tudo sai em CSV; as figuras, em PNG de 300 dpi e SVG.
- **Mapa-múndi da colaboração** entre países (aba Colaboração das Métricas): países pintados pela produção (escala azul), arcos cinza por coautorias e nomes em português; paleta na família do programa Redes. Mapa-base Natural Earth (domínio público).
- **Tela inicial** no formato do VOSviewer Online: janela sobre o fundo esmaecido, descrição, miniaturas de exemplos (Periódicos e Termos) e botão Fechar.
- **Interface reorganizada**: fita de opções (abas Arquivo, Visualização, Análises, Exportar e Ajuda, cada uma com uma linha de botões de ícone e rótulo curto), painel único recolhível à esquerda (Ver, Itens, Atualizar) e fim do painel da direita.
- **Linha do tempo** refeita: uma linha por item, com bolhas nos anos em que aparece, sem curvas cruzadas.
- Gráfico de produção anual refeito no mesmo estilo das demais figuras (dois painéis, mesma paleta e tipografia).

- Seleção por ano no assistente Criar (palavras-chave e coautoria): os N itens mais frequentes de cada ano, em vez dos mais frequentes no total.
- Exportar: título opcional na figura e fundo transparente (PNG e SVG).
- Abas Rede, Sobreposição e Densidade com ícones.

- Ver uma comunidade de cada vez: clique na legenda ou use as teclas 1–9; `[` e `]` passam de um cluster ao outro e Esc volta a mostrar todos. Os outros clusters e as ligações que saem do grupo ficam ocultos e o zoom se ajusta ao grupo.

- Janela **Exportar** (botão com ícone na barra do mapa): figura para o artigo (PNG de 1 ou 2 colunas em 300 dpi, PNG de 600 dpi com a densidade gravada no arquivo, SVG), tabela de itens em CSV (abre no Excel), Gephi, GraphML, Pajek, formato VOSviewer e projeto.
- Botões da barra do mapa agora usam ícones com dica ao passar o mouse.
- Medida de ligação no assistente Criar: contagem, cosseno, Jaccard ou Dice (mapas de coocorrência).

- Análises avançadas (botão "Análises" na barra do mapa e grupo "Análises" no painel Arquivo): linha do tempo por cluster (ano médio dos documentos de cada item), picos de atividade pelo método de Kleinberg (2002), qualidade dos clusters (silhueta e modularidade) e itens-ponte (intermediação).
- Exportação para Gephi (GraphML e GEXF) e Pajek (.net e .clu).
- Poda de ligações no assistente Criar: Pathfinder (r = ∞, q = n − 1) ou árvore geradora de maior força. Em mapas de termos o Pathfinder já vem marcado.
- Termos: escolha por frequência (padrão), por relevância (como o VOSviewer) ou combinada; filtro de palavras genéricas e de verbos no particípio.
- Redes densas mostram só as ligações mais fortes (cerca de 4 por item) quando o limite de linhas está no padrão.

- Redes mais legíveis: grupos desconectados são posicionados à parte e encaixados lado a lado; grupos ligados por links fracos são trazidos para perto (opção "Compactar grupos distantes"); repulsão padrão 0, como no VOSviewer; área única e suave por cluster no lugar de um disco por item; linhas retas, mais grossas e mais visíveis; itens maiores.
- Mapas mantêm todos os conjuntos conectados (itens sem nenhuma ligação saem); a opção "Manter só o maior conjunto conectado" volta ao comportamento anterior.
- Scopus CSV: autores lidos pela coluna "Author full names" (ou separados por vírgula depois da inicial), o que corrige a coautoria.
- Nomes e cores de cluster só são restaurados da sessão se o mapa for o mesmo (e não só o nome do arquivo).
- Termos: palavras vazias em espanhol e ruídos comuns de resumos.

- Nomes automáticos de cluster: palavra mais distintiva do cluster por razão de verossimilhança (LLR), nomeando pelo item mais forte que a contém; em mapas de autores ou periódicos, pelos itens mais fortes. Quando o mapa vem de documentos (CSV, RIS, OpenAlex), o LLR usa títulos, palavras-chave e resumos dos documentos por trás de cada cluster. Aplicados ao abrir um mapa sem nomes e pelo botão "Nomear clusters automaticamente".
- Tela inicial com logo, atalhos (criar, abrir, exemplo) e créditos; reaberta em Arquivo > "Tela inicial e créditos".
- Arquivo de projeto `.litspace`: salva e reabre mapa, renomeações, mesclagens, nomes e cores de cluster e opções.
- Abrir mapa por link: `?mapa=URL&rede=URL` na versão web.
- Publicação na web pelo GitHub Pages.
- Vocabulário no assistente Criar: lista de apelidos (`principal#variante`) para juntar variantes de palavras-chave, autores e termos, e lista de exclusão (com `*` como curinga). Fica salvo no navegador ou no aplicativo e vale para novos mapas.

## 0.1.0 (primeira publicação)
- Programa em pt-BR inspirado no VOSviewer: posicionamento VOS (exato até 400 itens, aproximado acima), agrupamento por modularidade, rede, sobreposição e densidade.
- Criação de mapas a partir de Scopus, Web of Science, RIS, OpenAlex e Crossref; co-ocorrência de termos, coautoria, palavras-chave, acoplamento bibliográfico e cocitação.
- Clusters separados, comparação de períodos, mesclagem de itens, tabela de documentos, exportação PNG e SVG, desfazer e refazer.
- Paletas e escalas próprias (Tinta e Maré como padrão).
- Identidade visual LitSpace, aplicativo Tauri 2 e fluxo de empacotamento.
