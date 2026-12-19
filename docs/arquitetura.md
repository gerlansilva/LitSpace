# Arquitetura

O LitSpace é uma aplicação web (TypeScript, Vite, Canvas 2D) empacotada como aplicativo desktop com Tauri 2. Não há servidor: todo o cálculo roda no próprio dispositivo, e a única rede usada é a das buscas online (OpenAlex e Crossref), feita direto pelo programa.

## Estrutura de pastas

```
.
├── src/
│   ├── core/            Cálculo, sem acesso à interface (testável em Node)
│   ├── ui/              Interface, desenho e estado
│   ├── main.ts          Ponto de entrada (parâmetros de teste na URL)
│   └── style.css        Estilos
├── tests/               Testes (Vitest) e arquivos de referência
├── public/              Arquivos servidos: exemplos, logo e ícone
├── src-tauri/           Aplicativo desktop (Rust, Tauri 2)
├── branding/            Logo, ícone e arquivos para o site
├── docs/                Esta documentação e as imagens
└── .github/workflows/   Empacotamento para macOS, Windows e Linux
```

## Núcleo (`src/core`)

| Arquivo | Responsabilidade |
|---|---|
| `tipos.ts` | Tipos centrais: `Item`, `Link`, `Mapa`, e os campos que ligam o mapa aos documentos de origem (`docs`, `registros`, `config`) |
| `leitura.ts` | Leitura e escrita dos arquivos de mapa e rede; estatísticas do mapa |
| `bibliografia.ts` | Leitura de Scopus, Web of Science e RIS; co-ocorrência; acoplamento bibliográfico; cocitação; chaves e rótulos de referências |
| `apis.ts` | OpenAlex e Crossref: leitura de JSON, busca paginada, resolução de rótulos das referências |
| `termos.ts` | Extração de termos de título e resumo, palavras vazias, relevância |
| `layout.ts` | Posicionamento VOS, modo exato e modo aproximado |
| `trabalhador.ts` | Web Worker que executa o posicionamento fora da thread da interface |
| `cluster.ts` | Agrupamento por modularidade |
| `componentes.ts` | Mantém só o maior conjunto conectado |
| `mesclar.ts` | Mesclagem de itens sinônimos, recalculando documentos, pesos e ligações |
| `relacoes.ts` | Relações e unidades (coautoria, coocorrência, citação, acoplamento, cocitação) e contagem fracionada |
| `analises.ts` | Silhueta, modularidade, picos de Kleinberg, intermediação, autovetor e PageRank |
| `timeline.ts`, `timezone.ts` | Dados da timeline por cluster e das zonas de tempo |
| `metricas.ts` | Métricas do corpus: produção anual, h e g, rankings por dimensão |
| `afiliacoes.ts`, `poda.ts`, `refiltrar.ts`, `vocabulario.ts`, `rotulos.ts`, `editar.ts`, `exportacao.ts`, `png.ts` | Afiliações, poda, recorte, vocabulário, rótulos de cluster, edição, exportação e PNG com dpi |
| `aleatorio.ts` | Gerador pseudoaleatório com semente (resultados reproduzíveis) |

O núcleo não depende do navegador, o que permite testá-lo com Vitest e reutilizá-lo.

## Interface (`src/ui`)

| Arquivo | Responsabilidade |
|---|---|
| `app.ts` | Montagem da janela, painéis, assistente Criar, histórico (desfazer e refazer), atalhos e integração com o núcleo |
| `estado.ts` | Estado da aplicação e opções de aparência |
| `desenho.ts` | Desenho das três visualizações no canvas (rede, sobreposição, densidade) |
| `svg.ts` | Contexto 2D que grava o mesmo desenho como SVG |
| `paletas.ts` | Paletas de clusters e escalas contínuas |
| `detalhes.ts` | Cartão de detalhes, tabelas, diálogos de renomear e mesclar |
| `avancadas.ts` | Janelas Tempo (três visões), Picos, Qualidade e Pontes |
| `metricas.ts`, `cordas.ts`, `mapamundi.ts` | Métricas do corpus e diagrama de colaboração |
| `relacoes-ui.ts` | Painel esquerdo de análises por família e unidade |
| `exportar.ts`, `projeto.ts`, `receita.ts`, `boasvindas.ts`, `icones.ts` | Exportação, projeto `.litspace`, receita do mapa, tela inicial e ícones |
| `separados.ts` | Visão dos clusters separados |
| `comparar.ts` | Comparação de dois períodos |
| `ajuda.ts` | Texto contextual "Como ler este mapa" |
| `arquivos.ts` | Abrir e salvar: diálogo nativo no desktop, download na web |
| `sessao.ts` | Guarda e restaura opções e cores (armazenamento local) |
| `sanitizar.ts` | Limpa HTML vindo de arquivos (só tags simples e links http e https) |
| `textos.ts` | Textos da interface em português |

## Decisões de projeto

- **Mapa como estrutura de dados única.** Um `Mapa` guarda itens, ligações, pesos e pontuações. Mapas criados a partir de documentos guardam também os registros e a configuração, o que habilita a tabela de documentos, a mesclagem exata e a comparação de períodos. Mapas abertos de arquivo não têm essa informação.
- **Mesmo desenho para tela, PNG e SVG.** O código de desenho recebe um contexto 2D; para SVG, um contexto que grava os comandos.
- **Posicionamento em Web Worker**, para a interface não travar em mapas grandes.
- **Resultados determinísticos.** O posicionamento usa semente fixa; o mesmo mapa sai igual a cada execução.
- **Sem dependências de execução além do Tauri.** A interface é TypeScript puro, sem framework.
- **Segurança.** O HTML de arquivos é sanitizado; os dados dos documentos entram no DOM escapados. A configuração do Tauri está com `csp: null`; endurecer a política de segurança de conteúdo antes de distribuir é uma tarefa em aberto (veja o [roadmap](roadmap.md)).

## Desktop (`src-tauri`)

Shell mínimo: abre a janela (1280 por 800, mínimo 900 por 600) e expõe os plugins de diálogo e de arquivos para abrir e salvar. As permissões ficam em `capabilities/default.json`. O front-end compilado (`dist/`) é embutido no aplicativo.
