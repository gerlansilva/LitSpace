# Changelog

## Não lançado

- Redes mais legíveis: grupos desconectados são posicionados à parte e encaixados lado a lado; grupos ligados por links fracos são trazidos para perto (opção "Compactar grupos distantes"); repulsão padrão 0, como no VOSviewer; área única e suave por cluster no lugar de um disco por item; linhas retas, mais grossas e mais visíveis; itens maiores.
- Mapas mantêm todos os conjuntos conectados (itens sem nenhuma ligação saem); a opção "Manter só o maior conjunto conectado" volta ao comportamento anterior.
- Scopus CSV: autores lidos pela coluna "Author full names" (ou separados por vírgula depois da inicial), o que corrige a coautoria.
- Nomes e cores de cluster só são restaurados da sessão se o mapa for o mesmo (e não só o nome do arquivo).
- Termos: palavras vazias em espanhol e ruídos comuns de resumos.

- Nomes automáticos de cluster: palavra mais distintiva do cluster por razão de verossimilhança (LLR), nomeando pelo item mais forte que a contém; em mapas de autores ou periódicos, pelos itens mais fortes. Quando o mapa vem de documentos (CSV, RIS, OpenAlex), o LLR usa títulos, palavras-chave e resumos dos documentos por trás de cada cluster. Aplicados ao abrir um mapa sem nomes e pelo botão "Nomear clusters automaticamente".
- Tela inicial com logo, atalhos (criar, abrir, exemplo) e créditos; reaberta em Arquivo > "Tela inicial e créditos".
- Arquivo de projeto `.litscape`: salva e reabre mapa, renomeações, mesclagens, nomes e cores de cluster e opções.
- Abrir mapa por link: `?mapa=URL&rede=URL` na versão web.
- Publicação na web pelo GitHub Pages.
- Vocabulário no assistente Criar: lista de apelidos (`principal#variante`) para juntar variantes de palavras-chave, autores e termos, e lista de exclusão (com `*` como curinga). Fica salvo no navegador ou no aplicativo e vale para novos mapas.

## 0.1.0 (primeira publicação)
- Programa em pt-BR inspirado no VOSviewer: posicionamento VOS (exato até 400 itens, aproximado acima), agrupamento por modularidade, rede, sobreposição e densidade.
- Criação de mapas a partir de Scopus, Web of Science, RIS, OpenAlex e Crossref; co-ocorrência de termos, coautoria, palavras-chave, acoplamento bibliográfico e cocitação.
- Clusters separados, comparação de períodos, mesclagem de itens, tabela de documentos, exportação PNG e SVG, desfazer e refazer.
- Paletas e escalas próprias (Tinta e Maré como padrão).
- Identidade visual LitScape, aplicativo Tauri 2 e fluxo de empacotamento.
