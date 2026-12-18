<script setup lang="ts">
import { computed, ref } from "vue";
import { detectarFormato, lerRegistros, type FormatoBib } from "@core/bibliografia";
import { lerJsonApi } from "@core/apis";

const exemplos: { id: string; rotulo: string; texto: string }[] = [
  {
    id: "scopus",
    rotulo: "Scopus (CSV)",
    texto: `Authors,Author full names,Title,Abstract,Author Keywords,Index Keywords,Source title,Year,Cited by,DOI,References
"Silva A., Souza B.","Silva, Ana; Souza, Bruno","Graphs in the classroom","We study graphs with students.","graphs; teaching","education","Revista de Ensino",2021,12,10.1000/exemplo1,"Souza B (2019), Teaching graphs, Revista de Ensino"
"Silva A.","Silva, Ana","Visualizing data","Data visualization in school.","graphs; data visualization","education","Revista de Ensino",2022,4,10.1000/exemplo2,"Souza B (2019), Teaching graphs, Revista de Ensino"`,
  },
  {
    id: "wos",
    rotulo: "Web of Science",
    texto: `PT\tAU\tTI\tSO\tPY\tTC\tDE\tAB\tCR
J\tLima, C.\tModeling in science class\tScience & Education\t2020\t7\tmodeling; teaching\tStudents build models.\tLima C (2018), Modeling, Science & Education
J\tLima, C.; Rocha, D.\tModels and graphs\tScience & Education\t2022\t3\tmodeling; graphs\tModels and graphs in class.\tLima C (2018), Modeling, Science & Education`,
  },
  {
    id: "ris",
    rotulo: "RIS",
    texto: `TY  - JOUR
TI  - Graphs and teaching
AU  - Costa, Marina
KW  - graphs
KW  - teaching
JO  - Revista de Ensino
PY  - 2021
ER  - 
TY  - JOUR
TI  - Data visualization in school
AU  - Costa, Marina
AU  - Alves, Pedro
KW  - data visualization
KW  - teaching
JO  - Revista de Ensino
PY  - 2023
ER  - `,
  },
  {
    id: "openalex",
    rotulo: "OpenAlex (JSON)",
    texto: `{"results":[{"id":"https://openalex.org/W1","display_name":"Graphs in the classroom","publication_year":2021,"cited_by_count":12,"authorships":[{"author":{"display_name":"Ana Silva"}},{"author":{"display_name":"Bruno Souza"}}],"keywords":[{"display_name":"graphs"},{"display_name":"teaching"}],"primary_location":{"source":{"display_name":"Revista de Ensino"}},"referenced_works":["https://openalex.org/W9"]}]}`,
  },
  {
    id: "crossref",
    rotulo: "Crossref (JSON)",
    texto: `{"message":{"items":[{"title":["Modeling in science class"],"author":[{"given":"Carla","family":"Lima"}],"subject":["modeling","teaching"],"container-title":["Science & Education"],"issued":{"date-parts":[[2020]]},"is-referenced-by-count":7,"DOI":"10.1000/exemplo3","reference":[{"unstructured":"Lima C (2018), Modeling, Science & Education"}]}]}}`,
  },
  {
    id: "texto",
    rotulo: "Texto (um documento por linha)",
    texto: `A aprendizagem de gráficos no ensino médio
Modelagem matemática e formação de professores
Visualização de dados na educação básica`,
  },
];

const texto = ref(exemplos[0].texto);
const exemploAtivo = computed(() => exemplos.find((e) => e.texto === texto.value)?.id ?? "");

const rotuloFormato: Record<FormatoBib, string> = {
  "scopus-csv": "Scopus (CSV)",
  "wos-tab": "Web of Science",
  ris: "RIS",
  corpus: "Texto com um documento por linha",
};

const resultado = computed(() => {
  const t = texto.value.trim();
  if (!t) return null;
  if (t.startsWith("{") || t.startsWith("[")) {
    try {
      const j = JSON.parse(t);
      const regs = lerJsonApi(t);
      if (regs) {
        const tipo = Array.isArray(j?.results) ? "OpenAlex (JSON)" : Array.isArray(j?.message?.items) ? "Crossref (JSON)" : "JSON de API";
        return { rotulo: tipo, registros: regs, erro: "", descricao: "Arquivo JSON salvo da API, como o LitSpace espera." };
      }
      return { rotulo: "JSON não reconhecido", registros: null, erro: "O JSON não tem results (OpenAlex) nem message.items (Crossref).", descricao: "" };
    } catch {
      return { rotulo: "JSON inválido", registros: null, erro: "O texto começa com { ou [, mas o JSON não pôde ser lido.", descricao: "" };
    }
  }
  const f = detectarFormato(t);
  if (f === "corpus") {
    const linhas = t.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    return { rotulo: rotuloFormato.corpus, registros: null, erro: "", descricao: `Texto corrido: ${linhas.length} linha(s), cada uma tratada como um documento para a análise de termos.` };
  }
  const regs = lerRegistros(t, f);
  if (!regs.length) return { rotulo: rotuloFormato[f], registros: null, erro: "O formato foi reconhecido, mas nenhum registro foi lido. Confira o cabeçalho e as colunas.", descricao: "" };
  return { rotulo: rotuloFormato[f], registros: regs, erro: "", descricao: "Formato reconhecido pelo conteúdo do arquivo." };
});

const previa = computed(() => {
  const r = resultado.value;
  if (!r?.registros) return [];
  return r.registros.slice(0, 3).map((x) => ({
    titulo: x.titulo || "(sem título)",
    autores: x.autores.length ? x.autores.join("; ") : "—",
    ano: x.ano ?? "—",
    fonte: x.fonte || "—",
    palavras: x.palavrasAutor.length + x.palavrasIndice.length,
    refs: x.referencias?.length ?? 0,
    citacoes: x.citacoes,
  }));
});
const comRefs = computed(() => resultado.value?.registros?.filter((r) => (r.referencias?.length ?? 0) > 0).length ?? 0);
const linhasTexto = computed(() => texto.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 5));

function usar(e: (typeof exemplos)[number]) {
  texto.value = e.texto;
}
</script>

<template>
  <div class="lab lab-formato">
    <div class="formato-exemplos lab-grupo" role="group" aria-label="Exemplos de formato">
      <button
        v-for="e in exemplos"
        :key="e.id"
        type="button"
        class="lab-chip"
        :class="{ ativo: exemploAtivo === e.id }"
        :aria-pressed="exemploAtivo === e.id"
        @click="usar(e)"
      >
        {{ e.rotulo }}
      </button>
    </div>

    <label class="formato-campo">
      <span class="lab-rot">Cole um trecho do seu arquivo</span>
      <textarea v-model="texto" rows="9" spellcheck="false" aria-label="Trecho do arquivo para reconhecer o formato"></textarea>
    </label>

    <div v-if="resultado" class="formato-resultado" aria-live="polite">
      <template v-if="resultado.erro">
        <p class="formato-erro"><strong>{{ resultado.rotulo }}</strong> — {{ resultado.erro }}</p>
      </template>
      <template v-else>
        <p class="formato-detectado">
          <span class="lit-kicker">Formato reconhecido</span>
          <strong>{{ resultado.rotulo }}</strong>
          <span v-if="resultado.registros" class="formato-contagem">
            {{ resultado.registros.length }} documento{{ resultado.registros.length === 1 ? "" : "s" }} lido{{ resultado.registros.length === 1 ? "" : "s" }}
            <template v-if="resultado.registros.length"> · {{ comRefs }} com referências</template>
          </span>
          <span v-else class="formato-contagem">{{ resultado.descricao }}</span>
        </p>

        <div v-if="previa.length" class="formato-tabela-area">
          <table class="formato-tabela">
            <thead>
              <tr>
                <th>Título</th>
                <th>Autores</th>
                <th>Ano</th>
                <th>Fonte</th>
                <th>Palavras</th>
                <th>Refs.</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(l, k) in previa" :key="k">
                <td>{{ l.titulo }}</td>
                <td>{{ l.autores }}</td>
                <td>{{ l.ano }}</td>
                <td>{{ l.fonte }}</td>
                <td>{{ l.palavras }}</td>
                <td>{{ l.refs }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="resultado.rotulo.startsWith('Texto')" class="formato-linhas">
          <span class="lab-detalhe-rot">Primeiras linhas</span>
          <p v-for="(l, k) in linhasTexto" :key="k">{{ l }}</p>
        </div>
      </template>
    </div>
  </div>
</template>
