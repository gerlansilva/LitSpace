<p align="center"><img src="docs/img/logo.png" alt="LitSpace" width="460"></p>

<p align="center"><b>Mapas bibliométricos para explorar a literatura científica.</b><br>
Rede, sobreposição e densidade, a partir de Scopus, Web of Science, RIS, OpenAlex e Crossref.</p>

O LitSpace cria mapas de co-ocorrência de palavras-chave, termos, autores, **acoplamento bibliográfico** e **cocitação**. Os itens são posicionados pela distância (itens que aparecem juntos ficam perto) e agrupados em clusters. O programa foi inspirado no [VOSviewer](https://www.vosviewer.com), mas **não é cópia nem tem relação com ele**; veja [Métodos](docs/metodos.md).

**Versão web (sem instalar nada):** https://gerlansilva.github.io/LitSpace/ · **Manual interativo:** https://gerlansilva.github.io/LitSpace/manual/

![Mapa em rede](docs/img/rede.png)

## Sumário de uso

O fluxo completo está no [guia de uso](docs/guia-de-uso.md). Em resumo:

| Passo | O que fazer | Tela |
|---|---|---|
| **1. Começar** | Abra o programa. A tela inicial oferece **Criar…**, **Abrir…** e **Abrir exemplo**. Também dá para arrastar arquivos para a janela. | ![início](docs/img/inicio.png) |
| **2. Criar o mapa** | Em **Criar…**, escolha o arquivo (Scopus, Web of Science, RIS, JSON, texto) ou faça uma busca online no OpenAlex ou no Crossref. Defina o tipo de análise e o mínimo de ocorrências. | ![criar](docs/img/criar.png) |
| **3. Ler a rede** | Cada círculo é um item; a cor é o cluster; a distância indica a força da relação. Clique na legenda para isolar um cluster, duplo clique para renomeá-lo. | ![rede](docs/img/rede.png) |
| **4. Trocar de visualização** | **Sobreposição** colore os itens por uma pontuação (ano médio, citações médias). **Densidade** mostra onde há mais itens. | ![sobreposição](docs/img/sobreposicao.png) ![densidade](docs/img/densidade.png) |
| **5. Explorar um item** | Clique num item para ver detalhes, vizinhos e documentos (com DOI). Renomeie ou mescle sinônimos. | ![detalhe](docs/img/detalhe.png) |
| **6. Ver os clusters separados** | O botão **Clusters** abre cada grupo ampliado, com suas ligações internas. | ![clusters separados](docs/img/separados.png) |
| **7. Comparar períodos** | Em **Arquivo > Comparar**, divida os documentos num ano de corte e veja o que saiu, o que surgiu e o que permaneceu. | ![comparar](docs/img/comparar.png) |
| **8. Consultar a tabela** | A tecla **T** abre a tabela de itens ou de documentos, ordenável, filtrável e exportável em CSV. | ![tabela](docs/img/tabela.png) |
| **9. Entender o mapa** | A tecla **?** abre o painel "Como ler este mapa", adaptado à aba e aos dados. | ![como ler](docs/img/como-ler.png) |
| **10. Exportar** | **Salvar mapa e rede…** grava os arquivos de texto; **Exportar imagem** gera PNG (resolução dobrada, com legenda) e SVG. | |

## Recursos

- **Importação:** Scopus (CSV), Web of Science (tabulado e texto simples), RIS, JSON do OpenAlex e do Crossref, texto com um documento por linha, e os arquivos de mapa e rede do VOSviewer. Busca online no OpenAlex e no Crossref. Veja [Formatos](docs/formatos.md).
- **Análises:** palavras-chave, termos de título e resumo (com extração em português e inglês), coautoria, acoplamento bibliográfico e cocitação.
- **Posicionamento e agrupamento:** método VOS com normalização por força de associação e agrupamento por modularidade; modo exato e modo aproximado para mapas grandes.
- **Exploração:** painel de detalhes, tabelas ordenáveis, clusters separados, renomear clusters, mesclar sinônimos (tesauro), comparação de dois períodos, desfazer e refazer.
- **Aparência:** paleta própria de clusters (Tinta, Aurora, Terra, Noite, Clássica e uma para daltonismo), escalas contínuas (Maré, Brasa, Jade e as clássicas), halos por cluster, controle de linhas e de rótulos. Veja [Identidade visual](docs/identidade-visual.md).
- **Desktop e web:** versão web (Vite) e aplicativo desktop (Tauri) para macOS, Windows e Linux.

## Como executar

```bash
npm install
npm run dev          # versão web em http://localhost:1420
npm test             # testes
npm run tauri dev    # aplicativo desktop
```

Para gerar os instaladores, veja [Desenvolvimento](docs/desenvolvimento.md). No macOS o aplicativo sai com assinatura ad hoc gratuita; na primeira abertura, use botão direito > Abrir.

## Documentação

| Documento | Conteúdo |
|---|---|
| [Guia de uso](docs/guia-de-uso.md) | Passo a passo com prints, painéis e atalhos |
| [Formatos](docs/formatos.md) | Arquivos aceitos e gerados, campos lidos de cada base |
| [Métodos](docs/metodos.md) | Algoritmos, parâmetros e referências |
| [Arquitetura](docs/arquitetura.md) | Estrutura do código e decisões de projeto |
| [Desenvolvimento](docs/desenvolvimento.md) | Testes, empacotamento, assinatura e CI |
| [Identidade visual](docs/identidade-visual.md) | Logo, paletas e escalas de cores, com o estudo que as originou |
| [Roadmap](docs/roadmap.md) | Estado atual, limitações e próximos passos |
| [Changelog](CHANGELOG.md) | Histórico de mudanças |

## Estado

Versão 0.1.0, em desenvolvimento. Os algoritmos e a interface têm testes automatizados, mas o aplicativo empacotado ainda não foi testado num Mac, num Windows e num Linux reais, e o acoplamento e a cocitação ainda não foram validados com dados reais. Os detalhes estão no [roadmap](docs/roadmap.md).

## Relação com o VOSviewer

O LitSpace é um programa independente, inspirado no VOSviewer (N. J. van Eck e L. Waltman, CWTS, Universidade de Leiden). Nenhum código do VOSviewer foi copiado: o posicionamento e o agrupamento foram reimplementados a partir dos artigos publicados, e o formato de arquivos de mapa e rede é lido e gravado para permitir a comparação. O LitSpace não tem relação com o VOSviewer nem com seus autores.

## Licença

A licença ainda não foi definida pelo autor.
