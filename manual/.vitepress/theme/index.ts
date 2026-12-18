import DefaultTheme from "vitepress/theme";
import type { Theme } from "vitepress";
import { h } from "vue";
import "./style.css";

import LabMapa from "./components/LabMapa.vue";
import LabPeriodo from "./components/LabPeriodo.vue";
import LabVocabulario from "./components/LabVocabulario.vue";
import LabForca from "./components/LabForca.vue";
import LabPicos from "./components/LabPicos.vue";
import LabQualidadePontes from "./components/LabQualidadePontes.vue";
import LabComparar from "./components/LabComparar.vue";
import LabMetricas from "./components/LabMetricas.vue";
import LabExportar from "./components/LabExportar.vue";
import LabAtalhos from "./components/LabAtalhos.vue";
import LabFormato from "./components/LabFormato.vue";
import LabHotspots from "./components/LabHotspots.vue";
import LabEditar from "./components/LabEditar.vue";
import LabGlossario from "./components/LabGlossario.vue";
import LabElementosRede from "./components/LabElementosRede.vue";
import LabFamilias from "./components/LabFamilias.vue";
import LabTempo from "./components/LabTempo.vue";
import LabColaboracao from "./components/LabColaboracao.vue";
import LabClustersSeparados from "./components/LabClustersSeparados.vue";
import LabTabela from "./components/LabTabela.vue";

export default {
  extends: DefaultTheme,
  Layout: () => {
    return h(DefaultTheme.Layout, null, {});
  },
  enhanceApp({ app }) {
    app.component("LabMapa", LabMapa);
    app.component("LabPeriodo", LabPeriodo);
    app.component("LabVocabulario", LabVocabulario);
    app.component("LabForca", LabForca);
    app.component("LabPicos", LabPicos);
    app.component("LabQualidadePontes", LabQualidadePontes);
    app.component("LabComparar", LabComparar);
    app.component("LabMetricas", LabMetricas);
    app.component("LabExportar", LabExportar);
    app.component("LabAtalhos", LabAtalhos);
    app.component("LabFormato", LabFormato);
    app.component("LabHotspots", LabHotspots);
    app.component("LabEditar", LabEditar);
    app.component("LabGlossario", LabGlossario);
    app.component("LabElementosRede", LabElementosRede);
    app.component("LabFamilias", LabFamilias);
    app.component("LabTempo", LabTempo);
    app.component("LabColaboracao", LabColaboracao);
    app.component("LabClustersSeparados", LabClustersSeparados);
    app.component("LabTabela", LabTabela);
  },
} satisfies Theme;
