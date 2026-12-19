---
title: Métricas do corpus
---

# Métricas do corpus

Antes de qualquer mapa, o corpus tem números próprios: quantos documentos, de que anos, em quais periódicos, com quantos autores e citações. A tela **Métricas do corpus** — no painel esquerdo ou pelo ícone de gráfico na barra do mapa — reúne esses números para você citar no texto junto com as figuras.

O laboratório abaixo calcula as mesmas métricas sobre a amostra de 242 documentos. Troque entre documentos e citações na produção anual, passe o mouse sobre os anos, percorra os rankings e mude a ordem, o mínimo de documentos e o topo. O mapa-múndi e o diagrama de cordas da colaboração têm laboratório próprio em [Mapa-múndi e colaboração](./mapa-mundi).

<div class="lab">
  <p class="lab-intro">Laboratório ao vivo · 242 documentos da amostra Scopus</p>
</div>

<LabMetricas />

## Produção anual

As barras mostram documentos ou citações recebidas por ano. O crescimento anual é uma tendência ajustada à série; use-o com cautela em séries curtas. Em geral, o ano corrente aparece incompleto na base e deve ser lido com ressalva.

## Índices h e g do corpus

Os dois índices valem só para os **documentos do corpus carregado** — não são os índices dos autores nem da revista.

- **h-index:** o maior `h` tal que pelo menos `h` documentos do corpus têm `h` ou mais citações. Um corpus com h = 12 tem 12 documentos com pelo menos 12 citações.
- **g-index:** o maior `g` tal que os `g` documentos mais citados somam pelo menos `g²` citações. Dá mais peso a trabalhos muito citados do que o h.

Como as citações são as registradas na base no momento da exportação, os índices são uma fotografia: crescem com o tempo e dependem da data de coleta.

## Rankings

A tela **Métricas** traz tabelas dos 10, 20, 50 ou 100 primeiros em seis dimensões: **instituições**, **países**, **autores**, **periódicos**, **palavras-chave** e **tipos de documento** (artigo, revisão, trabalho em evento…, lido de Scopus, Web of Science, RIS, OpenAlex e Crossref). Cada linha mostra documentos, o **percentual** do total, citações, citações por documento, índices h e g e o período de publicação; para reordenar, clique no título da coluna. As abas aparecem conforme o que a base traz. O filtro **Mín. docs** descarta unidades com menos de 1, 2, 3 ou 5 documentos. Todas as tabelas podem ser exportadas em CSV.

- **Países e instituições** vêm das afiliações. Hoje só o Scopus traz esse campo; a instituição é reconhecida pelo nome (universidade, instituto etc.), então vale conferir variações do mesmo nome.
- **Autores** dependem de como a base normaliza os nomes; homônimos e variantes de grafia podem inflar ou dividir contagens.
- **Periódicos** vêm do campo de fonte (título do periódico ou evento).
- **Palavras-chave** somam autor e índice, sem vocabulário, a menos que você aplique um.

No laboratório, os rankings usam os documentos da amostra: instituições, países, autores, periódicos, palavras-chave (com a lista de palavras-chave por ano, quando a aba está aberta) e os documentos mais citados do recorte, com link para o DOI. As abas do laboratório correspondem às do aplicativo.

## Colaboração

A tela **Colaboração** desenha o **mapa-múndi** dos países (produção por país e arcos de coautoria) ou um **diagrama de cordas** entre países ou instituições: cada arco externo é uma unidade, e as fitas entre arcos são documentos em coautoria. A largura das fitas é o número de documentos em comum. As figuras saem em PNG (17 cm ou 8,5 cm, 300 dpi) ou SVG, e os pares de coautoria em CSV. Tudo isso tem laboratório ao vivo em [Mapa-múndi e colaboração](./mapa-mundi).

O indicador de **colaboração internacional** no topo conta os documentos com autores de mais de um país e divide pelo total de documentos do corpus carregado (não só pelos que têm país preenchido). Ele não corrige por documentos sem afiliação: se muitos registros não trazem países, leia o percentual como um piso.

## Mais citados

A lista dos documentos mais citados do corpus mostra título, autores, fonte, ano e DOI com link. É útil para escolher exemplos de leitura e para conferir se um item do mapa é puxado por um único artigo muito citado.

## Cuidados

- Os índices h e g são do **corpus**, não da carreira dos autores.
- O ranking é descritivo: não corrige por área, idioma ou idade dos documentos.
- Citações e *ano* refletem a data de exportação da base.
- Em amostras pequenas, um único artigo influencia muito os índices.

Para ver o corpus ao longo do tempo em picos por item, veja [Tempo e picos](./tempo-picos). Para explorar os itens e documentos linha a linha, veja [Tabela de itens e documentos](./tabela). Para documentar o recorte e os números do mapa, veja [Exportar mapas, dados e receita](../exportar/exportar).
