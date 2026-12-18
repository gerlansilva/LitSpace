---
title: Vocabulário
---

# Vocabulário: apelidos e exclusões

Antes de contar itens, o LitSpace passa o texto por um vocabulário opcional com duas listas: **apelidos**, que juntam variantes do mesmo termo num único item, e **termos a excluir**, que removem ruído do mapa. As duas listas ficam salvas e valem para os próximos mapas criados a partir de documentos.

O laboratório abaixo aplica o vocabulário de verdade sobre a amostra de palavras-chave. Digite nas caixas ou clique nos exemplos: o mapa, o número de itens e as ligações mudam na hora.

<div class="lab">
  <p class="lab-intro">Laboratório ao vivo · palavras-chave · mínimo 2 · máximo 120 · 242 documentos</p>
</div>

<LabVocabulario />

## Apelidos

Cada linha define um grupo: o nome principal vem primeiro, seguido das variantes separadas por `#`.

```text
Mathematical working space#Mathematical working spaces#MWS
Educação Estatística#Statistics Education#educacao estatistica
```

Tudo o que casar com qualquer variante passa a ser contado e exibido com o **nome principal** (tudo o que vem antes do primeiro `#`). A comparação ignora maiúsculas, acentos e espaços repetidos, então `educacao estatistica` casa com `Educação Estatística`.

Apelidos funcionam para palavras-chave, autores e termos. É a forma correta de resolver singular/plural, traduções e abreviações — sem precisar mesclar item por item depois.

No exemplo do laboratório, aplicar `Mathematical working space#Mathematical working spaces` junta as duas grafias num item só: o peso e as ligações são recontados a partir dos documentos de ambas.

## Termos a excluir

Um termo por linha. O asterisco `*` funciona como curinga:

| Padrão | Casa com |
|---|---|
| `teaching` | exatamente "teaching", ignorando maiúsculas, acentos e espaços repetidos |
| `teaching*` | termos que **começam** com "teaching" (teaching, teaching methods…) |
| `*mente` | termos que **terminam** com "mente" |
| `*meio*` | termos que **contêm** "meio" em qualquer posição |
| `dados*` | dados, dados abertos, dados educacionais… |

As exclusões valem para o mapa inteiro: o termo sai da lista de itens, e os documentos deixam de gerar ligações por meio dele. Cuidado com curingas amplos: `*ção*` pode apagar metade da rede. A exclusão é testada sobre o nome principal — se você criou um apelido, exclua pelo principal.

Linhas que começam com `//` são comentários e não são aplicadas.

## Onde o vocabulário é aplicado

O vocabulário atua **antes da contagem**, tanto no assistente **Criar** quanto na aplicação dos filtros da aba Análise:

1. O texto de cada documento (palavras-chave, autores ou termos extraídos) é normalizado e mapeado para o nome principal.
2. Os termos que casam com alguma exclusão são descartados.
3. Só então ocorrências, ligações, pesos e clusters são calculados.

Por isso um apelido pode fazer um item passar do mínimo de ocorrências (ao somar variantes), e uma exclusão pode fazer um item cair abaixo do mínimo.

## Vocabulário ou edição manual

| | Vocabulário | [Editar o mapa](../mapa/limpar) |
|---|---|---|
| Alcance | Todos os mapas e reanálises | Só o mapa atual |
| Quando atua | Antes da contagem | Depois do mapa pronto |
| Persistência | Salvo no navegador | Sessão e histórico de desfazer |
| Uso típico | Variantes, traduções, ruído recorrente | Retoque pontual, teste rápido |

Para testes rápidos, a edição manual é imediata; para o trabalho que vai para o artigo, prefira o vocabulário e registre as listas no método. A [receita do mapa](../exportar/exportar) inclui o vocabulário quando ele está ativo.

## Dicas de curadoria

- Comece pelo mapa sem vocabulário e anote os problemas: variantes, ruído, termos genéricos.
- Trate primeiro os plurais e as traduções com apelidos; depois, o ruído com exclusões.
- Evite excluir um termo só porque ele é frequente: frequência alta pode ser justamente o tema central.
- No caso de autores, use apelidos para variantes de nome (sobrenome + inicial) e confira se não está juntando homônimos.
