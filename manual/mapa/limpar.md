---
title: Renomear, mesclar e excluir
---

# Renomear, mesclar e excluir

Dados bibliográficos chegam sujos: a mesma palavra-chave em duas grafias, autores com nomes parecidos, termos genéricos que não dizem nada. O LitSpace permite limpar o mapa pela interface, item a item, com desfazer.

No laboratório abaixo, clique em um item do mapa para abrir as ações. Tudo o que você fizer recalcula pesos, ligações, clusters e posições — e **Desfazer** recupera o estado anterior (até **Ctrl+Z** funciona no aplicativo).

<div class="lab">
  <p class="lab-intro">Laboratório ao vivo · palavras-chave · top 30 · mínimo 1 · edição real do mapa com histórico</p>
</div>

<LabEditar />

## Renomear

Renomear troca o rótulo de um item e mantém as ligações exatamente como estavam. Use para corrigir acentuação, capitalização ou padronizar um nome. No campo **Renomear item**, digite o novo nome e clique em **Renomear** (ou pressione Enter).

Renomear não junta itens. Se dois itens acabam com nomes iguais ou muito parecidos, o LitSpace mostra um aviso antes de concluir:

- **Nome idêntico.** Já existe um item com esse nome.
- **Singular/plural.** "jogo" e "jogos", "professor" e "professores".
- **Um nome contém o outro.** "educação" e "educação matemática".
- **Grafia muito parecida.** Diferença de uma ou duas letras, ou letras trocadas.

No aviso, você escolhe entre **Mesclar com o item existente** (une os dois de verdade, mantendo um só) ou **Só renomear** (mantém os dois separados, mesmo com nomes parecidos). Só renomear é raro: na dúvida, mesclar evita dois nós repetidos.

## Mesclar

Mesclar dois itens une os documentos dos dois, soma os pesos e recalcula as ligações a partir da união — não é uma média das ligações antigas:

- O item resultante passa a aparecer em todos os documentos em que qualquer um dos dois aparecia.
- As ligações com outros itens são recontadas por esses documentos.
- O rótulo pode ser escolhido entre os dois (ou um novo, se você renomear antes).
- Se o item era um cluster sozinho, o número de clusters cai.

Há dois caminhos: no aviso de nome parecido, o botão **Mesclar com…**; ou, na lista **Mesclar com outro item**, escolher o item e clicar em **Mesclar os dois**. Use o segundo para juntar variantes que não soam parecidas na superfície, mas são o mesmo conceito.

## Excluir

**Excluir do mapa** remove o item do desenho e todas as suas ligações. Os documentos continuam no corpus e continuam contando para os outros itens. É o equivalente manual de uma exclusão de vocabulário — com a diferença de que vale só para o mapa atual.

Use excluir para:

- Termos genéricos que escaparam dos filtros ("ensino", "dados").
- Rótulos de uma coleta anterior que não fazem parte deste recorte.
- Nomes de autores ou países com erro irrecuperável.

## Desfazer e refazer

Toda ação entra no histórico: renomear, mesclar, excluir, girar, espelhar, reagrupar, atualizar layout e até trocar de análise. Os botões **↶ Desfazer** e **↷ Refazer** ficam no topo do laboratório e na fita superior do aplicativo, com atalhos **Ctrl+Z** (Cmd+Z no Mac) e **Ctrl+Shift+Z**. O histórico é da sessão; fechar o projeto depois não mantém a pilha de desfazer.

## Edição manual ou vocabulário

As duas ferramentas resolvem problemas diferentes:

| Situação | Ferramenta |
|---|---|
| Variantes que se repetem em todos os mapas | [Vocabulário](../ajustes/vocabulario) (apelidos e exclusões), no assistente Criar |
| Ajuste pontual neste mapa | Renomear, mesclar, excluir na interface |
| Termo ruim que só existe num arquivo específico | Excluir do mapa |
| Refazer o mapa com outros filtros | [Aba Análise](../ajustes/analise) — a edição manual não sobrevive a isso |

Quando o mapa é recriado pela aba Análise, o LitSpace preserva o que dá para recalcular (filtros, opções visuais, nomes de cluster), mas as renomeações e mesclagens manuais não são reaplicadas. Por isso, para limpeza permanente, prefira o vocabulário; deixe a edição manual para os retoques finais antes de exportar.

## Cuidado com o que você apaga

Limpeza é uma decisão analítica e deve aparecer no método. Se você mesclou "problem solving" e "problem-solving", ou excluiu "teaching", isso muda contagens e ligações. A [receita do mapa](../exportar/exportar) registra os filtros e o vocabulário — cite também as edições manuais relevantes no texto.
