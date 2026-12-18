---
title: Documentos, itens e ligações
---

# Documentos, itens e ligações

Todo mapa do LitSpace é feito de três peças: **documentos**, **itens** e **ligações**. Entender como elas se relacionam é o que separa "olhar um emaranhado colorido" de ler a rede.

- Um **documento** é um registro do corpus — um artigo, capítulo, livro ou anotação.
- Um **item** é o que vira nó no mapa: um autor, uma palavra-chave, um país, uma instituição, um documento (no acoplamento) ou uma referência citada (na cocitação).
- Uma **ligação** é a relação entre dois itens, medida por uma **força**. A espessura da linha é proporcional a essa força.

## O item e seus pesos

Cada item acumula pesos. O primeiro deles — **Documentos**, na maioria das análises — define o tamanho do círculo e do rótulo. No acoplamento, os pesos são *Citações* e *Referências*; na cocitação, *Citações*, o número de documentos do corpus que citam a referência.

Clique em qualquer item do mapa abaixo para abrir seus pesos, seu cluster e os documentos em que aparece. Repare que itens mais citados dentro do mesmo tema nem sempre são os mais frequentes no corpus: peso e centralidade são coisas diferentes.

<LabMapa
  analise="palavras-chave"
  :analises="['palavras-chave']"
  :min="3"
  :max-itens="45"
  :mostrar-max="true"
  :mostrar-clusters="true"
  :mostrar-detalhe="true"
  :altura="500"
/>

## A ligação e sua força

Na coocorrência e na coautoria, a força padrão é a **contagem**: o número de documentos em que os dois itens aparecem juntos. Se "problem solving" e "mathematics education" aparecem em 9 documentos ao mesmo tempo, a ligação entre eles tem força 9.

O painel de detalhes de um item lista seus vizinhos mais fortes em ordem decrescente. É o jeito mais rápido de conferir por que dois itens estão próximos no desenho: normalmente há uma ligação forte ou um caminho curto de ligações fortes entre eles.

| Análise | Itens | Força da ligação |
|---|---|---|
| Coautoria | autores | documentos escritos em conjunto |
| Coautoria de países | países | documentos em coautoria entre eles |
| Coautoria de instituições | instituições | documentos em coautoria entre elas |
| Palavras-chave (autor + índice) | palavras-chave | documentos em que aparecem juntas |
| Palavras-chave do autor | palavras-chave dos autores | idem |
| Termos de título e resumo | termos de 1 a 3 palavras | documentos em que aparecem juntos |
| Acoplamento bibliográfico | documentos do corpus | referências citadas em comum |
| Cocitação | referências citadas | documentos do corpus que citam as duas |

A tabela acima reúne as análises mais usadas. O LitSpace tem **cinco famílias** e **19 unidades** — inclusive a **Citação direta**, que liga documentos do corpus que se citam, e as unidades agregadas de acoplamento e cocitação por fontes, autores, instituições e países. A lista completa, com o que cada relação significa, está em [Famílias de análise e unidades](./analises-unidades).

## O que muda de análise para análise

O motor é o mesmo; muda o que conta como item. Em **acoplamento bibliográfico** (Kessler, 1963), os itens são os próprios documentos e a força entre dois deles é quantas referências compartilham. Em **cocitação** (Small, 1973), os itens são as referências citadas e a força é quantos documentos do corpus citam as duas. Por isso essas duas análises precisam das referências na base, e o mínimo vira *citações mínimas*.

No mapa ao vivo abaixo, troque entre acoplamento e cocitação. Os rótulos passam a ser documentos (Sobrenome, ano) ou referências, e o número de clusters e ligações muda por completo.

<LabMapa
  analise="acoplamento"
  :analises="['acoplamento', 'cocitacao', 'termos']"
  :min="2"
  :max-itens="50"
  :mostrar-max="true"
  :mostrar-detalhe="true"
  :altura="470"
/>

## O que não vira item

Alguns registros ficam fora do mapa de propósito:

- Itens abaixo do **mínimo de ocorrências**.
- Excedentes do **máximo de itens** (ficam os de maior peso).
- Termos removidos pelo **vocabulário**.
- Itens fora do **recorte de período**.
- Na coautoria, documentos com mais de 25 autores são ignorados.
- Com **Só o maior conjunto** ligado, itens sem nenhuma ligação ao grupo principal.

Nas análises de texto, cada documento contribui uma vez por item (contagem binária). Repetições da mesma palavra-chave no mesmo artigo não inflam o peso.

## Próximo passo

Com documentos, itens e ligações claros, o passo seguinte é entender por que uma ligação pesa mais do que outra — e o que a normalização faz com esses números: [Força e normalização](./forca-normalizacao).
