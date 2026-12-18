---
title: Métricas do corpus
---

# Métricas do corpus

Antes de qualquer mapa, o corpus tem números próprios: quantos documentos, de que anos, em quais periódicos, com quantos autores e citações. A tela **Métricas do corpus** — no painel esquerdo ou pelo ícone de gráfico na barra do mapa — reúne esses números para você citar no texto junto com as figuras.

O laboratório abaixo calcula as mesmas métricas sobre a amostra de 242 documentos. Troque entre documentos e citações na produção anual, passe o mouse sobre os anos e percorra os rankings.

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

A tela **Métricas** traz tabelas dos 10, 20, 50 ou 100 primeiros em cinco dimensões: **países**, **instituições**, **autores**, **periódicos** e **palavras-chave**. Cada linha pode ser ordenada por documentos, citações, citações por documento ou índice h, e mostra também o índice g e o período de publicação. Todas as tabelas podem ser exportadas em CSV.

- **Países e instituições** vêm das afiliações. Hoje só o Scopus traz esse campo; a instituição é reconhecida pelo nome (universidade, instituto etc.), então vale conferir variações do mesmo nome.
- **Autores** dependem de como a base normaliza os nomes; homônimos e variantes de grafia podem inflar ou dividir contagens.
- **Periódicos** vêm do campo de fonte (título do periódico ou evento).
- **Palavras-chave** somam autor e índice, sem vocabulário, a menos que você aplique um.

No laboratório, os rankings usam os documentos da amostra: a lista de periódicos, autores, palavras-chave, países e os documentos mais citados do recorte.

## Colaboração

A tela **Colaboração** desenha um diagrama de cordas entre países ou instituições: cada arco externo é uma unidade, e as fitas entre arcos são documentos em coautoria. A largura das fitas é o número de documentos em comum. O diagrama sai em PNG (1 ou 2 colunas, 300 dpi) ou SVG.

Para o percentual de documentos com colaboração internacional, compare os documentos com mais de um país nas afiliações com os que têm país preenchido. No laboratório, esse percentual aparece nos números do topo.

## Mais citados

A lista dos documentos mais citados do corpus mostra título, autores, fonte, ano e DOI com link. É útil para escolher exemplos de leitura e para conferir se um item do mapa é puxado por um único artigo muito citado.

## Cuidados

- Os índices h e g são do **corpus**, não da carreira dos autores.
- O ranking é descritivo: não corrige por área, idioma ou idade dos documentos.
- Citações e *ano* refletem a data de exportação da base.
- Em amostras pequenas, um único artigo influencia muito os índices.

Para ver o corpus ao longo do tempo em picos por item, veja [Tempo e picos](./tempo-picos). Para documentar o recorte e os números do mapa, veja [Exportar mapas, dados e receita](../exportar/exportar).
