import { lerJsonApi } from "./core/apis";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-ext-400.css";
import "@fontsource/inter/latin-ext-600.css";
import "@fontsource/open-sans/latin-400.css";
import "@fontsource/open-sans/latin-600.css";
import "@fontsource/open-sans/latin-ext-400.css";
import "@fontsource/open-sans/latin-ext-600.css";
import "./style.css";
import { iniciar } from "./ui/app";
import { paletaAtiva, PALETAS } from "./ui/paletas";

iniciar(document.getElementById("app")!);

const q = new URLSearchParams(location.search);
const api = (window as unknown as { __constelacao: { abrirExemplo: () => Promise<void>; abrirPorUrl: (m: string, r?: string) => Promise<void>; estado: { aba: string }; criarDeTexto: (t: string, n: string) => void } }).__constelacao;
if (q.has("aba")) api.estado.aba = q.get("aba")!;
if (q.has("paleta") && q.get("paleta")! in PALETAS) paletaAtiva.nome = q.get("paleta")!;
if (q.has("esq")) { const o = (api.estado as any).opcoes; o.esquemaSobreposicao = q.get("esq"); o.esquemaDensidade = q.get("esq"); }
if (q.has("escuro")) (api.estado as any).opcoes.fundoPreto = true;
if (q.has("mapa")) void api.abrirPorUrl(q.get("mapa")!, q.get("rede") || undefined);
if (q.has("exemplo")) void api.abrirExemplo();
if (q.has("corpus")) void fetch(import.meta.env.BASE_URL + "exemplos/corpus.txt").then((r) => r.text()).then((t) => api.criarDeTexto(t, "corpus.txt"));

if (q.has("oa")) void fetch(import.meta.env.BASE_URL + "exemplos/" + (["acoplamento", "cocitacao"].includes(q.get("oa") || "") ? "openalex-teste-refs.json" : "openalex-teste.json")).then((r) => r.text()).then((t) => {
  const regs = lerJsonApi(t);
  if (regs) (window as any).__constelacao.criarDeRegistros(regs, (q.get("oa") || "termos") as never, "openalex-teste.json");
});
