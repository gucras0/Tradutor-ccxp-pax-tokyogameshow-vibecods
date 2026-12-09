# Roteiro de 5 minutos — banca de pós e comitê ONU (1.1 final)

Regra: **nada fingido**. Guardado/cache se apresenta como guardado,
nunca como ao vivo. Fé pública não se promete. Roteiro irmão, com
emboscadas: `docs/roteiro-banca-5min.md`. Pacote:
`docs/pacote-banca-vizine.md`.

## Minuto 1 — Tese e soberania (modo avião)

Celular em **modo avião**, site aberto: "código estático, roda no
navegador, sem servidor nosso guardando livro". Mostrar Avançado →
**Estação Espacial (sem rede)** e **Modo Missão (zero remanência
em disco)**: nem rede, nem disco — RAM da aba, e o limite dito na
tela (matar a aba perde o não baixado; baixar parcial é a
mitigação, sem retomada fingida).

## Minuto 2 — Prova de não-egress

Arquivo marcado restrito / só local: tentar traduzir online e
mostrar o **bloqueio antes de qualquer socket**
(`assertEgressUrl`/`egressAllowed` no código, linha conferível).
Pesquisa de termo online barrada retorna vazia, sem quebrar o
fluxo. Nenhum byte de documento confidencial sai para lugar que a
pessoa não escolheu.

## Minuto 3 — Execução com rigor (2 páginas)

Conectar, trecho de 2 páginas com glossário: prévia máquina
virtual mostra página do PDF + IAs trabalhando, telemetria do
cluster só agregada (índice da chave, provedor/modelo, estado,
EMA — nunca chave nem texto). Termo do glossário manda; sem
equivalente, [N. do T.] identificado; [sic] preservado.

## Minuto 4 — Cadeia de custódia

Abrir `laudo-pericial.md` + `auditoria.json` e conferir hash
SHA-256 em `validar.html` (cálculo local, sem enviar arquivo):
entrada e saída conferem byte a byte com o laudo. Dizer o limite:
hash prova integridade, **não** prova acerto nem fé pública TPIC.

## Minuto 5 — Perguntas difíceis

- **Professor de pós — "como provar que é auditável / não
  alucinou termo?"** Hierarquia de proveniência do glossário
  (livro oficial > carga da pessoa > SRD aberto > referência),
  QA determinístico de termo/número/marca que não depende de
  julgamento probabilístico, métricas medidas da rodada
  (primeira passagem × reparos), diário de desenvolvimento e
  revisão externa Q-001 em diante com evidência linha a linha.
- **ONU — "como garantir sigilo de relatório confidencial?"**
  BYOK contra o endpoint homologado pela própria organização,
  zero backend nosso, trava de egress, Modo Missão sem remanência
  em disco, destruição forense de um clique, AGPL auditável linha
  a linha e hospedável em rede interna. Limite honesto: o provedor
  da chave vê o trecho que recebe — sigilo absoluto é Estação
  Espacial/local, dito sem rodeio.
