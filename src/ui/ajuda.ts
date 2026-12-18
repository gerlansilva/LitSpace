import { faixaPontuacao } from "./desenho";
import type { Estado } from "./estado";
import { estatisticas } from "../core/leitura";
import { receitaDoMapa } from "./receita";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Texto "como ler este mapa", adaptado à aba e aos dados atuais. */
export function textoLeitura(e: Estado): string {
  const m = e.mapa;
  if (!m) return "<p>Abra ou crie um mapa para ver como lê-lo.</p>";
  const o = e.opcoes;
  const st = estatisticas(m);
  const peso = o.peso && m.nomesPesos.includes(o.peso) ? o.peso : m.nomesPesos[0] ?? "peso";
  const f = e.aba === "sobreposicao" ? faixaPontuacao(m, o) : null;
  const pont = o.pontuacao && m.nomesPontuacoes.includes(o.pontuacao) ? o.pontuacao : m.nomesPontuacoes[0];
  const partes: string[] = [];
  const tipo = m.config?.analise;
  if (tipo === "acoplamento") partes.push(`<h4>Este é um mapa de acoplamento bibliográfico</h4><ul><li>Cada círculo é um <b>documento</b>. Dois documentos ficam próximos e ligados quando <b>citam as mesmas referências</b>: a força do link é o número de referências em comum.</li><li>Mostra a <b>frente de pesquisa atual</b>: documentos que partem das mesmas fontes tratam de temas parecidos, mesmo sem se citarem.</li><li>Só entram documentos que trazem a lista de referências e atingem o mínimo de citações.</li></ul>`);
  if (tipo === "paises" || tipo === "instituicoes") partes.push(`<h4>Este é um mapa de coautoria de ${tipo === "paises" ? "países" : "instituições"}</h4><ul><li>Cada círculo é ${tipo === "paises" ? "um <b>país</b>" : "uma <b>instituição</b>"}; o tamanho indica quantos documentos tem. Duas unidades ficam ligadas quando <b>assinam documentos juntas</b>, e a linha é mais grossa quanto mais documentos em coautoria. Para ver a colaboração em diagrama de cordas, abra <b>Métricas</b> na barra do mapa.</li></ul>`);
  if (tipo === "cocitacao") partes.push(`<h4>Este é um mapa de cocitação</h4><ul><li>Cada círculo é uma <b>referência citada</b> pelos documentos do conjunto. Duas referências ficam próximas e ligadas quando <b>são citadas juntas</b> nos mesmos documentos.</li><li>Os clusters mostram as <b>bases intelectuais</b> do campo: as obras que os autores costumam citar em conjunto.</li><li>O tamanho é o número de documentos que citam a referência.</li></ul>`);
  const receita = receitaDoMapa(e);
  if (receita.html) partes.push(receita.html);
  partes.push(`<h4>O que é cada elemento</h4><ul>
    <li><b>Círculo = item</b> (${st.itens} no total). Quanto maior o círculo e o texto, maior o <b>${esc(peso)}</b> do item.</li>
    <li><b>Posição e distância:</b> itens próximos têm relação forte entre si (aparecem juntos nos mesmos documentos, ou citam as mesmas fontes); itens distantes se relacionam pouco. Os eixos não têm significado e o mapa pode ser girado ou espelhado sem mudar a leitura.</li>
    <li><b>Linhas</b> ligam itens que ocorrem juntos; linhas mais grossas indicam relação mais forte. Há ${st.links} ligações, e o mapa mostra as ${Math.min(st.links, o.linhasMax)} mais fortes.</li></ul>`);
  if (e.aba === "rede") {
    partes.push(`<h4>Cores nesta aba (Rede)</h4><ul><li>A cor indica o <b>cluster</b>: grupos de itens muito conectados entre si, encontrados por modularidade. Há ${st.clusters} clusters. Dê um clique na legenda para isolar um, ou duplo clique para renomeá-lo.</li>
      <li>As áreas suaves atrás dos círculos delimitam cada cluster. Linhas cinza ligam clusters diferentes.</li></ul>`);
  } else if (e.aba === "sobreposicao") {
    partes.push(`<h4>Cores nesta aba (Sobreposição)</h4><ul><li>A cor mostra a pontuação <b>${esc(pont ?? "—")}</b>${f ? `, de ${f.min.toLocaleString("pt-BR")} (início da escala) a ${f.max.toLocaleString("pt-BR")} (fim)` : ""}.</li>
      <li>Para <i>Ano médio de publicação</i>, as cores do fim da escala (mais claras na escala Maré) são temas mais recentes. Para <i>Citações médias</i>, são temas mais citados.</li>
      <li>A posição continua a mesma da aba Rede: só a cor muda.</li></ul>`);
  } else {
    partes.push(`<h4>Cores nesta aba (Densidade)</h4><ul><li>A cor mostra a <b>densidade de itens</b> numa região: da cor mais escura da escala (poucos itens, de pouco peso) à mais clara (muitos itens, de muito peso).</li>
      <li>As regiões mais claras são os temas centrais; as mais escuras são periféricas.</li></ul>`);
  }
  partes.push(`<h4>Corrigir a rede</h4><ul><li>Clique em um item para abrir os detalhes: use os ícones para renomear, mesclar sinônimos, trocar de cluster ou excluir o item da rede.</li>
    <li>Na <b>Tabela</b> (tecla T), edite o nome, o cluster, mescle ou exclua direto nas linhas. O mapa, os detalhes e as métricas são atualizados na hora.</li>
    <li>Ao renomear para um nome igual ou parecido com outro item, o LitSpace mostra o efeito de cada escolha: <b>mesclar</b> une os documentos e recalcula links, pesos e análises; <b>só renomear</b> mantém os dois separados e não muda número nenhum.</li>
    <li>As correções valem só para esta rede (o corpus não é alterado) e entram no histórico: Ctrl+Z desfaz e Ctrl+Shift+Z refaz.</li></ul>`);
  partes.push(`<h4>Cuidados</h4><ul><li>O mapa descreve <b>co-ocorrência</b>, não causa nem qualidade.</li>
    <li>Uma amostra pequena ou termos genéricos distorcem os grupos; use a frequência mínima e mescle sinônimos para limpar.</li>
    <li>Em mapas de coautoria, países e instituições, cada documento conta uma vez por item (salvo se a receita indicar contagem fracionada): o número do item é o de documentos em que ele aparece, não o total de menções.</li></ul>`);
  return partes.join("");
}
