# Protocolo de campo — Sala de Agentes e Tradutor

Versão do protocolo: 1
Data de registro: 2026-12-11
Estado: pré-registro. Nenhum limiar abaixo está medido; valor sem medição fica
"a fixar antes, pelo Gustavo, datado, neste arquivo" antes da rodada.

## Regra-mãe

Decidir, antes de testar, o que conta como fracasso. Limiar escrito depois de
ver o resultado reprova a leitura da rodada: vira justificativa, não prova.
Consenso de IA não é prova. CI verde não é campo Android. n=1 é sinal, não taxa.

## Ranking das habilidades que mais faltam (Parte 1, 11/12/2026)

Parecer externo auditado como método, não como prova de campo:

1. Estatística com n pequeno e desenho de protocolo — prova que fecha:
   protocolo datado (pergunta, unidade, limiar antes, regra de parada) e
   piloto capaz de reprovar alguma coisa.
2. Persistência no navegador (IndexedDB, migração, transação atômica,
   despejo, Retomar) — prova: fixture de banco antigo, aba morta entre
   gravações, apagar modelo sem apagar livro/chave.
3. Cota, fetch, retry e idempotência — prova: contador bate com o painel do
   provedor em rodada com teto declarado; falha de rede aparece na tela.
4. Acessibilidade como tarefa completa (leitor de tela, baixa visão, RTL com
   número, fontes difíceis, quem não entende "chave de API") — prova: uma
   sessão real por grupo, tarefa concluída ou não.
5. Pipeline de PDF (extração, OCR, ordem, tabela, diagramação) — prova:
   amostra sorteada de PDFs públicos, estratos, rejeições contadas, critério
   de reprovação na hora.

Não estudar agora: WebGPU em profundidade sem medição local útil; Java no
cliente sem servidor; treino/ajuste fino de modelo; framework/build novo antes
de teste de persistência verde; blockchain/criptografia de chave/anonimização
sofisticada (não guardar chave, conteúdo nem identificador pessoal).

## Campos obrigatórios de cada rodada

- protocol_id, schema_version, consent_version (registro sem os três não
  entra na contagem/exportação; aparece como "versão anterior").
- Pergunta única; unidade de análise (tarefa, PDF ou pessoa); n mínimo.
- Limiar de passagem escrito e datado antes; condição de parada do teste
  (não do projeto); frases proibidas da rodada.
- Contadores locais sem vigilância: gerados/enviados/com desfecho/pending,
  sem chave, texto, nome de livro ou conversa; DNT/GPC ativos impedem gravar;
  pessoa vê, exporta e apaga. Contador não prova o que a empresa cobrou.
- Pending = intent sem desfecho: gasto presumido em linha separada
  ("desfecho desconhecido"), nunca reembolso inventado.

## Pass/fail escritos antes (exemplos vigentes)

- Estatística: protocolo publicado antes da primeira sessão; rodada aceita
  ou reprova pelo limiar fixado.
- Persistência: aba morta no meio de uma parte; Retomar não repete página
  já confirmada. Um regasto de confirmada é vermelho.
- Cota: contador local igual/maior que chamadas enviadas e conferido com o
  painel do provedor após a atualização dele; teto N declarado antes.
- Acessibilidade/pessoa de fora: tarefa concluída sem ajuda ou não concluída;
  ajuda invalida a tarefa.
- PDF aleatório: página perdida, duplicada ou fora de ordem reprova na hora;
  número/nome/data/moeda trocado reprova; rejeições contadas com motivo.

## Denominador explícito (parte 7, 11/12/2026)

Toda rodada registra iniciou/completou/abandonou/recusou no ledger
local opt-in (enum fechado, sem conteúdo, DNT/GPC zero escrita).
Abandono, recusa e fechamento sem evento são categorias — missing
não é sucesso. Taxa sem denominador é frase proibida.

## Frases proibidas sem prova datada, n declarado e gabarito

"O projeto é acessível." "O Tradutor preserva qualquer PDF."
"A Sala economiza cota." "Funciona em qualquer aparelho."
"Ganha da IA sozinha." "Ninguém perde cota." "O local traduz bem."

## Limites honestos

Android/moto g15, pessoa de fora, PDF aleatório, modelo local útil em
português e provedores sem campo seguem não provados até evidência.
Este arquivo não resolve qualidade, campo nem debate; sem ele, nenhum teste
de campo tem leitura honesta.
