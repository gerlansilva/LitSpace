---
title: Layout
---

# Layout: por que os itens ficam onde ficam

A posição dos itens não é aleatória nem desenhada à mão. O LitSpace usa o **método VOS** (van Eck e Waltman, 2007, 2010), que posiciona os itens minimizando uma soma de dois termos:

> E = Σ sᵢⱼ · dᵢⱼᵃ / a − Σ dᵢⱼʳ / r

O primeiro termo é a **atração**: para cada par de itens, a similaridade normalizada `sᵢⱼ` puxa os dois para perto, com peso que cresce com a distância elevada a `a`. O segundo é a **repulsão**: todos os pares se empurram, com peso que cresce com a distância elevada a `r`. No equilíbrio, itens muito ligados ficam próximos e itens sem relação ficam afastados.

Os padrões são atração `a = 2` e repulsão `r = 1`. No LitSpace, a repulsão nunca é deixada igual ou maior que a atração: se você aumentar a repulsão até o limite, o programa a ajusta para baixo da atração, para o mapa não se desfazer.

## Mexer na atração e na repulsão

No laboratório abaixo, mude a atração, a repulsão e a normalização. O botão **Refazer posições** gira a semente e roda o layout de novo — é o melhor jeito de perceber o que é estrutura estável e o que é variação do algoritmo.

<div class="lab">
  <p class="lab-intro">Laboratório ao vivo · layout VOS · coautoria, mínimo 2 · ~300 iterações</p>
</div>

<LabMapa
  analise="coautoria"
  :analises="['coautoria']"
  :min="2"
  :max-itens="45"
  :mostrar-layout="true"
  :mostrar-clusters="true"
  :mostrar-detalhe="false"
  :altura="500"
/>

**Atração mais alta** (3 ou 4) contrai os grupos: itens ligados ficam colados e os grupos se separam com mais nitidez. **Atração mais baixa** espalha a rede e revela melhor as ligações fracas entre grupos. **Repulsão mais alta** abre espaço entre todos os itens, o que ajuda quando os rótulos se sobrepõem, mas afasta também os vizinhos legítimos.

Note que mudar a normalização para **Nenhuma** costuma produzir um mapa mais "estrelado": os itens de maior peso atraem muitos vizinhos e encostam os demais na borda. Com **Força de associação**, os pesos desiguais são compensados e a rede distribui melhor.

## Compactar e evitar sobreposição

Depois de encontrar o equilíbrio, o layout do LitSpace ainda aplica dois ajustes de acabamento:

- **Compactar** aproxima os grupos até que o mapa ocupe bem a área disponível, sem grandes vazios.
- **Evitar sobreposição** empurra levemente os itens cujos círculos se cruzariam, para que nenhum item fique escondido atrás de outro.

Esses ajustes não mudam as ligações nem os clusters; só tornam o desenho mais legível.

## Determinismo e desempenho

O posicionamento é determinístico: com a mesma semente, o mesmo mapa sai igual todas as vezes. A semente fica salva na configuração do mapa, então reabrir um projeto ou comparar dois períodos parte sempre das mesmas condições.

Para redes pequenas (até algumas centenas de itens), o método usa todos os pares de itens — modo exato. Para redes maiores, a atração usa apenas as ligações existentes e a repulsão é aproximada por uma árvore quaternária de Barnes e Hut (1986). No aplicativo, o cálculo roda em segundo plano num Web Worker: a interface continua respondendo enquanto os itens se acomodam.

## Mover a vista não muda o mapa

Arrastar o mapa, usar a roda do mouse ou a pinça, ou as teclas de zoom e as setas movem apenas a **câmera**. As posições relativas dos itens são preservadas. Use **0** para voltar ao enquadramento inicial e o botão **Refazer posições** (ou uma nova semente na aba Layout) quando quiser um arranjo diferente de verdade.

## Girar e espelhar

Orientação é estética: o algoritmo não tem "cima" nem "baixo". A aba **Layout** permite girar e espelhar o mapa para que os clusters mais importantes fiquem na parte superior ou esquerda da figura. Essas operações entram no histórico — dá para desfazer com **Ctrl+Z**.

Para entender como o layout se combina com a normalização das forças, veja [Força e normalização](./forca-normalizacao). Para ver as posições coloridas por ano ou citações, siga para [Sobreposição e densidade](./sobreposicao-densidade).
