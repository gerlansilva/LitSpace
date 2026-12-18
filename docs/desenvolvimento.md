# Desenvolvimento

## Requisitos

- Node.js 22 ou superior e npm.
- Para o aplicativo desktop: Rust (estável) e as dependências do Tauri 2 do seu sistema. No Linux: `libwebkit2gtk-4.1-dev libgtk-3-dev libsoup-3.0-dev librsvg2-dev libayatana-appindicator3-dev patchelf`.

## Comandos

```bash
npm install
npm run dev          # versão web em http://localhost:1420
npm test             # testes (Vitest)
npm run build        # verificação de tipos + build de produção em dist/
npm run preview      # serve o build
npm run tauri dev    # aplicativo desktop em desenvolvimento
npx tauri build      # instaladores do seu sistema
```

## Testes

Os testes ficam em `tests/` e rodam com `npm test`. Os arquivos `journal_map.txt`, `journal_network_*.txt` e `scores.txt` são a referência de comparação com o resultado do VOSviewer.

| Arquivo de teste | O que cobre |
|---|---|
| `leitura.test.ts` | Arquivos de mapa e rede |
| `layout.test.ts` | Posicionamento exato e aproximado |
| `cluster.test.ts` | Agrupamento |
| `termos.test.ts` | Extração de termos |
| `bibliografia.test.ts` | Scopus, Web of Science, RIS e co-ocorrência |
| `apis.test.ts` | OpenAlex e Crossref, com respostas simuladas |
| `mesclar.test.ts` | Mesclagem de itens |
| `referencias.test.ts` | Acoplamento, cocitação e leitura das referências |

## Parâmetros de teste na URL

Para facilitar capturas e testes, a versão web aceita (em `src/main.ts`):

| Parâmetro | Efeito |
|---|---|
| `?exemplo=1` | Abre o mapa de exemplo |
| `?corpus=1` | Cria um mapa a partir do corpus de exemplo |
| `?oa=termos`, `coautoria`, `palavras-chave`, `acoplamento`, `cocitacao` | Cria um mapa dos dados de exemplo do OpenAlex (os de acoplamento e cocitação são sintéticos) |
| `&aba=rede`, `sobreposicao`, `densidade` | Escolhe a aba |
| `&paleta=Tinta` (ou Aurora, Terra, Noite, Clássica) | Escolhe a paleta de clusters |
| `&esq=Maré` (ou Brasa, Jade, Viridis…) | Escolhe o esquema das escalas contínuas |
| `&escuro=1` | Fundo preto |

## Versão web (GitHub Pages)

O fluxo `.github/workflows/pages.yml` roda os testes, compila e publica `dist/` a cada envio para `main`. A base do Vite é relativa (`./`), então o mesmo build funciona em qualquer subpasta. **Configuração única:** no repositório, *Settings > Pages > Build and deployment > Source: GitHub Actions*. Endereço: `https://gerlansilva.github.io/LitSpace/`. Na versão web, abrir e salvar usam o seletor de arquivos e o download do navegador, e tudo roda no próprio navegador (nenhum dado vai para servidor).

## Empacotamento

### macOS, Windows e Linux

O fluxo `.github/workflows/build.yml` (**Build desktop**) roda manualmente (*workflow dispatch*) e em tags `v*`. Para cada sistema, instala as dependências, roda os testes e executa `tauri build`:

| Sistema | Alvo | Artefato |
|---|---|---|
| macOS | universal (Apple Silicon e Intel) | `.dmg` |
| Windows | x64 | instalador `.exe` (NSIS) |
| Linux | Ubuntu 22.04 | `.AppImage` |

Os artefatos ficam disponíveis na execução do fluxo.

### Assinatura gratuita (ad hoc) no macOS

O aplicativo sai com **assinatura ad hoc**, que é gratuita e não exige conta de desenvolvedor da Apple: `signingIdentity: "-"` em `tauri.conf.json` e `APPLE_SIGNING_IDENTITY: "-"` no fluxo. Como a assinatura não é de um desenvolvedor identificado, o macOS pede confirmação na primeira abertura: **botão direito no aplicativo > Abrir > Abrir**. Se o sistema ainda bloquear um aplicativo baixado, rode `xattr -cr /Applications/LitScape.app` e abra de novo.

### Ícones

Os ícones vêm de `branding/icone-1024.png`. Para gerar de novo todos os tamanhos (macOS, Windows, Linux):

```bash
npx tauri icon branding/icone-1024.png
```

O comando também cria pastas `android` e `ios` em `src-tauri/icons/`, que este projeto não usa e podem ser apagadas.

## Estado da verificação

- `cargo check` do shell Tauri passa no Linux (Tauri 2.8, plugins de diálogo 2.9 e de arquivos 2.8).
- **Ainda não testados:** `tauri build` completo, a assinatura ad hoc e o aplicativo aberto num Mac, num Windows e num Linux reais, e a execução do fluxo no GitHub.
