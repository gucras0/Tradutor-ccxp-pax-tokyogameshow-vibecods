# G31 → G32 → G33 → G34 → G35 — portão da cadeia LaTeX/gráfica

Patch externo auditado em 26/12/2026 (sugerido não é aprovado nem
provado; Gustavo decide). O histórico G0 não é apagado. Para a cadeia
nova, `Pronto = G31.pass && G32.pass && G33.pass && G34.pass && G35.pass`, com evidência
ausente bloqueando — não medido nunca vira aprovado.

## G31 — IA + firewall + LaTeX IR

`assets/latex-ir.js`: Qwen só sugere campos semânticos
(`latex`, `mathKind`, `latexConfidence`, `source`, `provenance`);
geometria (`bbox`, `lineBoxes`, máscara) nunca vem do modelo.
Detector determinístico: delimitadores e comandos matemáticos são
matemática; preço (`$10`) é texto; `x = 10` é incerto e não é
destruído. Sanitizador por allowlist de comandos/ambientes;
`\input`, `\write18`, `\href` e afins bloqueiam. Compositores
(`latex-pr1-pr2.js`, `latex-export.js`) renderizam texto escapado e
matemática preservada pela mesma IR.

## G32 — composição + PDF

Exige `.tex` válido, PDF realmente criado com bytes medidos, páginas
de entrada e do PDF medidas e iguais, sem overflow e sem fonte
ausente — cada item provado, não presumido.

## G33 — arte final

Exige preflight, raster QC, sangria, TrimBox/BleedBox e campo móvel.
`mobileField` diferente de `true` mantém bloqueado
(`g33-mobile-nao-provado`): teste de desktop/CI não é prova de
Moto G15. Compilador LaTeX real no aparelho segue NÃO PROVADO.

`assets/gates-g31-g33.js` é puro: não publica, não fecha ticket e
não inventa medição.

## G34 — publicação verificada

Actions e Pages provados no mesmo commit (`commitSha` igual nos
três) e versão remota igual à esperada. CI local verde não prova
remoto; SHA divergente ou não medido bloqueia.

## G35 — campo real e decisão

Aparelho nomeado, campo frio, página limpa conferida e palavra do
Gustavo. IA nunca fecha este gate nem ticket.

## Delta v1.2.89 — ledger com carimbos e config fail-closed

Pacote externo de 5 módulos comparado com a v1.2.88: não aplicado
como está (duplicaria `latex-ir`/`gates`). Delta: `assets/config-decisoes.js`
(decisões/limiares `null` = cadeira do Gustavo vazia; `null` nunca
vira PASS) e `criarLedgerGates` em `assets/gates-g31-g33.js` —
cada PASS carrega `codeSha` + `inputHash` + `limiaresUsados` iguais
aos pré-registrados; evidência velha e limiar pós-hoc bloqueiam.
Escopo `lab` compila mas não alimenta arte final/campo. Ordem de
publicação é ENTRADA do G34: o ledger confere, nunca publica.
Temperatura numérica sem método bloqueia (`NOT_MEASURED` até medir).
Mapa vigente mantido (G34 publicação verificada, G35 campo/palavra);
mapa alternativo externo não adotado sem decisão do Gustavo.
Teste `gates-delta-1343`. Campo/compilador/Actions/Pages NÃO PROVADOS.
