---
title: Tempo e picos de atividade
---

# Tempo e picos de atividade

Dois olhares do LitSpace tratam o tempo: a **Linha do tempo**, que mostra em que anos cada item aparece, e os **Picos de atividade**, que detectam quando um item subiu de forma abrupta em relação ao total de documentos de cada ano. Os dois abrem pelas "Análises do corpus", no painel esquerdo.

## Linha do tempo

A tela **Tempo** tem três vistas, escolhidas pelos ícones no alto da janela. Todas usam os documentos do recorte atual e a mesma regra para o ano de cada item: o da primeira aparição (em cocitação de referências, o ano está no próprio rótulo).

- **Por cluster** (padrão). Uma faixa horizontal por cluster, ordenadas pelo tamanho, com o rótulo "#N nome" à direita. Cada item é um círculo no ano de origem (itens do mesmo ano se empilham; o tamanho é o peso). **Arcos** curvos ligam itens relacionados, na cor do mais antigo, e os arcos entre clusters são mais claros. Um **anel vermelho** marca os itens com pico de atividade, e só os principais de cada cluster têm rótulo. É a vista no estilo da *timeline* do CiteSpace.
- **Zonas de tempo.** Uma coluna por ano; cada item fica na coluna do ano em que surge, com os itens ligados próximos entre si, e as ligações cruzam as colunas. Mostra de onde cada ideia veio e como se espalhou.
- **Por item.** Cada cluster é uma faixa e cada item, uma linha, com bolhas nos anos em que aparece (tamanho = documentos no ano) e um traço do primeiro ao último ano. Entram até 14 itens por cluster, ordenados pela primeira aparição.

É a maneira mais direta de ver se um cluster é antigo, recente ou espalhado no tempo. Na vista por item, passe o mouse ou toque numa bolha para ver o item, o ano e o número de documentos; clique num cluster para destacar a faixa (**Esc** limpa). As três vistas exportam em PNG (17 cm, 300 dpi) e SVG. Para colorir os itens pelo ano médio de publicação, veja [Sobreposição e densidade](../conceitos/sobreposicao-densidade).

<div class="lab">
  <p class="lab-intro">Laboratório ao vivo · vista por item · palavras-chave, mínimo 3</p>
</div>

<LabTempo />

## Picos de atividade

Um item pode aparecer em muitos documentos ao longo de anos e, ainda assim, ter tido um período de explosão. Os **picos** medem exatamente isso, com o modelo de fluxo de rajadas de Kleinberg (2002): a frequência do item em cada ano é comparada com a taxa esperada se ele seguisse o volume total de documentos do corpus. O modelo não olha só para os anos de contagem alta; olha para anos em que a contagem do item sobe mais do que o corpus.

No laboratório abaixo, escolha um item, ajuste o custo de subida e o salto e veja os anos em que ele dispara. As barras cinzas são o total de documentos do ano; as barras coloridas são os documentos que mencionam o item. Os anos em laranja formam os períodos de pico detectados.

<div class="lab">
  <p class="lab-intro">Laboratório ao vivo · picos de Kleinberg · palavras-chave · mínimo 3</p>
</div>

<LabPicos />

### Custo de subida (γ) e salto (s)

Os dois parâmetros do modelo controlam o quanto é preciso para declarar um pico:

- **Custo de subida (γ).** Multiplica o custo de o item sair do nível basal e entrar em estado de pico (`γ · ln n`). Valores **baixos** (perto de 0,1) barateiam a subida e produzem picos curtos e localizados; valores **altos** (acima de 0,8) exigem que o pico compense o custo da subida, deixando passar só períodos longos e intensos — ou nenhum.
- **Salto (s).** Multiplicador da taxa esperada no estado de pico (`p₀ · s`). Valores maiores exigem que o pico seja mais concentrado (taxa mais alta) e tendem a produzir picos mais curtos e específicos; valores muito baixos (perto de 1,2) não superam o limiar de força.

O resultado mostra, para cada pico, o intervalo de anos, a força (`peso`, o ganho de verossimilhança do período de pico sobre o nível basal) e o nível (`nível`; 1 é um pico simples). No laboratório, o padrão (γ = 0,5 e s = 2) detecta, por exemplo, **mathematics education** em 2021–2025, **mathematics** em 2016–2022 e **problem solving** em 2013–2018. Diminua γ para 0,1: os picos encurtam (mathematics education fica em 2024–2025). Suba γ para 1: nenhum pico passa no limiar de força. Suba o salto s para 2,6 e os picos também mudam: mathematics education passa a ter pico em 2010 e mathematics em 2016.

### Como ler um pico

- Um pico de um ano só costuma indicar um artigo muito citado ou um evento pontual; um pico de vários anos sugere um tema consolidado naquele período.
- Compare o pico com o total de documentos do ano: um item com 4 documentos em um ano de 5 documentos do corpus é mais surpreendente do que 4 em um ano de 200.
- O pico é relativo ao **corpus carregado**. Se o seu recorte já é de um período curto, o modelo só enxerga a série daquele recorte.

No aplicativo, a tela **Picos** lista os itens com picos detectados e destaca os anos correspondentes no gráfico de cada item, com os mesmos dois controles. Para mudar o corpus que entra na série, use o [recorte por período](../ajustes/periodo) antes de abrir a análise.

Para ver a produção total e as citações do corpus ano a ano, siga para [Métricas do corpus](./corpus).
