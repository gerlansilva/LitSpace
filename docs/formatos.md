# Formatos de arquivo

## Entrada

O assistente **Criar…** reconhece o formato pelo conteúdo do arquivo.

| Origem | Arquivo | Campos lidos |
|---|---|---|
| **Scopus** | CSV exportado da Scopus | Title, Abstract, Authors (ou Author full names), Author Keywords, Index Keywords, Source title, Year, Cited by, DOI, **References** |
| **Web of Science** | Tabulado (tab-delimited) ou texto simples | TI, AB, AU (ou AF), DE, ID, SO, PY, TC (ou Z9), DI, **CR** |
| **RIS** | Arquivo `.ris` | TI/T1, AB/N2, AU/A1, KW, JO/T2/JF, PY/Y1 (sem DOI, citações e referências) |
| **OpenAlex** | JSON da API (`results`) ou busca online | título, resumo (reconstruído do índice invertido), autores, palavras-chave, tópicos, fonte, ano, citações, DOI, identificador, **referenced_works** |
| **Crossref** | JSON da API (`message.items`) ou busca online | título, resumo, autores, assuntos, periódico, ano, citações, DOI, **reference** |
| **Texto** | Um documento por linha | só o texto, para extração de termos |
| **Mapa e rede** | Arquivos de texto do VOSviewer | itens, posições, clusters, pesos, pontuações e ligações |

Notas:

- Em arquivos RIS e de texto não há referências nem citações; por isso não servem para acoplamento e cocitação.
- **Referências no OpenAlex** chegam como identificadores (por exemplo, `W2741809807`). Na cocitação, o programa consulta o OpenAlex em lotes de 50 para obter autor e ano das referências mais citadas e usar como rótulo. Sem acesso à rede, os rótulos ficam como identificadores.
- **Referências no Crossref** vêm como DOI ou texto livre; referências só com DOI aparecem com o DOI no rótulo.
- As **referências em texto** (Scopus e Web of Science) são comparadas pelo DOI, quando presente, ou pelo texto normalizado (minúsculas, sem pontuação, primeiros 160 caracteres).
- Os arquivos de **exemplo** ficam em `public/exemplos/`. O arquivo `openalex-teste-refs.json` é **sintético**: as referências foram sorteadas só para testar a interface.

## Saída

| Comando | Arquivos |
|---|---|
| **Salvar mapa e rede…** | Um arquivo de **mapa** (texto delimitado por tabulação: id, rótulo, x, y, cluster, pesos e pontuações) e um de **rede** (id do item A, id do item B, força), no formato que o VOSviewer lê |
| **Exportar imagem (PNG)** | Imagem da aba atual em resolução dobrada, com a legenda de clusters |
| **Exportar imagem (SVG)** | Imagem vetorial da rede, com os nomes atuais dos clusters |
| **Tabela > Exportar CSV** | Itens ou documentos, com as colunas visíveis |

Os nomes de clusters renomeados e as mesclagens de itens **não** são gravados nos arquivos de mapa e rede, pois o formato não tem lugar para eles; ficam na sessão.
