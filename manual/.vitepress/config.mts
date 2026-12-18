import { defineConfig } from "vitepress";
import { fileURLToPath, URL } from "node:url";

const base = process.env.MANUAL_BASE || "/LitSpace/manual/";

export default defineConfig({
  base,
  srcDir: ".",
  outDir: "../dist/manual",
  title: "LitSpace",
  titleTemplate: ":title · Manual do LitSpace",
  description: "Manual interativo do LitSpace: mapas bibliométricos explicados com mapas vivos, não com capturas de tela.",
  lang: "pt-BR",
  cleanUrls: false,
  appearance: false,
  lastUpdated: false,
  head: [
    ["link", { rel: "icon", href: `${base}logo.svg` }],
    ["meta", { name: "theme-color", content: "#0b6e8a" }],
  ],
  themeConfig: {
    logo: "/logo.svg",
    siteTitle: "Manual do LitSpace",
    nav: [
      { text: "Começando", link: "/comecando/primeiro-mapa" },
      { text: "Conceitos", link: "/conceitos/documentos-itens-ligacoes" },
      { text: "O mapa", link: "/mapa/como-ler" },
      { text: "Ajustes", link: "/ajustes/analise" },
      { text: "Análises", link: "/analises/tempo-picos" },
      { text: "Exportar", link: "/exportar/exportar" },
      { text: "Referência", link: "/referencia/metodos" },
      { text: "Abrir o LitSpace", link: "https://gerlansilva.github.io/LitSpace/" },
    ],
    sidebar: [
      {
        text: "Começando",
        items: [
          { text: "Manual do LitSpace", link: "/" },
          { text: "Do arquivo ao mapa", link: "/comecando/primeiro-mapa" },
          { text: "A tela e os painéis", link: "/comecando/tela" },
        ],
      },
      {
        text: "Conceitos",
        items: [
          { text: "Documentos, itens e ligações", link: "/conceitos/documentos-itens-ligacoes" },
          { text: "Elementos de uma rede: nó, aresta, grau", link: "/conceitos/elementos-rede" },
          { text: "Famílias de análise e unidades", link: "/conceitos/analises-unidades" },
          { text: "Força e normalização", link: "/conceitos/forca-normalizacao" },
          { text: "Clusters", link: "/conceitos/clusters" },
          { text: "Layout: por que os itens ficam onde ficam", link: "/conceitos/layout" },
          { text: "Sobreposição e densidade", link: "/conceitos/sobreposicao-densidade" },
        ],
      },
      {
        text: "O mapa",
        items: [
          { text: "Como ler o mapa", link: "/mapa/como-ler" },
          { text: "Renomear, mesclar e excluir", link: "/mapa/limpar" },
        ],
      },
      {
        text: "Ajustes",
        items: [
          { text: "Aba Análise", link: "/ajustes/analise" },
          { text: "Recorte por período", link: "/ajustes/periodo" },
          { text: "Vocabulário: apelidos e exclusões", link: "/ajustes/vocabulario" },
          { text: "Aparência, linhas, clusters e cores", link: "/ajustes/visual" },
        ],
      },
      {
        text: "Análises do corpus",
        items: [
          { text: "Tempo e picos de atividade", link: "/analises/tempo-picos" },
          { text: "Qualidade dos clusters e itens-ponte", link: "/analises/qualidade-pontes" },
          { text: "Mapa-múndi e colaboração", link: "/analises/mapa-mundi" },
          { text: "Comparar dois períodos", link: "/analises/comparar" },
          { text: "Métricas do corpus", link: "/analises/corpus" },
          { text: "Tabela de itens e documentos", link: "/analises/tabela" },
        ],
      },
      {
        text: "Exportar e referência",
        items: [
          { text: "Exportar mapas, dados e receita", link: "/exportar/exportar" },
          { text: "Métodos e fórmulas", link: "/referencia/metodos" },
          { text: "Atalhos de teclado", link: "/referencia/atalhos" },
          { text: "Formatos de arquivo", link: "/referencia/formatos" },
          { text: "Glossário", link: "/referencia/glossario" },
        ],
      },
    ],
    outline: false,
    aside: false,
    search: {
      provider: "local",
      options: {
        translations: {
          button: { buttonText: "Buscar no manual", buttonAriaLabel: "Buscar no manual" },
          modal: {
            noResultsText: "Nada encontrado para",
            resetButtonTitle: "Limpar busca",
            footer: { selectText: "selecionar", navigateText: "navegar", closeText: "fechar" },
          },
        },
      },
    },
    socialLinks: [{ icon: "github", link: "https://github.com/gerlansilva/LitSpace" }],
    footer: {
      message: "LitSpace — mapas bibliométricos abertos, inspirados no VOSviewer",
      copyright: "Manual interativo · dados de exemplo: 242 documentos indexados na Scopus",
    },
    docFooter: { prev: "Anterior", next: "Próximo" },
    darkModeSwitchLabel: "Aparência",
    lightModeSwitchTitle: "Usar tema claro",
    darkModeSwitchTitle: "Usar tema escuro",
    returnToTopLabel: "Voltar ao topo",
    sidebarMenuLabel: "Menu",
    outlineTitle: "Nesta página",
    notFound: {
      title: "Página não encontrada",
      quote: "O mapa que você procura não está aqui.",
      linkLabel: "Ir para o início do manual",
      linkText: "Voltar ao início",
    },
  },
  vite: {
    resolve: {
      alias: {
        "@core": fileURLToPath(new URL("../../src/core", import.meta.url)),
        "@ui": fileURLToPath(new URL("../../src/ui", import.meta.url)),
      },
    },
    server: {
      fs: { allow: ["../.."] },
    },
    build: {
      chunkSizeWarningLimit: 1200,
    },
    ssr: {
      noExternal: [],
    },
  },
});
