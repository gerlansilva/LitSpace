---
title: Tempo e picos de atividade
---

# Tempo e picos de atividade

Dois olhares do LitSpace tratam o tempo: a **Linha do tempo**, que distribui os itens pelo ano médio de seus documentos, e os **Picos de atividade**, que detectam quando um item subiu de forma abrupta em relação ao total de documentos de cada ano. Os dois abrem pelas "Análises do corpus", no painel esquerdo.

## Linha do tempo

Na tela **Tempo**, cada cluster vira uma faixa horizontal, e cada item é posicionado no ano médio dos documentos em que aparece. O tamanho do marcador é o peso do item; curvas ligam os itens mais associados. É a maneira mais direta de ver se um cluster é antigo, recente ou espalhado no tempo, e se há uma progressão de temas dentro dele.

A posição horizontal é o ano médio; a faixa vertical é só para separar os clusters. Itens com o mesmo ano médio mas pesos diferentes aparecem no mesmo ponto horizontal com tamanhos diferentes. Use o tempo como pano de fundo para a leitura do mapa em [Sobreposição](../conceitos/sobreposicao-densidade), que colore os mesmos itens pelo ano médio.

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
