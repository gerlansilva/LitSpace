---
layout: page
pageClass: home-lit
title: Manual interativo do LitSpace
---

<div class="home-lit-inner">
  <section class="home-hero">
    <div>
      <p class="home-sobretitulo">Manual interativo · LitSpace</p>
      <h1>Mapas bibliométricos <em>que você pode mexer.</em></h1>
      <p class="home-lead">
        Todo conceito deste manual é demonstrado com o motor de verdade do LitSpace, rodando ao vivo com 242 documentos de uma amostra Scopus. Troque a análise, mude o mínimo, desligue os rótulos, passe o mouse sobre os itens — e veja a rede responder.
      </p>
      <div class="home-acoes">
        <a class="home-btn" href="./comecando/primeiro-mapa.html">Começar pelo primeiro mapa <span class="lit-seta">→</span></a>
        <a class="home-btn home-btn-sec" href="https://gerlansilva.github.io/LitSpace/" target="_blank" rel="noopener">Abrir o LitSpace ↗</a>
      </div>
    </div>
    <div class="home-lab">
      <LabMapa
        analise="palavras-chave"
        :analises="['palavras-chave', 'coautoria', 'paises']"
        :min="3"
        :max-itens="60"
        :mostrar-descricao="false"
        :mostrar-detalhe="false"
        :altura="470"
      />
    </div>
  </section>

  <section class="home-trilha">
    <h2>Um manual para ler com o mouse na mão.</h2>
    <p>
      Em vez de uma galeria de imagens, cada página traz laboratórios vivos feitos com as mesmas funções de cálculo do aplicativo — a única captura é o mapa interativo da interface, na página sobre a tela. Use este manual como um mapa: escolha um capítulo, mexa nos controles e volte ao LitSpace quando quiser trabalhar com os seus próprios dados.
    </p>
    <div class="home-capitulos">
      <a class="home-capitulo" href="./comecando/primeiro-mapa.html">
        <span class="num">01 · Começando</span>
        <strong>Do arquivo ao mapa</strong>
        <span class="txt">Importe, escolha a análise e ajuste o que entra na rede sem reimportar nada.</span>
      </a>
      <a class="home-capitulo" href="./comecando/tela.html">
        <span class="num">02 · A tela</span>
        <strong>Onde fica cada coisa</strong>
        <span class="txt">Passe o mouse sobre a interface do LitSpace e descubra o que cada região faz.</span>
      </a>
      <a class="home-capitulo" href="./conceitos/documentos-itens-ligacoes.html">
        <span class="num">03 · Conceitos</span>
        <strong>Documentos, itens e ligações</strong>
        <span class="txt">O que é um item, o que a espessura da linha mede e por que normalizar as forças.</span>
      </a>
      <a class="home-capitulo" href="./conceitos/clusters.html">
        <span class="num">04 · Conceitos</span>
        <strong>Clusters, layout, sobreposição e densidade</strong>
        <span class="txt">Mexa na resolução, na atração e na repulsão e veja o mapa se reorganizar ao vivo.</span>
      </a>
      <a class="home-capitulo" href="./ajustes/analise.html">
        <span class="num">05 · Ajustes</span>
        <strong>Análise, período e vocabulário</strong>
        <span class="txt">Filtros que mudam a rede em tempo real: mínimo, poda, medida, recorte de anos, apelidos e exclusões.</span>
      </a>
      <a class="home-capitulo" href="./analises/tempo-picos.html">
        <span class="num">06 · Análises</span>
        <strong>Tempo, picos, qualidade e comparação</strong>
        <span class="txt">Picos de Kleinberg, silhueta, itens-ponte e dois períodos lado a lado — tudo calculado na hora.</span>
      </a>
      <a class="home-capitulo" href="./analises/mapa-mundi.html">
        <span class="num">07 · Análises</span>
        <strong>Mapa-múndi e colaboração</strong>
        <span class="txt">Países pintados pela produção, arcos de coautoria e diagrama de cordas para países e instituições.</span>
      </a>
      <a class="home-capitulo" href="./conceitos/elementos-rede.html">
        <span class="num">08 · Conceitos</span>
        <strong>Elementos de uma rede</strong>
        <span class="txt">Nó, aresta, grau, força total, caminho e componente — com laboratório para clicar em cada elemento.</span>
      </a>
      <a class="home-capitulo" href="./analises/tabela.html">
        <span class="num">09 · Análises</span>
        <strong>Tabela, clusters separados e métricas</strong>
        <span class="txt">Itens e documentos linha a linha, um quadro por cluster e rankings com índices h e g.</span>
      </a>
    </div>
  </section>
</div>
