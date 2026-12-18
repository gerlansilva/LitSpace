---
title: Formatos de arquivo
---

# Formatos de arquivo

O LitSpace reconhece o formato pelo **conteúdo** do arquivo, não pela extensão. Cole um trecho de qualquer formato no laboratório abaixo — ou clique em um exemplo — para ver qual formato é detectado e como os campos são lidos.

<div class="lab">
  <p class="lab-intro">Laboratório ao vivo · detector e leitor de formatos do LitSpace</p>
</div>

<LabFormato />

## Formatos de entrada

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

- Arquivos RIS e de texto não trazem referências nem citações; por isso não servem para acoplamento e cocitação.
- **Referências no OpenAlex** chegam como identificadores (por exemplo, `W2741809807`). Na cocitação, o programa consulta o OpenAlex em lotes de 50 para obter autor e ano das referências mais citadas e usá-los como rótulo. Sem acesso à rede, os rótulos ficam como identificadores.
- **Referências no Crossref** vêm como DOI ou texto livre; referências só com DOI aparecem com o DOI no rótulo.
- As **referências em texto** (Scopus e Web of Science) são comparadas pelo DOI, quando presente, ou pelo texto normalizado (minúsculas, sem pontuação, primeiros 160 caracteres).
- Para acoplamento e cocitação, inclua a coluna de referências na exportação da base: *References* no Scopus, *Cited References* na Web of Science.
- Se o formato for reconhecido mas nenhum registro for lido, confira o cabeçalho e as colunas — o laboratório acima mostra a mensagem de erro correspondente.

## Formatos de saída

| Comando | Arquivos |
|---|---|
| **Salvar mapa e rede…** | Um arquivo de **mapa** (texto delimitado por tabulação: id, rótulo, x, y, cluster, pesos e pontuações) e um de **rede** (id do item A, id do item B, força), no formato que o VOSviewer lê |
| **Exportar imagem (PNG)** | Imagem da aba atual em resolução dobrada, com a legenda de clusters; na janela Exportar, 8,5 cm ou 17 cm a 300 dpi, com dpi gravado |
| **Exportar imagem (SVG)** | Imagem vetorial da rede, com os nomes atuais dos clusters |
| **Itens (CSV)** | Uma linha por item: `item`, `cluster`, pesos, pontuações, `ligações` (grau), `força total das ligações`, `x`, `y` |
| **Clusters (CSV)** | Uma linha por cluster: `cluster`, `nome`, `itens`, `percentual (%)`, `silhueta` |
| **GraphML** | Nós com rótulo, cluster, posição e pesos; arestas com força (`weight`) |
| **Tabela > Exportar CSV** | Itens ou documentos, com as colunas visíveis |
| **Projeto (.litspace)** | Projeto completo: mapa, corpus e estado da sessão |

Os CSVs saem em UTF-8 com BOM e separador ponto e vírgula, para abrir direto no Excel em português; números usam vírgula decimal.

Os nomes de clusters renomeados e as mesclagens de itens **não** são gravados nos arquivos de mapa e rede no formato VOSviewer, pois o formato não tem lugar para eles; eles ficam na sessão e no projeto. O CSV de itens e o GraphML usam os nomes atuais do mapa.

## Estrutura do formato VOSviewer

O arquivo de mapa tem uma linha de cabeçalho e uma linha por item. As colunas obrigatórias são `id` e `label`; as demais são `x`, `y`, `cluster` e pares `nome do peso` / `valor` ou pontuações. O arquivo de rede tem `id1`, `id2` e `weight`. O LitSpace lê e grava esse formato, então dá para levar um mapa feito no VOSviewer para o LitSpace e vice-versa.

Para ver os formatos de saída em ação, abra o laboratório de [Exportar mapas, dados e receita](../exportar/exportar).
