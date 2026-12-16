# STATUS — local × publicada × campo (Sala de Agentes e Tradutor)

## Estado atual — 2026-12-16 America/Sao_Paulo (esta seção manda; abaixo é histórico)

- **Tradutor v1.1.320 publicada nesta rodada** — LIC-293 campo ZIP47 sem PDF (livro com foto, v1.1.318): gate barrou "parte(s) suspeita(s): 1" com suspectParts/pendingRepair vazios, repairCalls=0, fetches=0 e gate ACEITA; único QA era aviso "conferir" (CHAPTER ONE→CAPÍTULO UM acusado como nome próprio sumido), que pela LIC-117 fica no relatório e não tranca o livro, mas a evidência suspect por qa.ok===false barrava a exportação e o reparo não era elegível — beco sem saída no Retomar. Correção: `evidenceBlocksExport` em `assets/gate.js` — evidência só com motivos QA não-críticos não barra nem derruba ACEITA; crítico, motivo fora do QA ou suspeita sem motivo nomeado seguem barrando (LIC-263/264). Teste `tests/campo-zip47-sem-pdf-320.test.mjs` vermelho→verde. Rollback v1.1.319 commit `3ecfdfa7ea23eb8633e07342863e64d2d20380b5`. `package.json` e `APP_VERSION` marcam `1.1.320`; sha256 local de `assets/basico.js`: `6b0d5b8759c04c98a5352d82e9d852ceea9db87a4565c26ab2f80b015a33cda7`. Campo Moto G15 NÃO PROVADO; nenhum ticket fechado.
- LIC-294 (ZIP48 campo v1.1.318, 16/12/2026): entrada foi o proprio
  `traduzidos (47).zip` de saida; o seletor de documento interno
  escolheu a Pedra Roseta `.md` e retraduziu o diagnostico (3 fetches,
  1 reparo, parte suspeita, sem PDF de novo). Saida do Tradutor
  (pedra/auditoria/relatorio/arca/memoria) nunca e fonte; ZIP so com
  saidas acusa nomeado sem gastar fichinha, pedindo o original.
- **Tradutor v1.1.319 publicada na rodada anterior** — patch triage-ml 1.1.317 auditado contra v1.1.318; só diferença provada aplicada: Naive Bayes local com exemplos revisados por pessoa (mínimo 3/categoria em 2 categorias), leave-one-out mínimo 4/categoria, página de triagem com treino JSON sem guardar nada; modelo não fecha ticket. Rollback v1.1.318 commit `aceb4b08c3927cb59490c16ecabb8bdea48bb2a6`. `package.json` e `APP_VERSION` marcam `1.1.319`; sha256 local de `assets/basico.js`: `959436f9458141d627e6a3cc79ccdd810c9f45b16b7600a82cdb9ce81ed6a293`. Campo Moto G15 NÃO PROVADO; nenhum ticket fechado.
- **Tradutor v1.1.318 publicada na rodada anterior** — triagem ML local completa (não truncada), DIAG com tries/r429/r5xx/quota sem `?` como valor, ticket só com sinais não quebra. Rollback v1.1.317 commit `da5ed878b754f32035b33220d124c819f3ae2b7d`. `package.json` e `APP_VERSION` marcam `1.1.318`; sha256 local de `assets/basico.js`: `290f31b4d15813b7848ee1a5c830651f6cdb9361354d8e6ad9feb891f529445f`. Campo Moto G15 NÃO PROVADO; nenhum ticket fechado.
- **Tradutor v1.1.317 publicada na rodada anterior** — LIC-292 campo ZIP46 (livro com foto) + tickets #123/#124: retomada recupera geometria OCR de página escaneada já traduzida (cache primeiro, sem regastar tradução pronta), cache OCR guarda texto+ocrLines, scan sem linhas cobra arte/fundo no validador, texto OCR sai em ordem de leitura por blocos/colunas; rótulo de espera por causa (lotada só com 429, 5xx servidor instável, rede/CORS nomeados) e ticket no meio com parte em voo/espera = STATE_IN_PROGRESS. Rollback v1.1.316 commit `3b62f170b37e20e13d110f88f26fd4661bb137b9` (anterior v1.1.315 commit `a8a266463b490853e656a7beb76e726a8bc29d90`). `package.json` e `APP_VERSION` marcam `1.1.317`; sha256 local de `assets/basico.js`: `a919a3feb261455d2463a62a42390a9df7dfbc6695eb5625ad697615d48ab0cb`. Campo Moto G15 NÃO PROVADO; nenhum ticket fechado.
- **Sala `labs161`** — repositório **separado** `gucras0/sala-de-agentes`, suíte inteira verde local, qualidade.js sincronizado; rollback labs160 commit `28a439e7dcf59623af9cb0a3658b06983b9a8e22`. Rodapé de `chat.html` marca labs161; sha256 local de `assets/chat.js`: `d9d9edeaf237954f03949f2f4e18a8ea40780c0f9d05d921323b43fbb3ee25dc`.
- **Suíte inteira local rodada em 2026-12-16** (Node v24.22.1, Linux x86_64): Tradutor 467 arquivos de teste (suíte desta rodada registrada no pacote da correção), Sala 168; resultado bruto em `campo/suite-2026-12-16.md`. GitHub Actions segue NÃO VERIFICADO pelo conector.
- **Campo Moto G15: NÃO PROVADO** para v1.1.317 publicada e labs161. Tickets 66 Tradutor (mais novo #124; triagem externa NO_PROOF 35, ERR_PARTIAL_SESSION 16, ERR_SUDDEN_DEATH 9, STATE_CLEAN 5, soma 65 = 1 sem código/não classificado) / 10 Sala / 0 carrodogolpe, nenhum fechado sem campo e palavra do Gustavo.
- Registros antigos abaixo (1.1.248, 1.1.300, labs137 etc.) são histórico e não descrevem o estado atual.

---
Versão: 1
Atualizado: 2026-12-14 America/Sao_Paulo (`1.1.248` G0 portão de exportação, publicada por autorização do Gustavo 18:23, campo frio/G0 pendentes, rollback v1.1.247 SHA fb45e6d0bcb06629196ef358596ebe77f35ffc87; anterior: `1.1.247` G0 Bold fora do mapa SRI corrigido, `assets/basico.js` sha256 `d8b5c6c67db76381a0913de0bfbfd0a9aa775622cd439aeed84da3f497823f2f`, publicada por decisão do Gustavo 23:25, Pages pode atrasar (conferir rodapé), campo frio/G0 pendentes, rollback v1.1.246 SHA 8da94705cd517e89e2139e6d3babd35d9d543cc7; anterior: `1.1.246` G0 novo fonte Unicode sem fallback silencioso, `assets/basico.js` sha256 `36f0296f5dd5c34ac7cd4bcd93ed0eb2f470b5d74a31ff1dd1db1c49dfd0dd42`, publicada por decisão do Gustavo 22:46 SHA a61c20858ce80ce492d69af496fde6d9eeed0758, Pages pode atrasar (conferir rodapé), campo frio/G0 pendentes, rollback v1.1.245 SHA 3be639e3af2036003989dac65d959dc67773ff43; anterior: `1.1.245` loader cura-SW, `assets/basico.js` sha256 `2fd21577fdddbdc4a23423f26cecf5c908bbd7203dd7eea07f23785b0b620d36`, campo 19:44 módulo não carregou, rollback v1.1.244 SHA c9ec663e4ba340fd23e1be481a3183edf643b365, campo/G0 pendentes; anterior local 1.1.244 tickets/cálculos + checkpoint 17/74×76 + lacunas checkpoint + mock maestro + ticket #92 Parar≠morte súbita + progresso não-finito pós-reparo + contador de saneamento + log limitado + origens job/idioma + inconversivel/onStage-try + g0-recovery snapshot/logs-saida PUBLICADA 13/12/2026 SHA c9ec663e4ba340fd23e1be481a3183edf643b365 por decisão do Gustavo, rollback v1.1.243 SHA a3e756dfc0c4672c3616c9b59c049852ab878da4; anterior 1.1.242 SHA 632056cf57a309a6d19a3340aadb031dc359fb2a; anterior 1.1.241 SHA b40d0f17d3f16eed3525fa9967fc4e59e15b5bcf; campo pendente)
Local atual 15/12/2026: `1.1.300` LIC-274 ataques cápsula 273 (verde→preto reprova, corrigida libera, continuação reprova), `assets/basico.js` sha256 `c1d34092a1abe6328c3f4d69a24c7f5885cc3324ea85e7bd33fc468f0b4d489b`; publicação nesta rodada (rollback v1.1.298 `0715fa6fc8fa642cb2f190b53c4a76d213781d85`); propagação no aparelho NÃO PROVADA até conferir o rodapé, campo novo pendente, nunca limpar guardado/chaves.
Main remota em 13/12/2026: documentação PR #90 mergeada em `208d88a75a9b5a077e736f9f95a033e902f773d1` e PR #91 em `9a0bf5026c9adb2cf939c39564c024d20be514a2`; produto v1.1.244 publicada incorporando essa main sem sobrescrever `docs/g0/`, `.github/copilot-instructions.md` nem `docs/copilot-teste-atualizado-20261213.md`.
Responsável pela decisão: Gustavo. Nenhuma IA manda parar o projeto.

Regra-mãe: **nenhuma resposta técnica cita versão sem apontar esta linha.**
"Pronto, verde e publicado" só com hash, saída de execução colada e versão
lida da URL pública. Versão local ≠ versão servida até o fetch provar.
Campo vazio = "sem campo", nunca "estável".
Canal estável decidido pelo Gustavo em 11/12/2026 15:58 -03 não preenche a coluna Campo.

## Estado (uma linha por frente)

| Frente | Local (versão + hash do arquivo de versão) | Publicada (versão lida por fetch da URL pública) | Campo (data, aparelho, resultado) |
|---|---|---|---|
| Sala de Agentes | `labs137` — `assets/chat.js` sha256 `50a5eaec910a7256ab1bc639dc6e882d07a5edca82da6d08347366278608ac0f` | **não lida por fetch de texto** em 2026-12-11 16:33 UTC: `https://gucras0.github.io/sala-de-agentes/chat.html` respondeu, mas a string de versão não aparece no texto extraído (ela vive no JS). Relato anterior de publicação: labs133 — relato, não fetch. | não — moto g15 pendente para labs137 estável |
| Tradutor | `1.1.244` local tickets/cálculos + checkpoint 17/74×76 + lacunas checkpoint + mock maestro + ticket #92 Parar≠morte súbita + progresso não-finito pós-reparo + contador de saneamento + log limitado + origens job/idioma + inconversivel/onStage-try + g0-recovery snapshot/logs-saida PUBLICADA SHA c9ec663e4ba340fd23e1be481a3183edf643b365 — `assets/basico.js` sha256 `651a7bf0ef7b29a07f7e7f993c7d336b6e5c79bddb0320b92ee4473b175c910a` | 1.1.244 publicada SHA `c9ec663e4ba340fd23e1be481a3183edf643b365` (campo frio/G0 pendentes, rollback v1.1.243); anterior 1.1.243 publicada SHA `a3e756dfc0c4672c3616c9b59c049852ab878da4` (A1 bloqueadores do sócio: causas separadas, resumo garantido único, complete nomeados, mock completo, CI local verde, campo pendente); anterior 1.1.242 publicada SHA `632056cf57a309a6d19a3340aadb031dc359fb2a` (reparo A1 observabilidade); anterior 1.1.241 publicada SHA `b40d0f17d3f16eed3525fa9967fc4e59e15b5bcf` (missão Jules frentes 0-4); anterior 1.1.240 SHA `5fab9ae72e338a68301b7bcce213b342a56867e8` (Montar orçamento global de fetches, mock cap=1 22→1, causa original preservada, CI verde); anterior 1.1.239 publicada SHA `347fb84ac7ef8f52a6e9745d7bb910dade57eeb6` (reserva velha); anterior 1.1.238 publicada SHA `cbd42496ad9336317480a1698641771e857205f5` (G1 confirmação só após persistência, incerta não some no evento); anterior 1.1.237 publicada SHA `a959f08444d8c6f30dcef86acac82602d7771bb0` (Nemotron extract/estimate erro visível, estimativa desconhecida/incompleta); anterior 1.1.236 publicada SHA `75e79b737a118cba04f004a2ff08420ae50b0c33` (Nemotron restoreFile isola erro, inclui 1.1.234 rodapé advogado e 1.1.235 restore/boot); anterior 1.1.233 publicada SHA `abf3f1fc19b1ae4681c4eb6ad5ec591f0260e090` (Nemotron checkpoint outra-aba incerta, RAM tx.oncomplete); anterior 1.1.232 publicada SHA `88ecb5ddc02d4b3244975422e7e5ff5c8955664f` (Nemotron A/C recusados, B estreitado per day sem details, checkout 1 reserva/empresa); anterior 1.1.231 (circuit 429 sem details); anterior 1.1.230 publicada SHA `e817b3bcf7d6a7fa7209d28739928285c76ea98b`; anterior 1.1.229 publicada SHA `86de7be0213c8f7f213b6857a32222bdcea7b751`; anterior 1.1.228 publicada SHA `9f029904e0ec97cbd00529b920b8bf5668e25e5a`; anterior 1.1.227 publicada SHA `59411f4f726008854b501a1ff461e473247ba6f9`; anterior 1.1.226 publicada SHA `aa2b608c5e5c7232dec298bf333d21c9b58f6743`; anterior 1.1.225 publicada SHA `3b891be5fa282438892758606487b04b7221fb0d`; anterior 1.1.224 publicada SHA `9c6597b62f97b2e838fe39f4b550ccc151ec742c` (Nemotron novos: falha cache OCR visível); anterior 1.1.223 SHA `cf13ff45d7d3a9bc7a66738fd24861ad413bb3e1`, anterior 1.1.222 SHA `0df622b8ec25f6bd121a1796295a62a929b78e87`, anterior 1.1.221 SHA `553c98bdbcfe5281592a86cb7ae993b6855f65a4`, anterior 1.1.220 SHA `df5900354c24fd6da102d5a2a2c542111e12c5b1`, anterior 1.1.219 SHA `2a4b20cf07b0e599a54d853d05755d95be0b173f`, anterior 1.1.218 SHA `d45811cda65c5518fa0da626f005dac587821061`, 1.1.217 SHA `354aec3e5284a00bc7c4c4631f016102e6f72c17`, 1.1.216 publicada SHA `cf81b3dd838a111efa4f0fcb6d246e646ab6ed8d` (ticket #76 sensor); anterior 1.1.215 SHA `d41c00d937983471650741d4146e345d95a058f4`, 1.1.214 SHA `d3d938a4f2db467918ccc8f8db7ece8a5eb16ec8`. Pages pode atrasar: fechar aba e reabrir mesmo link, nunca limpar dados do site. | não — campo 12/12/2026 07:54–07:56 na 1.1.193: extração 301p + OCR local 14 páginas, p.240 parada em reconhecendo >33s (log do Gustavo); 1.1.225 frio pendente (ticket #76 sensor tentativas; tickets #73/#74: Retomar só 7 faltantes, lotada espera visível, guardadas=prontas) (auto-pausa: Parar/Retomar e pausa sozinha se o ritmo cair) (rodapé antes de testar, nunca limpar dados do site, cópia do progresso, Retomar, `?nucleo=1`, `?logdiag=1`, `?tokenbase=1` uma de cada vez) |

## Como atualizar (nunca de memória)

1. **Local:** ler a constante no código (`CHAT_VERSION` em
   `sala/assets/chat.js`; `APP_VERSION` em `tradutor/assets/basico.js`) e
   rodar `sha256sum` nesse arquivo. Árvore local não é repositório git
   aqui — hash de commit só quando quem publica cola o hash real.
2. **Publicada:** fetch da URL pública e ler a versão **da resposta**.
   Se a string de versão não estiver no que o fetch devolve, escrever
   "não lida por fetch" com data/hora — nunca copiar a versão local.
   Para fechar esta lacuna: a versão precisa estar legível no HTML
   servido (rodapé estático atualizado a cada publicação, ou arquivo
   de versão servido), não só dentro do JS.
3. **Campo:** só com sessão real anotada (data, aparelho, tarefa,
   resultado). Sem sessão = "não". CI verde, mock, ensaio e consenso
   de IA não preenchem esta coluna.

## Frases proibidas sem esta linha conferida

- "está pronto, verde e publicado"
- "a versão servida é a local"
- "validado no Android" / "estável" com campo = não

## Lacuna aberta que este arquivo expõe

Hoje o fetch de texto **não consegue** ler a versão servida dos dois
sites. Enquanto isso não mudar, toda afirmação de versão publicada é
relato. Próxima mudança candidata (Gustavo decide): rodapé/arquivo de
versão estático servido, atualizado no mesmo ato de publicar, e teste
que reprova divergência entre constante local e esse arquivo.
