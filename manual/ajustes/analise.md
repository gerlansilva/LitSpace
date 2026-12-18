---
title: Aba Análise
---

# Aba Análise: refazer o mapa sem reimportar

A aba **Análise**, no painel direito, só aparece em mapas criados a partir de documentos. Ela reúne os filtros que definem **o que entra na rede** e refaz todo o mapa — contagem, agrupamento e layout — sem pedir o arquivo de novo. O corpus continua guardado; você só muda o recorte.

À esquerda do laboratório abaixo está o mapa; acima dele, os mesmos controles da aba. O cartão de estatísticas no rodapé mostra, a cada mudança, quantos itens, clusters, ligações e documentos entraram no recorte.

<div class="lab">
  <p class="lab-intro">Laboratório ao vivo · palavras-chave, amostra Scopus · cada controle refaz o mapa com o motor real</p>
</div>

<LabMapa
  analise="palavras-chave"
  :analises="['palavras-chave', 'coautoria', 'paises', 'acoplamento', 'cocitacao']"
  :min="3"
  :max-itens="60"
  :mostrar-max="true"
  :mostrar-analise="true"
  :mostrar-periodo="true"
  :mostrar-clusters="true"
  :mostrar-detalhe="true"
  :altura="520"
/>

## Os controles, um por um

**Ocorrências mínimas.** Só entram itens presentes em pelo menos esse número de documentos. No acoplamento e na cocitação, o padrão pede citações mínimas. Subir o mínimo é a maneira mais eficaz de simplificar a rede: cada item a menos leva junto suas ligações. Baixar demais enche o mapa de itens de fronteira e ruído.

**Máx. de itens.** Mantém apenas os itens de maior peso até o limite. Serve para redes grandes e para manter o desenho legível. A ordem é pelo peso principal da análise (documentos, ou citações no acoplamento e na cocitação).

**Período (ano).** Ano inicial e final, inclusive. Só documentos publicados no intervalo constroem o mapa; o restante continua guardado e pode voltar se você ampliar o intervalo. O recorte por período tem página própria: [Recorte por período](./periodo).

**Top por ano.** Em palavras-chave e coautoria, escolhe os N itens mais frequentes de cada ano e reúne todos, em vez de pegar apenas os mais frequentes no total. Temas que cresceram nos últimos anos entram ao lado dos clássicos. Se a união passar do máximo de itens, ficam os mais frequentes no total.

**Medida.** Contagem, Cosseno, Jaccard ou Dice. Muda o número de cada ligação antes da poda, do layout e da densidade. Explicação e fórmulas em [Força e normalização](../conceitos/forca-normalizacao).

**Poda.** Nenhuma, Pathfinder ou Árvore geradora. Reduz as ligações sem apagar itens; veja o efeito prático no laboratório de [Força e normalização](../conceitos/forca-normalizacao).

**Contagem fracionada.** Divide o crédito de cada documento pelo número de autores/instituições/países participantes. Disponível em coautoria, países, instituições e palavras-chave.

**Só o maior conjunto.** Mantém apenas o maior grupo de itens conectados entre si, descartando ilhas isoladas. Útil em palavras-chave e cocitação; em coautoria, costuma fazer pouca diferença.

## O que muda e o que é preservado

Ao aplicar novos filtros, o LitSpace:

- Recalcula itens, ligações, clusters e posições.
- **Mantém** opções visuais (escala, cores, fundo, rótulos, linhas) e a paleta.
- **Mantém** nomes e cores de cluster para grupos parecidos com os anteriores.
- **Não reaplica** renomeações, mesclagens e exclusões manuais de itens — só o desfazer as recupera.
- **Atualiza** a configuração gravada no mapa, então exportações, projeto e [Comparar períodos](../analises/comparar) usam os novos valores.

Cada aplicação entra no histórico: **Ctrl+Z** volta ao mapa anterior e **Ctrl+Shift+Z** refaz.

## O cartão de prévia

Enquanto você mexe nos campos, o cartão no alto da aba mostra quantos itens passariam pelos filtros antes de aplicar, por exemplo:

> 40 itens passam · 43 elegíveis · agora 78

A conta usa atalhos de contagem e é imediata; não refaz o layout. Nos termos de título e resumo, o número vem com ≈ porque a extração é mais custosa. Use a prévia para calibrar o mínimo sem esperar o recálculo.

## Quando usar a aba Análise

- Para explorar o efeito de cada filtro com calma, sem reabrir o arquivo.
- Para preparar a figura final com o mínimo e o máximo adequados ao espaço da revista.
- Para mudar do mapa completo para o mapa enxuto entre duas figuras do mesmo artigo, mantendo o resto igual.
- Para trocar a medida de ligação e discutir a robustez dos clusters.

Os apelidos e exclusões de vocabulário não ficam aqui: eles continuam no assistente **Criar** e valem para os próximos mapas. Veja [Vocabulário](./vocabulario). Para o recorte por anos com faixa arrastável, veja [Período](./periodo).
