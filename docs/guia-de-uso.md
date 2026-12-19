# Guia de uso

Este guia percorre o LitSpace do primeiro mapa à exportação. Os nomes entre aspas são os textos da interface. Para uma versão ilustrada e interativa, com mapas ao vivo para cada conceito, veja o [manual interativo](https://gerlansilva.github.io/LitSpace/manual/).

## Sumário

1. [Visão geral da janela](#1-visão-geral-da-janela)
2. [Criar um mapa](#2-criar-um-mapa)
3. [Abrir mapas existentes](#3-abrir-mapas-existentes)
4. [Visualização em rede](#4-visualização-em-rede)
5. [Visualização por sobreposição](#5-visualização-por-sobreposição)
6. [Visualização por densidade](#6-visualização-por-densidade)
7. [Explorar itens e clusters](#7-explorar-itens-e-clusters)
8. [Limpar o mapa: renomear e mesclar](#8-limpar-o-mapa-renomear-e-mesclar)
9. [Comparar dois períodos](#9-comparar-dois-períodos)
10. [Painéis de ajuste](#10-painéis-de-ajuste)
11. [Exportar](#11-exportar)
12. [Atalhos de teclado](#12-atalhos-de-teclado)

## 1. Visão geral da janela

![Tela inicial](img/inicio.png)

A janela tem quatro áreas:

- **Fita de opções**, uma única linha de 40 px acima do mapa: à esquerda o ícone do painel lateral e a marca (tela inicial e créditos), depois as abas **Arquivo** e **Exportar**; ao lado delas ficam os botões de ícone da aba ativa e, no canto direito, **?** (como ler o mapa), desfazer e refazer. Passe o mouse sobre um ícone para ver o nome e o atalho. O rótulo só aparece onde o ícone sozinho seria ambíguo (por exemplo, **Criar**, os formatos de exportação e a visualização ativa).
- **Painel esquerdo** (recolhível pelo primeiro ícone da fita), com três abas em ícones: **Estilo** (controles deslizantes, caixas e listas para escala, rótulos, linhas, clusters e cores; a miniatura no alto move a vista), **Itens** (busca e lista; o ícone de camadas liga ou desliga o agrupamento por cluster) e **Cálculo** (layout, agrupamento, girar e espelhar). A aba ativa mostra o nome. Nas linhas do painel, passe o mouse sobre o rótulo curto para ver a descrição completa.
- **Painel de análises** (à esquerda, fixo), com a miniatura do mapa, as análises por família (coautoria, coocorrência, citação, acoplamento, cocitação) e a lista **Análises do corpus** (Tempo, Picos, Qualidade, Pontes, Tabela, Clusters, Métricas do corpus).
- **Área central**, com o mapa e, acima dele, a barra **Rede / Sobreposição / Densidade**; a legenda de clusters (canto superior direito) pode ser recolhida pelo título, e os ícones **+**, **−** e de ajuste à janela ficam no canto inferior direito.

Ícones principais da fita:

| Aba | Ícones |
|---|---|
| Arquivo | Criar mapa (com rótulo), abrir arquivo, abrir exemplo, comparar períodos, salvar projeto |
| Exportar | PNG 8,5 cm e 17 cm, SVG, CSV, GraphML, formato VOSviewer; o último ícone abre a janela de opções |

Nas janelas, o ícone **i** mostra ou esconde a explicação da análise, o **×** fecha (ou use **Esc**) e as saídas de figura e tabela são grupos de ícones (PNG, SVG, CSV, copiar).

Você pode **arrastar arquivos** para a janela em vez de usar os botões.

## 2. Criar um mapa

Clique em **Criar…** para abrir o assistente.

![Assistente Criar mapa](img/criar.png)

1. **Origem dos dados.** Escolha entre arquivo (Scopus, Web of Science, RIS, JSON do OpenAlex ou do Crossref, ou texto com um documento por linha), busca no OpenAlex ou busca no Crossref.
2. **Busca online.** Digite os termos de busca e o número máximo de documentos. O e-mail é opcional e serve de cortesia às APIs; no OpenAlex também há um campo para chave de API. A busca é feita direto pelo programa, sem servidor intermediário.
3. **Tipo de análise:**

   | Análise | Itens do mapa | A força do link é... |
   |---|---|---|
   | Palavras-chave (autor + índice) | palavras-chave | o número de documentos em que aparecem juntas |
   | Palavras-chave do autor | palavras-chave dos autores | idem |
   | Coautoria | autores | o número de documentos escritos juntos |
   | Termos de título e resumo | termos extraídos do texto | o número de documentos em que aparecem juntos |
   | Acoplamento bibliográfico | documentos | o número de referências em comum |
   | Cocitação | referências citadas | o número de documentos que citam as duas |

4. **Ajustes depois.** O mínimo de ocorrências (ou de citações), o máximo de itens, o topo por ano, a poda, a medida de ligação e a contagem fracionada ficam na aba **Análise**, à direita, e podem ser mudados sem reimportar os dados (veja a seção 10). Em **Criar** ficam só a origem, o tipo de análise (e, para termos de texto, idioma, fração de termos mantidos, critério e contagem), além do vocabulário opcional de apelidos e exclusões.
5. Clique em **Criar mapa**. O posicionamento e o agrupamento rodam em segundo plano.

O acoplamento e a cocitação precisam das **referências citadas**. Se os dados não as trazem, o programa avisa e diz o que incluir na exportação (a coluna *References* no Scopus, *Cited References* na Web of Science).

## 3. Abrir mapas existentes

**Abrir…** lê um arquivo de mapa e, opcionalmente, o de rede (formato de texto do VOSviewer). **Abrir exemplo** carrega um mapa de periódicos de economia e pesquisa operacional para você experimentar. Esses mapas não têm os documentos de origem; por isso a lista de documentos, a mesclagem exata e a comparação de períodos só funcionam em mapas criados a partir de documentos.

## 4. Visualização em rede

![Visualização em rede](img/rede.png)

- **Círculo = item.** Quanto maior o círculo e o texto, maior o peso do item (por exemplo, o número de documentos).
- **Distância.** Itens próximos têm relação forte; os eixos não têm significado, e o mapa pode ser girado ou espelhado sem mudar a leitura.
- **Cor = cluster.** Grupos de itens muito conectados entre si. As áreas suaves atrás dos círculos delimitam cada cluster.
- **Linhas** ligam itens relacionados; as mais grossas indicam relação mais forte. **Mostrar linhas** permite ver todas, só as dentro dos clusters ou só as mais fortes.
- **Legenda de clusters.** Um clique isola um cluster; um duplo clique o renomeia. Os nomes ficam só na legenda, e é possível mostrá-los também no mapa.
- **Zoom e movimento.** Roda do mouse ou **+** e **−** dão zoom; arrastar move; **0** recentraliza.

## 5. Visualização por sobreposição

![Visualização por sobreposição](img/sobreposicao.png)

A posição continua a mesma da rede; só a cor muda. Em **Pontuações**, escolha o que colorir (por exemplo, *Ano médio de publicação* ou *Citações médias*) e o esquema de **Cores**. Os campos **Mínimo** e **Máximo** ajustam a faixa; o ícone de seta circular a restaura (faixa automática). A barra de cores aparece no canto do mapa.

## 6. Visualização por densidade

![Visualização por densidade](img/densidade.png)

A cor mostra onde há mais itens de peso alto: do tom mais escuro (poucos) ao mais claro (muitos). Regiões claras são os temas centrais; as escuras, os periféricos. É possível calcular a densidade por clusters, e a largura do kernel controla a suavização.

## 7. Explorar itens e clusters

**Detalhes do item.** Clique num item para abrir o cartão com cluster, pesos, pontuações, os itens mais ligados a ele e os documentos em que aparece, com link para o DOI.

![Painel de detalhes](img/detalhe.png)

**Clusters separados.** Em **Análises do corpus**, o item **Clusters** mostra cada grupo ampliado, só com seus itens e ligações internas. Clique num quadro para isolá-lo no mapa.

![Clusters separados](img/separados.png)

**Tabela.** A tecla **T** (ou o botão **Tabela**) abre a tabela de itens ou de documentos. Clique no cabeçalho para ordenar, use o filtro e exporte em CSV.

![Tabela](img/tabela.png)

**Como ler este mapa.** A tecla **?** abre uma explicação que muda conforme a aba, a análise e os dados.

![Como ler este mapa](img/como-ler.png)

A aba **Itens** do painel esquerdo lista todos os itens, com filtro e agrupamento por cluster. **Ctrl+F** (ou **Cmd+F**) abre essa aba e foca a busca.

## 8. Limpar o mapa: renomear e mesclar

- **Renomear** um item ou um cluster: no cartão de detalhes, ou por duplo clique na legenda.
- **Mesclar** itens sinônimos (por exemplo, singular e plural, ou siglas): no cartão de detalhes, **Mesclar com…**. Nos mapas criados a partir de documentos, a mesclagem é exata: une os documentos dos itens, recalcula pesos, pontuações e ligações.
- **Desfazer e refazer** (Ctrl+Z e Ctrl+Shift+Z) valem para renomear itens, mesclar, atualizar o layout, girar, espelhar e reagrupar.

As renomeações e mesclagens ficam na sessão, mas ainda **não são gravadas** nos arquivos de mapa e rede.

## 9. Comparar dois períodos

Em **Arquivo > Comparar** (disponível em mapas criados a partir de documentos), escolha o ano de corte.

![Comparação de períodos](img/comparar.png)

O programa divide os documentos em período A (até o ano de corte) e período B (depois), cria um mapa para cada um e colore os itens: **laranja** só no período A, **verde-água** só no B, **cinza-azulado** nos dois. Abaixo, a lista dos itens exclusivos de cada período. A posição em cada mapa é independente; compare as cores, não as coordenadas.

## 10. Painel lateral: uma aba para cada coisa

No alto do painel fica a miniatura do mapa (clique ou arraste para mover a vista). Logo abaixo, uma fileira de ícones; cada ícone abre **uma única seção curta**, sem menus recolhíveis, e o nome da seção aparece acima dos controles. Passe o mouse sobre o ícone para ver a descrição. As setas do teclado trocam de aba.

| Aba | O que tem |
|---|---|
| **Aparência** | Escala, tamanho dos itens, pesos, forma (círculos ou caixas), máximo de caracteres, variação do tamanho do texto, contorno e **Rótulos** (liga ou desliga os nomes dos itens no mapa, também na densidade e nas exportações). Na densidade: escala, pesos, kernel, variação, máximo de caracteres e **Rótulos** |
| **Linhas** (só em Rede e Sobreposição) | Espessura, força mínima, máximo de linhas, coloridas, curvas e mostrar (todas, internas ou mais fortes) |
| **Clusters** | Áreas, nomes no mapa, ícone de etiqueta (nomeia os clusters automaticamente) e o agrupamento: resolução, tamanho mínimo, juntar pequenos e **Aplicar** |
| **Cores** | Fundo preto, paleta, daltonismo e cor de cada cluster; na Sobreposição, também pontuação, esquema, faixa de valores; na Densidade, esquema e "por cluster" |
| **Itens** | Busca e lista de itens; o ícone de camadas liga ou desliga o agrupamento por cluster |
| **Layout** | Normalização, atração, repulsão, compactar, restaurar padrões, **Aplicar**; abaixo, girar e espelhar |
| **Dados** (só em mapas criados a partir de documentos) | Frequência mínima e demais filtros; veja a seção seguinte |

Desfazer e refazer ficam na fita, no canto direito.

### Mudar a frequência mínima depois de importar

Na aba **Dados** (ícone de banco de dados) você refaz o mapa a partir dos mesmos documentos, sem importar de novo:

- **Ocorrências mínimas** (ou **Citações mínimas**, no acoplamento e na cocitação) e **Máx. de itens**.
- **Período (ano)**: o ano inicial e o final (inclusive). Em branco, entram todos os documentos; com o recorte, só os documentos publicados no intervalo constroem o mapa, e o restante continua guardado (dá para ampliar depois).
- **Top por ano**, **Medida** de ligação (contagem, cosseno, Jaccard, Dice), **Poda** (nenhuma, Pathfinder, árvore geradora) e **Só o maior conjunto**.
- Na análise de termos de título e resumo, também a fração de **Termos mantidos (%)**.

O cartão no alto mostra, enquanto você digita, quantos itens passam pelos filtros (por exemplo, "40 itens passam · 43 elegíveis · agora 78"). A conta é imediata e não refaz o layout; nos termos de título e resumo é uma estimativa (≈). **Aplicar** recria o mapa, refaz agrupamento e layout e mantém as opções visuais (escala, cores, fundo). Nomes e cores de cluster são mantidos nos grupos que continuam parecidos. O passo entra no histórico: **Ctrl+Z** volta ao mapa anterior e **Ctrl+Shift+Z** refaz. A configuração gravada no mapa é atualizada, então exportações, projeto e **Comparar** já usam os novos valores. Renomeações e mesclagens de itens feitas à mão não são refeitas (o desfazer as recupera). O vocabulário (apelidos e exclusões) continua no assistente **Criar**.

Mapas abertos de arquivos de mapa e rede (formato do VOSviewer) não têm documentos por trás, então não mostram a aba Dados.

## 11. Exportar

- **Salvar mapa e rede…** grava os dois arquivos de texto no formato do VOSviewer. Veja [Formatos](formatos.md).
- **Exportar imagem (PNG)** gera a imagem em resolução dobrada, com a legenda de clusters.
- **Exportar imagem (SVG)** gera a imagem vetorial na aba de rede, com os nomes atuais dos clusters.
- **Tabela > Exportar CSV** salva a tabela de itens ou de documentos.

A sessão (opções e cores) é guardada no navegador ou no aplicativo e restaurada na próxima abertura.

## 12. Atalhos de teclado

| Atalho | Ação |
|---|---|
| **T** | Abrir a tabela |
| **?** | Como ler este mapa (inclui a receita da rede e o botão **Copiar receita**) |
| **+** / **−** | Zoom |
| **0** | Centralizar o mapa |
| **1** a **9** | Ver só o cluster de número correspondente |
| **]** / **[** | Próximo / cluster anterior (só um cluster visível) |
| **Esc** | Voltar a mostrar todos os clusters |
| **Ctrl+Z** / **Ctrl+Shift+Z** | Desfazer / refazer (Cmd no Mac) |
| **Ctrl+O** | Abrir arquivos |
| **Ctrl+F** | Buscar item |


## Vocabulário: juntar variantes e excluir ruído

No assistente **Criar**, o grupo *Vocabulário (opcional)* tem duas caixas de texto:

- **Apelidos**, uma linha por item: `Educação Estatística#Statistics Education#educacao estatistica`. Tudo o que vier depois do primeiro `#` passa a aparecer com o nome principal. Vale para palavras-chave, autores e termos.
- **Termos a excluir**, um por linha: `fora`, `dados*` (começa com), `*mente` (termina com), `*meio*` (contém).

A comparação ignora maiúsculas, acentos e espaços repetidos. Linhas começando com `//` são comentários. As duas listas ficam salvas e valem para os próximos mapas.


## Abrir um mapa por endereço (link)

Na versão web, um mapa publicado na internet abre direto por link:

```
https://gerlansilva.github.io/LitSpace/?mapa=ENDEREÇO_DO_MAPA&rede=ENDEREÇO_DA_REDE
```

`rede` é opcional. Os arquivos estão no formato de mapa e rede do VOSviewer e o site que os hospeda precisa permitir o acesso de outros sites (CORS); arquivos no próprio GitHub (endereço `raw.githubusercontent.com`) funcionam. Também dá para somar `&aba=sobreposicao`, `&aba=densidade`, `&paleta=Aurora` e `&escuro=1`.


## Salvar e reabrir o projeto (.litspace)

Em **Exportar > Projeto** (ou em **Arquivo > Projeto**), o botão grava um único arquivo com o mapa como está agora: renomeações e mesclagens de itens, nomes e cores dos clusters, aba, paleta e opções de aparência. Para continuar depois, use *Abrir…* ou arraste o arquivo para a janela. Mapas criados a partir de documentos guardam também os documentos, então a tabela, a mesclagem e a comparação de períodos continuam disponíveis. O arquivo é um JSON comum, e cada projeto fica só no seu computador.


## Análises avançadas

Com um mapa criado a partir de documentos (Scopus, Web of Science, RIS ou OpenAlex), os itens Tempo, Picos, Qualidade e Pontes de "Análises do corpus" (painel à esquerda do mapa) abrem quatro telas:

- **Linha do tempo**: por padrão, uma faixa horizontal por cluster (como no CiteSpace); cada item fica no ano em que surge (em mapas de cocitação, o ano da referência), com tamanho pelo peso, arcos curvos entre itens ligados e anel vermelho nos picos de Kleinberg. Os ícones no topo alternam para as zonas de tempo (uma coluna por ano) ou a visão por item (uma linha por item) e exportam PNG (17 cm, 300 dpi) ou SVG.

![Timeline por cluster](img/tempo-cluster.png)

![Zonas de tempo](img/tempo-zonas.png)
- **Picos de atividade**: itens cuja frequência subiu de forma abrupta em relação ao total de documentos de cada ano (Kleinberg, 2002). As barras vermelhas marcam o período do pico.
- **Qualidade dos clusters**: silhueta de cada cluster e do mapa, e modularidade (Q). Valores perto de 1 indicam clusters coesos e bem separados.
- **Itens-ponte**: itens com maior intermediação, que ligam clusters diferentes, com centralidade de autovetor e PageRank ao lado. As duas medidas também aparecem como colunas da Tabela e do CSV dos itens, em Tamanho (peso) e em Cor por valor na Sobreposição.

![Itens-ponte](img/pontes.png)

## Poda de ligações

No assistente **Criar**, "Poda de ligações" reduz o emaranhado de linhas: **Pathfinder** mantém só as ligações que nenhum caminho alternativo mais forte supera; **Árvore geradora** mantém o mínimo para conectar tudo. Em mapas de termos o Pathfinder já vem marcado.

## Exportar para outros programas

Na aba Exportar da fita: **GraphML** (Gephi, Cytoscape, yEd, NetworkX) e o **formato VOSviewer** (arquivos de mapa e rede).

## Exportar figuras para o artigo

O botão de seta para baixo na barra do mapa abre a janela **Exportar**. Para figuras, use o PNG de 1 coluna (8,5 cm) ou de 2 colunas (17 cm), ambos em 300 dpi; o dpi fica gravado no arquivo, então Word e LaTeX mostram o tamanho real. O SVG é vetorial e pode ser retocado no Inkscape ou Illustrator. A tabela de itens (CSV) traz cluster, pesos, ligações e posição de cada item, para citar números no texto.

## Medida de ligação

Em mapas de coocorrência o assistente Criar permite trocar a contagem por cosseno, Jaccard ou Dice. Essas medidas corrigem o viés a favor de itens muito frequentes e variam de 0 a 1.

## Ver uma comunidade de cada vez

Clique num cluster da legenda (ou use as teclas **1** a **9**) para ver só ele: os outros clusters e as ligações que saem dele somem e o zoom se ajusta ao grupo. A barra no rodapé do mapa mostra o nome do cluster e tem botões para passar ao anterior ou ao próximo (teclas **[** e **]**) e para **Mostrar todos** (tecla **Esc**). O ícone de clusters na barra abre os grupos lado a lado.

## Seleção por ano

Em mapas de palavras-chave e de coautoria, "Mais frequentes por ano" escolhe os N itens mais frequentes de cada ano e reúne todos, em vez de pegar só os mais frequentes no total. Assim, temas que cresceram nos últimos anos aparecem ao lado dos clássicos. Se a união passar do máximo de itens, ficam os mais frequentes no total.

Na janela Exportar, "Aparência da figura" permite pôr um título e usar fundo transparente nos PNGs e SVGs.

## Métricas do corpus e colaboração

O ícone de gráfico na barra do mapa (ou "Métricas do corpus" no painel à esquerda) abre as métricas do conjunto de documentos, para citar no artigo junto com as figuras:

- **Produção anual:** documentos e citações por ano, crescimento anual (tendência), índices h e g do corpus, autores por documento e percentual de documentos com colaboração internacional.
- **Países, instituições, autores, periódicos, tipos de documento e palavras-chave:** os 10, 20, 50 ou 100 primeiros, com documentos, percentual do corpus, citações, citações por documento, h, g e período. Clique no título de uma coluna (documentos, citações, citações por documento, h) para ordenar. Cada tabela sai em CSV. Os tipos (artigo, revisão, trabalho em evento…) vêm de Scopus, Web of Science, RIS, OpenAlex e Crossref; palavras-chave por ano seguem o mesmo Top.
- **Mais citados:** os documentos mais citados do corpus, com percentual das citações e DOI.
- **Colaboração:** diagrama de cordas entre países ou instituições (cada arco é uma unidade; as fitas são os documentos em coautoria), em PNG (8,5 ou 17 cm, 300 dpi) ou SVG.

Os índices h e g valem só para os documentos do corpus carregado. Países e instituições vêm do campo de afiliações, hoje só do Scopus; a instituição é reconhecida pelo nome (universidade, instituto etc.), então vale conferir variações do mesmo nome. Em "Criar", as análises "Coautoria de países" e "Coautoria de instituições" geram as redes correspondentes.

![Métricas do corpus](img/estatisticas.png)


## Trocar de análise sem reimportar

Com um mapa criado de documentos (Scopus, Web of Science, RIS, OpenAlex, Crossref), use o painel à esquerda do mapa: cada grupo (coautoria, coocorrência, citação, acoplamento, cocitação) mostra suas unidades (autores, instituições, países, fontes, documentos, referências) como botões, e o **?** do grupo explica a análise. ![Painel de análises](img/painel.png)

Cada análise guarda os próprios parâmetros, no painel à direita, aba **Análise** (aberto por padrão; o ícone do canto superior direito o fecha). Ctrl+Z desfaz a troca.
