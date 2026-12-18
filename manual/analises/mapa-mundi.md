---
title: Mapa-múndi e colaboração
---

# Mapa-múndi e colaboração

A colaboração entre países e instituições tem duas figuras na aba **Colaboração**, dentro de **Métricas do corpus**: o **mapa-múndi** da produção e da coautoria entre países e o **diagrama de cordas**, que também funciona para instituições. As duas são calculadas sobre os documentos do corpus e saem em PNG (17 cm ou 8,5 cm, 300 dpi) e SVG.

## Mapa-múndi

No mapa-múndi:

- Cada **país** é pintado conforme o número de documentos de autores afiliados a ele: quanto mais documentos, mais escuro o azul. A escala usa raiz quadrada para que países pequenos ou com produção menor não desapareçam ao lado dos maiores.
- Um **ponto** marca cada país no mapa; os rótulos trazem o nome em português e o número de documentos.
- Cada **arco** liga dois países que publicaram juntos. A espessura e a opacidade crescem com o número de documentos em coautoria, e o arco se curva para cima, como uma rota aérea.
- Passe o mouse sobre um país, um ponto ou um arco para ver o número de documentos. Os países e arcos também têm seus números no atributo `title` do SVG.

Para a figura não virar um emaranhado, o LitSpace mostra no máximo **30 arcos** por padrão: ele escolhe o menor corte de força que deixa até 30 e avisa quantos arcos foram omitidos. O seletor **Arcos** permite mostrar todos, só os de 2, 3 ou 5 documentos em coautoria, ou voltar ao automático. O seletor **Top** limita quais países entram na matriz (10 a 40); os arcos e a contagem de pares são calculados só entre os selecionados.

Países pequenos demais para o mapa-base de 110 m (Cingapura, Malta, Hong Kong, Cabo Verde, entre outros) recebem coordenadas próprias. Se algum país da sua base não for encontrado no mapa, ele aparece listado em **Sem posição no mapa** e não ganha arco, mas continua no restante das métricas.

## Diagrama de cordas

No diagrama de cordas, cada unidade ocupa um arco na borda do círculo:

- O **comprimento do arco externo** é proporcional à produção da unidade (o número de documentos, ou a soma das coautorias, o que for maior). O número entre parênteses é o total de documentos.
- Cada **fita** entre dois arcos é a coautoria entre eles; a largura é proporcional ao número de documentos em comum. As fitas cobrem a parte interna dos arcos e se sobrepõem no centro.
- As cores distinguem as unidades pela paleta de clusters; com muitas unidades, as cores se repetem.
- Passe o mouse sobre uma fita ou um arco para ver os números.

O diagrama de cordas funciona para **Países** e **Instituições**; o mapa-múndi só faz sentido para **Países**, por isso a opção Mapa-múndi some quando você escolhe Instituições.

## Laboratório ao vivo

O laboratório abaixo roda `matrizColaboracao` e os mesmos geradores de figura do aplicativo sobre os 242 documentos da amostra. Troque entre Países e Instituições, entre mapa-múndi e cordas, mude o Top e o corte de Arcos e diga um título para a figura. Passe o mouse sobre os elementos: o número aparece na linha abaixo do mapa.

<div class="lab">
  <p class="lab-intro">Laboratório ao vivo · mapa-múndi e diagrama de cordas · coautoria internacional da amostra Scopus</p>
</div>

<LabColaboracao />

## Colaboração internacional no resumo

No topo das **Métricas do corpus**, o indicador **documentos com colaboração internacional** conta os documentos com mais de um país nas afiliações e divide pelo total de documentos do corpus — não só pelos que têm país preenchido. Na amostra, o percentual aparece nos números do laboratório de [Métricas do corpus](./corpus). Se a base não traz países, o indicador não aparece e a aba Colaboração fica restrita às instituições.

## Como exportar

Na tela **Colaboração** do aplicativo, os botões de figura geram PNG em 17 cm ou 8,5 cm de largura a 300 dpi e SVG vetorial. O título digitado no campo **Título** entra na figura. Os pares de coautoria saem em CSV com as colunas `A`, `B` e `documentos em coautoria`, ordenados do par mais forte para o mais fraco. O passo a passo das exportações está em [Exportar mapas, dados e receita](../exportar/exportar).

## Cuidados ao interpretar

- **Coautoria não é colaboração científica inteira.** Dois países aparecem ligados quando há ao menos um documento com autores filiados aos dois; documentos com um único autor de cada país não geram arco.
- **A força é o número de documentos**, não o número de autores nem de instituições. Um documento com autores de três países soma 1 para cada par de países envolvido.
- **Nomes de instituições** dependem da grafia da base: "Universidade de São Paulo" e "Univ. de São Paulo" viram unidades diferentes a menos que você padronize o arquivo antes de importar.
- **O Top muda o mapa:** com Top 10, os arcos mostram a colaboração entre os 10 países mais produtivos; parceiros fora do Top não aparecem.
- **O mapa-múndi é uma figura de produção e coautoria**, não de citações. Para impacto por país, use a aba **Países** nas Métricas do corpus.

Para os números do corpus e os rankings por país, instituição, autor, periódico e palavra-chave, siga para [Métricas do corpus](./corpus). Para as fórmulas da matriz de colaboração e das figuras, veja [Métodos e fórmulas](../referencia/metodos).
