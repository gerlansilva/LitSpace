---
title: Sobreposição e densidade
---

# Sobreposição e densidade

O LitSpace tem três visões do mesmo mapa: **Rede**, **Sobreposição** e **Densidade**. As três usam exatamente as mesmas posições — trocar de visão nunca reorganiza os itens. O que muda é a informação extra que a cor carrega.

## Rede

É a visão padrão. Cada item recebe a cor do seu cluster, as linhas mostram as ligações mais fortes e os rótulos seguem o peso de cada item. É a visão para entender a estrutura e os grupos.

## Sobreposição

Na **Sobreposição**, a cor de cada item vem de uma **pontuação** escolhida na aba Cores (ou no laboratório): ano médio de publicação, citações médias, autores, ou outra disponível para a análise atual. A escala vai do azul ao vermelho por um dos esquemas de cor (Maré, Brasa, Jade, Viridis, Plasma, Inferno, Magma, Cividis).

É a visão para responder perguntas como "onde ficam os itens mais antigos e onde estão os mais recentes?" ou "quais temas concentram trabalhos mais citados?". Os itens mais azuis estão numa ponta da escala; os mais vermelhos na outra.

No laboratório abaixo, troque entre Rede, Sobreposição e Densidade e, na Sobreposição, mude a pontuação e o esquema de cores.

<LabMapa
  analise="palavras-chave"
  :analises="['palavras-chave']"
  :min="3"
  :max-itens="50"
  vista="rede"
  :mostrar-vistas="true"
  :mostrar-detalhe="false"
  :altura="500"
/>

## Densidade

Na **Densidade**, os itens viram manchas de calor. Cada item contribui com um núcleo gaussiano centrado em sua posição, ponderado pelo seu peso; a soma de todos os núcleos vira um mapa de calor. A **Largura do kernel** controla o tamanho de cada mancha: valores pequenos mostram picos separados, valores grandes fundem regiões vizinhas numa mancha só.

A densidade responde de outro jeito à mesma pergunta da rede: enquanto a rede mostra quem está ligado a quem, a densidade mostra **onde se concentra** a produção. Regiões vermelhas são áreas de alta densidade de itens ou ocorrências; regiões azuis são áreas vazias ou pouco povoadas.

Na densidade, a cor pode vir de um **esquema** global (Maré, Viridis etc.) ou, ligando **Por cluster**, da cor do cluster dominante em cada região. O peso usado pode ser "itens" (conta cada item uma vez, ponderado pelo seu peso) ou outro disponível na aba Aparência.

No laboratório a seguir, ajuste a largura do kernel e ligue "Por cluster". Repare que itens mais pesados aquecem mais a região; com o kernel estreito, cada item vira uma ilha e as ligações entre grupos aparecem como pontes azuladas.

<LabMapa
  analise="palavras-chave"
  :analises="['palavras-chave']"
  :min="3"
  :max-itens="50"
  vista="densidade"
  :mostrar-vistas="false"
  :mostrar-detalhe="false"
  :altura="500"
/>

## Rótulos nas três visões

O interruptor **Rótulos** da aba Aparência vale para Rede, Sobreposição e Densidade e também para as exportações. Desligá-lo deixa a estrutura das linhas ou das manchas aparecer sem o peso visual dos nomes. Na densidade com muitos itens, desligar os rótulos costuma ser o melhor primeiro passo antes de ajustar o kernel.

## Quando usar cada visão

- **Rede** para explorar clusters, ligações e itens específicos; é a única que mostra as linhas.
- **Sobreposição** para discutir tempo, impacto ou outro atributo contínuo no artigo.
- **Densidade** para mostrar concentração e para figuras de "mapa de calor" do campo; também funciona bem com públicos não especialistas.

As três visões compartilham o mesmo mapa: você pode ajustar filtros na aba Análise, clusters e layout com qualquer uma delas ativa, e alternar à vontade. Os esquemas de cor e o modo daltonismo ficam na aba [Cores](../ajustes/visual).
