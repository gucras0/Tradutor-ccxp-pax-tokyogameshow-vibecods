# Prova de uma página (FIM-PROVA)

Critério fechado pra conferir UMA página traduzida no modo
juramentado, localmente, sem gastar chave. Passar aqui **não**
aprova tradução juramentada; reprovar aqui reprova a página até
corrigir ou conferir com o original ao lado.

## Critérios

1. **Marcador** — `<!-- página N -->` presente.
2. **Números** — números, dados (2d6+2) e datas do original
   presentes, contados por ocorrência (2x no original pede 2x).
3. **Negações** — negação do original não sumiu (original nega,
   tradução com zero negação = suspeita de inversão de sentido).
4. **Glossário** — termos obrigatórios usados, sem variante
   proibida/rejeitada.
5. **Nomes** — nomes próprios e siglas do original preservados
   (termo de glossário é conferido pelo critério 4, não aqui).
6. **Traduzido de verdade** — sem cópia longa do original, sem
   resíduo em inglês, sem tradução curta demais.
7. **Estrutura** — títulos, listas e tabelas preservados.
8. **Disclaimer exato** — o laudo traz o texto único
   `SWORN_DISCLAIMER` (assets/api.js), sem variante.
9. **Humano** — checklist do auditor completo, conferindo com o
   original ao lado. Sem isso, não há prova — só triagem.

## Como rodar

`proofCheckOnePage({source, translation, glossary, targetLanguage,
page, disclaimer, auditorComplete})` em `assets/api.js` devolve
`{ok, checks, issues, disclaimer}`. Teste:
`tests/fim-prova-1195.test.mjs`.

## Limite honesto

Contagem local aponta suspeita, não sentido: negação pode mudar de
lugar legitimamente, nome pode ter forma consagrada na língua-alvo,
número pode vir por extenso. Achado = conferir, não condenar. E
nenhum critério daqui substitui o Tradutor Público e Intérprete
Comercial (TPIC): fé pública é ato pessoal dele.
