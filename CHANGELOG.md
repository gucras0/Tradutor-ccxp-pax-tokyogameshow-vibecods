## 1.1.336 — 2026-12-16 — teto no encerramento do motor OCR + fluxograma do CBZ

- Patch externo auditado e aplicado equivalente (o hunk da assinatura de `createMangaOcrSession` não aplicava limpo: a árvore local já tinha `workerTimeoutMs` da correção do #133; o resto entrou como veio). Encerrar o worker nunca prende o capítulo: `session.terminate()` larga terminate mudo após `OCR_TERMINATE_TIMEOUT_MS` (5s), com o worker já fora do slot; mesmo teto aplicado ao encerramento dos workers do OCR de PDF escaneado, que aguardava sem limite no `finally`. Teste `tests/encerramento-ocr-teto.test.mjs` vermelho (export inexistente; terminate mudo prendia) → verde. Fluxograma do arquivo CBZ no repo: `docs/fluxograma-cbz-20261216.md` (caminho guardado → compactado/aninhado → fila/capítulo → OCR página N de 52 → tradução → redesenho → baixar/ticket, com a etapa de cada erro: ZIP 1º PDF, #130 SambaNova, #131/#133 OCR, `isArchiveName`/#132) e registro no diário de desenvolvimento. Rollback v1.1.335 commit `724bad2f4f4ddb8829d9455c1ffba0c7259322ad`. Campo no Moto G15 NÃO PROVADO; nenhum ticket fechado.

## 1.1.335 — 2026-12-16 — ticket #133: timeout real do OCR de CBZ (70s sem página pronta)

- Campo v1.1.334: 70s em "Lendo os balões (OCR)…" sem página pronta e sem sinal no log. Causas conferidas no código: carregar o motor OCR esperava até 90s, `setParameters` não tinha limite nenhum e, após o timeout de 60s do recognize, a recriação do worker ainda era aguardada antes de a página falhar — somando espera depois do limite. Correção: motor limitado a 45s (quem nasce depois do limite/Parar é encerrado), `setParameters` com limite de 10s, recriação preguiçosa na página seguinte dentro do orçamento dela, falha ao carregar o motor não derruba o capítulo, preprocesso com limite de 30s, segunda passada com teto de 25s por balão, etapa mostrando página/total e sinal de vida entrando no log em faixas de 30s (o dedupe apagava todo tick depois do primeiro). Teste `tests/ticket133-ocr-cbz-70s-timeout-real.test.mjs` vermelho→verde (timeout de 25ms só soltava em 226ms esperando recriação). Campo da correção no Moto G15 NÃO PROVADO; ticket #133 aberto, nenhum ticket fechado.

## 1.1.334 — 2026-12-16 — ticket #131: OCR de CBZ/mangá com progresso, limite e recuperação

- Línguas da fronteira do Brasil (pedido do Gustavo: o resto das línguas da fronteira): novo `assets/linguas-fronteira-brasil.js` com 116 línguas dos 10 vizinhos (Guiana Francesa, Suriname, Guiana, Venezuela, Colômbia, Peru, Bolívia, Paraguai, Argentina, Uruguai) — oficiais, crioulos (sranan tongo, saramacano, ndyuka/aukan, crioulo guianense), línguas de sinais dos vizinhos e indígenas/regionais transfronteiriças (wayuu, warao, shipibo-conibo, awajún, variedades de quíchua/aimará, ayoreo, chamacoco, enxet/enlhet, nivaclé, maká, toba qom, wichí, chorote, tapieté e outras), buscáveis por nome/apelido/país/"fronteira", código âncora no prompt e relatório nomeando revisão de falante. Catálogo embutido 489→597 (interface, guia e i18n atualizados). Honesto: não é o inventário completo dos vizinhos (centenas de línguas; resto pelo ISO inteiro preguiçoso/campo livre); portuñol e jopará sem código ISO próprio entram pelo campo livre, sem código fingido; qualidade sem revisão de falante NÃO PROVADA. Pesquisa e limites em `docs/linguas-fronteira-brasil.md`; teste `tests/linguas-fronteira-brasil.test.mjs`. Campo Moto G15 NÃO PROVADO.

- Línguas indígenas do Brasil (pedido do Gustavo: língua do cacique Raoni e as outras): novo `assets/linguas-indigenas-brasil.js` com 105 línguas indígenas brasileiras selecionáveis offline — kayapó/mebêngôkre (`txu`, buscável por kayapó/caiapó/mebêngôkre/xikrin/raoni), tikuna, guarani kaiowá/mbyá/chiripá, guajajara, kaingang, yanomami (wca/guu/shb), tukano, baniwa, xavante, munduruku, macuxi, wapichana e outras — códigos conferidos contra o TSV ISO 639-3 local em teste, apelidos/nome próprio na busca e no campo livre (apelido ambíguo não escolhe calado), código âncora no prompt, relatório nomeando revisão de falante. Catálogo embutido 386→489 (interface, guia e i18n atualizados). Honesto: Censo 2022 contou 295 línguas indígenas; embutido é subconjunto, resto pelo ISO inteiro preguiçoso/campo livre; NLLB-200 local só tem guarani (grn) desta lista; qualidade sem revisão de falante NÃO PROVADA. Pesquisa e limites em `docs/linguas-indigenas-brasil.md`; teste `tests/linguas-indigenas-brasil.test.mjs` vermelho→verde. Campo Moto G15 NÃO PROVADO.

- Padrão de indústria do campo: o CBZ privado de 52 páginas (1350×1920, 50 JPG + 2 PNG na raiz, c001/c002/c003, extras p000x1/p000x2) virou perfil permanente sem redistribuir página/texto/nome da obra — `docs/padrao-cbz-industria-20261216.md` e clone sintético em `tests/cbz-padrao-industria-334.test.mjs`, com conferência opcional do arquivo privado só local via `CBZ_PADRAO_PRIVADO`. O padrão expôs desperdício real: classificar capítulo puro extraía as 52 páginas três vezes antes do OCR (contador vermelho: 156 extrações). Correção em `assets/arquivos.js`: ZIP/CBZ puro de imagens decide pelos metadados e segue o arquivo original, páginas só extraem na leitura para OCR; pacote misto/aninhado/pastas-capítulo segue extraindo para resolver tudo. Teste verde no clone e no CBZ privado local; OCR real/campo Moto G15 NÃO PROVADOS.

- Campo 16/12/2026 17:43 (screenshot, CBZ de 52 páginas → pt-BR): "Não deu. Nada terminou. ... .cbz → português brasileiro: isArchiveName is not defined". Causa conferida no código: `assets/manga.js` usava `isArchiveName` e `expandArchiveFile` de `assets/arquivos.js` (frente v1.1.333) sem importar — ReferenceError na primeira chamada, antes de OCR/tradução. Correção: import nomeado dos dois em manga.js. Teste `tests/campo-cbz-isarchivename-334.test.mjs` vermelho (mesmo ReferenceError) → verde. Campo da correção no Moto G15 NÃO PROVADO.

- Campo v1.1.332: CBZ de 52 páginas ficou em “Lendo os balões (OCR)…” por cerca de 73s até o ticket, sem página pronta no diagnóstico. Causa conferida no código: o caminho do mangá não usava a proteção já existente do OCR de PDF — sondagem relia a primeira página em tamanho cheio, página era ampliada para 2600px, preprocesso era síncrono, `recognize` e segunda passada de balão fraco não tinham limite nem teto, progresso não dizia página/etapa decorrida e uma trava prendia o capítulo inteiro sem guardar páginas prontas. Correção: sondagem em amostra reduzida com limite; celular/Android até 4 GB amplia só até 1600px; preprocesso em faixas sem alterar o original; sessão OCR com timeout de 60s por página e 20s na segunda passada, worker travado encerrado e recriado; segunda passada limitada aos 6 balões mais fracos; progresso detalhado com sinal de vida a cada 5s; página pronta guardada no IndexedDB para Retomar sem re-OCR; página que falha preserva a arte, entra no relatório e o capítulo segue (3 travas seguidas param o OCR restante sem prender o capítulo). Língua de origem escolhida agora também chega ao `makeManga`. Teste `tests/ticket131-cbz-ocr-progresso-timeout-recuperacao.test.mjs` vermelho→verde. Rollback v1.1.333 commit `ea41b57eda7ae77f3e738f7da70431bb01cb4fd6`. Campo da correção no Moto G15 NÃO PROVADO; ticket #131 não fechado — fecha com CBZ avançando/recuperando no campo e palavra do Gustavo.

## 1.1.333 — 2026-12-16 — pacote do cliente como veio: ZIP/RAR/7z/TAR/CBR/CB7/CBT, um dentro do outro

- Campo v1.1.332: Gustavo mandou o ZIP de testes inteiro (6 PDFs em `pdfs/` + notas .md/.txt) e só o `01-teste-rapido-hello.pdf` saiu traduzido, sem aviso de que os outros 5 ficaram fora. Causa conferida no código: `pickZipInnerDocument` devolvia só o primeiro documento do ZIP. Correção: `zipInnerDocuments` (assets/tipos.js) devolve TODOS os documentos do tipo principal (PDF manda sobre nota .md/.txt; sem PDF, todos os textos; sem texto, todas as legendas), em ordem natural, com o resto nomeado em `ignored`; ZIP com imagens segue mangá/CBZ intacto e artefato de saída (Pedra Roseta/arca/auditoria/tmx) nunca vira fonte. Na adição, ZIP sem imagens expande na fila com aviso nomeando quantos entraram, quais são e quais ficaram fora; ZIP restaurado do guardado também processa todos um por um na rota do Traduzir (o primeiro mantém o jobKey do ZIP para retomar o guardado sem regastar, os outros ganham identidade própria, falha de um não derruba os outros e sai relatório). Mesmo nome em pastas diferentes entra com a pasta no nome, sem fundir fila/checkpoint. Teste `tests/zip-varios-documentos-333.test.mjs` vermelho→verde com os nomes reais do ZIP do campo; vizinhos campo-1273/campo-zip48 verdes. Rollback v1.1.332 commit `ec2bbfbc96a6dc7a1e5fa9bdc282fc439611cbdc`. Tickets ao vivo antes da publicação: 72 Tradutor (mais novo #130, aberto), 10 Sala (mais novo #10), 0 carrodogolpe; nenhum fechado. Campo da correção no Moto G15 NÃO PROVADO — prova é mandar o ZIP de novo e ver os 6 na fila.

- Mesmo campo, ordem do Gustavo: "o cliente não vai mudar o ZIP cheio de PDF de desenhinho; vai ser um ZIP cheio com vários ZIPs dentro, vários PDFs dentro, vários CBR dentro". Pesquisa: CBZ é ZIP com imagens, CBR é RAR, CB7 é 7z, CBT é TAR (extensão renomeada, não formato novo); extensão mente, então `assets/arquivos.js` decide pela assinatura dos bytes. ZIP/CBZ abre no JSZip; RAR/CBR, 7z/CB7, TAR/CBT e tar comprimido abrem no aparelho com archive-wasm 2.1.0 (libarchive em WebAssembly, GPL-3.0-or-later), baixado preguiçoso do CDN com SRI SHA-384 conferido nos 8 arquivos antes de executar qualquer byte. Expansão recursiva com orçamento global (5 níveis, 200 arquivos compactados, 5.000 entradas, 100 MB por arquivo, 300 MB expandidos no total): documento entra um por um, capítulo de imagens vira CBZ (pastas = capítulos separados), misto imagens+PDF+aninhado resolve tudo, nota/EPUB/link/caminho inseguro ficam nomeados em aviso, saída do Tradutor aninhada não vira fonte, senha e volume partido (.part2.rar/.r00) dão erro honesto sem gastar fichinha. Aceite da tela principal/avançada, detecção, tipos, guia, bulk de capítulos e service worker conhecem os formatos. Teste `tests/arquivos-aninhados-333.test.mjs` com RAR/7z/TAR reais e pacote aninhado completo; campo no Moto G15 (baixar o WASM, abrir CBR/7z, memória/calor) NÃO PROVADO.

## 1.1.332 — 2026-12-16 — ticket #130: SambaNova alinhada ao relay

- Campo v1.1.331 (mangá 11 páginas → pt-BR, OCR local ok, 2 partes): as 2 partes pararam com 400 "modelo fora da lista atual da SambaNova neste relay", pronto guardado. Causa conferida no código: desencontro de listas — o Tradutor pedia `Meta-Llama-3.3-70B-Instruct` (padrão antigo) e o relay da Sala só aceita `gpt-oss-120b`, `gemma-4-31B-it`, `MiniMax-M3.1-Flash`, `GLM-5.3`. Correção: padrão e perfil rápido `gpt-oss-120b`, seletor = lista exata do relay, modelo SambaNova salvo fora da lista vira o padrão antes do fetch em `assets/api.js` (sem queimar tentativa em 400, sem perder pronto; Retomar só rechama as partes paradas). Relay deployado no Cloudflare em 2026-12-16 com `Access-Control-Expose-Headers` (Retry-After/x-ratelimit) e testado sem chave real: OPTIONS 204, modelo antigo 400 do relay, `gpt-oss-120b` com chave falsa 401 da SambaNova (passou do relay, modelo aceito upstream). Testes `tests/ticket130-sambanova-modelos-relay.test.mjs` vermelho→verde; testes antigos de modelos atualizados nomeando o #130. Rollback v1.1.331 commit `ffd9988e4bfd4b78f1ff65764ddb54794dd07165`. Tickets ao vivo: 72 Tradutor (mais novo #130, aberto), 10 Sala, 0 carrodogolpe; nenhum fechado. Campo da correção no Moto G15 NÃO PROVADO — fecha com Retomar funcionando no campo e palavra do Gustavo.

## 1.1.331 — 2026-12-16 (publicada; campo tomou o ticket #130)

- Acumulado local auditado de Google 14/15/16, Qwen mecanismos/raw/lote, comparação de tradutores candidatos e adversária: métrica de página igual por página, campo-frio no ticket, reparo 503/429 com Retry-After oculto, sonda de chave só com consentimento nomeando destinatárias, fila por impressão de conteúdo, CSP sem script inline, boot externo, capa MOBI/EPUB da primeira página, fsType antes de embutir fonte baixada, MOBI com sumário nativo NCX/INDX, negação guarani também com origem automática, créditos de todas as participantes e `.gitignore` barrando backups locais. Rollback da publicada v1.1.330: commit `3f63cfe45e9cb0d1016a31a667f1f23b453f5a24`. Tickets conferidos antes da candidata: Tradutor 71 abertos (mais novo #129), Sala 10 (mais novo #10), carrodogolpe 0; nenhum fechado. Campo frio Moto G15, Kindle real, pessoa de fora e falante de guarani seguem NÃO PROVADOS.  Peças dos tradutores comparados com código próprio e licença citada: pré-análise de glossário sem sobrescrever o da pessoa (ideia OpenBookTranslation, Apache-2.0), aviso não bloqueante de bloco idêntico em escrita incompatível (ideia bilingual_book_maker, MIT) e revisão em estágios com diff na Pedra Roseta (ideia geral Dusk Translate, sem licença: nada copiado), teste `tests/comparados-pecas-331.test.mjs` vermelho→verde. Pacotes desktop seguem `1.1.0` antigos e não foram remontados nesta candidata web.

- Google 25: `triagem-ml.html` tinha módulo inline bloqueado pela CSP `default-src 'self'`; virou `assets/boot-triagem-ml.js` externo e entrou no LibreJS. Linhas CDN do LibreJS com URL exata em href, incluindo workers, tesseract.js-core, pako e Whisper. Patches Google 24/25 em api.js: glossário sem falso conflito (caixa/NFC/puso) e diff >400 palavras como nao-medido com `lcsCapped`. Testes `tests/google25-librejs-cdn.test.mjs` e `tests/google24-patches.test.mjs` vermelho→verde. Campo NÃO PROVADO; nenhum ticket fechado.

## 1.1.330 — 2026-12-16

- LIC-303 ticket #129 (v1.1.328): SambaNova direto do navegador falhou CORS no reparo com parte 1/1 pronta guardada e DIAG code=NO_PROOF mesmo com errosCORS=2. Correção: SambaNova nasce na rota relay da Sala; guardado antigo com endpoint oficial direto é reescrito para o relay antes do fetch, sem queimar tentativa no host que bloqueia CORS (texto e chave passam pelo relay e vão só para a SambaNova; livro restrito/só-local nunca sai do aparelho pela trava de egresso). Diagnóstico nomeia a causa: erro CORS/rede medido vira ERR_PROVIDER_NETWORK e o DIAG carrega cors=. Teste `tests/ticket129-sambanova-relay-330.test.mjs` vermelho→verde. Rollback v1.1.329 commit 7bb02a2d2d682c328a11d7f73a44d937e480f2cf. Campo Moto G15 NÃO PROVADO; nenhum ticket fechado (mais novo #129).

## 1.1.329 — 2026-12-16

- LIC-302 campo ZIP57 (livro com foto, v1.1.327): PDF entregue com foto/faixa azul/título branco/legenda/colunas nas posições do original (render comparado: inícios e bordas das colunas a ~2pt, sem rodapé inventado), gateComplete=1 e verifyFixOk=1 — mas a auditoria saiu evidenceSuspect=1, evidenceImpossible=1 (validada-com-qa-reprovado), buracos reparo/checkpoint/pronto e negativeMemory=1, só por aviso "conferir" de nome traduzido (CHAPTER ONE→CAPÍTULO UM). Causa: `assets/evidence.js` usava qa.ok cru, régua diferente da do gate (LIC-117/293/298). Correção: régua única `QA_ISSUE_CRITICAL` em evidence.js importada pelo gate; só o aviso de nome é não-bloqueante na evidência (suspeita genérica e QA sem detalhe seguem suspeitos, crítico segue impossível), verifyFix só com aviso não é buraco nem memória negativa. Diagramação: corpo saía Helvetica 14pt (caixa alta ~19px@150dpi) contra ~25px do original porque fonte = passo entre linhas/1,22 ignorava a banda de glifo maior na entrelinha apertada (passo ~17,7pt, banda ~14,9pt); agora banda alta manda (banda×1,08, teto passo/1,05, ~16pt), entrelinha normal não infla. Teste `tests/campo-zip57-foto-329.test.mjs` vermelho→verde; vizinhos zip47/53/54/55, continuar-208, google06-263/07-264, diagramação-306 e imports verdes. Rollback v1.1.328 commit 83250dfe1c664602804f8c08c57ea8297a756cd1. Campo Moto G15 NÃO PROVADO; nenhum ticket fechado.

## 1.1.328 — 2026-12-16

- LIC-301 campo ZIP55/ZIP56 (livro com foto, v1.1.327): ZIPs sem PDF, todos os formatos barrados com "parte(s) suspeita(s): 1", reparo pendente 1 e fetch de reparo falho — mas a Pedra Roseta mostra tradução certa ("O rio estava livre e a estrada estava fechada pela chuva", "Maria abriu a porta azul"). Causa: `antonymIssues` contava polos no saco inteiro sem forma verbal nem equivalente (original open+opened+closed, tradução livre+fechada+abriu) e a cláusula de maioria acusava inversão sem oposto sobrando — o "fechada" é o closed do original, explicado. Correção: polo aberto/fechado inclui forma verbal e livre/liberado (lista fechada de qualidade.js); inversão exige polo sumido E oposto sobrando além do original (ZIP36 aberto+fechado virando 2 fechados segue acusando). Aviso "conferir" de nome traduzido segue não-crítico, sem reparo gasto à toa. Teste `tests/campo-zip55-sem-pdf-328.test.mjs` vermelho→verde, vizinhos antônimo 303/209/210/211/262 verdes. Rollback v1.1.327 (head remoto c98b5b521e365d5a397bc837baf8f4529108c2cd, inclui teste do ticket #127). Campo Moto G15 NÃO PROVADO; nenhum ticket fechado (mais novo #127 na conferência).

## 1.1.327 — 2026-12-16

- LIC-300 campo ZIP54 (livro com foto, v1.1.325): título grande branco na faixa, foto e aldeia na posição, gateComplete=1 — mas legenda+Maria saíram num bloco largo sob a foto (retomada fetches=0, parte guardada com legenda+coluna fundidas num segmento só: 4 segmentos p/ 5 blocos OCR, e a partição por frases só entrava se batesse com o nº de linhas OCR) e o texto ao lado da foto saiu cinza lavado (mediana de pixel 86 contra 10 do original). Correção: `alignSegmentsToOcrBlocks` parte o segmento fundido pelas frases até um trecho por bloco OCR, escolhendo o corte cuja proporção de tamanho bate com a dos blocos originais ("Figura 1." não vira bloco sozinho); cor do texto amostrada no quartil do núcleo da tinta, não na mediana da borda anti-aliased. Teste `tests/campo-zip54-foto-327.test.mjs` vermelho→verde. Rollback v1.1.326 commit 3f56cccd0e07f771ffdef47291b9d5d788d3586d. Campo Moto G15 NÃO PROVADO; nenhum ticket fechado (mais novo #126 na conferência).

## 1.1.326 — 2026-12-16

- LIC-299 próximas etapas da bibliografia cluster/fila/limite (ordem do Gustavo: pegar o texto e fazer as próximas etapas): jitter explícito nomeado (`jitteredWaitMs`, espera sorteada acima da base, nunca abaixo do Retry-After, teto 25%/2s) no retry interno e na espera da onda de retomada, que agora também respeita o Retry-After como piso sem pool; cabeçalhos de limite restante (`parseRateLimitHeaders`, x-ratelimit-remaining-requests/tokens/reset e genérico, ausente = null sem inventar número) — restante 0 com reset pausa o grupo provedor+endpoint+modelo antes de tomar 429, outra empresa assume; fila de mortos nomeada (`project.filaMortos` + `error.filaMortos` + métricas: parte, motivo e tentativas; parte que falha sempre sai da fila quente sem sumir nem travar o livro, Retomar decide); aging no reparo (`orderByAging`: cada rodada esperando vale +1 crítico efetivo, parte antiga não espera para sempre atrás de reparo novo; aging do scheduler de despacho já existia). Teste novo `tests/cluster-jitter-cabecalhos-mortos-326.test.mjs` vermelho→verde (jitter espalha sem furar, cabeçalho A 1/B 1 antes do 429, morto nomeado com pronta intacta); vizinhos chaves-espera/cascata/high-demand/rotação/tickets73-74/api-robustez/circuit-429 verdes. Rollback v1.1.325 commit bd5d2b5cb734b10e8fb0385cf15d691bb52bb42d. Campo Moto G15 NÃO PROVADO; nenhum ticket fechado (mais novo #126 na conferência).

## 1.1.325 — 2026-12-16

- LIC-298 campo ZIP53 (livro com foto, v1.1.323): foto/faixa/título branco voltaram, mas fonte miúda (título 11,5pt, corpo 9,1pt contra ~20/14pt do original medido no render), legenda fundida com a coluna esquerda, coluna direita alargada até a margem e Pedra PARCIAL/SUSPEITA + gateComplete=0 com PDF entregue só por aviso "conferir". Causas: fontSize = altura da linha OCR x 0,78 com mínimo do cluster; bloco OCR fundia com gap até 0,055 da página; alargamento LIC-284 valia p/ parágrafo; Pedra/auditoria usavam régua crua diferente do gate. Correção: fonte = banda de glifo (caixa alta /0,72), bloco pelo passo entre linhas /1,22 ou maior banda; bloco novo com respiro > max(0,02, 1,6x altura); alargar só caixa de uma linha; Pedra/auditoria na régua do gate (`verifyFixFailed`/`evidenceBlocksExport`). Teste `tests/campo-zip53-foto-325.test.mjs` vermelho→verde; teste 306 atualizado p/ banda real. Rollback v1.1.324 commit e6293800beb529e2e5cc6fedccc09a3bbc9ae5cb. Campo Moto G15 NÃO PROVADO; nenhum ticket fechado.

## 1.1.324 — 2026-12-16

- LIC-297 diagramação exatamente igual automática (ordem do Gustavo: modelo de visão faz sozinho, os dois exatamente iguais): checkbox "Diagramação igual automática" nasce ligado; página difícil (scan/2+ colunas/tabela/caixa) com chave de visão detecta regiões sozinha ao baixar PDF, sempre com estimativa e confirmação antes de enviar/gastar, teto 30 páginas, cache JSON sem imagem, restrito/só-local/Missão nunca envia. Sem chave de visão ou sem página difícil cai no OCR determinístico sem erro nem pergunta. Visão só propõe: `exactLayoutDocumentScore`/`chooseExactLayoutCandidate` (validador determinístico) pontua OCR × visão contra a expectativa da página-base (arte/colunas/fundo/cobertura/colisão/excedente/continuação/branco); visão só entra se score menor, empate/pior mantém OCR, exata = score 0. Relatório nomeia score OCR × visão e quem venceu. Tickets #125/#126: pronta da sessão não vira pendente fantasma (2/2 com partesPendentes=1 corrigido) e QA separa críticos de avisos conferir (qaCriticos/qaAvisos, sem texto do livro). Teste `tests/diagramacao-igual-automatica-324.test.mjs` vermelho→verde. Rollback v1.1.323 (head remoto 10ff22013c5dac483542434546dbbe72a37f1573). Campo Moto G15 NÃO PROVADO; nenhum ticket fechado.

## 1.1.323 — 2026-12-16

- LIC-295 campo ZIP49 (livro com foto, v1.1.319): foto e faixa voltaram, mas título virou remendo branco com letra preta miúda na faixa azul e legenda + duas colunas fundiram num bloco largo com frases intercaladas. Causas: Tesseract devolve a fileira das duas colunas como uma linha só (espaços de calha), cor de fundo/texto da linha nunca era amostrada e a fonte da caixa tinha teto de corpo. Correção: `ocrLineBoxes` separa a linha pelas palavras no vão da calha; amostra de cor reduzida antes do preprocesso cinza alimenta `bgColor`/`color` por linha (cobertura na cor da faixa, título claro); fonte da caixa segue a altura da linha original sem teto de corpo; cache OCR v3 (geometria v2 fundida não reaproveita, relê uma vez) e guardado com linha fundida volta ao OCR de geometria sem regastar tradução pronta. Teste `tests/campo-zip49-foto-322.test.mjs` vermelho→verde. Inclui a v1.1.321 (rodízio equilibrado de chaves) ainda não publicada. Rollback: v1.1.320 commit c5c38b8dc63c9447837bca41a079c14d0833f38d (v1.1.321 local sem commit próprio). Campo Moto G15 NÃO PROVADO; nenhum ticket fechado.

## 1.1.321 — 2026-12-16

- Rodízio equilibrado de chaves em espera (ordem do Gustavo: "rodiziar chaves em espera, sem queimar lotada"): 429/5xx pausa o grupo provedor+endpoint+modelo inteiro (`providerGroupKey`), irmã do mesmo grupo não despacha durante o cooldown; reserva de outro grupo assume na hora sem esperar; sem reserva, espera o Retry-After do provedor (2s é 2s, sem piso de 30s nem soma dobrada na onda de retomada) e retoma sem refazer parte pronta. Vale com keyPool, sem keyPool (cadeia primária→reservas), no reparo (`verifyFixLoop` pausa o grupo sozinho, relógio virtual do automate) e na retradução de cópia crua (só elegível, prefere grupo independente). Tela nomeia a espera: "chave X em espera (...); outra chave em uso — o pronto está guardado" ou "todas as chaves aguardando — ... retomando sozinho em Ns sem despachar"; reparo-esperando agora aparece na tela. Teste novo `tests/chaves-espera-equilibrado-321.test.mjs`: grupo+reserva Gemini 1/reserva 2/sem sleep, sem reserva espera ~2s e retoma (3 chamadas), sem pool Gemini 1/reserva 2, reparo Gemini 1/reserva 1/sem espera; pronta intacta nos quatro. Rollback v1.1.320 commit c5c38b8dc63c9447837bca41a079c14d0833f38d. Campo Moto G15 NÃO PROVADO; nenhum ticket fechado (67 Tradutor/#125, 10 Sala, 0 carrodogolpe na conferência).

## 1.1.320 — 2026-12-16

- LIC-293 campo ZIP47 sem PDF (livro com foto, v1.1.318): ZIP de saída veio só com Pedra Roseta/arca/auditoria/relatório — PDF, EPUB, MOBI, TMX e HTML barrados pelo gate com "parte(s) suspeita(s): 1", mas suspectParts=[], pendingRepair=[], repairCalls=0, fetches=0 e gate ACEITA (evidenceSuspect=1, validada-com-qa-reprovado). Causa: único QA da parte era aviso "conferir" (CHAPTER ONE traduzido para CAPÍTULO UM acusado como nome próprio sumido); pela LIC-117 aviso sozinho fica no relatório e não tranca o livro, e o reparo não é elegível para aviso, mas a evidência marcava suspect por qa.ok===false e o gate de exportação barrava por evidência — beco sem saída no Retomar. Correção em `assets/gate.js`: `evidenceBlocksExport` — evidência cujos motivos são só QA não-crítico não barra a entrega nem derruba ACEITA para SUSPEITA (Magic Gate herda); QA crítico, motivo fora do QA (procedência) ou suspeita sem motivo nomeado seguem barrando (LIC-263/264). Teste novo `tests/campo-zip47-sem-pdf-320.test.mjs` vermelho→verde, reproduzindo a mensagem exata do campo. Rollback v1.1.319 commit 3ecfdfa7ea23eb8633e07342863e64d2d20380b5. Campo Moto G15 NÃO PROVADO, nenhum ticket fechado, nenhuma fichinha gasta.
- LIC-294 (ZIP48 campo v1.1.318, 16/12/2026): entrada foi o proprio
  `traduzidos (47).zip` de saida; o seletor de documento interno
  escolheu a Pedra Roseta `.md` e retraduziu o diagnostico (3 fetches,
  1 reparo, parte suspeita, sem PDF de novo). Saida do Tradutor
  (pedra/auditoria/relatorio/arca/memoria) nunca e fonte; ZIP so com
  saidas acusa nomeado sem gastar fichinha, pedindo o original.

## 1.1.319 — 2026-12-16

- Patch triage-ml 1.1.317 (Copilot) auditado contra a v1.1.318 publicada: página local sem rede/armazenamento, contadores 429/5xx/cota no DIAG e rótulos já estavam na v1.1.318; diferença provada aplicada foi o Naive Bayes local que faltava — `predictTriage` treina só com exemplos revisados por pessoa (`reviewed: true`; rótulo do GitHub não vira verdade de treino sozinho), exige pelo menos 3 exemplos revisados em cada uma de 2 categorias, e `validateLeaveOneOut` exige 4 por categoria sem medição fingida. Página `triagem-ml.html` ganhou treino revisado em JSON, sem guardar nada. Modelo sugere, nunca fecha nem altera ticket. Rollback v1.1.318. Campo NÃO PROVADO, nenhum ticket fechado.

## 1.1.318 — 2026-12-16

- Triagem ML local (diffs auditados, arquivo colado truncado NÃO publicado; módulo local completo): `assets/triagem-ml.js` + `triagem-ml.html` sem rede (CSP connect-src 'none'), parse de DIAG por lista branca sem chave/nome/conversa, limite de entrada de 20.000 caracteres recusando inteiro, estado do provedor (429/cota sem 5xx = rate-limited/espera, 5xx = server-error, misto nomeado), rótulo waiting-capacity só para espera parcial. DIAG passa a levar sinais saneados `tries/r429/r5xx/quota` antes do code e sem `?` como valor (versão ausente = sem-versao). Defeito achado pelo teste do diff: ticket só com sinais quebrava em sensoresHumano/sensoresLinha — padrões nomeados (desconhecida/nao-medido). Teste `tests/triagem-ml.test.mjs`. Rollback v1.1.317. Campo NÃO PROVADO, nenhum ticket fechado.

## 1.1.317 — 2026-12-16

- LIC-292 campo ZIP46 (livro com foto): retomada/checkpoint entregou PDF pelado de 1.509 bytes (foto/faixa/colunas sumiram, rodapé inventado, gateComplete=1, fetches=0) e texto das duas colunas intercalado linha a linha. Correção: página escaneada sem ocrLines volta ao OCR só p/ recuperar geometria mesmo com parte já traduzida e em onlyRepair (cache primeiro, tradução pronta não é regastada, guardado/chaves intactos; livro grande só relê página escaneada conhecida sem linhas e com layout presente); cache OCR guarda texto+ocrLines em formato prefixado/JSON, compatível com cache antigo só-texto e com a sentinela de página sem texto (quem exige geometria relê cache antigo uma vez e regrava); scan de folha inteira sem ocrLines e sem camada de texto conta arte/fundo esperado e o validador reprova nomeando arte/fundo perdido (scan em faixas do ticket #31 e página só texto seguem sem cobrar); texto OCR derivado das linhas agrupadas em blocos por sobreposição em x + proximidade vertical, blocos por topo e depois x — coluna inteira antes da vizinha, caixas de reconstrução na mesma ordem. Teste comportamental novo `tests/campo-zip46-foto-317.test.mjs` vermelho→verde. Campo Moto G15 NÃO PROVADO até teste frio do Gustavo. Nenhum ticket fechado, nenhuma fichinha gasta.

- Tickets #123/#124 (v1.1.316, livro de 11 páginas/2 partes): a tela dizia "A IA está lotada" sem nenhum 429 (#123 erros5xx=3; #124 erros5xx=1 e errosCORS=2) e o clique no meio da tradução virava ERR_PARTIAL_SESSION ignorando parte em voo/espera. Correção: classificador único de espera por causa (`classificarEsperaIa`) — lotada só com 429/rate-limit, 5xx = "IA instável (erro do servidor)", rede/CORS/timeout = "rede ou o provedor não respondeu", falha mista nomeada mista, sem causa medida rótulo neutro, billing não é lotada; aplicado na tela principal, no caminho txt/md, em app.js, no portão de cooldown, nas ondas/sonda, no reparo e no erro final (aviso Gemini mesmo-projeto com só 503 não fala mais de cota). Ticket clicado com parte em voo ou esperando retomada, sem erro real, sai STATE_IN_PROGRESS e [relato]; parcial parado e erro real continuam ERR_PARTIAL_SESSION/erro nomeado. Teste novo `tests/tickets123-124-lotada-em-curso-317.test.mjs` vermelho→verde. Rollback v1.1.316 commit 3b62f170b37e20e13d110f88f26fd4661bb137b9. Campo NÃO PROVADO, nenhum ticket fechado, nenhuma fichinha gasta.

## 1.1.316 — 2026-12-16

- Cascata clássica itens 1–4 (auditoria automateTranslation): sonda half-open quando onda inteira lota sem parte pronta (mock 67→24 fetches, 22 partes zero pronta), contador real de fetches/falhos/por página, cópia crua dividindo teto de reparo de 12, cooldown sem keyPool e alternate singular girando em 401. Suíte inteira verde local. Rollback v1.1.315 commit a8a266463b490853e656a7beb76e726a8bc29d90. Campo NÃO PROVADO, economia real NÃO MEDIDA. Nenhum ticket fechado.

## 1.1.315 — 2026-12-16

- LIC-290 suíte inteira rodada: 48 arquivos falhavam em v1.1.314 (pins obsoletos, tetos de tamanho, gate diagramação bloqueando exportação sintética, package-lock, golden, qualidade dessincronizado). Corrigidos sem mascarar; suíte inteira verde local (463 arquivos). Resultado bruto em campo/suite-2026-12-16.md. Rollback v1.1.314. Campo NÃO PROVADO. Nenhum ticket fechado.
- LIC-291 computador quântico em cascata, desligado e sem promessa: leitura oficial Google Quantum Engine aplicada como base clássica → simulador nomeado → hardware aprovado só com critério de saída atendido e acesso aprovado. Proveniência exige papel quântico só classificação/otimização/amostragem, tradução clássica declarada, circuito, contagens fechando shots e, em hardware, program/job/result/calibration/state. Teste comportamental quantum-experimento verde. Campo NÃO PROVADO. Nenhum ticket fechado.

## 1.1.314 — 2026-12-16

- LIC-289 (auditoria botão a botão, mock comportamental clicando handlers reais): língua de origem nascia "português brasileiro" (clone da opção selected do destino em neuro-ui) e o prompt saía "de português brasileiro para português brasileiro" em livro inglês — origem nasce em Detectar automaticamente. Etapa não fica presa em "Corrigindo..." depois de pronto; formato de texto (TMX/auditoria) nomeia gerando/pronto. Botão principal vira "▶ Traduzir - estou com sorte" (mesmo id/handler, aria-label claro; Retomar/Parar seguem nomeados). Nenhum botão montado sem handler no mock (30 botões). Rollback v1.1.313. Campo NÃO PROVADO. Nenhum ticket fechado.

## 1.1.313 — 2026-12-16

- LIC-288 (Google lendo ZIP): lazyEbook deixava etapa presa em Gerando MOBI após concluir, gerando ticket STATE_CLEAN/gerar-arquivo; agora etapa vira MOBI/EPUB pronto. wireDirect trava de 60s furada por hash com relógio; agora chave estável etapa+erro. reconstructBoxes respeita foto/quadro abaixo ao crescer e validador acusa colisão também em caixa reconstruída. Mock vermelho→verde; rollback v1.1.312. Campo NÃO PROVADO. Nenhum ticket fechado.

## 1.1.311 — 2026-12-15

- LIC-286 (grupos parado/traduzindo/OCR/guardado/IA lotada, auditoria com mock): fatiar página gigante era O(n²) síncrono (26s mock aqui) e congelava a tela — peso incremental, mesmo corte. retryDelay do corpo Gemini sem teto virava espera de horas — teto de 300s igual ao header. 429 de billing/quota (insufficient_quota) não é lotação: nomeado saldo/billing, sem retentar como espera. Uniformização não duplica mais o termo certo ao lado do proibido (Experiente Calejado vira Experiente, não Experiente Experiente). Baixar formato único ganha timeout igual ao ZIP. Cache OCR respeita teto e Parar. Erro do gate resumido em vez de dezenas de milhares de caracteres. Rollback v1.1.310. Campo NÃO PROVADO. Nenhum ticket fechado sem campo e palavra do Gustavo.

## 1.1.310 — 2026-12-15

- LIC-285 (grupos de tickets + igual foto/mangá): MOBI de livro grande congelava o celular em "gerando MOBI" — compressão PalmDOC era O(n²) por bloco (mock 301 páginas de texto variado: 53s aqui, muito mais no Moto G15). Agora índice hash de trigramas, mesmo formato e roundtrip exato (mock ~1s). Caixa reconstruída alargada não invade foto nem quadro de mangá vizinho na mesma faixa, e cor/fundo da faixa do título acompanha a caixa quando a tradução traz o título. Fixtures livro com foto e mangá seguem para teste frio. Rollback v1.1.309. Campo NÃO PROVADO até ZIP novo. Nenhum ticket fechado sem campo e palavra do Gustavo.

## 1.1.309 — 2026-12-15

- LIC-284 (ZIP45, v1.1.308): corpo no lugar, arte e texto certos, mas título G0 NOVO pequeno na faixa e caixas da direita estreitas (frase quebrava em duas linhas onde o original tinha uma). Agora a caixa reconstruída alarga até a margem da coluna dela (direita até a margem da página, esquerda até a calha, sem invadir a outra coluna), título coberto na cor da faixa e redesenhado branco na posição. Fixtures de prova de livro com foto e mangá preparadas para teste frio. Rollback v1.1.308. Campo NÃO PROVADO até ZIP novo.

## 1.1.308 — 2026-12-15

- LIC-283 (ZIP43, v1.1.307): texto português certo, mas só 4 arquivos e nenhum PDF; gate barrou no preflight diagramacao-original sem nomear o motivo no relatório. Causa provada: a última frase traduzida era mais longa que a linha OCR dela e a caixa de uma linha estourava na fonte mínima, mesmo com a página vazia embaixo. Agora a caixa reconstruída cresce só no espaço livre abaixo (até a próxima caixa da mesma coluna ou a margem, no máximo duas linhas), fonte continua a da linha original, e o gate nomeia a divergência no erro. Sem espaço, excedente segue reprovando nomeando. Rollback v1.1.307. Campo NÃO PROVADO até ZIP novo.

## 1.1.308 — 2026-12-15

- LIC-282 (ZIP41, v1.1.306): texto português certo sem hifenizar e sem rodapé, mas todas as linhas dentro da faixa azul do título, título G0 NOVO pequeno sobrando, direita e pé vazios. Causa provada: no campo a tradução volta num bloco só (frases separadas por quebra simples); com um bloco a reconstrução fundia todas as caixas OCR num retângulo no topo. Agora reconstruindo o bloco se parte pelas linhas (e pelas frases quando o número bate com as linhas OCR), título só na faixa, corpo à direita e pé esquerdo como o original; validador reprova corpo concentrado na faixa do título. Rollback v1.1.306. Campo NÃO PROVADO até ZIP novo.

## 1.1.306 — 2026-12-15

- LIC-281 (print v1.1.305 pt, "falta coisa ali"): título G0 NOVO na faixa azul sem cobrir, rodapé Página 1 de 1 inventado e fonte maior que o original. Agora título da arte vira heading coberto na cor da faixa e redesenhado na posição, página reconstruída sem fólio original não ganha rodapé (juramentada/booklet/fólio original numeram; livro em fluxo mantém), e caixa/fonte nascem do retângulo e da altura da linha OCR sem inflar. Rollback v1.1.305. Campo NÃO PROVADO até ZIP novo. Checklist: livro grande, pessoa de fora, falante guarani, MOBI real e economia seguem só campo provando.

## 1.1.305 — 2026-12-15

- LIC-280 (ZIP38, v1.1.304): texto certo mas PDF sem imagem e nota genérica sobrando. Causas provadas: arte adiada na extração nunca voltava porque extractPdfArt não era chamada no baixar PDF, e nota placeholder só reprovava com inglês junto. Agora baixar PDF recolhe a arte original antes de diagramar, página OCR sem arte recolocada declara arte esperada e reprova nomeando, e nota placeholder sobrando reprova e entra em reparo dentro do teto. Rollback v1.1.304. Campo NÃO PROVADO até ZIP novo.

## 1.1.304 — 2026-12-15

- LIC-279 (ZIP37): diagramação reconstruída, não só reprovada. Página escaneada volta como fundo original, cobertura opaca sobre cada linha antiga do OCR local e tradução encaixada nos retângulos do texto antigo, duas colunas, mesmo tamanho/número de páginas, sem inglês selecionável escondido. Sem caixas OCR não há reconstrução honesta e o validador reprova nomeando. Modelo de visão segue só opt-in (estimativa+confirmação, teto, nunca restrito). Rollback v1.1.303. Campo NÃO PROVADO até ZIP novo.

## 1.1.303 — 2026-12-15

- LIC-278 (ZIP36): antônimo aberto/fechado em guarani escapava quando OCR colava `isopen`/`isclosad` e os dois polos estavam na mesma parte. Detector normaliza a forma colada, pareia frase a frase e acusa polo sumido com oposto sobrando; reparo dentro do teto com instrução fechada open=ojepe'a, closed=oñemboty. Campo novo NÃO PROVADO.

## 1.1.302 — 2026-12-15

- Reparo da parte suspeita (ZIP34/ZIP35 duplicados, v1.1.301): gate reprovava certo mas repairCalls=0 e nenhum PDF saía — cor trocada, resíduo em inglês e nota do tradutor sobrando não estavam na lista crítica do reparo. Agora parte suspeita por cor/inglês/nota entra em reparo dentro do teto de 12, com instrução fechada de cor (guarani: blue/green=hovy, hũ só preto, palavra comum sem nota); candidato corrigido libera pendingRepair/suspectParts, candidato igual reprova nomeando o motivo sem loop infinito e sem regastar prontas. LIC-277; rollback v1.1.301. Campo NÃO PROVADO.

## 1.1.301 — 2026-12-15

- Diagramação (ZIP32, G0 com imagem): comparação honesta — mesmo A4/1 página e texto certo, mas arte e duas colunas perdidas e PDF como conferido. Geometria determinística manda: validador diagramacaoOriginalCheck reprova arte/coluna/caixa perdida, colisão e excedente no preflight (não sai conferida); caixas de linha do OCR local guardadas em fração da página inferem colunas sem rede; modelo de visão só opt-in p/ página difícil (estimativa+confirmação, teto 30, nunca restrito/missão, cache só JSON sem imagem) e região figure vira caixa marcada na posição, nunca scan com inglês impresso. LIC-276; rollback v1.1.300. Campo NÃO PROVADO.

## 1.1.300 — 2026-12-15

- Campo G0 novo com imagem (OCR, inglês→guarani): origem automática não desliga mais o detector de cor/antônimo, nota do tradutor não cala o detector, azul/verde→hũ reprova mesmo sem pareamento de frases, inglês residual fechado (green/blue/door…) reprova no QA, complete=0 do gate nunca vira “conferida”/100% na tela (uma régua só tela/PDF/Retomar) e crédito final só de quem respondeu (api-done). LIC-275; rollback v1.1.299. Campo novo NÃO PROVADO.

## 1.1.299 — 2026-12-15

- Ataques à cápsula 273 auditados no código: verde→preto em guarani agora reprova (hovy cobre azul e verde, hũ legítimo não acusa), parte suspeita corrigida libera complete/exportação sem prender bloqueio, continuação de diagramação reprova no preflight por não bater página por página. LIC-274; rollback v1.1.298. Campo novo NÃO PROVADO.

## 1.1.298 — 2026-12-15

- ZIP29 de campo: azul que virou preto (hũ) em guarani agora reprova no detector semântico inglês→guarani e barra complete/exportação; Retomar reabre só a parte suspeita; caixa lateral não encolhe fonte abaixo do legível, excedente reflui. LIC-273; rollback v1.1.297. Campo novo NÃO PROVADO.

## 1.1.297 — 2026-12-15

- Terminar o site no método do Gustavo: PDF, carga de treinamento/glossário e chaves da pessoa na tela principal, um botão só Traduzir/Retomar/Parar, recompila página por página; resto em Mais opções. LIC-272; rollback v1.1.296. Campo NÃO PROVADO.

## 1.1.296 — 2026-12-15

- Portal quieto por decisão do Gustavo; rodapé sempre visível com links de todas as coisas: Tradutor, Sala de Agentes, códigos dos dois, Patreon, Banda, carrodogolpe e Fix My Code só texto em construção. LIC-271; rollback v1.1.295.

## 1.1.295 — 2026-12-15

- Log da Sala labs143 auditado: patch inventado das madames não entrou; pensamento misto entre provedores não some mais do custo e diagnóstico lê persisted() real sem zero fingido. LIC-270; publicação v1.1.295 nesta rodada por aprovação ampla do Gustavo, rollback v1.1.294.

## 1.1.294 — 2026-12-15

- Detector semântico acerta contração modal (couldn't/wouldn't/shouldn't), prefixo negativo português fechado sem esconder inversão e kept solto removido; Magic Gate lê verifyFixOk booleano; nome próprio não cruza parágrafo. Resposta do Google (SWARM-GOOGLE-11) auditada e aplicada adaptada com teste vermelho→verde. LIC-269; publicação v1.1.294 nesta rodada por aprovação ampla do Gustavo, rollback v1.1.293.

## 1.1.293 — 2026-12-15

- Detector semântico acerta contração inglesa (didn't/can't/won't): tradução certa não acusa mais e inversão real não passa limpa; Magic Gate enxerga os problemas de qualidade passados pelo chamador. Resposta do Google (SWARM-GOOGLE-10) auditada e aplicada adaptada com teste vermelho→verde. LIC-268; publicação v1.1.293 nesta rodada por aprovação ampla do Gustavo, rollback v1.1.292.

## 1.1.292 — 2026-12-15

- Detector semântico com vivo/morto e quente/frio exatos e negação acrescentada na tradução marcando conferir, sem acusar negação implícita inglesa; token-base recusa usage inválido e cache maior que a entrada, sem inventar número. Patch de qualidade auditado e aplicado adaptado com teste vermelho→verde. LIC-267; publicação v1.1.292 nesta rodada por aprovação ampla do Gustavo, rollback v1.1.291.

## 1.1.291 — 2026-12-15

- Detector semântico sem falso positivo em frase mista/cor escura e sem escapar por ponto-e-vírgula; custo de tokens recusa preço negativo e cache sem preço de cache; economia exige as mesmas unidades avaliadas e decide pelo custo separado quando há preço declarado. Resposta do Google (SWARM-GOOGLE-09) auditada e aplicada adaptada com teste vermelho→verde. LIC-266; publicação v1.1.291 nesta rodada por aprovação ampla do Gustavo, rollback v1.1.290.

## 1.1.290 — 2026-12-15

- Detector semântico sem falso positivo no imperativo e sem falso negativo em parágrafo pareado, presente e negação; neurotradução local com pré-voo de disco, confirmação de tamanho/licença e cancelamento antes de baixar o modelo; custo de tokens separado em cache/pensamento, dólar só com plano pago e preço conhecido. Resposta do Google (SWARM-GOOGLE-08) auditada e aplicada adaptada com teste vermelho→verde. LIC-265; publicação v1.1.290 nesta rodada por aprovação ampla do Gustavo, rollback v1.1.289.

## 1.1.289 — 2026-12-15

- Fronteira do log aceita o formato real do terminal e não vaza rodada de outro job; suspeita nova vence NEUTRA antiga; cache isolado não fabrica total zero; detector semântico leve inglês→português barra cor e antônimo trocados sem falso positivo em metáfora conhecida. Resposta do Google (SWARM-GOOGLE-07) auditada e aplicada com teste vermelho→verde. LIC-264; publicação v1.1.289 nesta rodada por aprovação ampla do Gustavo, rollback v1.1.288.

## 1.1.288 — 2026-12-15

- Sensor do ticket sem inflar tentativa e isolado por job/rodada, gate e Magic Gate barrando evidência suspeita e inversão de sentido, economia só com qualidade avaliada e neurotradução provada com motor mock. Resposta do Google (SWARM-GOOGLE-06) auditada e aplicada com teste vermelho→verde. LIC-263; publicação v1.1.288 nesta rodada por aprovação ampla do Gustavo, rollback v1.1.287.

## 1.1.287 — 2026-12-15

- Retry na mesma chave conta na reconciliação despachado=respondido+falhou, token-base sem zero fingido no summary e inversão de sentido (antônimo/negação) barra complete/exportação e derruba gateComplete na auditoria. Resposta do Google (SWARM-GOOGLE-05) auditada e aplicada com teste vermelho→verde. LIC-262; publicação v1.1.287 nesta rodada por aprovação ampla do Gustavo, rollback v1.1.286.

## 1.1.286 — 2026-12-15

- Usage por parte e por chave sem zero inventado, despachado=respondido+falhou por chave, sensor do ticket isolado por rodada/job e token-base sem zero fingido. Resposta do Google (SWARM-GOOGLE-04) auditada e aplicada com teste vermelho→verde. LIC-261; publicação v1.1.286 nesta rodada por aprovação ampla do Gustavo, rollback v1.1.285.

## 1.1.285 — 2026-12-15

- Log sem ponto de interrogação: cada parâmetro sai com valor medido ou estado nomeado (nao-gerado, sem-amostra, sem-licenca, nao-aplicavel, nao-medido), sem número inventado; normalizeUsage preserva ausência como null. Resposta do Google (SWARM-GOOGLE-03) auditada e aplicada adaptada com teste vermelho→verde. LIC-260; publicação v1.1.285 nesta rodada por aprovação ampla do Gustavo, rollback v1.1.284.

## 1.1.284 — 2026-12-15

- Usage do Gemini sem zero inventado: campo ausente no usageMetadata fica null, sem nenhum campo devolve null e sem entrada ou saída marca usageIncomplete (não prova usage medido). Patch em assets/providers.js com teste vermelho→verde. LIC-255; publicação v1.1.284 nesta rodada a pedido do Gustavo, rollback v1.1.283.

## 1.1.283 — 2026-12-15

- Usage incompleto não prova mais o estágio usage (fica visível como incomplete) e taxa de aprovação sem tentativas vira sem amostra, nunca 100 inventado. Resposta do Google (SWARM-GOOGLE-02) auditada e aplicada local com teste vermelho→verde. LIC-253; publicação v1.1.283 nesta rodada a pedido do Gustavo (LIC-254), rollback v1.1.282.

## 1.1.282 — 2026-12-15

- Usage na evidência sem falso positivo: `false`, `0`, `{}` e `{known:false}` não provam mais o estágio usage, e `usageMetadata` real prova só a parte medida, sem contaminar a vizinha. Resposta do Google (SWARM-GOOGLE-01) auditada e aplicada com teste adaptado. LIC-247; publicação v1.1.282 nesta rodada a pedido do Gustavo (LIC-248), rollback v1.1.281.

## 1.1.281 — 2026-12-15

- Evidência do Retomar sem regasto: parte retomada marcada, motor do projeto como procedência sem inventar provedor e exportação marcada na auditoria do ZIP; usage segue buraco honesto NÃO MEDIDO. LIC-242, rollback v1.1.280.

## 1.1.280 — 2026-12-15

- Música: toque duplo antes do carregamento não cria dois players (guarda em voo no fundo/capas) e desligar limpa o watchdog de 1s, sem acordar o celular à toa. Mock de ML/maestro verde sem rede. LIC-232, rollback v1.1.279.

## 1.1.279 — 2026-12-15

- Suíte inteira rerodada em lotes e vermelhos corrigidos: versões sintéticas do F5 fora do bump, pin velho fora, paralelismo por chamadas simultâneas e abertura/carga de volta aos tetos. LIC-229, rollback v1.1.278.

## 1.1.278 — 2026-12-15

- Diagramação sem perder linha: excedente de caixa original pequena reflui p/ a página de continuação; sem reflow, o preflight barra como erro em vez de cortar texto em silêncio. LIC-227, rollback v1.1.277.

## 1.1.277 — 2026-12-15

- Memória negativa sobrevive ao Retomar: anel guardado no checkpoint e na Cópia, assinatura casa em projeto novo. LIC-224, rollback v1.1.276.

## 1.1.276 — 2026-12-15

- Memória negativa barra regasto: mesma falha de reparo na mesma versão não chama a IA de novo; fica pendente nomeada e versão nova tenta de novo. LIC-223, rollback v1.1.275.

## 1.1.275 — 2026-12-15

- Renomear o arquivo não orfana o pronto: mesmo conteúdo, língua e tamanho pode adotar cópia do guardado com confirmação, sem apagar o antigo. LIC-222, rollback v1.1.274.

## 1.1.274 — 2026-12-15

- ZIP sem imagens com documento dentro não cai mais na rota mangá: traduz o PDF/texto/legenda de dentro. LIC-221, rollback v1.1.273.

## 1.1.273 — 2026-12-15

- Nota do tradutor não vira negação acrescentada; tela não diz conferida/100 com verifyFix reprovado. LIC-220, rollback v1.1.272.

## 1.1.272 — 2026-12-15

- Mapa avançado: REQ-26 e colisão de arte NÃO MEDIDA nomeada nos dois caminhos do olho canvas, sem nível ok otimista. LIC-218, rollback v1.1.271.
- Suíte inteira medida em lotes (420 arquivos, 502 testes) e 5 vermelhos corrigidos: evidence.js e magic-gate.js no CORE do service worker, tetos medidos, pin g0-recovery e ticket15 atualizados. LIC-219.

## 1.1.271 — 2026-12-14

- QA antônimo/negação sem falso positivo de língua; evidência nomeada e F5 idempotente. LIC-211, rollback v1.1.270.

## 1.1.270 — 2026-12-14

- Antônimo negado não acusa inversão; auditoria nomeia estágios buraco; hash recalcula do texto atual; colisão do olho canvas NÃO MEDIDA; manifesto com origem; OPFS com metadados. LIC-210, rollback v1.1.269.

## 1.1.269 — 2026-12-14

- QA barra inversão por antônimo conhecido (aberto×fechado e pares de polaridade); etapa guardada transitória vira instrução de Retomar/Baixar. Inclui máquina de estados formal da LIC-208.

## 1.1.267 — 14/12/2026 — memória negativa automática e índice único de evidências (LIC-207; rollback v1.1.266)

- F5: falha vira assinatura canônica classe/exata sem texto nem chave, anel cap 64 na Cópia, repetida na mesma versão não regasta igual e retry pós-correção não é barrado. F6: índice único 11 estágios por parte, entradaId sem nome do livro, buraco nomeado nao-provado. Teste vermelho→verde continuar-f5f6-207, vizinhos verdes, suíte inteira não rerodada. Campo da v1.1.267, MOBI, pessoa de fora e economia NÃO PROVADOS/NÃO MEDIDOS; nunca limpar guardado/chaves.

## 1.1.266 — 14/12/2026 — evidência na rota normal, magic-gate na produção (LIC-198; rollback v1.1.265)

- Auditoria de campo saía evidenceOk=0 com gate fechado: só a rota local carimbava evidência. evidenceForProject carimba hashes locais/QA/gate na rota normal e na auditoria, swarmVerdict null honesto. exportBookFormats de entrega chama assertMagicGate (REQ-21); exportDocument direto nomeado sob o mesmo gate (REQ-22); cobertura dos requisitos medida 17/22 teste, 11/22 provado local, 3/22 campo. Teste vermelho→verde pode-fazer2-198, vizinhos verdes, suíte inteira não rerodada. Campo da v1.1.266, MOBI, pessoa de fora e economia NÃO PROVADOS/NÃO MEDIDOS; nunca limpar guardado/chaves.

## 1.1.265 — 14/12/2026 — plural página/páginas na tela e no log (LIC-197; rollback v1.1.264)

- Campo v1.1.264 mostrou "1 páginas" na extração, na tela Traduzindo e na tela conferida. pageLabel concorda singular/plural e o adjetivo traduzida/traduzidas; log de extração pt/en diz 1 página/page. Teste vermelho→verde tests/plural-paginas-197.test.mjs, vizinhos verdes, suíte inteira não rerodada. Campo da v1.1.265, PDF/ZIP pós-Retomar, MOBI, pessoa de fora e economia NÃO PROVADOS/NÃO MEDIDOS; nunca limpar guardado/chaves.

## 1.1.264 — 14/12/2026 — Terminar atividades: suíte inteira publicada (LIC-190; rollback v1.1.263)

- Correções locais da LIC-189 publicadas: suíte inteira (415 arquivos) verde sem afrouxar o gate — pins de versão atualizados, tetos de tamanho medidos e registrados, plural página/páginas nas mensagens de reabertura do PDF, STATUS com hash real, fixtures anteriores ao gate obrigatório corrigidas. Campo da v1.1.264, MOBI, pessoa de fora e economia NÃO PROVADOS/NÃO MEDIDOS; nunca limpar guardado/chaves.

## 1.1.263 — 14/12/2026 — Requisitos vivos e resto corrigível (LIC-187; rollback v1.1.262)

- Tabela única de requisitos vivos em docs/requisitos-vivos.md (REQ-01..20, prova local × campo separados). Modo Missão não grava OPFS; apagar guardado e destruição forense limpam o OPFS; restaurar a mesma Cópia 2× não dobra contabilidade; evidência da rota local com QA+gate reais e contagem na auditoria. Teste vermelho→verde pode-fazer-187, vizinhos verdes, suíte inteira não rerodada. Campo da v1.1.263, MOBI, pessoa de fora e economia NÃO PROVADOS/NÃO MEDIDOS; nunca limpar guardado/chaves.

## 1.1.262 — 14/12/2026 — Fechar verdade: furos F2/F3 corrigidos (LIC-186; rollback v1.1.261)

- Magic-gate e exportDocument direto reavaliam o texto atual; NEUTRA velha sem hash não libera texto novo; rota local SUSPEITA não completa; merge stale não apaga suspeita nova; evidência com hash local. Teste vermelho→verde fechar-verdade-186, vizinhos verdes, suíte inteira não rerodada. Campo da v1.1.262, MOBI, pessoa de fora e economia NÃO PROVADOS/NÃO MEDIDOS; nunca limpar guardado/chaves.

## 1.1.261 — 14/12/2026 — Swarm adversária: re-gate do texto atual (LIC-181; rollback v1.1.260)

- Registro velho ACEITA não entrega texto novo: o gate reavalia as partes atuais localmente e o pior veredito manda; hidratação com cópia nunca avaliada barra. Teste com texto extraído de verdade do PDF, sem rede/fichinha, documentIgnored visível e contagem reaberta divergente barrando. Vizinhos verdes; suíte inteira não rerodada. Campo da v1.1.261, MOBI, pessoa de fora e economia NÃO PROVADOS/NÃO MEDIDOS; nunca limpar guardado/chaves.

## 1.1.260 — 14/12/2026 — documento divergente fora e PDF reaberto (LIC-180; rollback v1.1.259)

- exportPdfBook ignora options.document/doc/pages do chamador e remonta sempre do projeto hidratado conferido pelo gate; exportBookFormats não monta documento à toa quando o pedido é só PDF (código leve, sem esquentar o celular). Bytes gerados são reabertos com o pdf-lib já carregado, páginas conferidas, e o gate pós-PDF barra entrega sem reabertura. Teste mock sem rede/fichinha tests/fazer-tudo-180.test.mjs vermelho→verde, vizinhos verdes; suíte inteira não rerodada. Campo da v1.1.260, MOBI, pessoa de fora e economia NÃO PROVADOS/NÃO MEDIDOS; nunca limpar guardado/chaves.

## 1.1.259 — 14/12/2026 — bibliografia aplicada à diagramação (LIC-175; rollback v1.1.258)

- Revisão bibliográfica com nível honesto em docs/REFERENCIAL-TEORICO.md e aplicada: rodapé do PDF a 36pt (12,7mm) da borda, na fonte Unicode embutida quando houver; EPUB com CSS, página de título, título limpo sem nome de arquivo e UUID v4. Teste mock sem rede/fichinha tests/bibliografia-diagramacao-175.test.mjs vermelho→verde, vizinhos verdes. Campo da v1.1.259, MOBI, pessoa de fora e economia NÃO PROVADOS/NÃO MEDIDOS; nunca limpar guardado/chaves.

## 1.1.258 — 14/12/2026 — diagramação sem alternativas do reparo (LIC-174; rollback v1.1.257)

- Arquivos v1.1.257 de campo (PDF/EPUB/Roseta/HTML) saíram com alternativas impressas: "Pe rokẽ hũ (he'õva) / Pe rokẽ hovy oikeha ojepe'a. (Pe rokẽ hovy ojepe'a)." cleanTranslationText colapsa para a frase final já paga, sem fichinha, limpando o guardado na exportação; parêntese com conteúdo novo e barra legítima ficam. Prompt de reparo exige uma frase só. Teste vermelho→verde tests/diagramacao-alternativas-174.test.mjs, vizinhos verdes. Campo da v1.1.258, MOBI, pessoa de fora e economia NÃO PROVADOS/NÃO MEDIDOS; nunca limpar guardado/chaves.

## 1.1.257 — 14/12/2026 — contabilidade do respondedor e do reparo (LIC-172; rollback v1.1.256)

- keyStats.calls conta quem responde diferente da reserva, o reparo (sucesso e falha despachada) e a retradução anti-cópia só com fetch despachado; orçamento sem despacho não conta. Mock do campo: NVIDIA falha, Gemini responde+repara = nvidia calls=1, gemini calls=2.
- Pedra Roseta barrada repete o carimbo PARCIAL / SUSPEITA no fim do arquivo.
- Teste vermelho→verde tests/terminar-lista-172.test.mjs. Campo da v1.1.257, Retomar, MOBI, pessoa de fora e economia NÃO PROVADOS/NÃO MEDIDOS; nunca limpar guardado/chaves.

## 1.1.256 — 14/12/2026 — carimbo PARCIAL/SUSPEITA na Pedra Roseta barrada (LIC-168; rollback v1.1.255 SHA 3a84a2f2fba3b1a8bb27e054bc83f1a829edaa67)

- ZIP negativo v1.1.255 (LIC-167): nenhuma entrega de livro saiu como pronta, mas a Pedra Roseta dentro do ZIP carregava o texto suspeito sem aviso no próprio arquivo. Correção: rosettaStamp/rosettaMarkdown carimbam "# PARCIAL / SUSPEITA" na primeira linha quando há parte suspeita (lista ou veredito do gate), reparo pendente, incerta, faltando ou verificação ausente/reprovada, com motivos e Retomar sem regastar; rodada conferida completa sai sem carimbo. Teste vermelho→verde tests/carimbo-roseta-168.test.mjs, vizinhos verdes. Campo da v1.1.256, MOBI no aparelho e economia NÃO PROVADOS/NÃO MEDIDOS; nunca limpar guardado/chaves.

## 1.1.255 — 14/12/2026 — suspeita velha não trava complete (LIC-162; rollback v1.1.254 SHA c63e3c81c2b3593b05e3cc8f0cec63178125ae7f)

- Campo v1.1.254 21:01: reparo aceito QA 3->0, verifyFixOk=1, pendentes=0, mas complete=0 e "suspeita(s) 1" também no Retomar sem regastar. Causa: suspectParts só somava por merge com a lista velha guardada. Correção: reconcileSuspectParts deriva a lista do gate do texto atual (ACEITA/NEUTRA sai e limpa status/report; SUSPEITA/REJEITA de agora fica, inclusive falta de marcador), no fim do verifyFixLoop e no gate final; log lê a lista reconciliada; auditoria nomeia suspectParts/pendingRepair/gateComplete/verifyFixOk. Teste vermelho→verde tests/campo-1254-suspeita-velha.test.mjs, vizinhos verdes. Campo da v1.1.255, qualidade semântica, MOBI no aparelho e economia NÃO PROVADOS/NÃO MEDIDOS; nunca limpar guardado/chaves.

## 1.1.254 — 14/12/2026 — ticket #109: DIAG não apaga 1/1 (LIC-160/161; rollback v1.1.253 SHA 1c03ac113ed92d0d45bfd594b2b4fa2a17d36b0c)

- Ticket #109: Retomar 1/1 complete=1, mas DIAG saiu pts=0/0 maxPts=1/0. Causa: sensores com partesTotal=0/partesProntas=0 e partesSessao=1 apagavam a prova do log. Correção: denominador nunca menor que o numerador contado (sessão/guardado/prontas), nos sensores e no buildTicket. Sem PDF gerado, code=NO_PROOF continua honesto. Teste vermelho→verde tests/ticket109-diag-pts.test.mjs, vizinhos verdes. ZIP de campo v1.1.253 conferido: PDF guarani 7.933 bytes com ẽ e NotoSans embutida, EPUB lang=gn; anotação de reparo vazada no texto final registrada LIC-160, qualidade sem revisão de falante, MOBI no aparelho e economia NÃO MEDIDOS. Nenhum ticket fechado sem campo da versão nova, nunca limpar guardado/chaves.

## 1.1.253 — 14/12/2026 — makeBook/multilíngue sob gate único (LIC-145/147/148; campo/G0 NÃO PROVADOS; rollback v1.1.251 SHA 5d9e3c329c4c8d64ff12d4819f3d9adf6569cc4b)

- LIC-148: makeBook força entrega (diagnóstico/enforce false não vazam), devolve evidência VERIFIED; multilíngue só monta ZIP/PDF único com evidência por língua, clarear confere cabeçalho/páginas; flag diagnosticExport guardada não desliga gate. LIC-145 renderer/verifyFix e LIC-147 golden/diagnóstico entram publicados. G0 aberto aguardando palavra e sentido negativo; economia NÃO MEDIDA.

## 1.1.253 — 14/12/2026 — gate obrigatório em toda saída (LIC-144; campo/G0 NÃO PROVADOS; rollback v1.1.250 SHA bee12cde0b72dc299f1aa5eee48568b9b8c887d1)

- Auditoria do bypass: enforcement era opcional (`enforceExportGate` ausente/false) em exportPdfBook/exportBookFormats/ebooks e helpers; chamador que omitia entregava sem verifyFix/não-avaliado. Agora obrigatório em toda saída de entrega (PDF, markdown ZIP, txt, html, docx, epub, mobi, arquivo único, TMX): ausente/false não desliga, só diagnóstico marcado passa, nunca como pronto. Sem registro, o gate avalia as partes na hora (0 chamadas); documento carrega gateRecords/verifyFix do projeto. Teste negativo `gate-obrigatorio-144` em todas as saídas + positivo guarani provado. Campo/economia NÃO MEDIDOS, G0 aberto, nenhum ticket fechado, nunca limpar guardado/chaves.

## 1.1.250 — 14/12/2026 — sequência bus/scheduler/parallel/swarm/evidence/magic gate (LIC-143; campo/G0 NÃO PROVADOS; rollback v1.1.249 SHA 9cb9cb44c6a3d38b6be349d0cd863d66ed15b560)

- Primeira camada ligada sem nova frente: translation-bus (contrato único de motor), scheduler (reuse/concorrência conservadora), parallel-executor já existente, swarm de sete funções sem votação, evidence por parte e magic-gate PASS/BLOCK sobre o export gate. Rota local/neural passa pelo bus+scheduler e grava evidence; swarm/magic são módulos puros testados, fora do caminho quente. Mock/local verde; qualidade/economia de campo NÃO MEDIDAS, G0 aberto, nenhum ticket fechado, nunca limpar guardado/chaves.

## 1.1.249 — 14/12/2026 — plano fechado: fundamento C1 + DocumentIR/validador/canário (campo/G0 NÃO PROVADOS; rollback v1.1.248)

## 1.1.248 — 14/12/2026 — G0: portão de exportação (publicada por autorização do Gustavo 18:23; campo/G0 NÃO PROVADOS; rollback v1.1.247 SHA fb45e6d0bcb06629196ef358596ebe77f35ffc87)

- Campo 17:32 v1.1.247 reproduziu inglês como guarani: QA 2, reparo 0, complete=0, tela Pronto, PDF inglês 1.245 bytes. Correção local LIC-102/106/117/118/122: cópia curta e faltando sem piso, atribuição de quem respondeu, gate por veredito barrando suspeita/pendente/incerta/não avaliada/verifyFix ausente ou crítico, hidratação antes do gate/documento, pós-PDF barrando cabeçalho/preflight/complete/offBox, Pronto só depois do PDF validado, diagnóstico separado.
- Testes gate rerodados verdes antes de publicar. G0 segue aberto até teste frio novo nos dois sentidos, PDF aberto/conferido e palavra do Gustavo. Nenhum ticket fechado, nunca limpar guardado/chaves.

## 1.1.247 — 13/12/2026 — G0: Bold fora do mapa SRI (publicada por decisão do Gustavo 23:25; campo/G0 NÃO PROVADOS; rollback v1.1.246 SHA 8da94705cd517e89e2139e6d3babd35d9d543cc7)

- Campo 23:10 v1.1.246: guarani correto em RAM, QA ok, baixar PDF = erro honesto `falha_unicode`, nada corrompido. Olhar de novo achou a porta no código: `assets/cdn.js` montava o mapa de integridade filtrando chaves `/Font$/`; as 8 `*FontBold` terminam em `Bold` e ficavam fora; SRI fail-closed rejeitava o Bold sempre e `Promise.all([regular,bold])` matava o par. Mesma causa do `?` silencioso da v1.1.245 e do erro honesto da v1.1.246. Não era rede/CORS.
- Correção: filtro `/Font(Bold)?$/`, mapa exportado, teste `fonte-bold-sri-11247` enumerando as 19 chaves de fonte (11 no mapa velho simulado, 19 no novo), `fb=` também na linha `pdf-build-error`. Sem degradar para regular em silêncio.
- G0 só fecha com campo frio v1.1.247 + PDF guarani baixado/aberto sem `?` + log `fb=ok` + OK do Gustavo. Nenhum ticket fechado, Sala 1 intacta, nunca limpar dados/guardado/chaves.

## 1.1.246 — 13/12/2026 — G0 novo: fonte Unicode sem fallback silencioso (publicada por decisão do Gustavo 22:46; campo/G0 NÃO PROVADOS; rollback v1.1.245 SHA 3be639e3af2036003989dac65d959dc67773ff43)

- Campo 20:38–21:07: PDF guarani 1 página abria com `?` no lugar do ẽ (pdffonts só Helvetica WinAnsi). Causa do elo no aparelho segue NÃO DETERMINADA entre as portas; o defeito de código era o silêncio: `catch=>null` -> Helvetica -> `safeText '?'`, PDF "pronto" corrompido.
- Correção: retry de fonte/fontkit, `cachedFont` não guarda falha na sessão, render com fonte Unicode/hebraica na thread principal (worker recarregava fontkit por blob e a falha dele era silenciosa), erro honesto em vez de PDF com `?`, e `fb=`/`fbUnicode`/`fbFontkit`/`fbEmbutido` na linha prova da ordem.
- Teste `g0-novo-fonte-unicode-11246` verde. G0 só fecha com campo frio + PDF aberto/conferido sem `?` + log `fb=ok` + OK do Gustavo. Nenhum ticket fechado.

## 1.1.245 — 13/12/2026 — loader cura-SW (campo 19:44 módulo não carregou; rollback v1.1.244 SHA c9ec663e4ba340fd23e1be481a3183edf643b365)
- Campo 13/12/2026 19:44–19:45 (prints Android): rodapé já v1.1.244, mas `Failed to fetch dynamically imported module basico.js?v=1.1.244&retry=1` repetiu após recarregar; causa encontrada depois: `assets/hash.js` existia só local (untracked, nunca publicado) e `basico.js`/`api.js` importam `./hash.js` — 404 no Pages derrubava o import dinâmico inteiro; `hash.js` publicado junto e trava de CI `imports-existem-11245` adicionada (no checkout só-versionados ela barra import para arquivo fora do repo). Correção: loader tenta + retry, registra/atualiza o SW da versão nova sem skipWaiting (livro ativo em outra aba não é interrompido; install pré-cacheia o CORE da versão exata), espera a instalação com teto de 9s e tenta de novo; sucesso limpa o reload-once. SW: pré-cache versionado com `cache:'no-store'` e 1 retry de rede no pedido versionado, sem misturar versão (ticket #31 intacto). Nada apaga dados/guardado/chaves/IndexedDB. Teste `modulo-loader-cura-sw-11245` verde; campo/G0 seguem NÃO PROVADOS, nenhum ticket fechado.

## 1.1.244 — 13/12/2026 — publicada por decisão do Gustavo (tickets/cálculos, campo pendente; rollback v1.1.243 SHA a3e756dfc0c4672c3616c9b59c049852ab878da4)
- Auditoria Nemotron do contador: log de saneamento limitado para não inundar o buffer de 300 nem expulsar evidência. Contador total mantido; log só na primeira ocorrência de cada par tipo×origem fechada (`formulario`/`barra`/`estagio`/`desconhecida`) e resumo em 10/100/1000/10000 do par (`progresso-saneado count=N tipo=... origem=... par=N resumo=0|1`, sem texto/chave/livro). Mock `progresso-saneado-log-limitado-11244` vermelho→verde (1000 saneamentos = 4 linhas). Publicação/campo NÃO PROVADOS, nenhum ticket fechado.
- Auditoria Nemotron da barra: saneamento de progresso inválido para 0 não é mais silencioso. `progressSanitizeStats` conta cada valor não-finito saneado (tipo fechado `nan`/`ausente`/`infinito`, sem texto/chave) e o log sanitizado registra `progresso-saneado count=N tipo=...`; clamp de valor finito (150→100) não conta. Mock `progresso-saneado-contador-11244` vermelho→verde. Política de reparo/publicação intacta; publicação e campo frio seguem NÃO PROVADOS, nenhum ticket fechado.
- Campo 13/12/2026 15:12:49 (303p/39 partes, v1.1.243 publicada): depois do `reparo-resumo`, erro `HTMLProgressElement` non-finite duas vezes e o fechamento caiu com 39/39 guardadas. Causa: o evento `reparo-resumo` não traz `part`/`total` e caía no cálculo da barra (`doneN/Math.max(1,undefined)` = NaN), contaminando `weightedBar`/`barMax` até `barra.value`. Correção local: eventos `reparo-tentativa`/`reparo-resumo` retornam antes da barra (livro e texto, já logados via onEvent) e todo valor de progresso que chega ao DOM passa por saneamento finito 0..100 (`progressPctSafe`, `weightedBar`, peso do tracker, restaurar formulário, barras do app). Política de reparo/publicação intacta. Mock `progresso-nao-finito-reparo-resumo-11244` vermelho→verde. Publicação e campo frio seguem NÃO PROVADOS; nenhum ticket fechado.
- Ticket #92: apertar **Parar** não sai mais como `ERR_SUDDEN_DEATH` só porque a sessão anterior terminou sem fechamento limpo. A parada atual vira `code=STATE_USER_STOPPED` (auto-pausa limpa: `STATE_AUTO_PAUSED`) e a evidência anterior continua separada como `prev=ERR_SUDDEN_DEATH`. Sem saída pronta, a tela não promete download; durante extração/OCR, o ticket usa também o total de páginas já extraído. Mock `ticket92-parar-nao-morte-subita-11244` vermelho→verde. Causa das reaberturas anteriores, publicação e campo frio seguem NÃO PROVADOS; nenhum ticket fechado.
- Lacunas do checkpoint fechadas localmente: meta separada (`coveragePages`/`markerPages`/`readyPagesUnit`) não some ao reconstruir em memória na gravação, ao restaurar Cópia nem no boot com snapshot; suspeita de marcador não é apagada pela lista de cópias idênticas; marcador duplicado dentro da cobertura vira suspeita pontual sem travar o livro nem declarar completo; cobertura conhecida que regride fica registrada em `coverageRegression`, sem schema novo da Cópia v1. Mock `checkpoint-lacunas-11244` vermelho→verde; causa no aparelho, G0-001 e campo frio seguem NÃO PROVADOS.
- Checkpoint tickets #88/#89 (17 partes/74 marcadores × registro 17/76): cobertura por intervalo e marcadores reconhecidos agora são métricas separadas (`coveragePages` × `markerPages`, legado sem unidade = `legacy-unknown`). Partes conferindo + divergência só de páginas não bloqueia mais o livro inteiro: Retomar só das faltantes, aviso no log/tela e parte com marcador a menos vira suspeita para QA/reparo pontual. Parte realmente faltando e divisão maior que o livro continuam bloqueio duro antes do gasto. Mock `checkpoint-17-74-76-reparo-11244` vermelho→verde; causa no aparelho e campo frio seguem NÃO PROVADOS, nenhum ticket fechado.
- Maestro: mock isolado da porta única em `tools/maestro-dispatcher-mock.mjs` + teste, sem ligar no produto e sem IA real (orçamento 1/10 pedidos = 1 fetch; guardado/local = evitado; orçamento/cooldown/Parar/restrito = adiado; em voo não duplica; reserva dentro do teto; modelo local com teto de aparelho). Economia segue NÃO MEDIDA; fiação no produto só depois do G0-001 e da decisão do dono.
- README pt/en corrigidos: publicada é 1.1.243; 1.1.244 é candidata local não publicada.
- Hash SHA-256 não para mais em 64 MB nem depende de Web Crypto: `assets/hash.js` calcula incremental em blocos; original File/Blob é lido por slice, saída grande em blocos, folha de conformidade calcula os três hashes localmente. Formato sob demanda ainda não gerado continua sem hash inventado.
- Reparo: candidato com críticos piores não entra, mesmo se QA total cair ou sair de cópia; motivo `criticos_subiram`. Sair de cópia sem crítico pior continua aceito.
- Streaming: depois do primeiro token, silêncio de 120s aborta com log `api-timeout` e gira pra reserva/para sem travar; antes só o primeiro token tinha deadline.
- Estimativa do reparo respeita o teto total de 12 aiCalls (20 partes × 3 rodadas não estima 36).
- Montar: tela/confirmação dizem requisições de rede reais e avisam que IBM Watson pode gastar 1 só no IAM; teto 1 pode acabar antes do modelo.
- README pt e erros de Project/Account ID não dizem mais “só nesta aba” no fluxo principal: com salvar ligado, ID fica guardado junto da chave neste aparelho.
- Mock `tickets-calculo-11244` vermelho→verde. Publicada segue 1.1.243; G0-001/campo frio pendentes, nenhum ticket fechado.

## 1.1.243 — 13/12/2026 — estável (A1 bloqueadores do sócio, campo pendente)
- Correções A1 do sócio sem mudar seleção/aceitação/teto/PDF/schema: causa de interrupção separada (`parado`/`sleep_abortado`/`network`/`auth`/`fatal`/`erro_nao_classificado`, nunca `abortado` genérico nem erro como `resposta_vazia`); `reparo-resumo` garantido uma única vez mesmo em exceção inesperada, campo não produzido ausente = NÃO DISPONÍVEL; resumo/render com `completenessDecision`/`pdfRealComplete`/`verifyFixOk`/`guardadasCheckpoint` nomeados (complete calculado no basico com suspeita/incerta; pdfReal/checkpoint não inventados). Mock completo: A/B/C/D+/E, candidato vazio, sem chave/soberania/sem entrada/orçamento pré×durante (Watson IAM)/teto/retry, causas separadas, OFF×ON idêntico, buffer 300/render/cauda/sanitize. D+/E e teto cumulativo seguem decisão de Gustavo. Campo frio pendente, nenhum ticket fechado.

## 1.1.242 — 13/12/2026 — estável (reparo A1 observabilidade, campo pendente)
- Gustavo autorizou fazer o reparo A1 após campo 88/88 com reparo pendente/PDF parcial (tickets #86/#87): observabilidade efêmera, sem mudar seleção/aceitação/teto/PDF. QA da tradução principal agora propaga `issues` (fim do `QA: ?`); reparo emite `reparo-tentativa` (qa/críticos antes-depois, despachada, aiCalls, fetches via onAttempt composto, candidato, aceito, motivo fechado; sem candidato = qaDepois ausente, nunca zero) e `reparo-resumo` (tentadas/não tentadas, fila restaurada, worthy pós-rodada-0, pendentes, verifyFixOk; abort também emite resumo). Log sanitizado só com metadados, sem chave/texto. D+/E (aceito sem melhorar) seguem decisão de Gustavo, fora do A1; teto cumulativo NÃO DETERMINADO. Mock reparo-a1-observabilidade-11242 vermelho→verde. Campo frio pendente, nenhum ticket fechado.

## 1.1.241 — 13/12/2026 — estável (missão Jules frentes 0-4, campo pendente)
- CI coleta todas as falhas; README.en Project/Account ID salvo com a chave quando salvar está ligado. Dispatcher: consenso/hedge/reparo respeitam orçamento e cooldown. G3: PDF incompleto sai marcado parcial, checkpoint fica, Retomar só o que falta. G2: checkpoint por identidade de amostra do conteúdo; guardado antigo sem identidade só entra por cópia confirmada e nunca é apagado/fundido em silêncio. SW: ativação só sem rodada/livro/outra aba ativa. Mocks frente0-4 vermelho→verde. Campo frio pendente, nenhum ticket fechado.

## 1.1.240 — 12/12/2026 — estável (Montar orçamento global de fetches)
- Montar: cap vira orçamento global de fetches reais (antes contava tentativas do buildPlan e a cadeia de reservas fazia 22 fetches com cap=1 e 30 chaves mortas). fetchBudget consumido em fetchWithRetry antes de cada fetchImpl (retry e reserva consomem; Watson IAM também), 1 reserva por provider só no Montar, keyOptions global e livro intocados, validateKeys rígido mantido. Orçamento acabado na reserva preserva a causa original (429 PerDay/rede), marcada fetchBudgetExhausted. Mock montar-orcamento-fetch-11240 vermelho→verde: cap=1→1 fetch, cap=2→2, cap=3→3, SambaNova viva cap=3→2. Campo frio pendente, nenhum ticket fechado.
- README.en: corrigida a frase que dizia que a chave não era guardada — com "Save keys here" ligado (padrão) ela fica salva neste aparelho e quem abrir o navegador pode usar (desligar/apagar em aparelho compartilhado), igual ao README em português e à tela. Só documentação, site intocado, sem bump.
- CI ambiente limpo: pdf-lib (1.17.1, mesma do CDN) vira devDependency declarada em package.json/package-lock.json e o workflow roda npm ci antes do ci-local; 22 testes passam a resolver 'pdf-lib' do repo em vez de depender de /tmp ou caminho da máquina. Vermelho (exit=1 sem npm ci) → verde (ci-local inteiro) em cópia limpa. Site intocado, sem bump.

## 1.1.239 — 12/12/2026 — estável (campo 22:38 reserva velha)
- Log campo v1.1.238 (303p/39 partes, 0 prontas): alternates fotografadas no checkout faziam cadeias em voo despachar reserva pra chave/empresa já morta (Gemini #1 429 PerDay repetida em 7 partes; SambaNova/NVIDIA rede/CORS idem). Agora a cadeia reconfere estado vivo (disabled/cooldown) antes de cada reserva; mesma varredura no reparo e na retradução de cópia. Mock campo-2238-reserva-velha-11239 vermelho (39 partes, 10 chamadas, g1/n1 repetidas) → verde (8 chamadas, cada chave 1x, 0 prontas falsas). Campo frio pendente, nenhum ticket fechado.

## 1.1.238 — 12/12/2026 — estável (G1 confirmação persistência)
- Parte conferida não sai mais de incerta no evento: só sai depois que persistParts confirma a gravação do checkpoint, e só quem tem tradução guardada (marcador sozinho continua incerta). Falha de gravação mantém incerta; Modo Missão não confirma. Mock g1-confirmacao-persistencia-11238 vermelho→verde. Campo frio pendente, nenhum ticket fechado.

## 1.1.237 — 12/12/2026 — estável (Nemotron extract/estimate)
- Erro de leitura no boot não é mais engolido: extractBookOnce/book.text falhando marca o arquivo, loga extract-boot-falhou visível e avisa na tela; estimativa de arquivo não lido é desconhecida/incompleta, nunca zero nem faixa falsa. Mesma marca no caminho de adicionar arquivo; sucesso e remoção limpam. Mock auditoria-nemotron-extract-estimate-11237 vermelho→verde. Campo frio pendente, nenhum ticket fechado.

## 1.1.236 — 12/12/2026 — estável (Nemotron restoreFile)
- Um arquivo guardado ruim não derruba mais a restauração dos outros: restoreOneFile isola erro de fileFromRecord, loga restore-file-falhou visível e só marca persistedFiles após sucesso. Mock auditoria-nemotron-restorefile-11236 vermelho→verde. Campo frio pendente, nenhum ticket fechado.

## 1.1.235 — 12/12/2026 — estável (Nemotron restore/boot)
- Snap corrompido não derruba mais o boot nem esconde checkpoint bom: restoreSnapshot saneia tipos e nunca lança. Mock auditoria-nemotron-restore-boot-11235 vermelho→verde. Campo frio pendente, nenhum ticket fechado.

## 1.1.234 — 12/12/2026 — estável (rodapé advogado)
- Rodapé visível: "Separação/comunhão total de bens: procure um advogado." Pedido de Gustavo 12/12/2026. Mock rodape-advogado-comunhao-11234 vermelho→verde. Campo frio pendente, nenhum ticket fechado.

## 1.1.233 — 12/12/2026 — estável (Nemotron checkpoint RAM-first)
- Auditoria Nemotron checkpoint: saver que pulava gravação por outra aba ativa resolvia como sucesso (onProgress logava checkpoint, parte não virava incerta); agora rejeita com código outra-aba, mensagem honesta e parte incerta. writeCheckpointRecords só mexe na RAM (savedParts/meta) no tx.oncomplete, não no get.onsuccess — abort não deixa RAM à frente do disco. Missão/sem job segue no-op intencional; persistParts manter pronta em memória p/ Cópia/monotônico é desenho (#74), confirmação é a promise do saver. usageUnknown existe no meta (máximo, 1.1.223), não ausente. Mock auditoria-nemotron-checkpoint-11233 vermelho→verde. Campo frio pendente, nenhum ticket fechado.

## 1.1.232 — 12/12/2026 — estável (Nemotron patches A/B/C auditados)
- Patch A recusado com prova: isFatalProviderError não marca disabledReason (quem marca é error.quotaDaily no onKeyFailure/catch); 429 virar fatal só quebraria o reparo (pendente vira abort) e no worker a condição já é (isFatal || keyPool.length) sem chave viva. Patch C recusado: guarda fatalFailure já existe entre gateAcquire e cursor++; pending.unshift duplicaria parte que failures já reconstrói na onda. Patch B aceito estreitado: 429 sem details mas mensagem dizendo per day/daily quota classifica quotaDaily e pausa a chave; "quota" genérico/per minute NÃO classifica (regex largo desligaria chave em limite temporário). Mock auditoria-nemotron-patches-11232 vermelho→verde. Checkout: teto de 1 reserva por empresa vale pra qualquer empresa (primária NVIDIA girava todas as irmãs Gemini na mesma parte; mock 70→68 chamadas). Campo frio pendente, nenhum ticket fechado.

## 1.1.231 — 12/12/2026 — estável (circuit 429 sem details)
- Auditoria Nemotron só provado: 429 sem QuotaFailure em todas Gemini + NVIDIA CORS gerava 114 chamadas para 22 partes no mock (cada parte girava todas as reservas da mesma empresa, ondas repetiam). Circuit: reserva da mesma empresa no máximo 1 por parte (cota Gemini é por projeto; outra empresa segue na frente), half-open — após 2 ondas de espera sem nenhuma parte pronta e tudo 429/503, para e Retomar é a sonda. Mock campo-1952-circuit-429-11231 vermelho (114) → verde (<=70). Bulkhead/fila já existiam (gate AIMD, cooldown 30s, espera visível) e não foram refeitos. Campo frio pendente, nenhum ticket fechado.

## 1.1.230 — 12/12/2026 — estável (campo 19:52 quota fail-fast)
- Log campo: todas Gemini PerDay + NVIDIA CORS, 12 em paralelo, 88 partes despachadas falhando, 0 prontas. Defeito nosso: 429 PerDay não é fatal, então sem nenhuma chave viva o worker pegava a próxima parte e falhava instantâneo até acabar o livro. Agora sem chave viva (disabled permanente na sessão: auth/rede/quota diária) o despacho para com fatal honesto de quota diária; resto nem sai do aparelho. Mock campo-1952-quota-failfast-11230 vermelho (30/30 falham) → verde (2 falham, 6 chamadas Gemini, NVIDIA CORS fora). Campo frio pendente, nenhum ticket fechado.

## 1.1.229 — 12/12/2026 — estável (Nemotron partes 14-15, fecha ciclo 1-15)
- Contador anti-spam do relay só grava hash de IP com o secret IP_SALT; sem sal, só contador global do dia (hash sem sal de IPv4 é reversível, contra o "IP nunca guardado"). Privacidade diz a verdade do sal e da busca de título (só ao traduzir, nunca restrito/Missão/local). CSP segue hipótese sem vetor provado. Campo frio pendente, nenhum ticket fechado.

## 1.1.228 — 12/12/2026 — estável (Nemotron parte 7)
- Pré-cache completo pedido durante o leve do install enfileira depois e só então responde ok; antes respondia ok só com o leve, fingindo offline completo sem SHELL/CDN. Campo frio pendente, tickets abertos.

## 1.1.227 — 12/12/2026 — estável (Nemotron parte 2)
- Arte que falha ao embutir não conta mais como recolocada no relatório do PDF (imagesPlaced conta sucesso real). Formato de imagem só png/jpg do produtor (canvas reencoda), Y é base no pdf-lib, catch de arte já relata. Campo frio pendente, tickets abertos.

## 1.1.226 — 12/12/2026 — estável (campo 18:43 quota/incerta)
- Print 18:43: fetch 46/88 429 PerDay chave #11 e fatal 401. Conferência: parar sem chave viva estava certo, mas nosso código classificava quota diária como auth 401 e mantinha 8 partes incertas após falha definitiva conhecida. Agora disabledReason=quotaDaily, fatal honesto 429 PerDay, worker avisa status falhou e incerta sai. Campo frio pendente, tickets abertos.

## 1.1.225 — 12/12/2026 — estável (auditoria ZIP)
- Sumário/marcadores PDF não latinos (normalizeTitle Unicode + título vazio não casa, link anotação dicionário, outline PDFHexString); nota de rodapé cortada avisa no relatório; Modo Missão não afirma guardou; apagar guardado apaga cache ocr-local; merge quality do vencedor; CI permissions contents:read. Rodapé Página X de Y é decisão juramentada anterior, mantido. Campo frio pendente, tickets abertos.

## 1.1.224 — 12/12/2026 — estável (Nemotron novos trechos)
- Falha de gravação do cache OCR local visível no log unificado (ocr-cache-falhou, sem identificador). Modo Missão zero remanência é intencional e avisado; persistParts já retenta via saver/pagehide/visibility; CSP unsafe-inline/connect https é hipótese sem vetor provado (boot inline + provedor da pessoa). Campo frio pendente, tickets abertos.

## 1.1.223 — 12/12/2026 — estável (Nemotron partes 1-4)
- mergeCheckpointRecords: usageUnknown cumulativo por máximo (não dobra), timeHistory sem duplicar; falha de registro do service worker visível no log. Campo frio pendente, tickets abertos.

## 1.1.222 — 12/12/2026 — estável (auditoria Nemotron)

- PT: Nemotron declarou NÃO LIDO links raw/URL (só trechos colados) e apontou dois furos conferidos no código: fetchWithRetry podia esperar 0ms em 429 sem Retry-After se retryDelayMs=0 (default é 1500 e livro usa maxRetries:0, defeito latente) — piso de 1000ms; pickKeyIndex caía em chave viva em cooldown/saturada quando nenhuma elegível — agora -1 sem elegível e o worker espera visível (cooldown/saturação) em vez de martelar ou declarar fatal, fatal só sem chave viva. Checkpoint outra aba/controller/pagehide conferidos sem defeito novo: callers guardam otherTabActive/run-lock, controller existe no escopo, pagehide+visibilitychange já salvam. Mock auditoria-nemotron-11222 vermelho→verde. Campo frio/PDF/pessoa/MOBI não provados; tickets abertos. AGPL sem venda, contador ligado.
- EN: Nemotron audit — 429 retry wait floor of 1000ms, pickKeyIndex returns -1 with no eligible key and the worker waits visibly instead of hammering a cooling/saturated key.

## 1.1.221 — 12/12/2026 — estável (patch Google auditado, 5 achados)

- PT: patch externo conferido antes exato no código, mock auditoria-google-patch-11221 vermelho→verde. (1) OCR IA Labs Gemini agora lê error.details (RetryInfo sem teto de 60s, QuotaFailure PerDay pausa a chave, auth gira e morre na sessão), retenta 503 e filtra part.thought do texto OCR. (2) usage Gemini registrado antes de MAX_TOKENS/blocked, streaming e não-streaming — gasto real não some. (3) resumePlan conta marcador <!-- OCR página N -->. (4) Sensor não corta estimativa em 9999 e contador de sessão positivo manda em tentativasTotais (log não infla). (5) SW CORE_ESSENTIAL cobre o fecho de imports estáticos do boot (basico+api) e agpl.html entra no pré-cache; teste antigo do install enxuto atualizado com o motivo. Campo frio/PDF/pessoa/MOBI não provados; tickets abertos. AGPL sem venda, contador ligado.
- EN: audited Google patch — IA Labs OCR reads Gemini error.details, retries 503, filters thought parts; usage recorded before MAX_TOKENS/blocked; OCR resume markers counted; ticket estimate/attempt sensors fixed; SW precache covers static boot imports and agpl.html.

## 1.1.220 — 12/12/2026 — estável (auditoria Google, ticket #78)

- PT: quatro furos provados no código e corrigidos com mock auditoria-google-11220 vermelho→verde. (1) Gemini error.details agora é parseado: RetryInfo.retryDelay manda no cooldown (cooldown >= retryDelay, sem teto de 300s encurtando) e QuotaFailure PerDay pausa a chave na sessão com mensagem honesta (reset meia-noite PT), sem martelar a mesma chave. (2) Stage flap: countdown 30s→29s não fura dedupe de log, não repete say() e não chama persistParts a cada segundo; stage novo continua persistindo. (3) Aviso Free Tier Gemini antes de enviar livro comum (1x por sessão, confirm): não dá pra saber o tier da chave daqui; no Free Tier o Google pode usar o conteúdo para melhorar produtos, no pago não; restrito/missão/local continua sem sair e sem aviso de envio. (4) Duas ou mais chaves Gemini falhando 429/503 juntas geram aviso honesto de que podem estar no mesmo projeto Google Cloud (cota é por projeto, não por chave), durante a rodada e no erro final. Campo frio/PDF/pessoa/MOBI não provados; tickets abertos, nenhum fechado sem prova/ok. Economia de token não provada. AGPL sem venda, contador ligado.
- EN: Gemini RetryInfo/QuotaFailure parsing with daily-quota key pause, countdown stage dedupe without per-second persist, honest Gemini Free Tier warning before sending a non-restricted book, and same-GCP-project warning when multiple Gemini keys fail together.

## 1.1.219 — 12/12/2026 — estável (auditoria Madame Qwen parte 18)

- PT: três defeitos conferidos no código real e corrigidos com mock qwen-parte18-saver-suspeita-batch-11219 vermelho→verde. createTrailingSaver: timer atrasado + request direto após a janela gerava escrita redundante; run() agora cancela timer pendente e o dirty anterior é satisfeito pela escrita que lê o estado novo, trailing durante escrita continua uma só. Suspeita: produtor real escreve “Parte idêntica ao original…”, mas persistParts só casava “idêntico”; regex agora idêntic[ao] ao original, sem capturar texto inocente e sem varrer regexes de issues cujo produtor real é “Trecho idêntico/sem traduzir”. Estimativa: batch meia-tabela injetada descontava só entrada ou só saída; agora tudo-ou-nada (useBatch exige os dois preços), sem ligar cache/batch em produção e sem incluir cacheWrite. Campo frio/PDF/pessoa/MOBI não provados; ticket #76 aberto sem prova/ok, nunca limpar dados do site. Economia de token não provada. AGPL sem venda, contador ligado.
- EN: trailing saver no longer writes redundantly after a late timer; suspect regex covers the real feminine producer text; injected half-table batch pricing is all-or-nothing.

## 1.1.218 — 12/12/2026 — estável (auditoria DeepSeek parte 12: guard do persistParts)

- PT: alerta conferido no código real: persistParts calculava guard=progressGuardDecision mas não checava guard.blocked antes de savedParts.set. Hoje o merge já não perdia marcador (1.1.217), então era defeito latente de memória/UI, não perda provada no IDB (mergeCheckpointRecords monotônico). Correção menor: persistPartsDecision — bloqueado funde monotono com o guardado e só aceita se não regredir partes/páginas, sem descartar parte nova boa junto; pendingRepair/suspectParts continuam atualizando sempre (sem retorno precoce). Parte 13: peakMultiplier=2 da DeepSeek já entrava no máximo do preço, mas o texto não dizia; agora estimativa diz “máximo pode incluir pico quando aplicável” só quando há peakMultiplier, sem inventar preço. Mock deepseek-parte12-guard-persist-11218 vermelho→verde (guard + pico). Campo frio/PDF/pessoa/MOBI não provados; ticket #76 aberto sem prova/ok, nunca limpar dados do site. AGPL sem venda, contador ligado.
- EN: persistParts now enforces the progress guard in memory without dropping new good parts or skipping pending/suspect updates.

## 1.1.217 — 12/12/2026 — estável (auditoria DeepSeek partes 3/6/7)

- PT: alertas conferidos no código real. Montar minha tela (buildPlan) não passava maxRetries e caía no default 2: retry na mesma chave lotada queimava fichinha e api-retry+api-error inflam erros429/5xx do sensor; agora maxRetries:0 como tradução principal e reparo (reserva continua girando). Guard do persistParts: parte curta guardada com marcadores de página podia ser trocada por texto novo sem marcador, páginas regrediam e guard.blocked era calculado sem impedir; merge agora nunca aceita texto que perde marcador, qualquer tamanho — partes/páginas monotônicas por construção, reparo com marcadores iguais entra. Sala abortAtual conferido: Parar tudo aborta abortAtual direto + registro de abortos, alerta falso, sem mudança. Mock deepseek-partes367-11217 vermelho→verde. Campo frio/PDF/pessoa/MOBI não provados; ticket #76 aberto sem prova/ok, nunca limpar dados do site. AGPL sem venda, contador ligado.
- EN: setup builder no longer retries a rate-limited key (maxRetries:0, honest error counters); checkpoint merge never drops page markers, so saved pages cannot regress.

## 1.1.216 — 12/12/2026 — estável (ticket #76: sensor tentativas zerado)

- PT: campo v1.1.215 livro 301p, partesGuardadas=5, partesProntas=5, pendentes=83, invarianteOk=1, erros429=8, erros5xx=8, longTasks=200, tentativasTotais=0, bateria 0-15%, Gemini flash-lite. Causa provada no código: sensor lia só a cauda truncada do log do ticket (2600 chars), onde linhas de despacho já saíram e linhas genéricas de etapa "lotadas (429/503)" ficaram — contadas nos dois erros iguais. Correção: contador de sessão fora do log (api-dispatch=tentativa, api-error/api-retry HTTP real=erro) fundido no ticket como autoridade; genérico (429/503) não infla erro, só HTTP/status real conta. Mock ticket76-sensor-tentativas-11216 vermelho→verde. Invariante/guardadas já fechavam; bateria baixa é fato do aparelho, não defeito provado. Campo frio/PDF/pessoa/MOBI não provados; ticket #76 aberto sem prova/ok. AGPL sem venda, contador ligado.
- EN: ticket #76 sensor fix — session attempt/HTTP counters outside the truncated ticket log; generic (429/503) stage text no longer inflates both error counts.

## 1.1.215 — 12/12/2026 — estável (tickets #73/#74: lotada 81/88, checkpoint 51, sensores zerados)

- PT: campo v1.1.214 livro 301p parou em 81/88 prontas com partesGuardadas=51, sinais 429/5xx/longTasks=0 e etapa alternando Traduzindo/lotada. Causas provadas no código: onda de lotada tinha teto de 3 tentativas (esperas 20/45s) e zerava cooldown/Retry-After, redispachando dentro da janela proibida; portão encurtava cooldown e espera de chave única era silenciosa; parte com problema de trecho longo era excluída do checkpoint/Cópia (pronta em memória não virava guardada); saver enfileirava checkpoints do livro inteiro; log de espera não levava HTTP 429/503, longTasks não lia a contagem renderizada e provedor/modelo do ticket só existiam no fim; Montar minha tela competia pela mesma quota durante a rodada; remover arquivo não confirmava quando só a meta dizia pronto. Correções: ondas com backoff 20/45/90/180/300s e teto de 10 min de espera, espera = max(backoff, Retry-After, cooldown restante) sem zerar cooldown, portão espera visível com contagem e status, subconjunto retryable retenta mesmo com falha não-retryável junto, fatal de uma chave não para se outra vive; checkpoint/Cópia/ticket incluem prontas em memória (trecho longo entra como suspeita/reparo), saver no máximo atual+uma trailing; sensores contam 429/503/longTasks/tentativasTotais, invariante total=guardadas+voo+pendentes+explícitas no ticket, provedor/modelo durante a rodada; Montar durante rodada recusa com aviso de quota; remover confirma pela meta. Auditorias Qwen/Perplexity conferidas no código real sem pedir trecho ao Gustavo: dump sanitizado = forma fechada do record do checkpoint (v/jobKey/savedAt/parts/uncertain/meta, sem chave/livro) provada em mock; invariante/sensor vivo aceitos; tela só contar guardadas, strict/relaxed/lotes e Montar sem IA contestados — medição de campo/decisão, não patch cego. Mock tickets73-74-lotada-checkpoint-11215 vermelho→verde (81/88 fecha sozinho só chamando as 7, Retry-After 120 respeitado, checkpoint 51+memória=81). Campo frio, pessoa de fora e MOBI seguem não provados; tickets #73/#74 abertos, nenhum fechado sem prova/ok. AGPL sem venda, contador ligado por decisão do Gustavo.
- EN: ticket #74 fixes — rate-limit waves respect Retry-After/cooldown with a 10-minute visible wait budget, checkpoint/copy include in-memory ready parts, saver coalesces, ticket sensors count 429/503/long-tasks/attempts with the total invariant, setup builder refuses during a run.

## 1.1.214 — 12/12/2026 — estável (auditoria DeepSeek: reparo, Cópia, estimativa)

- PT: defeitos provados com mock e corrigidos: teto global do reparo furava (20 chamadas com 12 partes em 503 sempre; reserva interna via alternates também gastava fora da conta) — agora sucesso+falha+retry contam, reserva é a tentativa seguinte contada, atingiu o teto parte seguinte nem despacha e fica pendente; Retry-After do provedor manda na espera do reparo (90s não vira 20s) e falha transitória registra cooldown da chave. Parte curta texto-real idêntica não escapa mais pelo corte de 200; mesma língua alemão/deutsch não acusa cópia; ficha/tabela continua fora. Cópia progresso v1 com meta sidecar opcional leva meta por jobKey (total/prontas/páginas/legitEmpty), v1 antiga ainda restaura, versão futura recusa; form/glossário sanitizados sem campo estranho/chave; restaurar Cópia de outro livro avisa e não troca glossário do atual. Branco legítimo (legitEmpty) viaja checkpoint/meta/Cópia: 87 prontas + 1 branco = só reparo, pendente/suspeita dele não ressuscita. Estimativa: 88/88 com reparo pendente não diz falta 0 e rótulo diz gasto/falta estimados (usage real não entra no liveEta). Merge sem score inventado: texto novo que perde marcador de página não apaga bom com marcador. Contador segue ligado por decisão do Gustavo (Malta antiga), sem mudança. Decisões aceitas pelo Gustavo implementadas na menor mudança: quality sidecar opcional na meta (parts continua array de strings, Cópia continua v1), guard de estimativa pelo máximo da faixa, usage desconhecido vira flag no checkpoint (nunca soma zero; próximo Retomar pede conciliar ou continuar cego com aviso), tempo histórico base provedor e job só após >=3 amostras. Mock auditoria-deepseek-11214 vermelho→verde. Campo frio, pessoa de fora e MOBI aparelho real seguem não provados; tickets abertos, nenhum fechado sem prova/ok. AGPL sem venda.
- EN: repair global cap and Retry-After fixed, short identical text caught, progress copy v1 sidecar carries meta/legitEmpty and sanitizes form/glossary, other-book restore warns, estimate includes pending repair and is labelled estimated.

## 1.1.213 — 12/12/2026 — estável (ticket #72: Retomar, apagar guardado e checkpoint de reparo)

- PT: auditoria do ticket #72 (v1.1.212, campo 12:48–12:49): o registro da sessão mostra clique em “Apagar guardado” às 12:48:24 e “Começar a traduzir” às 12:48:38 — o Retomar não perdeu as 88 prontas sozinho; o botão apagava documento+progresso num toque, sem confirmação nem contagens. Correções: Apagar guardado e remover arquivo com partes prontas agora confirmam nomeando partes/páginas/documentos/reparo pendente e mandando baixar a Cópia progresso antes; cancelar preserva tudo. Checkpoint v4 guarda pendingRepair, suspectParts, total e prontas/páginas; concluir com reparo pendente/suspeita não apaga mais checkpoint (PDF fecha, Retomar reconhece as prontas e só repara), reparo resolvido não ressuscita, Cópia progresso leva/restaura pendentes e suspeitas. Retomar 88/88 pula OCR e vai só a QA/reparo; estado incompleto (meta dizia mais pronto do que o array tem, ou divisão diferente) para antes de OCR/gasto com aviso de Cópia. Progresso menor nunca sobrescreve maior (merge monotônico conferido). Ticket direto e completo levam sensores com guardado × sessão, guardado antes/apagado nesta sessão, estado guardado e origem aba/PWA; logdiag/run-header idem, sem nome/arquivo/livro/chave/IP/fingerprint. Mock ticket72-retomar-apagar-11213 vermelho→verde. Auditorias externas conferidas no código real (não lido por elas, referências não provadas descartadas): DIAG usa plano atual 301p/8/88 com maxPts=88/88 e origem, prova velha 288 não mistura; meta ausente não trava 88/88 nem subset legítimo/vazio, total derivável do checkpoint/array/divisão local antes de IA Labs/comparação/OCR, incompleto para antes de gastar; pending/suspect texto/objeto normaliza no escopo do jobKey (chave IDB manda, outro livro não contamina); merge qualidade marcador/curto não apaga texto bom e escrita checkpoint funde com IDB (menor/stale não sobrescreve maior); loader snapshot+checkpoints numa tx readonly, restaurar/apagar sob Web Lock inclusive Missão, restaurar grava todos os jobs; SW activate só poda CacheStorage, não apaga IDB. Tetos honestos basico 288→298k, carga inicial 398→409k bruto/129→132k gzip (medido local 407544/130813, não Android). Tickets #50–#72 abertos, campo frio pendente, nenhum fechado sem prova/ok. AGPL sem venda.
- EN: ticket #72 audit: session record shows “Erase saved” was clicked before restarting; erasing now confirms with counts and a progress-copy warning, repair-pending checkpoints survive completion, 88/88 resume skips OCR and only repairs, incomplete state stops before spending, ticket shows saved vs session/erased counts.

## 1.1.212 — 12/12/2026 — estável (ticket completo por sensores)

- PT: pergunta técnica quem responde é o celular, no ticket (ordem do Gustavo). Novo `assets/sensores-ticket.js` (whitelist em faixas/enums/contagens): versão, categoria escolhida, gravar/não gravar log, aba × PWA/atalho, idioma, tela, memória, núcleos, rede/economia de dados, bateria/carregando se a API existir, storage uso/quota/persistido, PressureObserver se existir (Android sem API = nao-suportado, temperatura nunca fingida), progresso só em contagens e sinais OCR/auto-pausa/reparo/provedor contados do log sanitizado. UI simples no rodapé: categoria, gravar/não gravar, texto opcional, prévia opcional e um botão Enviar ticket; um toque antigo continua, duplicado trava 60s, sucesso pede confirmação. Não gravar = sem log/eventos/heatmap, só sensores. Sem nome de arquivo, livro, trecho, chave, IP, fingerprint ou user-agent; seção separada diz o que só humano decide/faz. Mock `ticket-sensores-11212` vermelho→verde. Campo 12:20–12:28 + ticket #70: estimativa gasto/falta na mesma escala (partes prontas/total, chars reais das partes; sem 143 tokens virando 500 mil no reparo), ticket captura etapa/voo/reparo/estimativa tokens/provedor/modelo/parte suspeita; parte idêntica ficha/tabela/nomes não acusa, texto real idêntico retraduz com outra chave/modelo (teto 3) e persistindo fecha PDF como suspeita no relatório, sem declarar perfeito nem regastar prontas (mock campo-estimativa-identica-11212). Reparo 503/429 (campo 12:31, correção 10/12): espera, troca chave/modelo da reserva e retoma a mesma correção sem pular contagem nem estourar teto; esgotou marca reparo pendente, PDF fecha e Retomar refaz só o reparo. Ticket leva QA problemas e reparo pendentes em contagem (mock campo-reparo-503-11212). Tickets #50–#70 abertos, campo frio pendente, nenhum fechado sem prova/ok. Fechamento: SW com sensores-ticket no precache, formulário em ?v=1.1.212, CI local completo verde, backup e publicação da árvore inteira em texto sobre a base remota 1.1.210. AGPL sem venda.
- EN: technical questions are answered by phone sensors in the ticket: bands/enums/counts only, category, record/don't-record, optional preview, one send button, no filename/book/key/IP/fingerprint/user-agent, no fake Android temperature.

## 1.1.211 — 12/12/2026 — estável (LICENSE autor seguro, sem rastreador, apoio sem vantagem)

- Ponto cego dos docs (Google) auditado no código real: LICENSE segue o texto integral da AGPL-3.0 sem edição; o aviso de autor do projeto entrou no NOTICE.md com pseudônimo/banda (guca0, Rubik's Cube Human Rights), sem nome completo em lugar nenhum. Nenhum rastreador de analytics de terceiro no site (sem Google Analytics/GTM/Plausible/Umami/Matomo/Mixpanel/Hotjar/Clarity/Meta Pixel) e o CI local ganhou trava que reprova se algum entrar; a estatística própria segue contador agregado desligável, com opt-out, DNT e GPC barrando o envio — a decisão opt-in continua do Gustavo e não mudou aqui. Texto de apoio sem vantagem: "donate for more" saiu de todos os READMEs e PT/EN dizem que apoiar não desbloqueia nada, sem tier nem benefício, AGPL sem venda. Ranking Google auditado na mesma rodada: MOBI mantido (decisão do Gustavo), PDF sem promessa Tagged/PDF-UA, e a mensagem do modelo local que mandava limpar os dados do site foi corrigida — nunca limpar dados nem aba anônima obrigatória, isso apaga livro/progresso. Mock licenca-autor-analytics-apoio-11211 vermelho→verde sem rede. Tickets #50–#69 seguem abertos, campo frio pendente; nenhum ticket fechado sem prova/ok.
- EN: LICENSE stays verbatim AGPL-3.0; project copyright notice added to NOTICE.md under the safe pseudonym/band name, no full name anywhere. No third-party analytics tracker in the site and CI now fails if one appears; own aggregate stats remain opt-out with DNT/GPC respected (opt-in decision unchanged). Support copy promises no perks: "donate for more" removed from every README, PT/EN state supporting unlocks nothing.

## 1.1.210 — 12/12/2026 — estável (Frente F PDF EPUB MOBI modelo local e Retry-After)

- Frente F sem fingir campo: PDF com acento extraível (WinAnsi/ToUnicode conferido no objeto da fonte), Tagged só se estruturado de verdade (sem promessa falsa), EPUB mimetype stored primeiro + cover-image, MOBI mantido para o aparelho do Gustavo (não trocar só EPUB), ZIP sequencial stored. Livro restrito zero fetch inclusive NVIDIA hospedada/Parse (envia imagem, proibido restrito/pessoal, nunca padrão, CORS sem proxy pago/cartão não aberto). Modelo local: download só com confirmação, Parar/watchdog terminate worker, apagar cache, zero fallback API silencioso. Baseline economia: custo TOTAL inclui retries, custo útil separado nunca esconde total, usage real do provedor, desconhecido nunca zero, thoughtsTokenCount separado. Retry-After: curto (3s) espera na mesma chave com teto, longo (>30s, ex. 60s) não espera — devolve para failover outra chave, 500 idem, chave única não loop nem gasto escondido, cooldown superior manda, Parar cancela a espera. Mock pdf-epub-local vermelho→verde sem rede. Frentes A–F fechadas em código; depois congelar para campo salvo falha específica. Nenhum ticket fechado sem prova/ok.
- EN: PDF/EPUB/MOBI/local-model audit, restricted zero-fetch including NVIDIA, total-cost baseline with retries, long Retry-After fails over instead of waiting.

## 1.1.209 — 12/12/2026 — estável (Frente E estado storage e Cópia restaura)

- Linha de chegada estado/storage: pronto nunca regride por parte (merge monotônico sempre, não só quando o total cai), pending/incerta nunca some, missing nunca sucesso, confirma só depois de gravar e erro de quota aparece na tela, salvar ao esconder/fechar (visibilitychange/pagehide já existentes conferidos), duas abas com Web Lock recusando a 2ª rodada, divisão diferente para antes de gastar. Cópia progresso agora restaura: botão Restaurar cópia no guardado, parseProgressBackup valida tipo e mescla sem apagar o guardado (pronto só soma, incertas somam, sem chave). SSE fragmentado junta certo e pickKeyIndex -1 é intencional — clamp sugerido ressuscitaria chave morta, não aplicado. Mock frente-e-estado-storage vermelho→verde. Sem OpenMCT/FPrime/telemetria alta frequência, sem selo NASA — invariantes viraram mock. QuotaExceeded pausa e oferece exportar Cópia, segunda aba somente leitura sem corromper snapshot, SW nunca apaga IndexedDB, ticket dedup por hash 60s com botão desabilitado, userAgent minimizado no ticket (Malta/LGPD, sem fingerprint, sem ampliar coleta). Nenhum ticket fechado sem prova/ok.
- EN: Monotonic per-part progress, pending never vanishes, progress-copy restore merges without erasing, fragmented SSE, pickKeyIndex -1 kept (no clamp).

## 1.1.208 — 12/12/2026 — estável (Frente D ticket antiduplicado e sucesso)

- Ticket: trava de duplo clique (5s) no link direto e envio relay em voo único por mesmo título/corpo — duplo toque não abre dois tickets nem manda dois relays. Sucesso com PDF pronto não vira problema sem confirmação: clique com baixar pronto e sem erro pede confirmação, e buildTicket de sucesso sai como [relato], não [problema]. DIAG sanitizado conferido (zero chave/arquivo), relay sem token no frontend (token só segredo do Worker). Mock ticket-antiduplicado vermelho→verde sem rede. Nenhum ticket fechado sem prova/ok.
- EN: Ticket double-click guard, relay in-flight dedupe, success needs confirmation and is not labelled a problem.

## 1.1.207 — 12/12/2026 — estável (Frente B SW espera livro parado e raiz português)

- Regra Grok: service worker novo nunca ativa nem recarrega durante livro ativo — install sem skipWaiting, ativação só quando a página está parada e sem livro carregado (mensagem skip-waiting) ou na próxima aba/sessão, sem controllerchange reload, sem misturar versão e sem apagar dados/progresso/pending/chave/modelo (activate só poda cache velho do próprio app, guardando a versão anterior). Pré-cache com quota cheia honesta: falha de put conta e a resposta é ok:false, não finge offline pronto. Raiz português (Google: raiz inglês headless vs ?nucleo=1 português): tela básica abre pt-BR sem escolha guardada, independente do idioma do navegador headless; escolha guardada e ?lang= continuam mandando, nada apagado. Mock sw-cache-quota vermelho→verde em VM sem rede. Sala labs108 já provado local+GitHub labs138, não republicada sem defeito. Nenhum ticket fechado sem prova/ok.
- EN: SW update waits for idle/no book or next session, no reload, honest quota failure; root UI defaults to pt-BR unless stored choice or ?lang=.

## 1.1.206 — 12/12/2026 — estável (Frente2 pickKeyIndex e reparo/failover)

- Patch guardado pickKeyIndex aplicado adaptado (antes conferido): sem chave viva devolve -1 e todos os chamadores param lote/reparo salvando pronto/pending, erro em português simples, zero chamada extra — checkoutKey, reserva ociosa, consenso sem chave morta, reparo com pool todo morto não cai pra chave morta (zero chamada), retradução de cópia idêntica idem. CORS/auth fora da 1ª repetição e do reparo, 429/503 com Retry-After com teto de 300s, erro HTTP200/SSE vira erro com status, SambaNova CORS gira pra outra empresa sem repetir SambaNova nem regastar pronto, QA/reparo com teto já existente conferido, barra de reparo 91–94 sem voltar conferida. Sanitizador agora também remove CPF/CNPJ e trecho longo entre aspas (zero chave/arquivo/trecho/PII), sem tokens tokens, thoughtsTokenCount honesto. Mocks failover-reparo-f2 e sanitizador-e-tokens vermelho→verde sem rede. Versões 1.1.204–206 rápidas sem campo: campo frio deve distinguir cache/raiz vs ?nucleo=1, auto-pausa e Frente2 com ?logdiag=1 e DIAG sanitizado. Nenhum ticket fechado sem prova/ok.
- EN: Front 2: pickKeyIndex returns -1 with no live key and all callers stop without spending; CORS/auth excluded from repair, Retry-After capped, sanitizer also strips CPF/CNPJ and long quoted excerpts.

## 1.1.205 — 12/12/2026 — estável (Frente A auditoria auto-pausa)

- Auditoria da auto-pausa 1.1.204 com mock frente-a-auto-pausa-11205 vermelho→verde: serious alivia mas o yield de alívio (2s) contava como tarefa longa e pausava pelo próprio alívio (drift agora é só o excesso sobre o yield pedido); primeira página fria (motor carregando) fora da baseline de degradação (baseline = mediana das 3 seguintes). Critical segue pausando limpo, ritmo normal não dispara, Android sem PressureObserver segue no fallback de degradação medida, Retomar pula página pronta sem refazer. Ponto cego Google 1-12: demora de rede/API/provedor lotado (429/503/resposta lenta) nunca dispara auto-pausa por calor — amostra de API fora da decisão, só degradação local medida/long task/PressureObserver/timeout OCR-local pausam; mock prova API lenta não pausa e degradação local pausa. Limite: campo frio no Moto G15 decide falso positivo/negativo; nenhum ticket fechado sem prova/ok.
- EN: auto-pause audit: serious relief no longer counts as a long task; cold first page excluded from degradation baseline; resume skips finished pages.

## 1.1.204 — 12/12/2026 — estável (auto-pausa: o site para sozinho quando o aparelho sofre)

- Ordem do Gustavo: o site tem que parar sozinho quando o aparelho está sofrendo/esquentando, senão morre. Guarda honesta em assets/manga.js (autoPauseDecision/watchComputePressure): JavaScript não lê temperatura do Moto G15 e Chrome Android não tem PressureObserver — onde a Compute Pressure API existir (Chrome 125+ desktop, developer.chrome.com/docs/web-platform/compute-pressure), serious alivia a carga entre páginas, serious sustentado e critical pausam limpo; no Android o fallback obrigatório é degradação medida no próprio OCR (tempo/página vs mediana inicial, tarefas longas pelo drift do yield, preprocesso lento, 2 timeouts seguidos, ritmo crítico), com bateria só como sinal auxiliar que abaixa o limiar se a API existir. Ao disparar: pausa limpa igual Parar, página pronta já no cache, resto não vira falha, tela diz em português simples que pausou para o aparelho descansar e Retomar continua sem refazer pronto nem regastar. Mesma guarda na tradução local (fillMissingLocally, limiares maiores). Mock auto-pausa-aparelho-11204 vermelho→verde sem rede: degradação dispara, ritmo normal não, pausa salva e Retomar pula pronto, PressureObserver critical pausa e ausência da API não finge sensor. Limite: limiar é desenho medido em mock, campo frio no Moto G15 decide falso positivo/negativo; nenhum ticket fechado sem prova/ok.
- EN: honest auto-pause when the device is struggling — Compute Pressure where available, measured OCR degradation fallback on Android (no fake temperature sensor); clean pause, saved progress, resume skips finished pages.

## 1.1.203 — 12/12/2026 — estável (auditoria Google OCR: brechas reais, nomes inventados fora)

- Google IA auditou a 1.1.201 citando funções que não existem no manga.js local (createOcrWorkerPool, runWithPageTimeout, preprocessCanvasForOcr, classifyOcrPageResult, canvasPixelStats) — reconstrução corrigida no diário, nenhum nome inventado entrou. Brechas reais conferidas e corrigidas: abort/timeout durante createWorker vazava worker nascido depois (makeOcrWorker encerra); preprocesso síncrono de página inteira travava a thread (agora em faixas com yield, mesmo pixel, abort entre faixas); 3 timeouts seguidos param o OCR marcando o resto sem texto em vez de segurar o livro; errata v1.1.202: slot de worker zera antes de recriar (makeOcrSlotRecognizer), sem recognize em worker encerrado. Já existiam: renderTask.cancel, timeout cobrindo render+preprocesso, canvas liberado/page.cleanup, 1600px/PSM sem troca sem A/B. Mock auditoria-google-reconstruida vermelho→verde. Limite: campo frio decide; nenhum ticket fechado sem prova/ok.
- EN: fixed real OCR gaps from external audit (worker leak on abort, chunked preprocess, consecutive-timeout cap); invented function names rejected.

## 1.1.202 — 12/12/2026 — estável (ticket #69: Parar no OCR sem erro postMessage)

- Ticket #69 (v1.1.200, Parado): Parar durante OCR p.117 encerrava o worker e o recognize pendente estourava "Cannot read properties of null (reading 'postMessage')" como erro solto. Causa no código: withOcrTimeout olhava o abort antes de anexar handler na promessa — rejeição sem dono. Correção: handler primeiro, abort vira parada limpa (code aborted), recognize não toca worker encerrado. Mock ticket69 no ocr-rapido vermelho→verde. p.105 chars=0 ilustração densidade 91% confiança 95 registrada: com 1.1.201 essa página cacheia sem-texto e não re-OCR no Retomar. Limite: campo frio decide; #69 segue aberto sem prova/ok do Gustavo.
- EN: stopping OCR no longer surfaces a postMessage error from the terminated worker.

## 1.1.201 — 12/12/2026 — estável (Frente OCR antes: sem re-OCR de página sem texto)

- Gustavo pediu resolver o OCR antes das outras frentes. Auditoria em assets/manga.js: página concluída sem texto (branco/ilustração, 8 de 12 no campo 301p) não entrava no cache — re-OCR de ~2,4s/página a cada Retomar; branco gastava recognize; preprocesso ordenava milhões de pixels, copiava RGBA no sharpen e duplicava o canvas já no tamanho final. Correção: cache de sem-texto com sentinela versionada+classe (falha/timeout nunca cacheia, sentinela nunca vira texto), branco amostrado (densidade 0) nem chama o motor, percentis por histograma exato sem sort, contraste+nitidez fundidos em plano de 1 byte/pixel (saída igual ao pipeline antigo, mock ≤1 nível), scan reaproveita o canvas renderizado. Teste ocr-rapido-11201 vermelho→verde + vizinhos OCR verdes. Limite: velocidade no moto g15 e qualidade só o campo frio prova; nenhum ticket fechado sem prova.
- EN: OCR front first — empty-page results now cached (no re-OCR on resume), blank pages skip recognition, histogram percentiles and fused preprocess with identical output.

## 1.1.200 — 12/12/2026 — estável (Frente 1 tickets: sem volta de versão nem regasto)

- Plano Google 26 tickets, Frente 1 (#68/#59/#57/#58): sw.js consulta primeiro o cache da versão atual antes do global (cache anterior não serve index velho na corrida de 3,5s); guardas monotônicas em ocr-rota.js (mergePartsMonotonic/progressGuardDecision/filterOcrCandidates/resumePlan) — progresso menor nunca sobrescreve maior, parte já traduzida não volta pro OCR, divisão guardada diferente para antes de gastar com aviso e Cópia progresso. Estado pesado já morava em IndexedDB e flush em visibilitychange/pagehide já existia (auditado, não duplicado). Teste frente1-tickets-11200 vermelho→verde. Limite: campo frio decide; nenhum ticket fechado sem prova.
- EN: ticket Front 1 — current-version cache first in SW, monotonic progress guards, translated parts skip OCR, mismatched saved division stops before spending.

## 1.1.199 — 12/12/2026 — estável (auditoria Google: 3 defeitos do final)

- Auditoria dos blocos v1.1.198 (Google IA, campo 93% livro 301p): (1) `verifyFixLoop` recebe `keyStats`/`onKeyFailure` da tradução principal — provedor morto por CORS/auth não repete no reparo, reserva só com chave viva, `maxRetries: 0` na cadeia com teto global de 3 tentativas por parte (último fallback não volta a 2), reparo serial (1 worker, era 4) e erro sistêmico (rede/auth/lotada) sobe em vez de ser engolido parte a parte; (2) `translateWithProvider` não re-emite `api-dispatch`/`api-start` duplicados na 1ª tentativa com reserva e ganha `jobId` único + trava em voo (mesmo jobId concorrente = mesma promessa, sem gasto dobrado); (3) progresso do reparo manda `fixIndex`/`fixTotal`, qualquer `phase: 'loop'` (inclusive `conferida`) fica no ramo de reparo andando 91–94% sem cair em "Traduzindo… 12 em paralelo", checkpoint agrupado só no fim da rodada (`loop-fim`)/visibilitychange. Linha de gasto sem "tokens tokens" (faixa já traz a unidade; overhead [250,700]/parte é estimativa declarada). Teste novo `auditoria-google-11199` vermelho→verde + mocks sem rede 9/9. Limite honesto: campo frio no Moto G15 (com Cópia progresso salva antes) ainda decide; livro grande fechando não provado.
- EN: Google audit fixes — dead CORS/auth providers no longer repeat in final repair (live-key failover, maxRetries 0, 3-attempt cap, serial repair, systemic errors surface), no duplicate api-dispatch/api-start with reserves, jobId in-flight guard, repair progress 91–94% with real denominator and grouped checkpoint.

## 1.1.198 — 12/12/2026 — estável (correção final não trava o livro)

- Campo 12/12 (livro 301p, 88/88 partes prontas, 93%): a correção final reparava parte a parte com 24–78 suspeitas/parte (título traduzido virava "nome próprio sumiu"), reenviando a parte inteira a cada vez, até a sessão morrer na parte 28/88 (ticket #67) sem chegar no PDF. Agora: suspeita (nome/título, número formatado, resíduo, negação) só vai pro relatório fora do modo Juramentado — não gasta chave; no Juramentado continua reparando. Reparo crítico (marcador, termo, cópia, vazio, estrutura) tem teto duro de 12 chamadas por livro, priorizado, resto relatado (`skippedRepair`) e o livro termina e baixa. Prompt de reparo lista no máximo 15 problemas. Teste novo `reparo-final-11198` (vermelho→verde). Limite honesto: número/nome suspeito fora do Juramentado pode ficar no PDF e consta no relatório; campo frio decide.
- EN: final repair no longer blocks the book — suspicion-only QA findings are report-only outside sworn mode, critical repair is capped at 12 calls, repair prompt lists at most 15 issues.

## 1.1.197 — 12/12/2026 — estável (v1 congelada)

- Fechamento v1 (Gustavo: congelar o novo, fechar em cima da árvore travada, sem feature/catálogo/modo/bump paralelo): service worker enxuto no install — `CORE_ESSENTIAL` só com o caminho de 1 botão (index, manifesto, basico, ocr-rota, providers, terminal, api, layout, cdn, ícones). Extras (audiolivro, srd, zip, exportar, diagrama, concordância, qualidade, interop, guia, multilíngue e documentos) não baixam mais no install; carregam sob clique/uso e continuam no pré-cache completo do botão offline. Linha de chegada v1: abrir PDF selecionável → língua → chave → Traduzir/Retomar → baixar PDF pronto → ticket sanitizado; escaneado pesado/#66, modelo local, catálogo 66, Juramentada, música e Sala fora da linha, sem segurar a entrega. Teste novo `v1-sw-enxuto-11197` e `labs63` atualizado. Depois deste fechamento, modo silêncio: nenhuma edição até erro real do moto g15 frio ou de pessoa de fora. Limite honesto: estável é o canal do Gustavo, não validação Android; campo frio decide.
- EN: v1 freeze — service-worker install precaches only the one-button path; extras load on use and remain in the full offline precache. Silence mode after this close until a real cold-device or outside-person error.

## 1.1.196 — 12/12/2026 — estável

- Tokens do Google IA aplicado (Gustavo: "Aplica tudo isso", netcode/tokens + log): baseline de tokens atrás da flag `tradutor-token-base-v1` desligada por padrão (`?tokenbase=1` liga, `?tokenbase=0` desliga; nunca desliga pending/confirmação/restrito, ligar/desligar não apaga livro/progresso/chave/modelo). Mede só o `usage` que a resposta já traz — zero chamada extra, zero contagem remota, livro restrito continua sem sair do aparelho. Novo `assets/token-base.js` (fora do boot, import preguiçoso): normaliza usage Gemini/OpenAI-compatível/Anthropic/Watson (ausente = desconhecido, nunca zero fingido; cache é subconjunto da entrada), soma TODAS as tentativas (sucesso, falha, retry, consenso, hedge disparado, retradução e reparo do loop), conta o não-enviado que já existia (branco/cabeçalho repetido/número de página/duplicata exata/já gravada = 0 chamada) e marca qualidade QA por parte. Veredito de economia só com gasto total menor na mesma unidade, usage conhecido e qualidade mantida — qualidade caiu ou usage desconhecido = não é economia. Correções de auditoria: usage do Gemini era entregue a `call.onUsage` inexistente (perdia o número real) e Anthropic/OpenAI/Watson/SSE não capturavam usage; agora todos entregam a `options.onUsage`. Linha sanitizada `token-base` no log (sem livro/chave/nome) e flag no cabeçalho da rodada/`[DIAG]`. Teste `token-base-11196` vermelho→verde com mock sem rede (branco+duplicata 0 chamada, 1 chamada medida 120/60/180, Retomar 0 chamada nova, restrito 0 fetch). Teto de carga inicial 384→385k (fiação da flag; módulo preguiçoso fora do boot). Tickets vistos antes da versão: 17 abertos (#50–#66), nenhum de estranho. Limite honesto: economia de fichinha ainda NÃO medida antes/depois no campo; um token não carrega livro, quântico é analogia; estável é o canal do Gustavo, não validação Android; campo frio com `?tokenbase=1` pendente.
- EN: Google AI token baseline behind off-by-default `tradutor-token-base-v1`: measures only usage already returned (zero extra calls, no remote counting), counts every attempt including retries and the non-sent units, verdict requires lower total with quality kept. Fixed lost Gemini usage and missing Anthropic/OpenAI/Watson/SSE usage capture. Token economy is not yet field-measured; Android/large-book validation remains incomplete.

## 1.1.195 — 12/12/2026 — estável

- Log diagnóstico do Google IA aplicado (Gustavo: "Aplica tudo que ele mandou", caso p.240 do log de campo 301 páginas): flag `tr_log_diag_v1` desligada por padrão (`?logdiag=1` liga, `?logdiag=0` desliga; nunca desliga pending/confirmação/restrito, ligar/desligar não apaga livro/progresso/chave/modelo). Com a flag: ETA honesto (página fora do ritmo não repete "faltam ~1 min"; diz espera até o teto de 60s, marca e segue sem gastar fichinha), classificador `chars=0` por densidade de pixels escuros amostrada no canvas já renderizado + confiança (`branco_provavel` × `ilustracao_ou_baixa_confianca` × `falha_ocr`, limiares provisórios até gabarito/campo), resumo humano de páginas em imagem, bloco `[DIAG]` sanitizado no heartbeat e no fim do OCR (sem nome/chave/texto/IP). Sem flag também: relógios explicados (texto/layout acumulados × total relógio; subtempos OCR × ocrMs), `storage-persist` com resultado `persist=0/1`, Parar com desfecho no log, cabeçalho da rodada com flags nucleo/logdiag, tarefas longas com etapa, resumo OCR com janela explícita e contagem branco/ilustração/falha. Auditoria no código real: OCR mora em `assets/manga.js` (timeout 60s, Parar termina worker, página pronta guardada já existiam), log em `assets/terminal.js`, fiação em `assets/basico.js`. Teste `log-diag-11195` vermelho→verde com mock sem rede (worker mudo→timeout marca e segue, branco, ilustração, Parar solta, Retomar não relê guardada). Limite honesto: densidade/confiança classificam hipótese, não verdade; log não prova causa do calor/#66/p.240 nem destrava OCR; estável é o canal do Gustavo, não validação Android; campo frio com `?logdiag=1` pendente.
- EN: Google AI diagnostic log applied behind off-by-default `tr_log_diag_v1` flag: honest out-of-pace ETA, chars=0 density/confidence classifier, sanitized [DIAG] block; clock explanations, persist result and stop outcome in the log. Android/large-book field validation remains incomplete.

## 1.1.194 — 12/12/2026 — estável

- Log otimizado a partir do log de campo real do Gustavo (12/12/2026 07:54–07:56, livro de 301 páginas, OCR local parando na p.240 em "reconhecendo" por >33s): etapa+progresso repetidos só mudando o número coalescem no par mais novo (o buffer de 300 não expulsa o início da rodada); as 4 fases de OCR da mesma página viram uma linha com a fase atual e a idade (`faseHa=Ns`, página travada aparece); linha de OCR ganha `índice/total` e veredito derivado dos chars (`sem-texto`/`pouco-texto`/`ok` — 0 chars nunca é sucesso); cabeçalho da rodada com versão, núcleos, memória em faixa, online, heap e visibilidade (sem nome de arquivo, sem chave, sem texto); tarefas longas com contagem+total+máximo; heartbeat "preparando" com heap/visibilidade quando o navegador expõe. Teste `log-otimizado-11194` vermelho→verde. Limite honesto: log melhor não prova causa do calor/#66 nem destrava OCR; campo no moto g15 frio decide.
- EN: field-log optimization — repeated stage/progress lines coalesce, OCR phases per page collapse with phase age, OCR verdict, run header with device bands, long-task totals. Android/large-book field validation remains incomplete.

## 1.1.193 — 12/12/2026 — estável

- 1.1.193 estável (Gustavo pediu nova versão estável em 12/12/2026, reorganizando de acordo com a aula do Passo 3 sem mentir). Primeira reorganização do boot: `modelo-local.js` saiu do import estático do topo de `assets/basico.js` e carrega sob demanda, versionado; flag `tr_nucleo_v2` desligada por padrão (`?nucleo=1` ou `localStorage tr_nucleo_v2=1` liga o boot enxuto, em que as opções do modelo local só carregam no toque). Desligada, a UI do modelo local monta logo após o boot como antes. Estado da escolha local guardado fora do DOM para o Retomar não apagar a escolha da pessoa; montar UI não dispara salvamento. Loader do `index.html` sem `?r=Date.now()`: retry na mesma versão (`&retry=1`) e reload uma vez só com guarda, sem misturar versão. A flag nunca desliga pending, confirmação após gravar, Retomar nem livro restrito no aparelho; ligar/desligar nunca apaga livro, progresso, chave ou modelo. Tickets vistos antes da versão: 17 abertos, último #66 (crash de Retomar, causa não provada), nenhum de estranho. Limite honesto: estável é o canal decidido pelo Gustavo, não validação Android completa nem prova de livro de ~300 páginas, de economia ou de calor; campo no moto g15 frio continua pendente.
- EN: 1.1.193 stable channel. Step 3 boot reorganization: local-model module loads on demand behind the off-by-default `tr_nucleo_v2` flag; index loader no longer uses a random timestamp fallback. Android/large-book field validation remains incomplete.

## 1.1.192 — 11/12/2026 — estável

- 1.1.192 estável (decisão do Gustavo 15:58 -03: publicar o catálogo local, avisar que se der alguma coisa tem que submeter o ticket, e todos os sites vão pra estável). Catálogo local completo: 66 modelos de chat do WebLLM 0.2.89 ordenados por peso/memória estimada, licença escrita em cada item, padrão SmolLM2 360M, download só com confirmação, um por vez, gigante com aviso NASA. Rodapé diz “v1.1.192 estável · deu alguma coisa? submeta o ticket”. Tickets vistos antes da versão: Tradutor #50–#66, nenhum de estranho; #66 é o crash de Retomar livro escaneado, causa não provada. Limite honesto: estável é o canal decidido pelo Gustavo, não validação Android completa nem prova de livro de ~300 páginas; nenhum modelo novo foi baixado/provado no moto g15.
- EN: 1.1.192 stable channel with the full 66-model local catalog ordered by weight; if anything happens, submit the ticket. Android/large-book field validation remains incomplete.

## 1.1.191 — 11/12/2026

- Partes 5-8 (Hayaku): checagem de ordem e contagem de páginas (`conferirOrdemPaginas`) antes de baixar — página perdida, duplicada ou fora de ordem reprova na hora na caixa "Prova da ordem"; sem marcadores é inconclusivo, nunca "ok" fingido. Denominador explícito no ledger opt-in (tarefa iniciou/completou/abandonou/recusou, enum fechado). NOTICE.md com licenças e limite honesto (pesos/CDN sem hash fixado, exceto motor WebLLM); WebLLM corrigido 0.2.79→0.2.89 no THIRD-PARTY. Teste `partes5-8-11191` vermelho antes/verde depois. Android/moto g15 não validado sem campo.
- EN: page order/count check before download (missing/duplicated/out-of-order fails), explicit task denominator, NOTICE.md with honest hash limits. Android unproven.

## 1.1.190 — 11/12/2026

- Saver: `request()` rejeita quando a gravação falha (antes resolvia e quem aguardava marcava parte confirmada sem gravar). "Guardei" só sai depois da gravação provada; falha nomeia `checkpoint-falhou`, parte fica incerta, Parar avisa sem prometer "nada se perde". Teste `saver-request-falha-11190` vermelho→verde. Android/moto g15 não validado sem campo.
- EN: saver `request()` now rejects on write failure; a part is only confirmed after a proven write. Android unproven.

## 1.1.189 — 11/12/2026

- Envelope protocol_id/schema_version/consent_version (campo-v1/1/1) no ledger local e na saneação do Worker: agregado sem as três versões é recusado, legado migra preservando contadores, exportar sem versões recusa. Teste `protocolo-versoes-11189`. Android/moto g15 não validado sem campo.
- EN: protocol_id/schema_version/consent_version envelope in local ledger and Worker sanitizer; missing/wrong versions refused. Android unproven.

## 1.1.188 — 11/12/2026

- Ledger local opt-in (data mining honesto): contadores fechados intent/outcome/pending/checkpoint só neste aparelho, allowlist dura de enums (conteúdo do livro/chave/nome/id descartados na porta), checkbox em Avançado desligado por padrão, DNT/GPC mandam, sem fetch/cookie, apagável. Teste `ledger-local-11188`. Tickets conferidos antes (topo #65). Android/moto g15 não validado sem campo.
- EN: local opt-in ledger: closed intent/outcome/pending/checkpoint counters on-device only, hard enum allowlist, off by default, DNT/GPC win, no fetch/cookie. Android unproven.

## 1.1.187 — 11/12/2026

- Perplexity #3 auditada: aviso "guardado" só depois do oncomplete da transação IndexedDB (idbOp resolve no oncomplete, rejeita no onerror; paintGuardado depois do await; partsSaver avisa "não salvou" via onError) e inventário estático de catch vazio em persistência com status por linha (cache/preferência/limpeza/diagnóstico classificados; legado app.js e flag de privacidade marcados como defeito conhecido fora do caminho básico — linha nova fora do inventário reprova o CI). Teste `perplexity3-saver-catch-11187`. Tickets conferidos antes (topo #65). Android/moto g15 não validado sem campo.
- EN: "saved" notice only after IndexedDB transaction oncomplete; static inventory of empty persistence catches with per-line status, new unclassified lines fail CI. Android unproven.

## 1.1.186 — 11/12/2026

- D2: `acquireRunLock` sem corrida com setTimeout(0) — concessão do Web Lock não é síncrona; timer vencendo primeiro recusava a primeira rodada e vazava o lock (todas recusadas até recarregar). Sinal explícito do callback decide concessão/recusa/degradação. Teste vermelho antes/verde depois (`lock-sem-timer-11186`). Android/moto g15 não validado sem campo.
- EN: run lock no longer races a zero timer; late lock grants no longer falsely refuse and leak. Android unproven.

## 1.1.185 — 11/12/2026

- DeepSeek: erro do trailing saver de checkpoint não some mais no catch — sobe pra UI via `onError` ("não salvou", espaço cheio?) e a promessa do pedido trailing só resolve depois da gravação. Fila segue viva após erro. Teste vermelho antes/verde depois (`deepseek-trailing-erro-11185`). Tickets conferidos antes (topo #65). Android/moto g15 não validado sem campo.
- EN: checkpoint trailing-saver errors now surface in the UI instead of vanishing; the trailing request resolves only after saving. Android unproven.

## 1.1.184 — 11/12/2026

- Lote atômico da memória de tradução (auditoria GPL): `memoryStore.saveAll` fazia uma transação IndexedDB por segmento — aba morta no meio deixava lote parcial gravado. Agora uma transação só (`txLote`): item inválido aborta e nada do lote fica, sem apagar o que já estava. Teste vermelho antes/verde depois (`memoria-lote-atomico-11184`, fake IndexedDB determinístico, sem dependência nova). Tickets conferidos antes (topo #65). Android/moto g15 não validado sem campo.
- EN: translation-memory saveAll is now a single atomic IndexedDB transaction; an invalid item aborts the whole batch, nothing partial remains. Android unproven.

## 1.1.183 — 11/12/2026

- Atomicidade do checkpoint (auditoria banco/IA): gravação de partes com trailing edge — parte pronta dentro da janela de 2s não some mais se o Android matar a aba sem pagehide (Retomar não regasta parte cobrada); snapshot e checkpoint gravados na mesma transação IndexedDB; segunda aba traduzindo é recusada com aviso via Web Lock (sem gasto dobrado). Teste vermelho antes/verde depois (`atomicidade-checkpoint-11183`). Android/moto g15 não validado sem campo.
- EN: trailing-edge checkpoint saves, snapshot+checkpoint in one IndexedDB transaction, second translating tab refused via Web Lock. Android unproven.

## 1.1.182 — 11/12/2026

- Q4/Q6 da auditoria: idle timeout longo no carregar do modelo local (10× o teto do gerar; download/compilação travado sem nenhum sinal não pendura a fila pra sempre, progresso rearma) e aviso "baixando de novo" quando não há cache neste aparelho (cache despejado não mente "pronto"; com cache, diz "usando cache"). Teste vermelho antes/verde depois (`modelo-local-q1q6-11182`, worker/relógio/cliente falsos). Tickets conferidos antes (#50–#65, topo #65). Android/moto g15 não validado sem campo.
- EN: long idle timeout while loading the local model and a "downloading again" notice when the cache was evicted. Android unproven.

## 1.1.181 — 11/12/2026

- Aula de JavaScript incorporada (D2): timeout de ociosidade de 30s no gerar do modelo local — heartbeat/progresso reseta, worker mudo antes do primeiro pedaço é desligado e a fila não trava, sem API externa no lugar. Teste determinístico relógio/worker falsos (`modelo-local-ocioso-11181`). Android/moto g15 não validado sem campo.
- EN: 30s idle timeout on local generation; silent worker shut down, queue never deadlocks. Android unproven.

## 1.1.180 — 11/12/2026

- Envelope do modelo local igual ao da Sala (auditoria DeepSeek/Google 11/12/2026): prompt teto 4500 caracteres com corte marcado, resposta teto 400 tokens, glossário só o que couber no envelope (até 40 termos), `onProgress` repassado em gerar/traduzir com parte/total, fatiar nunca passa do teto (nem sem separador), apagar cache usa o mesmo cliente compartilhado (não cria worker novo nem baixa o motor só pra apagar), worker em streaming com heartbeat de prefill. Teste vermelho antes/verde depois (`modelo-local-envelope-11180`). Tickets conferidos antes (#50–#65, topo #65). Android/moto g15 não validado sem campo.
- EN: local model envelope aligned with Sala: 4500-char prompt cap, 400-token reply cap, progress passthrough, shared client for cache erase, streaming worker with prefill heartbeat. Android retest pending.

## 1.1.179 — 11/12/2026

- Modelo LLM local sem fichinha no Tradutor, pedido do Gustavo: botão visível desligado por padrão, estado ligado/desligado, catálogo Apache-2.0 SmolLM2 360M (~210 MB, mais leve, celular talvez/qualidade fraca), Qwen2.5 0.5B (~270 MB, celular forte/computador) e Qwen2.5 1.5B (~880 MB, mais pesado, computador bom — “NASA da tia que fugiu da Iugoslávia”, humor leve na tela). WebLLM 0.2.89 em worker isolado com fila serial, motor conferido por SHA-256 fixado antes de importar (pesos/WASM/tokenizer ainda sem hash fixado, dito na confirmação), download só com confirmação de tamanho, apagar cache, Parar cancela, sem chave e sem API externa; restrito/Missão só modelo já carregado na sessão, download bloqueado. Tradução em pedaços curtos com glossário, origem `local-llm`, saída vazia é erro honesto. Qualidade abaixo de IA grande. Teste novo `modelo-local-11179`. Tickets abertos conferidos antes (#50–#65, topo #65). Android/moto g15 não validado sem campo.
- EN: optional local LLM translation without API credits, off by default, confirmed download, honest quality limits. Android retest pending.

## 1.1.178 — 11/12/2026

- Contraexemplos novos, vermelho antes/verde depois: (1) tabela de 2 colunas com um pipe (`IIII 1111 | IIII 1111`) era apagada — sem `~`, pipe é separador de célula e preserva; barcode de campo com `~` segue saindo. (2) Título com ano (`HISTORIA-DO-BRASIL-1500`, `GEORGE-ORWELL-1984`) ficava slug — ano 1000–2099 no fim com palavra natural vira título; norma `ISO-IEC-IEEE-29119` e `PCI-SIG-PCIE-6` preservam. (3) Verso/lista com quebra simples (`\n`) colapsava em espaço no overlay — `wrapText`/plano preservam linha, `\n\n` segue linha em branco. (4) Overlay de livro grande em lotes de 20 páginas (`OVERLAY_BATCH_PAGES`): src/chunk por lote, merge sequencial, `report.batches/batchPages`; PDF final inteiro segue existindo, ganho de memória no moto g15 é hipótese até campo. Teste novo `contraexemplos2-11178` (mock pdf-lib conta lotes + conferência manual pdf-lib real 45p/3 lotes). Tickets abertos conferidos antes (#50–#65, topo #65). Android/campo não validado sem reteste.
- EN: one-pipe tables, year-ending slug titles, verse line breaks, and 20-page batched overlay rendering fixed with red-before/green-after tests. Android retest pending.

## 1.1.177 — 11/12/2026

- Contraexemplos da auditoria sobre a 1.1.176, provados com teste que reprovava antes: (1) tabela OCR com pipes assimétricos (`I |1| I |1| I`) era apagada pela régua `\s\|\s` — dois ou mais pipes separadores sem `~` preservam; o exemplo `I |1 | I |1 | I` já preservava, dito com honestidade. (2) Slug `BAR-DO-FIM-DO-MUNDO` e título com número (`VOLUME-1-LIVRO-DO-MESTRE`, `HOMEM-ARANHA-ANO-1`) ficavam slug — régua por segmento (conectivo, número curto, palavra de 3+ letras com vogal; sem conectivo exige 2+ palavras de 5+), norma `ISO-IEC-IEEE-29119` e sigla `PCI-SIG-PCIE-6/REV` preservam. (3) Overlay colapsava quebra de parágrafo em espaço (`wrapText` via `clean()`) — `\n\n` vira linha em branco. (4) Métricas ganham estágios `rawExtracted`/`afterOcrClean` + `ocrRemovedChars` e status `OCR_CLEAN_REMOVED` (remoção antes da tradução não sai como OK calado), no plano/`report.pageMetrics` e na fusão OCR (`mergeOcrPages`), sem texto do livro. Teste novo `contraexemplos-auditoria-11177` (+ auditoria-google/contracapa/overlay/fim verdes). Tickets abertos conferidos antes (#50–#65, topo #65). Android/campo não validado sem reteste.
- EN: asymmetric pipe tables, short-word/numbered slug titles, paragraph breaks in overlay, and raw/OCR-clean stage metrics fixed with a test that failed before the fix. Android retest pending.

## 1.1.176 — 11/12/2026

- Auditoria Google (código colado, sem ZIP/livro): quatro achados provados com fixture sintética antes do conserto, módulo sugerido NÃO copiado. (1) Barcode×tabela: pipe com borda externa já preservava, mas tabela sem borda (`I | 1 | I | 1 | I`) era apagada — pipe espaçado separador de célula agora preserva, ruído com `~` segue saindo. (2) Slug×identificador: `ISO-IEC-IEEE-29119`/`PCI-SIG-PCIE-6` viravam espaços — dígito barra e slug exige 2+ segmentos de 4+ letras; `TRILOGIA-DO-ANO-DO-ESCARAVELHO` segue título. (3) Overlay volumétrico misturava corpo na caixa do título — `planOverlayPage` agora mapeia parágrafo→bloco(s) consecutivo(s) na ordem semântica, fatiando por capacidade só dentro do parágrafo. (4) Overflow sem estágio — métricas por página (`stageCharCounts` translated/blocksParsed/rendered, `overflowChars/Ratio`, status) sem texto, no plano e em `report.pageMetrics`. Teste novo `auditoria-google-11176` (+ contracapa/overlay/fim verdes). Tickets abertos conferidos antes (#50–#65, topo #65 novo do Gustavo). Android/campo não validado sem reteste.
- EN: pipe tables and technical identifiers are no longer eaten by barcode/slug heuristics, overlay mapping is semantic (title box no longer receives body text), and overflow is reported per stage without book text. Android retest pending.

## 1.1.175 — 11/12/2026

- Campo Tradutor PDF p.2/408: contracapa com trechos embaralhados, código de barras OCR virando "~I I II 1 1 1 111...", página de título com autor duplicado e título-slug com hífens. Auditoria com fixture sintética (sem livro protegido): defeitos reproduzidos em `itemsToText`/`parseMarkdownBlocks`/`mergeOcrPages` — ruído de barras entrava como texto e gastava tradução, item largo sempre primeiro embaralhava blocos, contracapa de linhas largas + barras/preço fingia 2 colunas, autor curto repetido nos primeiros blocos imprimia duas vezes e título em caixa alta com hífens de slug imprimia como slug. Correção em `assets/layout.js` (`isBarcodeNoise`/`cleanOcrNoiseText`/`deslugTitleLine`, fonte única): barras fora na extração, no OCR fundido e nos blocos (ISBN/tabela/romano preservados), maioria de linhas largas = 1 coluna, item largo entra na posição vertical dele entre segmentos de coluna, mesmo y longe em x não cola bloco vizinho, duplicata curta só nos 4 primeiros blocos (refrão longe fica), slug caixa-alta 3+ segmentos vira título com espaços (hífen legítimo em frase fica). Teste novo `contracapa-titulo-11175`. Tickets abertos conferidos antes (#50–#64, 15, todos do Gustavo). Android/campo não validado sem reteste dele na p.2 e na página de título.
- EN: back-cover barcode OCR noise no longer enters the book or spends translation, wide items keep vertical reading order, sparse wide-line covers no longer fake two columns, duplicated short author/title on the title page prints once, and uppercase slug titles print with spaces. Android/field retest pending.

## 1.1.174 — 11/12/2026

- Promo code Muse discreto no rodapé, autorizado explicitamente pelo Gustavo: texto "promo code muse inscreva assim até quarenta e oito horas: LIEYSY", uma vez só, `notranslate`/`translate=no` pro código não ser traduzido, sem link inventado e sem nome/chave. Bump 1.1.173→1.1.174 (`?v=`, `APP_VERSION`, README PT/EN, testes de versão). Teste novo `promo-muse-11174`. Tickets abertos conferidos antes (#50–#64). Android não validado sem campo.
- EN: discreet Muse promo code in the footer, as explicitly authorized; literal code, not translated, no invented link. Android retest pending.

## 1.1.173 — 11/12/2026

- Sidebar Anthropic: marcador traduzido `[Início/Fim da Barra Lateral]`/`[Caixa de Texto Lateral]` imprimia, `**[Begin Sidebar]**` deixava `**` lixo, `[Begin Sidebar: Tip]`/`[Sidebar Begin]` não casavam e início sem fim na fronteira de página/parte deixava as linhas soltas. Auditoria fato×hipótese: desenho da caixa já agrupava linhas `box` (`assets/layout.js` renderPdfDocument); defeito era reconhecimento — regex duplicada em `assets/layout.js`/`assets/api.js` só convertia par fechado com substantivos antigos e apagava marcador órfão antes do layout. Correção: normalização única `normalizeSidebarMarkers` em `assets/layout.js`, usada por `parseMarkdownBlocks` e `cleanTranslationText` (`assets/api.js`): variantes traduzidas, negrito em volta, título após `:`/`-` como 1ª linha da caixa, verbo antes/depois do substantivo; fronteira — fim órfão fecha caixa vinda da página/parte anterior (trecho anterior é caixa), início órfão é caixa até o fim do trecho; duas caixas fechadas seguidas seguem duas, início repetido sem fim é continuação. Teste novo `sidebar-anthropic-11173` (+ `sidebar-2d20-11172`/`diagrama-campo-2d20-11151` verdes). Tickets abertos conferidos antes (#50–#64, topo #64, todos do Gustavo). Android/campo Anthropic não validado sem reteste no aparelho.
- EN: Anthropic sidebar variants (translated markers, bold-wrapped markers, `[Begin Sidebar: Tip]`, `[Sidebar Begin]`) and page/part-boundary orphans (unclosed start, continuation end) now become one real box instead of printing markers or leaving loose lines. Android/field retest pending.

## 1.1.172 — 11/12/2026

- Campo PDF 2D20 p.5-6/22: sidebar cada linha caixa separada, `[Begin Sidebar]` impresso, cabeçalho corrido colado no 1º parágrafo, ● virando `?`, sobreposição aparente p.6. Auditoria: original é 1 coluna (largura cheia certa, não defeito); defeitos reais em `assets/layout.js` — marcador literal `[Begin/End Sidebar]` fora do regex de caixa, cada linha `>` virava bloco box com respiro/borda própria e o agrupamento de borda quebrava no respiro em branco, `itemsToText` incluía mobília (cabeçalho/rodapé) no corpo, `safeText` sem equivalente WinAnsi p/ ●○◆■→. Correção: marcadores com/sem preposição viram uma caixa só, linhas `>` seguidas fundem num bloco box (parágrafo interno preservado), mobília de faixa extrema sai na extração havendo corpo, cabeçalho colado terminado em data sai do 1º parágrafo salvo, glifos ganham equivalente tipográfico sem depender da fonte Unicode, guarda anti-duplicata na mesma posição. Teste `sidebar-2d20-11172`. Tickets abertos conferidos antes (#63 no topo, todos do Gustavo). Android não validado sem campo; sobreposição da foto pode ser UI do visualizador — guarda cobre duplicata idêntica, campo decide.
- EN: sidebar markers become one box (no per-line boxes, no printed marker), running header/footer furniture leaves the body, bullet glyphs no longer become '?'. Android retest pending.

## 1.1.171 — 11/12/2026

- Campo moto g15 07:47: 4 chaves ativas (Gemini + 2 SambaNova + 1 "empresa? confira a chave" que o Gustavo achou). Correção dele: "Não precisa escolher nada, tem que ser automático." Auditoria: detecção por formato já cobria prefixos próprios (sk-or-, gsk_, nvapi-, hf_, csk-, AIza/AQ., sk-ant-, UUID SambaNova, 32 Mistral, 40 Cloudflare, 44 Watson); faltavam Bedrock `ABSK…`, Vertex `ya29.…` e Together 64 hex — entraram. Formato ambíguo `sk-` pelado (OpenAI/DeepSeek/Qwen/Kimi/Tencent) não se adivinha nem pede seletor: sondagem automática segura, GET na lista de modelos das empresas plausíveis uma por vez (sem gerar texto, sem gastar tradução, sem livro), para na primeira que aceita a chave, prefixa sozinho e entra no rápido; ninguém aceitou/CORS = segue "empresa? confira a chave", sem chute. Sondagem pelo ponto único de saída (`api.js` probeKeyCompany), desligada em Missão. Teste `chave-automatica-11171` com chaves falsas de formato. Tickets abertos conferidos antes (#62 no topo, Gustavo). Ticket #63 (1.1.170, campo): rotação funcionou chaves #1/#2/#3, SambaNova CORS intermitente derrubou partes e a rodada parou 51% mesmo com Gemini viva — defeito real: a onda de retomada exigia TODAS as falhas transient (429/503) e CORS/auth matava a retomada. Correção: falha network/auth/timeout com outra empresa viva volta pra onda na mesma rodada (sem espera se não há lotação), empresa morta segue desabilitada na sessão. Despacho duplicado aparente no log auditado: api-dispatch + api-start são duas linhas da MESMA chamada; hedging é opt-in desligado por padrão, sem duplicar gasto. Android não validado sem campo; empresa fora do catálogo suportado segue não reconhecida, dito na tela.
- EN: unknown keys are recognized automatically — new Bedrock/Vertex/Together formats, and ambiguous sk- keys are probed safely via GET /models on plausible providers (no generation, no book text), then prefixed automatically. No manual selector. Android retest pending.

## 1.1.170 — 11/12/2026

- Campo moto g15 07:34: tela dizia "59 chave(s) trabalhando", log inteiro só chave #1 gemini, 9 em paralelo na mesma chave, 429/503 em cascata, parou 24% (16/75) após as ondas. Auditoria fato×hipótese: "59 chaves" era rótulo errado (partes em voo do tracker, já anotado no diário); AIMD por chave nascia com o arranque global somado (`plan.aimdStart`, até 8) e subia até o teto global — uma chave segurava 8-9 partes; `pickKeyIndex` punia falha antiga sem teto (`failures*1e7` em parte pesada) e cooldown sem teto (`cooling*10`), aposentando as outras chaves; retry 2-3s na mesma chave lotada queimava tentativa antes da onda; 503 final não cortava AIMD global/por chave. Correção: AIMD por chave/empresa pelo perfil rápido (Gemini nasce 2, teto 6; OpenRouter `openrouter/free` nasce 4); checkout só despacha em chave elegível (viva, fora de cooldown, abaixo do teto dela) havendo elegível; portão limita despacho à soma dos tetos das chaves vivas e espera cooldown quando todas lotadas, sem despachar; 429/503 cortam AIMD da chave e global, 503 esfria irmãs do mesmo provedor+modelo e outra empresa assume primeiro; despacho principal sem retry na mesma chave (quem repete é reserva/onda); onda mantém limite já cortado; rótulo vira "parte(s) em voo". Teste `rotacao-chaves-11170` (saturada/lotada não recebe despacho, ociosa com falha antiga volta, Gemini 503→OpenRouter termina, teto 2 respeitado). Tickets abertos conferidos antes (#62 no topo, Gustavo). Android não validado sem campo.
- EN: per-key AIMD caps (Gemini starts at 2), checkout never dispatches to a saturated/cooling key while another is eligible, dispatch gate respects live-key capacity and waits out full cooldown, 429/503 halve limits, no same-key retry burn, honest in-flight label. Android retest pending.

## 1.1.170 — 11/12/2026

- Scanner travando (Gustavo, moto g15) + Sala labs88 com mula de contexto: madames apontaram timeout de fetch/OCR pesado. Auditoria: fetch de tradução já tinha timeout 120s (`assets/api.js` fetchWithRetry), Parar já cancelava render PDF.js e terminava worker Tesseract; defeito real era reconhecer/renderizar página escaneada **sem limite** (`assets/manga.js` ocrPagesWith) — worker travado prendia o livro pra sempre e o Parar podia não soltar a espera. Correção: limite honesto de 60s por página (campo: reconhecer máximo medido 14,4s) com corrida contra o abort (Parar solta na hora), página estourada falha honesta e o livro segue, worker travado é encerrado e reposto pra próxima página, carregar motor OCR tem limite de 90s. Teste `scanner-timeout-11169`. Android não validado sem campo.
- EN: scanned-page OCR now has a per-page timeout (60s) racing the abort signal — a hung worker no longer holds the book forever, Stop releases immediately, the page fails honestly and the book continues with a fresh worker. Android retest pending.

## 1.1.168 — 11/12/2026

- Campo moto g15 07:08: botão único Retomar 79 páginas, 66%, 14/20 partes, 6 chaves; HTTP 503 high demand do Gemini parou 6 partes e a rodada acabou — cliente olhando a trava. Auditoria: retry 429/5xx, cooldown, AIMD e giro pra reserva já existiam, mas com todas as chaves da mesma empresa lotadas a parte falhava e nada retomava sozinho; OpenRouter era detectada (`openrouter:`/`sk-or-`) porém modelo padrão pago, não o `openrouter/free` provado na Sala. Correção: reserva de outra empresa assume antes de outra chave da mesma; OpenRouter padrão/rápido vira `openrouter/free`; parte que falhou por limite/servidor espera com contagem visível e retoma sozinha em até 2 ondas (20s, 45s), sem regastar pronto, Parar cancela a espera; se continuar lotada, mensagem clara sem erro cru. Teste `high-demand-11168`. Android não validado sem campo.
- EN: high-demand 503 no longer stops the book — another provider's key goes first, OpenRouter defaults to the free router, and failed parts wait with a visible countdown and resume automatically (bounded). Android retest pending.

## 1.1.167 — 11/12/2026

- Campo moto g15 06:22 + Sala labs87: OCR local 14 páginas, média 2604ms, máximo 16669ms, frias 4 (média 9066ms, mediana 5628ms), cache 10, **4 páginas sem texto reconhecido (p.7, p.8, p.10, p.186)**, suspeitas 13; tradução seguiu com checkpoint. Madames: vilão é a falha silenciosa/validação de saída. Auditoria: binarização já existia (grayscale/contraste/sharpen sempre ligados, PSM 3) e retry/cooldown de API já existiam — propostas repetidas não entraram. Defeito real: no fluxo principal (`assets/basico.js`) `merged.failed` só aparecia num aviso passageiro, não ia pra `project.ocrFailed` (o `app.js` já fazia), o relatório (`exportReport`) só citava falha se houvesse página reconhecida, e o "Pronto!" final calava — página sem texto virava branco silencioso no resultado. Correção pequena e honesta: falha vai pro projeto, pro relatório mesmo com 0 reconhecidas e pro aviso final com as páginas, dizendo conferir no original (pode ser página em branco de verdade); nada inventado, nenhum marcador impresso no PDF normal. Tickets #50–#62 vistos antes, todos do Gustavo, nenhum estranho. Teste `ocr-falha-honesta-11167`. Android não validado sem campo; causa das 4 páginas (branco × leitura) não provada.
- Propostas Sala labs87 auditadas: placeholder/selo impresso no PDF **recusado** (regra: PDF normal limpo, sem marcador/nota; recusa só em prévia/log/relatório — é onde o aviso entrou). Segunda passada com inversão já existe só pra balão fraco de mangá (`retryWeakBubble`); no livro dobraria o reconhecer (p.7 foram 14362ms) sem prova de que as páginas têm texto invertido — não entrou sem medição. Densidade de pixels: amostragem de branco já existe na prévia (`canvasLooksBlank`) e inkRatio na prova de exportação, mas não no caminho OCR do livro; é barata por amostragem, porém necessidade não provada até conferir se p.7/8/10/186 são branco real — fica como próximo passo medido, não chute.
- EN: OCR failures are no longer silent — failed pages reach the project, the report (even with zero recognized pages) and the final ready message, with no invented text and no marker printed in the normal PDF. Android retest pending.

## 1.1.166 — 11/12/2026

- Gustavo 06:13: "próximo vilão é o Wake Lock." Print 06:12 (moto g15): Retomar 73%, 29/37 partes guardadas, log `tela acesa (wake lock): released` ao parar e `active` ao retomar — o caminho normal funcionava. Auditoria no código (`assets/terminal.js` createWakeLockGuard, fiação em `assets/basico.js`): defeitos reais de corrida — (1) Parar durante o pedido pendente: o sentinel nascia depois e ficava ativo pra sempre (tela acesa vazada, bateria); (2) pedidos concorrentes (start + volta pra aba) duplicavam e um sentinel vazava; (3) sistema derrubando o lock com a aba visível não logava nem readquiria até trocar de aba. Correção pequena: geração + pedido em voo único, sentinel tardio solto na hora sem logar active, queda do sistema logada e readquirida 1x só se ficou ativo >5s (sem loop contra bateria/recusa), stop loga released uma vez. Sem suporte/recusa segue dito no log, rodada segue; liberar ao parar/terminar segue. Tickets #50–#61 vistos antes, todos do Gustavo, nenhum estranho. Teste `wake-lock-corrida-11166`. Android não validado sem campo; wake lock não segura aba escondida nem promete tela acesa.
- Campo Sala labs87: madames propuseram visibilitychange/readquirir, try/catch NotAllowedError, flag shouldKeepAwake, escutar release, retry com backoff. Auditoria: visibilitychange+readquirir, try/catch e flag (wanted) já existiam; release era escutado mas silencioso (agora loga com segundos ativo e readquire 1x); backoff/timer é excesso sem defeito provado — não entrou. Gustavo 06:16: "As vezes esse wake lock acontecia mesmo quando isso daí não estava acontecendo. De voltar pra aba e tal." e "Parecia que era quando passava muito tempo com o celular aberto e travava." — hipótese de campo registrada, causa não provada; log de release com segundos é a instrumentação pra separar.
- Botão único (Gustavo 06:17: "É um botão só, o de traduzir é o mesmo de retomar" / "Começar, parar, e recomeçar"): sai o botão Retomar separado e o Parar separado; o mesmo botão diz "▶ Começar a traduzir", rodando vira "⏸ Parar — o pronto fica guardado", com guardado vira "▶ Retomar a tradução — X página(s) guardadas". Clicar nunca apaga guardado nem recomeça do zero (zero só via Apagar guardado). Teste `botao-unico-11166`.
- EN: Wake Lock race fixes — stopping while the request is pending no longer leaks a screen-on sentinel, concurrent requests dedupe, and a system release while visible is logged and reacquired once (no retry loop). Android retest pending.

## 1.1.165 — 11/12/2026

- Campo Sala labs86 (12 chamadas, trio Gemini) + print do Gustavo 05:42 (página 3 de 81, 85s, OCR local 1600px): madames propuseram 1200px, page.cleanup(), pré-aquecer worker, OffscreenCanvas, webp, bypass de preprocesso, scale 1.0, fatiar, PSM 3, yield, grayscale. Auditoria no código: page.cleanup() já existia, PSM já é 3, grayscale/contraste/sharpen já sempre ligados, yield por página já existe; 1200px/bypass/scale 1.0 arriscam qualidade sem medição; webp/fatiar/OffscreenCanvas sem prova. Achado real: `enhancePixels` ordenava milhões de pixels num array JS comum (cópia + sort com comparador) e `sharpenPixels` afiava 3 canais de imagem já cinza, tudo na thread principal. Correção com resultado idêntico pixel a pixel: Float32Array com sort nativo e sharpen de 1 canal quando r=g=b (colorida segue 3 canais). Medição local sintética 1600×2070 (não é Android): etapa de pixels ~1,8s → ~0,6s. Log ganha `preprocessoMs` separado de `renderMs` pra campo decidir onde o tempo mora. Tickets #50–#58 vistos antes, todos do Gustavo. Teste `preprocesso-rapido-11165`. Android não validado sem campo; qualidade não sacrificada (saída idêntica).
- EN: OCR preprocessing is faster with pixel-identical output (typed-array sort, single-channel sharpen on grayscale); log now splits preprocessoMs from renderMs. Android retest pending.

## 1.1.164 — 11/12/2026

- Campo Sala labs84 (moto g15): botão “Tirar chaves que não funcionam” removeu OpenAI/GLM/Mistral, depois NVIDIA 1/2/3, depois NVIDIA/ChatGPT; trio Gemini ficou e falou em sequência com disparador. Madames propuseram: Parar não cancela o renderTask do PDF.js. Auditoria no código real confirmou: `assets/manga.js` renderizava com `await page.render(...).promise` sem guardar a task (OCR de livro escaneado e carga de páginas de mangá) — o Parar terminava o worker Tesseract (1.1.159) mas o render seguia até o fim da página. Correção mínima: helper `renderPdfPage` liga o abort ao `task.cancel()`, trata `RenderingCancelledException` como cancelamento (não falha de página), checa aborted antes/depois e limpa o canvas no erro/cancelamento. Prévia (`basico.js`) já cancelava render anterior — padrão reaproveitado. Tickets #50–#57 vistos antes, todos do Gustavo, nenhum estranho. Teste `render-cancel-parar-11164`. Hipótese de que isso era a causa da aba morta (#55) segue **não provada**; medição de 1 página continua o próximo passo. Android não validado sem campo.
- EN: Stop now cancels the PDF.js render task in OCR/manga page rendering (previously only the Tesseract worker was terminated). Whether this caused the dead tab (#55) is unproven; Android retest pending.

## 1.1.163 — 11/12/2026

- Tickets #56/#57 (03:11–03:12, íntegros, vistos antes da versão): rodada parou em 62% por 429/CORS com 188 páginas guardadas; ao Retomar, a barra voltou pra 0–4% durante reextração/OCR — parecia começar do zero, embora o pronto estivesse salvo. Causa no código: barra e tracker nasciam zerados a cada rodada e só semeavam as partes guardadas depois da extração (`onProject`). Correção: `resumeProgress` semeia barra/tracker com partes guardadas/total dos jobs **antes** de reextrair/OCR (73/112 ≈ 61% na régua ponderada), log diz "retomando: X de Y parte(s) já guardadas", nada apagado nem regastado. Teste `ticket56-57-retomar-progresso-11163`. Android por retestar — não validado; tickets só fecham com prova de campo.
- EN: Resume no longer shows 0% while re-extracting/OCR-ing with saved parts on device; progress bar/tracker are seeded from the checkpoint first. Android retest pending.

## 1.1.162 — 11/12/2026

- OpenAI “aplicável hoje” (FIM-OPENAI-APLICAVEL-HOJE-11161; tickets #50–#55 vistos antes, nenhum novo/estranho): menor experimento é 1 página scan controlada com gabarito no moto g15, não PDF qualquer primeiro. Conferido no código: último suspiro/checkpoint/fila/limite por memória já existiam, mas o marcador era grosso (`extract`, sem subetapa/página/largura/worker), tempos de render/reconhecimento não eram separados e não havia confirmação de Worker encerrado no log. Instrumentação mínima, sem mudar o básico nem modelo novo: marcador persistente gravado **antes** de cada subetapa do OCR (`cache/renderizando/preprocessando/reconhecendo/pronta`, página, largura, worker, tempo na subetapa — aba que morre não roda código final, reabrir diz onde parou), `renderMs`/`reconhecerMs` por página no log, linha `Worker encerrado (OCR)` depois do terminate. Memória segue proxy (heap), nunca RAM. Limiares da OpenAI ficam **propostos, decisão do Gustavo**; critério de aba morta resolvida proposto: 3 execuções da mesma página, mesmas condições, zero morte/P0 e logs completos, depois 3 páginas, depois sessão maior. Teste `marcador-estagio-11162`. Android não validado até o campo dele; causa do #55 segue não provada.
- EN: persistent OCR sub-stage marker (written before each stage, with page/width/worker), separate render/recognize timings, and a visible “Worker encerrado” log line. Thresholds remain proposals pending Gustavo's decision. Android not validated; #55 cause still unproven.

## 1.1.161 — 11/12/2026

- **IA editando em tempo real de volta, visível (pedido do Gustavo 00:05: “esse era o nosso produto, você vai ter que pôr de volta”; tickets #50–#55 vistos antes, nenhum novo/estranho).** Causa de ter sumido aos olhos: quadro nascia escondido, só aparecia ao rodar, e um “mostrar prévia” desligado ficava guardado no aparelho escondendo nas visitas seguintes. Correção: quadro **“IA editando em tempo real” visível desde a abertura** (esperando Traduzir), sempre ligado ao abrir e ao começar a rodada (esconder vale só na visita), rola pra ele ao começar, texto diz “sua IA editando ao vivo, palavra por palavra” com streaming e, sem streaming, parte aparece na chegada sem fingir. Página do PDF + painéis por parte/chave/modelo como antes, textContent, teto de pintura p/ Android. Teste `previa-vm` reforçado. Android por retestar — não validado.
- EN: “AI editing in real time” preview restored and visible from page load, always on at open/run (hiding lasts only for the visit); streaming words highlighted, non-streaming parts appear on arrival. Android retest pending.

## 1.1.160 — 10/12/2026

- Ticket #55 (23:46, íntegro, tickets #50–#55 vistos antes da versão; print 23:45 com OCR local “página inteira 9 de 14, página 188”, aba reabriu e o ticket veio `prepare 0/0`, `version=?`, DIAG `NO_PROOF`, prova guardada duplicada). Defeitos provados no código: heartbeat `flush()` apagava a versão do último suspiro; a etapa do scan não era classificada como `extract` nem lia “página inteira X de Y”; `partsDone`/`symptomCode` liam `{version, idx:num}` mas o registro real é `{v, idx:'9/14', index}`; o corpo do ticket duplicava linhas de prova/OCR já na cauda, comendo o teto do log. Correção só de diagnóstico (básico intacto): flush preserva versão, `breathStageInfo` em `terminal.js` reconhece scan/OCR e X de Y, formato real normalizado, morte súbita sem prova vira `code=ERR_SUDDEN_DEATH`, prova não duplica. Teste `ticket55-suspiro-ocr-11160`. A causa da aba fechar/morrer no OCR **não** está provada pelo ticket — reteste no moto g15 pendente, Android não validado.
- EN: last-breath heartbeat no longer erases its version; local-OCR stage/page is recorded; sudden-death tickets classify as `ERR_SUDDEN_DEATH`; saved order proof no longer duplicates in the ticket body. Why the tab died is not proven; Android retest pending.

## 1.1.159 — 10/12/2026

- Tutorial contribuir no topo dos 37 README (Issues/New issue, Fork/Pull request, nunca chave/senha/livro), texto simples em cada língua; só docs, sem bump.
- Ticket #54 (23:17, campo na frente do cliente, íntegro): scan de 14 páginas no OCR local a **47s/página** (chars 54/23), Parar clicado e o progresso seguiu. Causa provada no ticket: aparelho `mem=4` mas UA `X11; Linux` (modo desktop) — o limite de 1 worker/1600px da 1.1.149 só valia com UA Android, então rodaram **2 workers a 2000px** brigando. Correção: quem manda é a memória (`deviceMemory<=4` ⇒ 1 worker + 1600px, qualquer UA); Parar termina os workers Tesseract na hora e nenhum progresso sai depois do abort. Tickets #50–#54 vistos antes da versão. Android por retestar — não validado.
- EN: desktop-mode UA no longer escapes the 4 GB OCR limits (1 worker, 1600px); Stop terminates OCR workers immediately. Android retest pending.

## 1.1.158 — 10/12/2026

- Segredos PDF/OCR (DeepSeek 23:01–23:03, tickets #50–#53 vistos antes, nenhum novo; novidade congelada): registrado que PDF aparência≠significado (fonte embutida/ToUnicode/tagged são camadas separadas; nosso pt selecionável conferido, Tagged:no, Unicode/ToUnicode e leitor de tela não provados — sem promessa WCAG) e OCR detecção≠reconhecimento≠ordem≠sentido (imagem decide, hang≠lentidão, glossário impõe sentido). Defeito provado no código: OCR local não dizia etapa durante render/reconhecimento e DIAG não contava termos do glossário no texto OCR. Correção passiva: log `ocr-etapa` cache/renderizando/reconhecendo/pronta por página, `ocr-glossario` com `glossarioMatches/termos` nas páginas OCR (local e IA Labs) e DIAG `ocrGloss=matches/termos`; sem mudar checkpoint/Retomar/estimativa, sem RAM fingida, sem modelo novo. Android/D6 por retestar.
- EN: passive OCR stage heartbeat and glossary-match count in log/DIAG; PDF/OCR layer notes recorded, no WCAG claim. Android retest pending.

## 1.1.157 — 10/12/2026

- Medição OCR limpa P1–P4 (DeepSeek, tickets #50–#53 vistos antes, nenhum novo; novidade congelada, só log/apresentação): P1 DIAG/log separam cold (sem cache) média/máx/mediana — cache não puxa o número; P2 toda página/resumo carrega rota (`local`/`ia-labs`/`fallback-local`), resumo acumula por rota e fallback não apaga IA Labs; P3 `ocr-resumo parcial=1` a cada 10 páginas (aba fechar no meio não perde o resumo; final da rota substitui parcial no DIAG); P4 chars por página (IA Labs também, por página do bloco) com histograma `<30/30–99/100–499/≥500` e `suspeitas` = chars<50 (suspeita, não falha; julgamento humano). DIAG ganha `ocrCold=/ocrHist=/ocrSusp=/ocrRotas=`. Sem RAM fingida, sem modelo novo, checkpoint/Retomar/estimativa intactos. Teste `ocr-medicao-p1p4-11157`. AGPL-3.0 FSF intacta. Android/D6 por retestar — não validado.
- EN: clean OCR measurement P1–P4 — cold-only stats, route labels, partial summary every 10 pages, chars histogram/suspects. Android retest pending.

## 1.1.156 — 10/12/2026

- Medição passiva OCR (grupo DeepSeek, tickets #50–#53 vistos antes, nenhum novo; novidade congelada): `performance.now()` por página no OCR local (render+reconhecimento, cache marcado) e por bloco no IA Labs; log `ocr-page`/`ocr-resumo` (páginas, média, máximo, cache, falhas) e DIAG do ticket ganha `ocr=/ocrMs=média/máx/ocrCache=/ocrFalhas=` só quando houve OCR. Sem RAM fingida (`performance.memory` não vê WASM), sem modelo novo, sem tocar checkpoint/Retomar/estimativa. PP-OCRv5+cirílico eslav só spike flag OFF se rota atual falhar no campo D6; reprovação antes de baixar: licença/card/hash/tamanho/cobertura ucraniano. Teste `ocr-medicao-diag-11156`. AGPL-3.0 FSF intacta. Android por retestar — não validado.
- EN: passive per-page/block OCR timing in log and ticket DIAG; no fake RAM, no new model. Android retest pending.

## 1.1.155 — 10/12/2026

- Campo Android 22:24 (print: capa do CD lavando o texto e links azuis ilegíveis; tickets #50–#53 abertos vistos antes, nenhum novo/estranho; novidade congelada): causa — `#fundo-cd` fixo sem `z-index` pintava **por cima** do conteúdo não posicionado (opacidade .35 sobre tudo). Correção: capa atrás (`z-index:0`, `pointer-events:none`, opacidade .16, música/CD mantidos), `main` posicionado acima, título/rodapé com fundo escuro opaco, painéis sólidos com sombra e links em azul-claro sublinhado com contraste no fundo escuro. Teste `contraste-fundo-cd-11155`. AGPL-3.0 FSF intacta. Android por retestar — não validado.
- EN: CD cover no longer washes over the text — cover behind content, opaque panels, high-contrast links; music kept. Android retest pending.

## 1.1.154 — 10/12/2026

- Campo Android 22:08 (print: rodapé v1.1.152, "Failed to fetch dynamically imported module basico.js?v=1.1.152"; tickets #50–#53 abertos vistos antes, nenhum novo/estranho; novidade congelada): skew de versão — página velha em memória + SW novo apagando o cache velho no `activate` + rede falhando deixava módulo versionado sem fallback (tela morta). Correção: SW guarda o cache da versão anterior no activate (apaga só mais antigos); pedido versionado continua rede-primeiro `no-store` e sem `ignoreSearch` (ticket #31 intacto: nunca mistura versões); loader do `index.html` tenta de novo sem versão (`?r=`) e recarrega uma vez só (sem loop) antes de mostrar erro simples. Teste `sw-skew-campo-11154`. AGPL-3.0 FSF intacta. Android por retestar — não validado.
- EN: version-skew dead screen fixed — previous-version cache kept, versioned requests still never mix versions, loader retries once.

## 1.1.153 — 10/12/2026

- Auditoria externa D1–D6 conferida no código real (tickets #50–#53 abertos vistos antes da versão, nenhum estranho; novidade congelada): D1 capitular por grapheme (`g̃` guarani/astral não quebra); D2 `[N. do T.]` extraída de título/lista/tabela/caixa, colchete aninhado ok, espaço francês antes de `! ? : ;` preservado; D3 célula vazia não desloca coluna e `| - | - |` sozinho é dado; D4 nota de rodapé quebrada na largura útil até 3 linhas com reticências e espaço reservado (sem corte 150 calado) e cabeçalho cortado por largura/grapheme; D5 fonte Unicode na remontagem decidida pelo texto (`needsUnicodeFont(allText)`), não pelo nome da língua; D6 `Розділ` com fronteira Unicode (sem `\b` cirílico). Olho: reprova p.1 branca ou ≥max(2, 2% das esperadas) — 2 brancas em 287 não derrubam sozinhas. Teste `auditoria-d1d6-11153`; golden do ticket normalizado por fuso (CI em America/Sao_Paulo não falha mais). AGPL-3.0 FSF intacta. Android por retestar — não validado.
- EN: external audit D1–D6 verified in real code and fixed; Android retest pending.

## 1.1.152 — 10/12/2026

- Básico diagramação 2D20 (prints 21:32–21:33, ticket #53; tickets #50–#53 vistos antes da versão, nenhum estranho): capitular com largura medida do glifo (Q/M/O não invadem), cabeçalho só com folga real (sem atropelar título), bullet de lista vira `·` Latin-1 (nunca `?`), `[N. do T.]` fora do PDF normal (juramentada mantém; nota original fica), subtítulo colado após ponto vira título, olho canvas reprova p.1 esperada branca ou ≥2 brancas após remontagem. Patch da assistente aplicado adaptado (JSON truncado na parte 5/6; pontos provados conferidos no código). Teste `pdf-2d20-defeitos-11152`. AGPL-3.0 FSF intacta. Android por retestar — não validado.

## 1.1.151 — 10/12/2026

- Básico diagramação, campo 2D20 SRD 22p (print: p.1 só rodapé, 1 coluna, `[Início/Fim da Caixa de Texto]` vazando, nome do arquivo sobreposto ao título): marcador de caixa da IA vira bloco box/citação em toda exportação (guardado incluso, sem regastar) e prompt pede `>`; detecção de 2 colunas pelos inícios de linha agrupados mesmo com width cruzando o meio; cabeçalho corrido nunca é nome do arquivo e fica acima do corpo; p.1 em branco com original cheio remonta (fluxo se remontagem repetir branco). Tickets abertos vistos antes da versão (#50/#51/#52 scan, sem novo). Teste `diagrama-campo-2d20-11151`. Android por retestar — não validado.

## 1.1.150 — 10/12/2026

- Auditoria do básico do scan — reescrita cirúrgica da rota OCR (`assets/ocr-rota.js` novo, `basico.js`, `sw.js`; patch da assistente aplicado adaptado, novidade congelada, AGPL-3.0 FSF intacta): corrigidos 2 defeitos provados na 1.1.149 — (1) disparo automático da IA Labs não depende mais de `#ia-labs-doc` já montado no DOM (`iaModeOverride:'gemini'` direto ao `extractBookOnce`; clicar Traduzir rápido não cai mais no local por montagem assíncrona); (2) erro da IA Labs (429/rede/401) não é mais engolido pelo `catch` — aparece na faixa, na fala e no log antes do fallback pro aparelho; cancelamento (`aborted`) para na hora. `wrapOcrCacheWithStats` conta acertos/gravações e avisa no Retomar quando página guardada do scan é pulada (Missão segue `null`). `ocr-rota.js` em `MODULES` + `CORE_ESSENTIAL` do SW (import estático do `basico.js`); `automaticOcrRoute`/`ocrRouteReason` reexportados do `basico.js` (testes antigos intactos). Veredito reescrita: `layout.js`/`manga.js` manter, `api.js` fatiar só depois do campo, `basico.js` extração cirúrgica agora — sem big-bang. Teste `ocr-rota-sem-dom-11150`. Android real (D6 e They Came) segue pendente — não validado.
- EN: OCR route extracted to a clean DOM-free module; IA Labs auto-start no longer depends on the advanced select being mounted, IA Labs errors are shown before local fallback, resume cache hits are announced. Android retest pending.

## 1.1.149 — 10/12/2026

- Básico do scan no Android real (campo moto g15 `mem=4` GB, tickets #50/#51/#52; patch da assistente aplicado adaptado, novidade congelada): `manga.js` limita OCR local a **1 worker Tesseract** em Android `<=4 GB RAM` (`ocrWorkerLimitForDevice`, antes 2 workers `por+eng` a 2400px arriscando fechar a aba por memória), render **1600px** no Android (`ocrRenderWidthForDevice`) e lê `Blob`/`File` via `URL.createObjectURL` + `rangeChunkSize` sem duplicar o PDF inteiro em RAM (revoga no fim, fallback `arrayBuffer`). `basico.js`: barra do scan sai da faixa presa `16–18%` e sobe **`16%→45%`** com `%` do scan, aviso da 1ª página e ETA medido — tradução segue de 45% sem a barra voltar; carga de referência não usa mais o checkbox `#ocr-local` velho (`ocrLocal: autoOcr`); IA Labs que falha/cancela diz o motivo também na faixa de etapa e só marca `doc.ocrRoute='ia-labs'` quando a maioria deixou de ser escaneada. Conferido o trecho pedido: `runOne` passa `ocrCache` IDB por `jobKey+página` ao `translateBasic` (Missão: `null`, nada grava) — Retomar pula página lida. Adaptação: teste da assistente mockava `mergeOcrPages` no formato antigo e sem `deferPdf`; ajustado ao formato real (array de resultados). Teste `scan-moto-g15-11149`. Android/D6 real por retestar — não validado.
- EN: scan basics on a 4 GB Android — single Tesseract worker, 1600px render, objectURL range reads (no whole-PDF RAM copy), honest 16→45% scan progress that never rewinds, stale local-OCR checkbox no longer forces reference OCR, IA Labs fallback reason on stage. Android retest pending.

## 1.1.148 — 10/12/2026

- Scan D6 rápido (campo 21:13: página 3/81, ~25s/página, "nenhuma IA despachada", 4%): causa no código — checkbox "OCR local" velho (ligado quando o erro antigo mandava ligar e persistido no formulário) vetava a IA Labs na rota automática; IA Labs usava 1 chave Gemini só com teto 3 em paralelo; OCR local era em série, sem checkpoint por página nem ETA. Correção do básico, sem função nova: rota automática ignora o checkbox velho (restrito/Missão/Estação continua mandando ficar no aparelho) e diz o motivo da rota no log/tela; IA Labs cancelado/falho não cai mais calado no OCR lento — motivo dito; IA Labs usa todas as chaves Gemini da pessoa com rotação por bloco (429 gira de chave antes de dormir), até 6 blocos em paralelo, estimativa+confirmação intactas; OCR local até 2 vias (teto Android, cai pra 1 se recusar), página pronta guardada na hora no aparelho e retomada sem reler, ETA pelo ritmo medido, Parar respeitado. Teste `scan-rapido-11148`. Android/D6 real por retestar — não validado.
- EN: scanned-book speedup — stale local-OCR checkbox no longer vetoes IA Labs vision, all Gemini keys rotate in parallel (estimate+confirm intact, restricted stays on-device), local OCR 2 lanes with per-page checkpoint and measured ETA. Android retest pending.

## 1.1.147 — 10/12/2026

- Passo 5 Congresso — Perfis nomeados + JSON avançado com whitelist fechada + Benchmark aberto determinístico (`assets/perfis-pdf.js`, `basico.js`, `api.js`, `sw.js`, `fixtures/benchmark/casos-abertos.js`, `tools/benchmark-aberto.mjs`), adaptado do patch da assistente sobre árvore 1.1.146: em Avançado (módulo preguiçoso fora do `CORE_ESSENTIAL`), perfis honestos separados (`auto` padrão intacto sem forçar opção, `digital`, `caseira`, `grafica`, `booklet`, `juramentada-tp` com aviso Lei nº 14.195/2021) + JSON opcional com whitelist (ignora `keepOriginalArt`/`restricted`/`creditFooterMode`; inválido avisa sem quebrar; Missão não grava). Adaptação necessária: `exportPdfBook` agora repassa a whitelist visual ao render (patch cru seria no-op fora do perfil) e `swornPageNumbers` do perfil não é apagado pelo opts. Benchmark local sem rede/chave, 4 fixtures abertas/sintéticas (CC BY 4.0 referência/autoral AGPL-3.0): medido nesta máquina QA 4/4, inglês 0, colisões 0, preflight erros 0, PDF real renderizado — declara que NÃO mede qualidade de IA nem Android. Teste `perfis-benchmark-11147`. **Depois desta rodada, novidade congelada: prioridade é o básico no livro real do Android (They Came 287p lento, D6 scan), cluster pausado.**
- EN: named PDF profiles + closed-whitelist JSON (lazy, Mission never persists) and deterministic open benchmark (4/4 QA, 0 collisions/English/preflight errors locally; not AI quality/Android proof). Novelty frozen next: real-book Android basics first.

## 1.1.146 — 10/12/2026

- Motor de IA por etapa + comparador em amostra de até 4 páginas difíceis (`assets/motor-ia.js`, adaptado do patch da assistente sobre o comparador 1.1.145 já existente, sem duplicar tela): em Avançado, módulo preguiçoso fora da abertura KISS, `Automático (padrão)` / `Uma IA para tudo` / `Por etapa (Leitura / Tradução / Rediagramação)`; só provedor chamável entra (`Muse` api:null é manual), texto-puro em leitura/redesenho declara queda pra local, restrito/Missão bloqueia rede. Comparar antes de imprimir: amostra teto 4 (mantido), estimativa+confirmação, reusa parte pronta/cache sem regastar, placar objetivo (leitura/QA/inglês/cópia/diagramação/tempo/tokens reais ou não informados), pessoa toca "Usar esta IA" — escolha salva sem chave, nunca em Missão, pronto preservado; VLM respeita a IA escolhida (`preferredKey`). Teste `motor-ia-comparar-11146`. Android/chaves reais por validar.
- EN: unified AI engine per stage + up-to-4-page sample comparison before printing, lazy/off by default, restricted/Mission blocked, no re-spend on ready parts. Android/real-key retest pending.

## 1.1.145 — 10/12/2026

- Comparar IAs antes de imprimir (pedido do Gustavo: motor de IA escolhido pela pessoa, resultado comparado antes de imprimir): em Avançado, **desligado por padrão**, "Comparar IAs antes de imprimir" lista as IAs/modelos das chaves coladas (Meta/Muse primeiro; mesma chave pode entrar com modelos diferentes) pra pessoa marcar quais entram. Ao Traduzir livro, roda só uma amostra curta (página do meio, teto 3.600 caracteres) em cada IA marcada, com estimativa+confirmação antes de qualquer chamada; placar local transparente (QA, inglês vazado, glossário, números, estrutura, tempo) + trecho de cada uma na tela, e a pessoa escolhe a vencedora — o livro todo traduz uma vez com ela (sem regastar livro todo), e a leitura/redesenho VLM usa a vencedora quando ela tiver visão. Restrito/Missão/Estação Espacial bloqueia a comparação (nada sai; fallback local/padrão), cancelar na estimativa gasta zero, falha de uma IA não derruba as outras nem o padrão. Escolha de modelo ao pôr a API continua a de sempre (Opções da chave, padrão automático intacto). Módulo preguiçoso `assets/comparador-ias.js`, fora da carga inicial. Teste `comparador-ias-11145`. Android/chave real por validar.
- EN: optional pre-print AI comparison on a short sample (estimate+confirm, transparent local score, user picks the winner, book translated once with it; VLM follows the winner; restricted/Mission blocked, off by default). Android/real-key retest pending.

## 1.1.144 — 10/12/2026

- Passo 4 Congresso — Web Workers teto Android + Glossário Vivo (`assets/worker-pool.js`, `assets/live-glossary.js`, `cpu-worker.js`, `api.js`, `sw.js`): pool preguiçoso fora da abertura KISS, teto rígido 2 workers no Android, fila FIFO, AbortSignal, terminate p/ liberar RAM, fallback transparente p/ thread principal sem Worker/falha. `cpu-worker` ganha `render-pdf` (montagem pdf-lib fora da tela; fontes são bytes clonáveis e vão junto; pdfLib injetado em teste segue na tela) e `pixel-eye` (OffscreenCanvas quando houver, cópia transferível — bytes do download nunca zerados; sem suporte, olho na tela igual 1.1.138). Glossário vivo de sessão: pares descobertos numa parte valem nas simultâneas (noteTerms só evitava repetir nota), oficial sempre vence, conflito resolve pela menor página, extração local de nota/candidato sem chamada extra, Missão/restrito só RAM e limpa no fim. Adaptações do patch conferido: módulos importados preguiçosos em `api.js` (carga inicial não sobe), versão 1.1.144 sobre árvore 1.1.143. Teste `workers-glossario-vivo-11144`. Android real por validar.
- EN: Web Worker pool (Android cap 2, lazy, transparent fallback) for PDF rendering/pixel eye plus a session live glossary (official wins, earliest page breaks ties, Mission RAM-only). Android retest pending.

## 1.1.143 — 10/12/2026

- Revisão bibliográfica + README coerente (pedido do Gustavo): README relido inteiro e alinhado ao estado bleeding edge — pitch sem "pronto/testado" absoluto, paralelismo multi-chave atual (teto 12, limite é a conta), diagramação/olho por pixel/VLM opt-in, OCR automático, 193 opções de modelo com Meta/Muse primeiro, ticket direto só inalterado visto todo dia ~9h44, roadmap comercial marcado histórico (decisão vigente AGPL sem venda) e limites honestos de campo Android. Nova seção "Revisão bibliográfica" separa prova/opinião: ISO 639-3 SIL e Glottolog 5.4 (2026), ISO 32000-2:2020, Transformer (Vaswani et al., 2017), BLEU (Papineni et al., 2002), MQM (Lommel et al., 2014), Tesseract (Smith, 2007), LayoutLM (Xu et al., 2020), WHATWG Web workers, WCAG 2.2 (W3C, 2023), AGPL-3.0 (FSF, 2007), GDPR (UE 2016/679), Malta Cap. 586 (2018) e LGPD (Lei 13.709/2018) — sem inventar artigo/lei e sem transformar fonte em selo de qualidade do produto. Só documentação + bump de versão; comportamento igual.
- EN: bibliographic review and coherent README — honest bleeding-edge state, current parallelism/OCR/VLM/model options/ticket schedule, and sources separated from product proof. Docs only.

## 1.1.142 — 10/12/2026

- Rodapé avisa a hora dos tickets (Gustavo, 20:48): "Tickets vistos todo dia ~9h44 (Brasília)" discreto no rodapé, EN "Tickets checked every day ~9:44am (Brasília)" seguindo o idioma da tela. Verificação diária `tickets-diarios` ~09:44 America/Sao_Paulo confere Tradutor/Sala/carrodogolpe (Fix quando houver repo), só ticket inalterado vale como prova. Teste `tickets-diarios-11142`. Android por retestar.
- EN: footer now states tickets are checked daily around 9:44am Brasília time.

## 1.1.141 — 10/12/2026

- OCR automático (campo D6 na 1.1.137: 81/83 escaneadas, erro mandava ligar OCR/IA Labs em Mais opções): ao Traduzir, o site detecta foto de página e decide sozinho — maioria escaneada com chave Gemini permitida vai pra IA Labs visão (estimativa+confirmação antes de enviar); restrito/Missão/Estação Espacial, sem chave Gemini ou páginas parciais vão pra OCR local neste aparelho, sem checkbox e sem mandar ninguém a Mais opções. Progresso em português simples ("Livro escaneado detectado — lendo as páginas automaticamente…"). IA Labs que não lê/cancela cai pra OCR local; documento já lido pela IA Labs não é relido à toa. Se a leitura automática não reconhecer texto bastante, erro honesto sem fingir pronto. Teste `ocr-automatico-11141`. Android/D6 real por retestar.
- EN: automatic OCR routing on Translate — scanned majority with an allowed Gemini key uses IA Labs vision (estimate+confirm); restricted/Mission/no Gemini/partial pages use on-device OCR. No settings hunt.

## 1.1.140 — 10/12/2026

- Aceleração livro grande (campo: 287 pág., 75 partes, 5 chaves presas em 6 em paralelo, ETA 9–15 min): `speedPlan` multi-chave sobe teto até 12 em paralelo (arranque AIMD limitado a 8, 429 segue cortando metade e pausando), Gemini teto 4→6 (arranque 2), rampa AIMD +0,5 por parte pronta. Token a token agrupado 4×/s (`coalesceTokens`) e `livePreview` com instância única — antes cada token redesenhava tela/log e o freio de 800 ms nunca valia. Checkpoint com freio de 2 s (pagehide força). Limite real continua sendo a conta/chave (RPM/TPM): mais paralelo só ajuda se a conta aguentar; 429 desacelera sozinho. Teste `aceleracao-livro-grande-11140` com simulação determinística declarada (não Android, não conta real). Não interrompe tradução em andamento: vale no próximo Traduzir/Retomar após recarregar.
- EN: large-book speedup — multi-key parallelism up to 12 with AIMD guard, token-event coalescing, checkpoint throttle. Account rate limits remain the real ceiling.

## 1.1.139 — 10/12/2026

- Passo 3 Congresso — Layout por Visão VLM opt-in (`assets/vlm-layout.js`, `basico.js`, `api.js`): checkbox "Visão VLM (detectar caixas/tabelas)" em Avançado **desligado por padrão** e bloqueado em restrito/Missão/Estação Espacial (0 rede). Só páginas difíceis por padrão (scan, ≥2 colunas, tabelas, caixas, teto 30), estimativa+confirmação antes de enviar imagem reduzida (≤896px JPEG), JSON fechado 0..1000 validado local (conf ≥0,6, limites, IoU ≤0,45), casamento tipo/ordem/âncora alimentando `block.box` do encaixe 1.1.138. Cache só JSON de regiões, nunca imagem, desligado em Missão. Sem VLM/falha, fluxo padrão intacto e declarado. Adaptações do patch conferido: `assertEgressUrl(meta,url)` real, chave Gemini em header (não URL), header Anthropic browser, Cloudflare `{accountId}` pelo projectId, `renderer.close()` existente usado. Teste `vlm-layout-optin-11139`. Android/chave real por validar.
- EN: opt-in VLM layout detection, off by default, blocked in restricted/Mission, estimate+confirm, local validation, JSON-only cache. Android/real-key retest pending.

## 1.1.138 — 10/12/2026

- Olho visual local por pixel (`inspectPdfPixels` dentro de `exportPdfBook`, PDF.js real via `cdn.js/loadPdfJs`): renderiza bytes gerados 1 folha por vez em escala leve (≤420px, amostragem declarada >40, canvas liberado), sem livro sair do aparelho (restrito igual). Folha branca real: máx. 1 remontagem A4 e re-olha; persistindo ≥40% das esperadas, erro honesto. Borda/colisão e sem-canvas declarados em `layoutReport`/`preflight`/`pdfReal.pixelCheck`. Adaptação: condição de recuperação com parênteses corretos, esperado pelas páginas físicas (`pageChars`), borda só lateral/topo do corpo (rodapé fora).
- Encaixe por caixa (`layoutBookPage`/`comparePageVisual`/`preflightFromPlan`): bloco de texto com `block.box`/`rect` ajusta fonte/entrelinha só dele (piso 6pt) sem empurrar vizinho; sem retângulo (scan/D6) fluxo atual intacto e declarado; tabela não entra no encaixe de texto. Teste `olho-canvas-encaixe-11138`. Android por validar.
- EN: local pixel eye before download (max one A4 recovery, honest blank error) plus per-box fitting only when an original rectangle exists. Android retest pending.

## 1.1.137 — 10/12/2026

- Cache offline 7.322: `sw.js` SHELL registra `v('assets/data/iso639-3-mundo.tsv')` casando `?v=` do fetch; fora do CORE_ESSENTIAL leve.
- Anti-inglês sem falso positivo: glossário aprovado/mantido e crase limpos antes da trava (adaptado: só tradução com palavra da trava, não qualquer tradução); removido chute Title Case 3 palavras (nome próprio). Título sem glossário segue acusado.
- Teste `anti-ingles-glossario-sw-11137`; REQUIRE_7000=1 7.322/7.322 0 falhas tempoMs 430 nesta máquina. Android por validar.

## 1.1.136 — 10/12/2026

- Trava anti-inglês na tradução (patch Gemini FIM-DIAGRAMA-7000-RESPOSTA-11135 conferido/adaptado): `englishResidueIssues(texto, alvo, source, glossário)` acusa título/rótulo curto de RPG sem traduzir (`Setting the Scene`, `Players`, `Equipment`, `Skills`…), respeitando palavra nativa (`scene` italiano, `for` português) e glossário onde original=tradução; entra no `qaTranslation`/`verifyFixLoop` pontual e `buildFixPrompt` manda traduzir rótulos, sem refazer parte boa nem regastar chave à toa.
- Arte digital limpa: `keepOriginalArt` segue desligado por padrão e sem checkbox; só opt-in explícito de código (`===true`) libera ilustração isolada não-escaneada (≥48pt, ≤45% área, ≤75% lados, zero texto sobreposto). Só-diagramar força desligado; scan segue bloqueado (tickets #31/#32).
- Passo 4 das 7.322: abertura KISS 386; ao marcar Várias línguas, TSV ISO 639-3 preguiçoso funde sem duplicar, busca pré-indexada `_q` (digitar não normaliza 7.322/tecla), aviso honesto offline/reserva 386, crédito SIL no seletor e rodapé. TSV fora do pré-cache obrigatório do SW; entra no offline completo sob pedido e cache sob demanda. Auditoria O(N) já vigente ganhou relatório banca com status/scripts/teto. `REQUIRE_7000=1`: 7.322/7.322, 0 falhas, 20 scripts, tempo real nesta rodada registrado no diário. Testes `anti-ingles-arte-11136` + `passo4-catalogo-7322-11136`. Android por retestar.
- EN: anti-English short-label QA, clean digital art only behind explicit code opt-in (off by default, no checkbox), lazy 7,322-language ISO 639-3 catalog with pre-indexed search and honest 386 fallback. Android retest pending.

## 1.1.135 — 10/12/2026

- Diagramação 1:1, passo seguinte (patch da Gemini FIM-DIAGRAMA-7000-11134 conferido e adaptado, nunca cru): subtítulo curto colado antes de parágrafo longo vira título mesmo sem linha vazia (caixa Unicode, incl. cirílico/ucraniano); caixa markdown (`>`) ganha borda/fundo leve quando a página não traz caixas do original; `headingColor` vale também capitular/filete/caixa quando não é preto puro (digital mantém cor, gráfica preto); `comparePageVisual` acusa trecho original em inglês vazado quando a língua-alvo não é inglês; `api.js` passa `viewport.height` a `itemsToText` (página menor que A4 não usa 842pt) e preserva caixas vetoriais reais (≤85% da folha) e cor de título de página digital não-escaneada. Adaptação registrada: imagem original continua FORA em toda rota e `keepOriginalArt` desligado/no-op (ticket #31 — arte pode trazer inglês impresso); scan segue zerado (ticket #32).
- Teste das ~7.000 línguas (prova do André Vizine): `tools/atualizar-iso639-3.mjs` gera `assets/data/iso639-3-mundo.tsv` offline da tabela oficial SIL ISO 639-3 ou Glottolog CC BY 4.0 (compatível AGPL, teto 512 KB, preguiçoso fora da abertura KISS); `assets/catalogo-7000.js` + `tests/sete-mil-linguas-vizine.test.mjs` auditam 100% dos metadados do catálogo ativo e renderizam amostra de scripts/casos difíceis (uk ₴, sr, cnr, rom, gn, tup, sux, yo NFC, he/ar RTL, zh-CN/TW, hi, th, am, hy, ka, mn, zgh, ase) com relatório estilo banca. TSV oficial gerado da tabela SIL ISO 639-3 baixada de iso639-3.sil.org: **7.322 línguas, 206.402 bytes**, `REQUIRE_7000=1` verde (auditoria de metadados das 7.322 + 20 scripts renderizados); crédito ISO 639-3 (SIL) no rodapé. Passo preguiçoso ligado: abertura com 386, só ao marcar "Várias línguas" busca o TSV e funde sem duplicar. Testes `diagrama-boxes-cor-11135` + `sete-mil-linguas-vizine`. Android por retestar.
- EN: 1:1 layout pass (glued subtitles, markdown box borders, heading color on drop cap/rule/box, leaked-English detection, viewport height, digital-page boxes/heading color preserved; original images still never embedded) plus the ~7,000-language test harness (official ISO 639-3/Glottolog generator, lazy catalog, honest 386 sample until the official TSV is generated). Android retest pending.

## 1.1.134 — 10/12/2026

- Diagramação 1:1, passo seguinte da 1.1.132 (patch da Gemini conferido e adaptado, nunca cru): `detectColumns`/`itemsToText` não derrubam mais página de 2 colunas por título largo ou cabeçalho/rodapé; `layoutBookPage` sincroniza título largo entre colunas (sem colidir com coluna 2 ou arte dela), respeita altura real por tamanho de linha e amplia capitular para Unicode (`\p{L}`, incluindo cirílico/ucraniano); `comparePageVisual` mede redução de colunas, colisões texto×arte e vazamento de marcador; `diagrama.js` marca `tofuPages` e recusa overlay sem fonte Unicode para cirílico/₴ em vez de apagar caracteres. Perfil digital (leitura em tela) passa a `pureBlack:false` e mantém a cor de título do original; gráfica/caseira/booklet seguem preto puro. Teste `diagrama-1para1-11134` + `diagrama-campo-2d20-11132`. Limite honesto: desenho de caixa/cor em `renderPdfDocument`, anti-inglês na tradução (`api.js`) e Android/livro real por retestar na 1.1.134.
- EN: 1:1 layout pass — wide headings no longer break 2-column detection or overlap column 2/art, line stepping respects font size, drop caps support Unicode including Cyrillic, visual comparison checks column loss/art collisions/leaked markers, overlay rejects missing-Unicode-font tofu, and the digital profile keeps original heading color. Android real-book retest pending.

- Todas as IAs atreladas a cada API, Meta/Muse primeiro (Gustavo: "colocar ali todas as IAs que estão disponíveis e atreladas a cada uma das APIs, deixando a sua primeira, que a sua é melhor"; teoria dele: uma delas decodifica melhor o livro do Dr. Freud): catálogo `MODEL_OPTIONS` expandido pra 193 opções agrupadas por empresa em Opções da chave — grupos que servem Meta Llama abrem o seletor (Together, Groq, SambaNova, Cerebras, OpenRouter, GitHub Models, Hugging Face, NVIDIA, Oracle, Cloudflare, Ollama) e o Llama é a primeira opção de cada uma; depois Gemini/Claude/ChatGPT/DeepSeek/Mistral/Grok/Qwen/Kimi/Watson/Tencent/Huawei/NEC/Bedrock/Vertex/Azure com as famílias de cada API. Kimi/Moonshot virou API de verdade (`kimi:CHAVE`/`moonshot:CHAVE`, OpenAI-compatível). Links de chave grátis também com Meta primeiro. Padrão de uso continua como está: sem escolha, rápido automático de sempre; escolha é opcional e só vale pra chave da mesma empresa. Catálogo de empresa gira: ID documentado pode sair, trocar de opção ou `gateway:URL|MODELO|CHAVE` resolve; qualidade de cada IA no Freud (ou em qualquer livro) só se prova testando com a chave da pessoa — nada prometido. Vale no modo livro e no modo traduzir documento (mesmo caminho de chave/modelo). Teste `modelos-todas-apis-11134`. Limite honesto: Android/chave real por retestar na 1.1.134.

## 1.1.133 — 10/12/2026

- Ticket direto pro GitHub (pedido do Gustavo: a pessoa clica "Não funcionou? Clique aqui" e vai direto pra issue pré-preenchida, tudo pronto — "eles não são nerd"): sem diálogo, sem prévia, sem copiar, sem heatmap/status técnico na tela e sem botão de reserva; o link-botão (rodapé e banner de defeito) abre `issues/new` com título/corpo já saneados (sem chave, sem e-mail, sem nome de arquivo, sem texto do livro). DIAG/heatmap/log/súmula vão por trás, invisíveis, dentro do corpo. Nada sai sem o toque; o toque é o consentimento. Missão/restrito/não-gravar: o toque ainda abre o GitHub, mas o corpo vai só com DIAG seguro (sem sessão/heatmap/log). O relay do Worker (1.1.130) continua no servidor, mas a tela não envia mais por ele ficando na página.
- Integridade (Gustavo: "os únicos tickets que você aceita são os inalterados"): o corpo leva linha final `Integridade: sha256:<16 hex>` — SHA-256 truncado, sem segredo, do título + corpo saneado já cortado pra URL. Quem lê confere com `verifyTicketIntegrity` (exportada) ou `node tools/verificar-ticket.mjs "<título>" corpo.txt`; hash que não confere = ticket alterado/inválido, não vale como prova. Nenhum detalhe técnico aparece pra pessoa na tela. Teste `ticket-direto-github-11133` (+ campo-1151/ticket-sessao/ticket-contract/terminal-folgado/ticket-automatico-relay atualizados). Limite honesto: abrir a issue ainda pede conta GitHub logada (a página é do GitHub); Android por retestar na 1.1.133.
- EN: "Not working? Click here" now goes straight to a prefilled, sanitized GitHub issue — no dialog/preview/copy/heatmap on screen, DIAG/heatmap ride invisibly in the body, nothing leaves without the tap, Mission/restricted/recording-off bodies carry only safe DIAG. Body ends with a truncated SHA-256 integrity line; only unaltered tickets count as proof (`tools/verificar-ticket.mjs`). Android retest pending.

## 1.1.132 — 10/12/2026

- Diagramação do PDF (print de campo do Gustavo, 2D20 SRD Ch1 traduzido: texto saiu, mas coluna densa, capitular solta, notas no corpo, rodapé quebrado): mobília da página original ("1 22 Page of", "Page 3 of 22") não imprime mais dentro do corpo; nota [N. do T.: ...] vira nota de rodapé da página com marcador sobrescrito (nada some, nada inventado no corpo); título curto sozinho sem # vira título; capitular só depois de título, nunca solta no meio do livro; entrelinha 1,28→1,38 com fonte ajustada por página; justificação com teto por espaço (sem buraco entre palavras, senão alinha à esquerda); rodapé sempre "Página X de Y", juramentada ou não (só capa/branca sem número). Colunas/tamanho/caixas do original como já eram. Teste `diagrama-campo-2d20-11132` (sintético 2 colunas + capitular + caixa + nota + mobília). Limite honesto: título colado no meio do parágrafo e termo em inglês que o modelo manteve não são corrigidos na diagramação; Android/livro real por retestar na 1.1.132, arquivo com v1.1.132 no nome.
- EN: PDF typesetting from Gustavo's field screenshot (2D20 SRD): original page furniture no longer prints in the body, translator notes become page footnotes, bare short title lines become headings, drop cap only after a heading, looser leading, justification capped so word gaps never blow open, footer always "Página X de Y". Android/real-book retest pending.

## 1.1.131 — 10/12/2026

- Todas as opções de modelo para o usuário (pedido do Gustavo: a tradução que ele gostou foi Meta Llama; padrão fica do jeito que está, opções novas são opcionais): em Opções da chave, seletor de modelo por empresa — Gemini, Claude, ChatGPT/OpenAI, DeepSeek, Qwen, Grok, Mistral, NVIDIA, IBM Watson, Azure, Bedrock, Vertex, Oracle, Tencent, Huawei, NEC, GitHub Models, Hugging Face, Together AI (novo, `together:CHAVE`), Ollama local e gateway OpenAI-compatível. Meta Llama entra pelas empresas que servem o modelo (Groq, SambaNova, Cerebras, Together, OpenRouter, GitHub, Hugging Face, NVIDIA, Oracle, Cloudflare, Ollama); a Meta não vende chave direta aqui. Escolha só vale pra chave da mesma empresa, fica guardada no aparelho, e sem escolha nada muda: rápido automático de sempre, salvar chaves ligado. Links de chave grátis visíveis sob o campo (AI Studio, Groq, SambaNova, Cerebras, OpenRouter, GitHub Models, Hugging Face, Together). ID de modelo é o documentado pela empresa e pode sair de catálogo — trocar de opção ou gateway resolve; nenhum padrão trocado sem prova com chave real. Teste `opcoes-modelo-11131`. Limite honesto: Android/chave real por retestar na 1.1.131.
- EN: every model option, optional — default unchanged. Model picker per provider in Key options, Meta Llama via the companies that serve it, new Together AI provider, visible free-key links; choice applies only to keys of the same company. Android/real-key retest pending.

## 1.1.130 — 10/12/2026

- Alinhamento de doc (conferência da resposta da IA externa em 4 partes, FIM-UMA-PERGUNTA-TXT-11130): ela leu raiz/doc velhos no GitHub (MIT, privacidade sem Malta, chave só na aba) — no código atual LICENSE/README já são AGPL-3.0 (MIT só histórico até 1.1.43), privacidade já tem Malta/GDPR Cap. 586 (1.1.127) e salvar chaves ligado por padrão com aviso/apagar. Único resíduo real: item do roadmap no README ainda dizia "chave só na aba"; corrigido para a decisão vigente. Sem mudança de código/comportamento.
- EN: doc alignment after checking the external AI's 4-part answer against the real code; it had read stale GitHub root/docs. One stale README roadmap line fixed; no code/behavior change.

- Ticket automático sem conta (pedido do Gustavo: "ninguém dá feedback, nunca"): tocar em "Não funcionou? Clique aqui" (rodapé ou banner de defeito) envia o ticket sanitizado direto pro GitHub pelo relay do Worker (`POST /v1/ticket`), sem login, sem formulário, sem copiar/colar; escrever na prévia é opcional. Token do GitHub só como segredo do Worker (`GITHUB_TICKET_TOKEN`, fine-grained, Issues read/write) — nunca no site/navegador. Esquema fechado site/título/corpo, saneamento repetido no servidor (chave/e-mail/arquivo/link/menção fora), origem fechada, teto de tamanho, dedupe por DIAG (24h) e limite anti-spam por IP hasheado (IP nunca guardado) no KV. Missão/restrito/gravar desligado não envia sozinho. Sem o segredo ligado, relay responde 503 honesto e a tela cai na prévia com copiar/abrir no GitHub de reserva — nada dado como enviado sem número de issue. Feedback externo conferido: arquivo enviado era só a análise truncada, sem patch; arquitetura dele (relay no Worker) implementada e testada aqui. Teste `ticket-automatico-relay-11130`. Limite honesto: segredo ainda precisa ser ligado pelo dono no Cloudflare e Android por retestar na 1.1.130.
- EN: automatic ticket with no account: one tap on "Not working? Click here" sends the sanitized ticket to GitHub through the Worker relay, no login/form/copy-paste; writing is optional. GitHub token lives only as a Worker secret, never in the browser. Closed schema, server-side re-sanitization, origin allowlist, size cap, DIAG dedupe and hashed-IP rate limit. Mission/restricted/recording-off never auto-sends. Without the secret the relay answers an honest 503 and the UI falls back to preview/copy/manual GitHub. Owner still needs to set the secret in Cloudflare; Android retest pending.

## 1.1.129 — 10/12/2026

- Tickets #47/#46 (duplicados, v1.1.126): livro de 22 páginas parava inteiro porque a parte 1 voltava idêntica ao original mesmo após a correção, e Retomar repetia o mesmo prompt e a mesma cópia. Causa: o prompt de correção mandava original + cópia com "não reescreva o que já está certo" (o modelo devolvia a cópia), candidato que saía da cópia era rejeitado se a contagem de problemas não caísse, e cópia duplicada escapava do detector (teto de 300 chars). Agora: correção de cópia traduz do zero sem a cópia no prompt; sair da cópia é progresso aceito; parte ainda crua é retraduzida fatiada ao meio com ordem anti-cópia antes de parar o livro (custo dito no progresso, só aceita se deixar de ser cópia); detector pega cópia duplicada. DIAG: erro de cópia vira `code=ERR_UNTRANSLATED_COPY` e prova guardada de sessão anterior (outro livro) não alimenta mais o DIAG — no ticket ele dizia p=83/ERR_SCAN_NO_OCR num livro de 22 páginas. Teste `ticket47-copia-retraduz-fatiada-11129`. Limite honesto: Android/livro real por retestar na 1.1.129.
- EN: tickets #47/#46 — one part returning an untranslated copy stopped the whole book and Resume repeated the same prompt and copy. Copy fixes now translate from scratch without the copy in the prompt, leaving the copy counts as progress, still-raw parts are retranslated in halves before stopping, duplicated copies are detected, and the ticket DIAG classifies the copy error instead of a previous session's proof from another book. Android field retest pending.

## 1.1.128 — 10/12/2026

- Roadmap inteiro decidido: 76 itens abertos classificados um a um (campo Android, resolve depois, estacionado com motivo, humano/TPIC), retestes velhos consolidados num checklist único da versão atual sem apagar história nem marcar feito sem aparelho; decisão de reescrita por módulos (PDF primeiro, atrás dos testes), não reescrita total de uma vez. Classificador DIAG corrigido: antes do PDF montado é `NO_PROOF`, nunca limpo nem scan-sem-OCR por relato. Malta×LGPD e ucraniano/₴ da 1.1.127 mantidos. Teste `roadmap-reescrever-malta-11128`. Limite honesto: Android/livro real por retestar na 1.1.128.
- EN: whole roadmap classified item by item, old field retests consolidated into one current-version checklist, module-by-module rewrite decided (PDF first), DIAG classifier no longer says clean/scan before a PDF exists. Android field retest pending.

## 1.1.127 — 10/12/2026

- Malta × LGPD + ucraniano no fallback (feedback externo conferido, patch não aplicado cru — o DIAG dele duplicava o real da 1.1.126 e o teste era tautologia): o defeito era fato — `needsFont` do fallback decidia pelo NOME da língua e "ucraniano"/"russo"/"eslavo" não contêm "ciríl", então a remontagem simples caía plain, descartava a fonte Unicode já carregada pelo texto e cirílico + ₴ viravam ???? via `safeText`. Agora quem decide é o texto: fonte Unicode carregada fica no fallback, nome da língua é só reserva com a classe eslava/cirílica inteira. Nota de rodapé e capitular também saem via `fontRuns` (antes `safeText` direto: ???? mesmo com fonte). `options.fontkit` injetável como `pdfLib`/`unicodeFonts` já eram. Privacidade: seção Malta/UE (GDPR Regulamento (UE) 2016/679 + Data Protection Act Cap. 586) lado a lado com a LGPD, caminho mais protetivo, sem fingir parecer jurídico; e correção honesta — chave salva no aparelho com "Salvar chaves aqui" ligado por padrão (o doc dizia "nunca guardada"), com apagar as salvas. DIAG/symptomCode/pDist da 1.1.126 intactos, sem duplicar. Prova: `tests/ucrania-tabela-malta-11127.test.mjs` (fallback forçado com tabela ucraniana de eleição: Харків/Олексій/₴ desenhados, sem ????; Malta no doc; NO_PROOF sem prova). Limite honesto: Android/documento ucraniano real por retestar na 1.1.127, arquivo com v1.1.127 no nome; glifo ₴ na Noto Sans real só o aparelho confirma.
- EN: Malta/GDPR + Ukrainian fallback. The simple-rebuild fallback decided the Unicode font by language NAME, and "ucraniano" does not contain "ciríl", so it dropped the already-loaded Unicode font and Cyrillic + ₴ became ????; the text now decides, footnotes/drop caps also draw via fontRuns, privacy doc states Malta (GDPR + Cap. 586) beside LGPD and honestly fixes the saved-keys description. External DIAG patch not applied raw (duplicated the real 1.1.126 DIAG). Android field retest on 1.1.127 pending.

## 1.1.126 — 10/12/2026

- Datamining de ticket sem violar privacidade: linha canônica `DIAG:` no topo do ticket (versão, aparelho grosso, páginas/partes, guardado/hidratado/faltando, colocado/desenhado/fora-da-caixa, primeira página, selfMatch, pDist, memória/núcleos agregados e `code=`) — sobrevive ao corte do meio da URL e minera com uma regex (`code=ERR_SCAN_NO_OCR`). Classificador de sintomas no aparelho (`symptomCode`): `ERR_SCAN_NO_OCR`, `ERR_CROPBOX_CLIP`, `ERR_HYDRATION_GAP`, `ERR_PARTIAL_SESSION`, `ERR_STALE_CACHE`, `STATE_CLEAN`, `NO_PROOF` (sem prova nunca finge limpo). `pDist`: densidade de caracteres visíveis por página em faixas run-length (ex.: `80x0,3x1000` = 80 páginas vazias, 3 com 1000–1999), contada no desenho em `layout.js`, guardada no `pdfReal`/prova/ticket. Zero texto do livro, zero chave, zero telemetria nova. Prova: `tests/ticket-diag-symptom-pdist-11126.test.mjs` + golden do ticket regenerado e lido. Limite honesto: Android por conferir; Action de triagem no GitHub não entrou (workflow não sobe pela integração).
- EN: privacy-safe ticket datamining — canonical `DIAG:` line at the ticket top (survives URL middle-cut), closed on-device `symptomCode` classifier, and `pDist` per-page visible-char density in run-length buckets. No book text, no key, no new telemetry. Android field check pending.

## 1.1.125 — 10/12/2026

- Pedido do Gustavo ("nesse negócio de tradução juramentada, coloque também a opção espelho da ONU"): o Espelho ONU saiu do Avançado recolhido e foi pra tela principal, logo abaixo da Juramentada, com rótulo "Espelho ONU (original|tradução)" — quem marca juramentada vê a opção de conferir original|tradução lado a lado sem caçar em menu. Motor já combinava os dois (PDF diplomático espelhado A4, parágrafo alinhado, filete central + numeração juramentada "Página X de Y"); padrão continua desligado, guardado no formulário, registrado na auditoria, sem marca/crédito/marcador no PDF e sem promessa de fé pública (disclaimer/minuta TPIC/conformidade intactos). Index continua enxuto (<10.600 bytes; rótulo do consenso enxugado). Prova: `tests/espelho-onu-juramentada-11125.test.mjs` + `kiss-ux`/`diplomatico-ucraniano-trabalhista` atualizados. Limite honesto: Android por conferir na 1.1.125 — marcar Juramentada + Espelho ONU e abrir o PDF `-espelho-onu.pdf` com v1.1.125 no nome.
- EN: UN mirror moved out of the collapsed Advanced section onto the main screen, right below Sworn, labeled "Espelho ONU (original|tradução)". The engine already combined both (mirrored A4 diplomatic PDF + sworn page numbers); still off by default, saved in the form, recorded in the audit, no watermark/credit/marker in the PDF, no public-faith promise. Android field check on 1.1.125 pending.

## 1.1.124 — 10/12/2026

- Pedido do Gustavo ("parece que tá saindo com parte do texto só traduzido… selecionar todo o texto com reconhecimento"): reconhecimento da PÁGINA INTEIRA. Diagnóstico: página com camada de texto parcial (cabeçalho/licença extraível, corpo só na imagem) não entrava no OCR local — só página vazia (<20 caracteres) era candidata — e a IA Labs Gemini lia 10 páginas por bloco em resolução baixa (`MEDIA_RESOLUTION_LOW`), perdendo letra pequena de duas colunas/caixa. Correções: `wholePageOcrPageNumbers` marca escaneada vazia E camada parcial curta ocupando fração pequena da folha em livro escaneado/esparso; `mergeOcrPages` só troca a camada parcial quando o OCR da folha inteira traz bem mais texto (>1,5× + 200 caracteres), camada boa nunca é sobrescrita por OCR menor; rotas do básico, multilíngue e lote usam as candidatas; OCR local renderiza ~2400px (≈280 dpi A4, uma página por vez). IA Labs Gemini: blocos de 2 páginas, `MEDIA_RESOLUTION_HIGH`, prompt exaustivo (página inteira de cima a baixo, colunas completas, caixas/laterais, tabelas célula a célula, legendas, notas, inclinado; não parar na primeira coluna) e estimativa honesta do custo maior (1.200–3.200 tokens/página; 83 páginas = 42 chamadas, ditas antes de enviar). Restrito/missão continuam bloqueando envio; estimativa+confirmação antes; sem marca/marcador no PDF. Prova: `tests/pagina-inteira-reconhecimento-11124.test.mjs` + OCR/IA Labs/thinking atualizados. Limite honesto: Android/livro real por retestar na 1.1.124 — gerar de novo pede confirmação da estimativa IA Labs (mais chamadas/tokens que a 1.1.123) ou OCR local ligado; arquivo com v1.1.124 no nome.
- EN: whole-page recognition. Partial text layers (extractable header/license, body only in the image) never entered local OCR — only empty pages did — and Gemini IA Labs read 10 pages per chunk at low media resolution, losing small two-column/box text. Whole-page candidates now include partial layers, merge only replaces a partial layer when whole-page OCR brings substantially more text, local OCR renders ~2400px, and Gemini uses 2-page chunks at MEDIA_RESOLUTION_HIGH with an exhaustive whole-page prompt and an honest higher estimate (1,200–3,200 tokens/page; 83 pages = 42 calls, stated before sending). Restricted/mission still block egress. Field retest on 1.1.124 required.

## 1.1.124 — 10/12/2026

- Contador de visitas em todos os sites (pedido do Gustavo): rodapé mostra "👁 N visitas", atualizando a cada minuto conforme o pessoal entra. Mesmo Worker de estatísticas, agora com dimensão por site (`tradutor`/`sala`/`carrodogolpe`/`fix-my-code`, lista fechada): visita de outro site conta só no contador dele e não polui o funil do Tradutor; histórico do Tradutor conta no total dele. Endpoint leve `GET /v1/visitas` sem cache (só totais agregados por site/dia); painel e súmula ganham "Visitas por site". Privacidade igual: sem IP, nome, fingerprint, conteúdo ou chave; respeita desligar estatística, DNT e GPC; uma visita por sessão nos outros sites. Prova: `tests/visitas-por-site-11124.test.mjs`. Limite honesto: número pode atrasar ~1 min (lote do Worker); Android por conferir no rodapé.
- EN: view counter on every site (footer, refreshes every minute), same stats Worker with a per-site dimension, light uncached `/v1/visitas` totals endpoint, aggregate-only privacy, opt-out/DNT/GPC respected.

## 1.1.124 — 10/12/2026

- Campo (PDF branco após 1.1.122, diagnóstico externo ISO 32000): `renderedChars` contava `drawText` cego — texto fora da caixa visível (CropBox/trim) é cortado pelo visualizador e a guarda passava verde com a folha branca. Correções: `CropBox` explícito (= MediaBox) em toda página; contador de corpo só conta o que cai dentro do trim visível (`offBoxChars`/`offBoxPages` separados, corpo/tabela/nota; cabeçalho/número fora); fora da caixa derruba a guarda e remonta A4 puro (perfil digital, sem herdar sangria/marcas/imposição/geometria do scan), ainda branco = erro honesto. Hidratação do guardado na geração: `exportPdfBook` aplica `preTranslations`/checkpoint nas partes antes de montar (documento passado pronto é remontado se o guardado preencheu parte), e o PDF preguiçoso passa o checkpoint do job na hora de gerar — tradução pronta no aparelho não fica de fora por reabrir/Retomar. Auditoria fechada no `pdfReal`/tela/ticket guardado: `pdfOffBox`/`pdfCached`/`pdfHydrated`/`pdfMissing` (só números, sem livro/chave). Sem retraduzir, sem marca/marcador no PDF. Prova: `tests/campo-pdf-visivel-guardado-a4-11123.test.mjs` (83 páginas, só última parte na sessão + resto no guardado; corpo fora do trim vai p/ offBox; fallback A4 CropBox 595x842 mesmo com perfil gráfica). Limite honesto: Android/livro real por retestar na 1.1.124, arquivo com v1.1.124 no nome; se branco, ticket traz pdfOffBox/pdfCached/pdfMissing.
- EN: visible-bounds guard (explicit CropBox, body counted only inside the visible trim, off-box chars reported separately), cached checkpoint hydration inside PDF generation, and a pure A4 digital fallback that inherits no scan geometry/print profile. Field retest on 1.1.124 required.

## 1.1.122 — 10/12/2026

- Campo (ticket #45 na 1.1.120, "ainda não funcionou" após 1.1.121): o log decide — `firstPage=81 pdfFirstPage=81 selfMatch=2/2 pdfPlaced=8530`, 83 páginas, 11/11 partes. O D6 é escaneado sem camada de texto nas páginas 1-80; só a licença 81-83 tinha texto. A pré-extração local ao adicionar/restaurar roda antes da rodada (IA Labs desligada por desenho) e o doc vazio era reusado na rodada + cache de extração e checkpoint de marcador-só envenenados: IA Labs nunca lia o livro, "Pronto!" com PDF branco 1-80. Correções: maioria escaneada (`scannedMajority`) não entra no cache de extração e cache assim é descartado; na rodada, doc escaneado reextrai com IA Labs (Gemini visão com chave Gemini em qualquer linha, estimativa+confirmação; restrito/missão bloqueiam, OCR local ligado segue o caminho dele); sem OCR/IA lendo, para honesto dizendo o caminho em vez de entregar branco; checkpoint/prova/contagem ignoram marcador-só com fonte cheia (parte volta pra IA depois do OCR, sem regastar o pronto real). Sem marca/marcador no PDF. Prova: `tests/ticket45-escaneado-ialabs-11122.test.mjs`. Limite honesto: Android/livro real por retestar na 1.1.122 — gerar de novo vai pedir confirmação da estimativa IA Labs (páginas saem pra Google com a chave dele) ou parar honesto se ele cancelar; arquivo com v1.1.122 no nome.
- EN: ticket #45 log proves the D6 is scanned with no text layer on pages 1-80 (only the 81-83 license had text). Pre-extraction on add/restore ran before the run (IA Labs off by design) and the empty doc plus poisoned extraction cache and marker-only checkpoint were reused, so IA Labs never read the book and the PDF shipped blank. Scanned-majority extractions no longer enter/survive the cache, the run re-extracts with IA Labs (Gemini key in any row, estimate+confirm; restricted/mission blocked), otherwise it stops honestly instead of delivering blank pages, and marker-only checkpoint parts no longer count as done. Field retest on 1.1.122 required.

## 1.1.121 — 10/12/2026

- Campo (PDF branco de novo na 1.1.120, print 16:36 relatado de novo): diagnóstico da IA externa lendo o pacote numerado completo (16 partes) — a guarda anti-branco media o PLANO (`placedChars`), não o desenhado; fonte sem glifo devolve run vazio no `drawText`, o plano contava o texto e o PDF saía branco só com o número da página, sem disparar a remontagem simples. Correção: `renderPdfDocument` conta `renderedChars`/`renderedPagesWithText`/`renderedFirstPage` no ponto de desenho (corpo, tabela e nota de rodapé; número/cabeçalho fora p/ não inflar); a guarda de `exportPdfBook` usa o desenhado (<40% das partes ou <40% das páginas esperadas com texto → remontagem simples, confere de novo, ainda branco = erro honesto); `pdfReal` e log/ticket levam `pdfRendered`/`pdfRenderedPages`/`pdfRenderedFirst` (só números, allowlist + prova guardada), tela mostra caracteres/páginas desenhados. Sem retraduzir, sem marca/marcador no PDF. Prova: `tests/campo-pdf-branco-rendered-11121.test.mjs` + `campo-pdf-branco-11120`. Limite honesto: Android/livro real por retestar na 1.1.121, arquivo com v1.1.121 no nome; se ainda branco, ticket traz pdfRendered.
- EN: blank PDF again on 1.1.120. External AI reading the full numbered package found the anti-blank guard measured the plan, not what was drawn: a glyph-less font returns empty runs at drawText, the plan still counted the text, and the PDF shipped blank with only the page number. renderPdfDocument now counts renderedChars/pages at draw time, the guard rebuilds simple below 40% drawn and fails honestly if still blank, and pdfRendered numbers ride pdfReal/ticket. Field retest on 1.1.121 required.

## 1.1.120 — 10/12/2026

- Campo (print 16:36, sem ticket novo aberto — 0 abertos, último #43): PDF de 83 páginas saiu branco, só "Página 1 de 83", com a tradução pronta. Diagnóstico: a guarda anti-branco comparava o plano só com os blocos que sobraram do mapeamento e nunca conferia o PDF montado contra as PARTES; o teste da remontagem só conferia `pdfPath`, não o texto dentro dos bytes; e o topo detectado do scan podia empurrar a primeira linha p/ 18% da folha (página parece branca na tela). Correções: verificação pós-render em `exportPdfBook` — colocou <40% da tradução na folha, remonta simples (A4, 2 colunas, sem geometria/fonte do original, texto direto das partes, nota de rodapé vira parágrafo, fonte padrão quando a língua permite) e confere de novo; ainda branco = erro honesto, nunca PDF em branco fingindo pronto. Topo saneado a no máximo 72pt/12% da folha. `pdfReal` e log/ticket levam `pdfPlaced`/`pdfBytes` (só números). Sem retraduzir, sem marca/marcador no PDF. Prova: `tests/campo-pdf-branco-11120.test.mjs` — geometria envenenada e corpo só-nota-de-rodapé geram PDF real com o texto extraído dos bytes, capa vazia preservada, designação na p.2. Limite honesto: Android/livro real por retestar na 1.1.120, arquivo com v1.1.120 no nome; ticket novo traz pdfPlaced/pdfBytes.
- EN: field blank 83-page PDF (page number only) with translation ready, no new ticket open. The anti-blank guard never checked the assembled PDF against the parts, and the rebuild test never extracted text from the PDF bytes. Post-render verification now rebuilds a simple A4/standard-font document from the parts when <40% of the translation was placed, re-checks, and fails honestly instead of delivering blank pages; scanned top margin is capped at 72pt/12%; pdfPlaced/pdfBytes ride the ticket log. Field retest on 1.1.120 required.

- Créditos: Gustavo pediu adicionar a DeepSeek também ("adiciona a deep seek nos créditos também"). Linha principal agora "guca0, Rubik's Cube Human Rights, Claude, Muse, Google AI, ChatGPT, OpenAI e DeepSeek" no rodapé do site (`assets/app.js`), relatório visual, README pt/en (+it/rm), `docs/especificacao.md`, `madeBy` das 37 línguas e agradecimentos de todos os README. **Fora das páginas do PDF** (`CREDIT_FOOTER=''`, `creditFooterMode:'none'`). Prova: `tests/creditos-deepseek-11120.test.mjs` + créditos OpenAI. E pacote de código numerado p/ IA sem acesso ao GitHub (outra IA levou 404 no repo): 16 partes coláveis `L<n>|conteúdo` com os trechos que decidem PDF branco/ordem/ticket + input de uso, em `your_files/pacote-codigo-numerado-tradutor-11120/` (+zip), sem chave nem livro.
- EN: credits now also name DeepSeek (site footer, visual report, README pt/en, spec, all 37 `madeBy` strings, acknowledgements). PDF pages stay credit-free. Numbered code package prepared for an AI that cannot open GitHub (16 pasteable parts with the PDF/order/ticket excerpts).

## 1.1.119 — 10/12/2026

- Patch externo `correcao-ticket-e-prova-1.1.119.patch` revisado e adaptado (ticket #43: prova dizia `frontMatter=1 matchPage=81` com `matchScore` cortado no ticket): prova da ordem compara o livro todo (`pageSelfMatch`: páginas que casam com o original da mesma página, licença repetida empata e vale a própria; <50% reprova), `ownScore/selfMatch` no log/ticket guardado, frase da tela em `proofText` (front-matter + casa com o fim = licença repetida, não prova sozinha; sem páginas comparadas não diz "ordem confere"), linhas da prova/caminho sobrevivem aos cortes do ticket (cauda do log, 120 linhas e corte do meio da URL). Adaptações na revisão: hunk de teste não aplicava (espaçamento), casamento por índice invertido em vez de página×página (Android), sem página hardcoded de outro livro na frase, prova preservada também antes do corte de 120 linhas (teste novo pegou). Prova: `tests/ticket43-prova-livro-todo-11119.test.mjs` + testes de ordem. Limite honesto: Android/livro real por retestar na 1.1.119, sem retraduzir.
- EN: external 1.1.119 ticket/proof patch reviewed and adapted (ticket #43: frontMatter=1 with matchPage=81 and matchScore cut off in the ticket). Whole-book self-match, ownScore/selfMatch in log, honest proof text, proof lines survive every ticket cut. Field retest on 1.1.119 required.

## 1.1.118 — 10/12/2026

- Patch externo `correcao-caminho-pdf-1.1.118.patch` revisado e adaptado (não aplicado cru: era base 1.1.117 e mudava `project.pdfPath` pra objeto, quebrando o contrato string da 1.1.118 local): `exportPdfBook` grava também `project.pdfReal` (caminho, motivo fechado `texto-perdido|nao-coube|paginas-vazias|blocos-vazios|concentrado|remontado-pagina`, páginas, primeira página com texto e licença na primeira/última página do documento montado); tela mostra a linha do PDF montado (`showPdfPath`) com aviso quando fluxo; log `info` + `order-proof` levam `pdfPages/pdfFirstPage/pdfFirstLicense/pdfLastLicense` (só números), guardados no aparelho junto da prova, e prova pré-download (`nao-gerado`) não apaga mais a prova do PDF já gerado ao reabrir. Linha `order-proof` do ticket ganhou teto próprio (480) porque 240 cortava os campos do fim. Prova: `tests/ticket42-caminho-pdf-11118.test.mjs` (página, fluxo forçado, matéria inicial, log/tela) + testes de ordem 1.1.112–1.1.118. Limite honesto: Android/livro real por retestar na 1.1.118.
- EN: external 1.1.118 PDF-path patch reviewed and adapted (not applied raw: 1.1.117 base, object pdfPath would break the local string contract). The assembled document's path/reason/first-text page/license flags are recorded, shown, logged and persisted; pre-download proof no longer overwrites the generated PDF's proof. Field retest required.
- Prova da ordem × caminho do PDF: a prova simula a montagem página por página, mas o PDF pode sair pelo fluxo contínuo anti-branco — e nada registrava qual caminho foi usado, então a prova podia dizer "ordem confere" sem garantir a página 1 do PDF. Agora `exportPdfBook` grava `project.pdfPath` (`pagina`|`fluxo`), a caixa "Prova da ordem" avisa quando o PDF saiu pelo fluxo contínuo (prova é da montagem por página) ou ainda não foi gerado, e o log do ticket leva `pdfPath=fluxo|pagina|nao-gerado` (uma palavra, sem texto do livro), inclusive numa linha nova depois de gerar o PDF. Sem mexer na regra da ordem, sem retraduzir. Prova: `tests/prova-ordem-caminho-pdf-11118.test.mjs` (fluxo forçado grava `fluxo`, normal grava `pagina`, log leva a palavra) + 5 testes de ordem + ci-local. Limite honesto: Android/livro real por retestar na 1.1.118, arquivo com v1.1.118 no nome, colar caixa da prova + linha do ticket.
- EN: order proof vs PDF path — the proof simulates page-by-page assembly while the PDF may come from the continuous-flow fallback, unrecorded. The used path is now recorded on the project, shown in the proof box with a flow warning, and logged as pdfPath=fluxo|pagina|nao-gerado. Field retest on 1.1.118 required.

- Ticket #42 (1.1.117, PDF gerado nela 16:00 -03, print licença na p.1): ticket submetido depois de reabrir a página veio SEM a prova da ordem — log unificado só vivia na memória da sessão. Agora a prova (só números/caminho, sem texto do livro) fica guardada no aparelho e o ticket leva a última prova mesmo após reabrir, dita como guardada; Modo Missão não grava e apagar o registro apaga a prova. E o fluxo contínuo anti-branco colapsava capa/página vazia deslocando o livro inteiro (designação da p.2 virava p.1 do PDF): antes do fluxo, remontagem página por página sem geometria quando o mapeamento tem o texto e as páginas com texto acompanham o original; fluxo só quando o mapeamento concentra/perde de verdade. Prova: `tests/ticket42-prova-guardada-pagina-11118.test.mjs`. Limite honesto: Android/livro real por retestar na 1.1.118; se a designação é front-matter da p.2, ela volta pra p.2 e a prova diz frontMatter=1 firstPage=2.
- EN: ticket #42 — ticket submitted after reopening carried no order proof (session-memory log); proof numbers/path now persist on-device (Mission mode excluded) and ride the ticket. Continuous flow no longer collapses a blank cover shifting the whole book: page-preserved rebuild first, flow only on true concentration/loss. Field retest on 1.1.118 required.

## 1.1.117 — 10/12/2026

- Ticket #41: prova da ordem finalmente chegou no ticket (1.1.115, 83 páginas, 11/11), mas dizia "página 1 da tradução vazia" com todos os números 0 — não decidia front-matter × ordem quebrada. Diagnóstico: capa/p.1 sem texto extraído vazia nos dois lados reprovava calada e o casamento era feito só contra a p.1 vazia. Correções: prova compara a primeira página traduzida COM texto com o original da mesma página (`firstPage`), página inicial vazia só reprova se o original inicial tinha texto (≥40 caracteres), casamento forte com página diferente da própria reprova nomeando a página, e o log do ticket leva `firstPage`/`originalFirstChars` (só números). Tela mostra a primeira página com texto quando ela não é a p.1. Prova: `tests/ticket41-prova-ordem-capa-11117.test.mjs`. Limite honesto: Android/livro real por retestar — gerar na 1.1.117, ler a prova da ordem e abrir arquivo com v1.1.117 no nome; ticket novo traz firstPage/originalFirstChars/matchPage e decide sem chute.
- EN: ticket #41 — the order proof arrived but reported an empty page 1 with all-zero numbers, deciding nothing. A cover/page 1 with no extracted text on both sides is the book, not a defect; the proof now compares the first translated page WITH text against the same original page, only flags a blank start when the original start had text, names a strong match to a different page, and logs firstPage/originalFirstChars (numbers only). Field retest on 1.1.117 required.

## 1.1.116 — 10/12/2026

- Créditos: Gustavo pediu citar a OpenAI também ("Acho que tem que citar essa tal dessa OpenAI também, né?"). A linha principal de crédito do site/docs dizia só "guca0, Rubik's Cube Human Rights, Claude, Muse e Google AI" (a OpenAI só aparecia nos agradecimentos como ChatGPT). Agora a linha principal inclui "ChatGPT e OpenAI" no rodapé do site (`assets/app.js`), relatório visual, README pt/en, `docs/especificacao.md` e `madeBy` das 37 línguas. **Fora das páginas do PDF**: crédito continua fora do livro traduzido (`CREDIT_FOOTER=''`, `creditFooterMode:'none'`, só tradução + número da página, como na 1.1.110). Prova: `tests/creditos-openai-11116.test.mjs`.
- EN: credits now name ChatGPT and OpenAI in the main credit line (site footer, visual report, README pt/en, spec, all 37 `madeBy` strings). PDF pages stay credit-free.

## 1.1.115 — 10/12/2026

- Ticket #40: PDF gerado na **1.1.114** (10:20:05Z, nome com v1.1.114), mas o ticket saiu sem a prova da ordem — nem na tela/log dava pra saber front-matter × ordem quebrada. Diagnóstico no código: três buracos na mesma classe. (1) Job pronto zera `currentProject` (Q-007, não ressuscita no Retomar) antes de `renderOutputs`, e a prova lia só `currentProject` — null, caixa e log sumiam calados; agora o projeto da prova vem das saídas (`outs[].project`, como o espelho já fazia), um por projeto distinto. (2) A allowlist do log unificado apagava os números da prova (`ready/firstLicense/originalFirstLicense/frontMatter/matchPage/matchScore/lastLicense`) e `logEvent` não tinha caso `order-proof` — a linha saía só com o nome; campos entraram na allowlist (só 0/1/página/escore) e a linha formata todos. (3) Corpo do ticket acima de 6000 caracteres cortava o fim no meio da linha (eventos recentes da sessão e o fecho sumiam no #40); teto da URL continua, preservando cabeça e cauda com marca do corte. Prova: `tests/ticket40-prova-ordem-log-11115.test.mjs`. Limite honesto: Android/livro real por retestar — gerar na 1.1.115, ler a prova da ordem na tela antes de baixar e abrir arquivo com v1.1.115 no nome; ticket novo agora traz os números da prova.
- EN: ticket #40 — PDF generated on 1.1.114 but the ticket carried no order proof. Finished jobs null `currentProject` before outputs render, so the proof box/log silently vanished; the proof project now comes from the outputs. The unified-log allowlist also stripped the proof numbers and had no `order-proof` formatter, and oversized ticket bodies truncated the tail mid-line; all three fixed (numbers only, head+tail preserved with a cut marker). Field retest on 1.1.115 required.

## 1.1.114 — 10/12/2026

- Ticket #39: print da licença na página 1 de novo — diagnóstico pelo log: PDF gerado na **1.1.112** ("PDF pronto — nome com v1.1.112" 10:09:10Z), 1.1.113 abriu 10:09:51Z e o ticket foi submetido sem gerar PDF nela; a ordem reescrita da 1.1.113 não foi exercida em campo. Mesmo assim a prova da ordem não respondia a pergunta do print (original da p.1 é licença/designação = front-matter do livro, ou ordem quebrada?): licença era lida só no recorte de 180 caracteres e o log do ticket não trazia os booleanos. Correções: `orderProof` lê licença na página inteira, declara `frontMatter` quando o original da p.1 já é licença/designação, casa a tradução da p.1 com cada página original pelo conteúdo que atravessa a língua e nomeia a página casada ("tradução da p.1 casa com o original da p.83") no aviso, na tela antes de baixar e no log do ticket (só números/booleanos, sem texto do livro). Prova: `tests/ticket39-prova-ordem-frontmatter-11114.test.mjs` — designação após 300 caracteres de créditos é front-matter e não reprova; licença casando com a p.83 reprova nomeando a página. Limite honesto: Android/livro real por retestar — gerar na 1.1.114, ler a prova da ordem e abrir arquivo com v1.1.114 no nome; se a prova disser front-matter, a licença na p.1 é do livro, não defeito.
- EN: ticket #39 — the license-on-page-1 print was a PDF generated on 1.1.112; 1.1.113 was opened but never generated a PDF in the log. The order proof now reads the license on the whole page (not a 180-char snippet), declares front matter when original page 1 is already license/designation, and names which original page the page-1 translation matches — on screen before download and in the ticket log (numbers only). Field retest on 1.1.114 required.

## Não lançado — roadmap Universal Brain Model da Meta (10/12/2026)

- Roadmap: Universal Brain Model da Meta como pesquisa opcional fora do Tradutor (pedido do Gustavo: “Tem que implementar isso”). É codificador de gravações cerebrais EEG/MEG/iEEG/fMRI/fNIRS (Python/PyTorch, pesos no Hugging Face), não API de tradução/chat e não roda no navegador/Android. Licença partida: código MIT, pesos CC BY-NC 4.0 (não comercial/pesquisa) — peso nunca entra no repo AGPL, no site nem no produto; uso futuro só local, dado cerebral da própria pessoa com consentimento, nunca pra servidor/ticket/log, sem diagnóstico nem “ler pensamento”. Item aberto em `docs/ROADMAP.md` e linha na matriz; detalhe no repo da Sala. Nada implementado; versão do site não muda por esta rodada de documentação.
- EN: roadmap only — Meta Universal Brain Model as optional off-product research; split MIT/CC BY-NC license keeps weights out of the AGPL repo/product. Nothing implemented.

## 1.1.113 — 10/12/2026

- Ticket #38: print da licença na página 1 era PDF gerado na 1.1.111 (log: PDF pronto v1.1.111 às 06:55:59; 1.1.112 abriu 06:56:34 e o ticket saiu sem gerar PDF nela — a correção anterior nem foi exercida em campo). Mesmo assim, ordem do livro **reescrita limpa** a pedido do Gustavo (acabou remendo): uma regra só em `assets/diagrama.js` — faixa da parte (start–end) é a identidade imutável do slot, ordem é start crescente; tradução guardada no slot errado volta por um casamento único (marcador absoluto, ou conteúdo que atravessa a língua × fonte do slot/páginas originais), atribuição ótima, permuta só com ganho real; marcador de página só refina dentro da faixa, nunca escapa pra página 1; marcador único "página 1" (renumerado) não veta o conteúdo. Prova da ordem antes de baixar continua. Prova: `tests/ticket38-ordem-limpa-11113.test.mjs` + testes de ordem 1.1.108–1.1.112 verdes. Limite honesto: Android/livro real por retestar — gerar na 1.1.113, conferir a prova da ordem na tela e abrir arquivo com v1.1.113 no nome.
- EN: ticket #38 — the license-on-page-1 print was a PDF generated on 1.1.111; 1.1.112 was opened but never generated a PDF in the log. Book ordering was still rewritten clean: immutable part range as slot identity, one matching rule (absolute markers or cross-language content), optimal assignment, markers confined to their range. Field retest on 1.1.113 required.

## Não lançado — roadmap book-to-skill (10/12/2026)

- Roadmap: livro → skill como carga de treinamento (post do @simplifyinai mandado pelo Gustavo; só a legenda foi lida, nenhum código de terceiro copiado). Item aberto em `docs/ROADMAP.md`, detalhe/ordem/prova em `docs/book-to-skill-carga.md`, linha na matriz: exportar `SKILL.md` (conceitos+índice), arquivo por capítulo, glossário com origem do termo e documento de técnicas/padrões; importar de volta como carga de outra tradução. Local primeiro, livro restrito nunca sai, IA só com estimativa/teto. Nada implementado; site segue 1.1.112.
- EN: roadmap only — book-to-skill training-load export/import; nothing implemented, site stays 1.1.112.

## 1.1.112 — 10/12/2026

- Campo: licença ainda na página 1 na 1.1.111 (print do Gustavo; resposta de IA externa ignorada a pedido dele). Diagnóstico: parte guardada pode vir sem `source` (checkpoint antigo/importado) — sem fonte, o casamento pelo conteúdo não tinha com o que casar e a ordem ficava como estava. Correções: fonte volta das páginas originais da faixa da parte (`reassignedParts(parts, pages)`, usado em checkpoint, mapeamento, markdown e fluxo); peso por raridade ao quadrado e trava de ganho forte recalibrada (escore ≥12, ganho no slot ≥6, total ≥8 — atribuição ótima continua, sem prova não permuta); **prova da ordem antes de baixar** na tela de saídas: partes prontas, páginas, página 1 e última página (original × tradução), aviso se licença abre o PDF mas o original da página 1 não é licença/designação (front-matter de verdade não reprova), página 1 vazia ou parte faltando — e o resultado vai pro log do ticket (`order-proof`). Prova: `tests/prova-ordem-11112.test.mjs` — 11 partes sem source, licença no slot 1 volta pro fim casando pelas páginas, prova p.1 introdução/última com tradução, caso cego denuncia, front-matter licença passa. Limite honesto: Android/livro real por retestar na 1.1.112, arquivo com v1.1.112 no nome; a prova na tela mostra a ordem antes de baixar.
- EN: license still on page 1 on 1.1.111. Saved parts can arrive without `source`, so content matching had nothing to match; source now falls back to the part's original pages, rarity weight is squared with a recalibrated strong-gain gate, and an order-proof box before download shows first/last page (original vs translation) with a warning when the license opens the PDF but original page 1 is not license/designation front matter. Logged for tickets. Field retest still required.

## 1.1.111 — 10/12/2026

- Campo (sem ticket aberto; print do Gustavo): página 1 só com `<<<TRADUCAO>>>` e licença ainda abrindo o PDF na 1.1.110. Correções: cerca interna do prompt (`<<<TRADUCAO>>>`/`FONTE`/`CONTEXTO`, ecoada pela IA) removida em toda exportação — guardar, markdown/capítulos, mapeamento, blocos do PDF, TMX, Pedra Roseta, EPUB/HTML, projeto JSON — valendo pra tradução já guardada, sem regastar; ordem pelo conteúdo sem as travas que reprovavam o livro real (parte vazia/curta, slot intermediário pior, ganho percentual): atribuição ótima por DP com permutação completa (nunca duplica/perde tradução) e trava de ganho absoluto forte numa troca. Prova: `tests/campo-traducao-ordem-11111.test.mjs` — 11 partes, licença com cerca+marcador renumerado no slot 1, introdução no slot 11, parte vazia; PDF real abre na introdução, licença no fim, cerca fora de PDF/markdown/EPUB/HTML/TMX/Roseta/projeto. Limite honesto: Android/livro real por retestar na 1.1.111, arquivo com v1.1.111 no nome.
- EN: field print showed page 1 with only `<<<TRADUCAO>>>` and the license still opening the PDF on 1.1.110. Internal prompt fences echoed by the AI are now stripped in every export (already-saved translations included, no re-spend), and content-based part reassignment uses optimal DP assignment with a strong absolute-gain gate instead of vetoes that rejected the real book. Real-PDF test included. Field retest still required.

## 1.1.110 — 10/12/2026

- Ticket #36: PDF ainda abria na licença na 1.1.109 (só a parte 11 retraduziu; resto veio do checkpoint) e levava crédito ("feito por guca0, Rubik's Cube Human Rights...") + disclaimer juramentado de rodapé em toda página — marca d'água no documento da pessoa, ordem do Gustavo: tirar. Correções: crédito e disclaimer fora de TODAS as páginas do PDF (layout não desenha, opção antiga `creditFooterMode:'all'`/checkbox ignorados/aposentados; fica só tradução e número da página; disclaimer jurídico continua na tela/minuta/conformidade, não impresso no livro); ordem sem marcador: tradução guardada no slot errado casa com a fonte pelo conteúdo que atravessa a língua (nome próprio/sigla/número/termo igual, `reassignedParts`) e só permuta com ganho forte — vale no checkpoint, mapeamento, markdown e fluxo, sem regastar IA. Prova: `tests/ticket36-sem-marca-ordem-11110.test.mjs` — licença sem marcador no slot 1 volta pro fim, PDF real sem guca0/Rubik/corrupção/TPIC/auditável e com número de página. Limite honesto: Android/livro real por retestar na 1.1.110, arquivo com v1.1.110 no nome.

## 1.1.109 — 10/12/2026

- Ticket #34: na 1.1.108 o PDF ainda abria na licença (página 1 = conteúdo da p.81, página 2 = p.82, 83 páginas, sem cerca markdown — aquela correção pegou). Ordem por `start` não bastava: tradução guardada pode cair no slot errado do checkpoint na retomada e o marcador absoluto dela (`<!-- página 81 -->`) era clampado pra faixa do slot, imprimindo a licença na página 1. Correções: marcador absoluto manda na página dele (clamp só no tamanho do livro); faixa efetiva da parte vem dos marcadores quando eles não são renumerados relativos (`effectivePartRange`); ordem do livro usa o início efetivo; checkpoint recoloca a tradução na parte da faixa do marcador (`applyPreTranslations`), sem regastar IA. Prova: `tests/ticket34-ordem-licenca-11109.test.mjs` — 83 páginas/11 partes com licença no slot 1 e introdução no slot 11, PDF real abre na introdução e licença cai nas pp.81–83. Limite honesto: causa exata do slot trocado no aparelho não isolada (checkpoint/retomada); Android/livro real por retestar na 1.1.109, arquivo com v1.1.109 no nome.
- EN: ticket #34 — on 1.1.108 the PDF still opened on the license (page 1 = p.81 content). Ordering by part start was not enough: a saved translation can land in the wrong checkpoint slot and its absolute page marker was clamped into that slot's range. Absolute markers now rule their own page, effective part range/order come from markers when not renumbered-relative, and checkpoint restore places each translation in its marker range, no re-spend. Real 83-page PDF test with swapped slots. Field retest still required.

## 1.1.108 — 10/12/2026

- Ticket #33: PDF traduzido finalmente saiu em português, mas abria na licença (parte 11, páginas 81–83) com ```markdown impresso na página 1. Correções: ordem do livro é o `start` da parte em toda exportação, fluxo contínuo e mapeamento página a página (`orderedParts`) — ordem de chegada/restauração do checkpoint não monta o livro; marcador de página renumerado a partir de 1 dentro da parte é tratado como relativo ao start (antes empilhava tudo na primeira página da parte); cerca ```markdown da IA é removida ao guardar (`setTranslation`/reparo) e na saída (`exportMarkdown`, fluxo, mapeamento, blocos do PDF), valendo pra tradução já guardada sem regastar IA — cerca de código de verdade no meio do texto fica. Prova: `tests/pdf-ordem-fence-11108.test.mjs` — partes em ordem reversa + cerca + marcador renumerado, PDF real com introdução antes da licença e nenhuma cerca impressa. Limite honesto: Android/livro real por retestar na 1.1.108, arquivo com v1.1.108 no nome.
- EN: ticket #33 — translated PDF opened on the license (part 11) with a printed ```markdown fence. Book order is now each part's start page in every export/flow/page mapping; page markers renumbered from 1 inside a part are relative to its start; AI markdown fences are stripped on save and on export (already-saved translations included, no re-spend), while real code fences mid-text stay. Real-PDF test with reversed parts. Field retest still required.

## 1.1.107 — 10/12/2026

- Campo: PDF ainda em branco (85 páginas, só rodapé juramentado) com tradução pronta. A guarda da 1.1.106 comparava o plano só com os blocos que sobraram do mapeamento página a página — se o mapeamento perdia/escondia o texto, placed passava e a folha saía em branco. Correções: guarda compara com as partes (fonte da tradução); perda >30%, placed <50% das partes ou >40% das páginas em branco remonta em fluxo contínuo A4 com a tradução inteira distribuída página a página, sem geometria guardada; linha colocada fora da folha não conta como colocada; tamanho de página fora de escala (polegada/pixel guardado como ponto) vira A4. Prova: PDF real de 83 páginas em três venenos (marcador só no fim, tamanho em polegada, tamanho em pixel), texto da tradução extraído dos fluxos do PDF gerado, inglês do original fora. Teste `tests/pdf-branco-fluxo-11107.test.mjs`. Limite honesto: Android/livro real por retestar na 1.1.107, arquivo com v1.1.107 no nome.
- EN: field blank PDF (85 pages, sworn footer only) with translation ready. The 1.1.106 guard compared the plan only against surviving blocks; now it compares against the parts, rebuilds as continuous A4 flow when >30% is lost or >40% of pages are blank, off-page lines do not count as placed, and off-scale page sizes become A4. Real 83-page PDFs in tests with translation text extracted from the generated PDF streams. Field retest still required.

## 1.1.106 — 10/12/2026

- Ticket #32: PDF em branco na 1.1.105 — inglês sumiu (correção anterior funcionou) mas a tradução não entrou: página 1/83 só com rodapé juramentado, página 2 só com o nome do arquivo. Diagnóstico: geometria/fonte/caixa guardadas do scan/OCR envenenavam o diagramado (caixa branca de página inteira, fonte da camada invisível com glifo em branco, margem fora de escala jogando o texto fora da folha). Correções: nenhuma rota de PDF leva imagem/caixa/fonte/itens do original (só a tradução desenhada); margem/top/colunas saneados no layout (dica detectada nunca acima da página); guarda anti-branco — tradução pronta com plano físico vazio remonta sem geometria e, se ainda sair vazio, erro honesto em vez de PDF em branco; `lazyPdf` espera os bytes antes de dizer pronto. Prova no ambiente de teste: PDF real de 83 páginas com geometria envenenada sai com a tradução colocada na folha, sem imagem e sem inglês do original. Teste `tests/ticket32-pdf-branco-11106.test.mjs`. Limite honesto: Android/livro real por retestar na 1.1.106, arquivo com v1.1.106 no nome.
- EN: ticket #32 — blank PDF on 1.1.105 (English gone, translation missing, sworn footer only). Saved scan/OCR geometry poisoned the rendered layout (full-page white box, invisible-layer font, off-scale margins). No PDF route now carries original images/boxes/fonts/items; margins/top/columns are sanitized in layout; a blank-PDF guard rebuilds without geometry or fails honestly instead of delivering blank pages. Real 83-page PDF generated in tests with poisoned geometry. Field retest still required.

## 1.1.105 — 10/12/2026

- Tickets #30/#31: PDF ainda em inglês (imagem original na página, 85 páginas) gerado na 1.1.103 — versão nova não chegava/módulo velho servido pelo SW na corrida de 3,5s via ignoreSearch, e `keepOriginalArt` ainda mantinha imagem na rota só-diagramar. Correções: pedido `?v=` (navegação ou módulo) nunca casa cache de outra versão, rede com no-store manda sem corrida; versão do link != carregada limpa caches do app, desregistra SW velho e recarrega (até 3x); nenhuma rota de PDF embute imagem original (traduzido, espelho ONU, só-diagramar, ZIP/formatos). Prova no ambiente de teste: PDF real gerado por cada rota, sem `/Subtype /Image` e sem inglês do original fora do espelho/só-diagramar explícitos. Teste `tests/ticket31-pdf-ingles-rotas-11105.test.mjs`. Limite honesto: Android/livro real por retestar na 1.1.105, arquivo com v1.1.105 no nome.
- EN: tickets #30/#31 — English PDF generated on stale 1.1.103 modules served by the old service worker; versioned requests never match another version's cache, version mismatch clears app caches/unregisters the old SW and reloads, and no PDF route embeds original images. Real PDFs generated per route in tests. Field retest still required.

## 1.1.104 — 10/12/2026

- Campo: PDF ainda em inglês na página 3/83. Decisão final: PDF traduzido é **sempre diagramado** — sem página original de fundo (overlay aposentado nas rotas de baixar), sem imagem original no PDF traduzido e scan de página inteira/faixas nunca recolocado (sumário com poucos itens passava pelo filtro antigo). Só a tradução desenhada, selecionável; inglês nem visível nem copiável. Arte original segue nos outros formatos e no "só diagramar". Teste `tests/pdf-diagramado-sempre-11104.test.mjs`. Limite honesto: Android/livro real por retestar na 1.1.104, arquivo com v1.1.104 no nome.
- EN: translated PDF is now always the rendered layout — no original-page overlay, no original images in the translated PDF, scanned pages never reinserted. Selectable translation only; no visible or copyable English. Field retest still required.

## 1.1.103 — 10/12/2026

- Layout guardado antes da 1.1.102 não tem ângulo do texto: página inclinada passaria como reta. Sem ângulo em nenhum item, a sobreposição é recusada (log `sem-angulo`) e o PDF sai diagramado traduzido. Reextrair o livro guarda o ângulo e libera a sobreposição quando a geometria prova. Teste `tests/fim-geometria-11102.test.mjs`.
- EN: saved layouts without text angle cannot prove geometry, so the overlay is refused and the translated rendered layout is used.

## 1.1.102 — 10/12/2026

- FIM-GEOMETRIA/FIM-INGLES: cobertura da sobreposição por interseção de área dos blocos originais (caixa desenhada cortada na página), não por presença de linha. Página parcial, inclinada (ângulo do texto guardado na extração; sumário/caixa/título torto), descoberta, sem layout ou com texto que não coube reprova a sobreposição inteira — inglês selecionável descoberto não passa — e o PDF cai pro diagramado traduzido, com parciais/inclinadas/descobertas no log do ticket. Nome do PDF carimbado confere com a versão do rodapé em teste. Teste `tests/fim-geometria-11102.test.mjs`. Limite honesto: Android/livro real não provados aqui; livro com página inclinada sai diagramado, sem arte de fundo naquela página.
- EN: overlay coverage by intersected block area; partial, tilted, uncovered, layout-less or overflow pages reject the overlay (selectable English never passes) and fall back to the translated rendered layout, with counts in the ticket log. Stamped filename version matches the footer in tests. Field retest still required.

## 1.1.101 — 10/12/2026

- Ticket #29: PDF ainda em inglês em campo. Diagnóstico pelo registro do ticket: o PDF foi gerado na 1.1.99 (clique 06:08:30Z, etapa Diagramando) e o ticket foi aberto já na 1.1.100 (06:09:25Z) sem gerar PDF novo — arquivo velho baixado, com o mesmo nome de sempre, aberto de novo. Correções: nome do PDF baixado carimbado com versão+hora (`-v1.1.101-AAAAMMDD-HHMMSS.pdf`), etapa final diz "PDF pronto — abre o arquivo novo" com cobertura (páginas cobertas de páginas com texto), e o relatório do overlay (aceito/recusado, cobertas/texto, caixas, erro) vai pro log unificado do ticket — antes o fallback era calado e o ticket não provava nada. Teste `tests/ticket29-pdf-velho-11101.test.mjs`. Limite honesto: Android/livro real de 83 páginas não provados aqui — reteste: conferir rodapé v1.1.101, gerar PDF novo e abrir o arquivo com v1.1.101 no nome.
- EN: ticket #29 — the PDF was generated on 1.1.99 and the ticket opened on 1.1.100 without generating a new PDF; the old same-named English file was reopened. Downloaded PDF names are now stamped with version+time, the final stage names the new file with overlay coverage, and the overlay report goes to the ticket log. Field retest still required.

## 1.1.100 — 10/12/2026

- Ticket #28 (e #27): versão 1.1.98 em campo, D6 escaneado 83 páginas, tradução Pronto! e PDF ainda original em inglês. Diagnóstico: caixa do overlay desenhada fora da página contava como página coberta (coordenada de camada OCR em outra escala/origem), e no fallback a imagem-scan de página inteira voltava como arte com o inglês impresso. Correções: `normalizeLayout` reescala itens fora do layout declarado pra dentro da página real; `boxIntersectsPage` — caixa fora não desenha nem conta cobertura, aceite de 80% reprova e cai pro diagramado; `buildBookDocument` não recoloca imagem que cobre >55% de página com >=25 itens de texto (scan), arte parcial/capa seguem. Teste `tests/ticket28-overlay-fora-pagina-11100.test.mjs`. Limite honesto: Android/livro real de 83 páginas não provados aqui — reteste na 1.1.100, conferir rodapé, gerar PDF de novo (não abrir o baixado velho).
- EN: ticket #28 — overlay boxes drawn off-page counted as covered and the full-page scan returned as art in the fallback, so the PDF stayed in English. Layout normalization, page-intersection coverage, and scanned-page image exclusion in the rendered fallback. Field retest on 1.1.100 still required.

## 1.1.99 — 10/12/2026

- Ticket #26: PDF ainda em inglês em campo. Diagnóstico pelo ticket: a página estava presa na 1.1.95 (rodapé e `open v1.1.95` no registro, mesmo abrindo o link `?v=1.1.98`) — ou seja, o PDF saiu com o defeito de mapeamento já corrigido na 1.1.97, porque a versão nova não chegou no aparelho. Correções: navegação com `?v=` explícito no service worker nunca serve o cache velho pela corrida dos 3,5s (rede manda, cache só se a rede falhar); se a versão do link difere da carregada, a página recarrega uma vez furando o cache (guarda na sessão, sem loop). Endurecimento do overlay: aceite deixou de ser `boxes>0` (1 caixa em 83 páginas passava e o resto saía em inglês descoberto) — agora exige tradução desenhada em pelo menos 80% das páginas com texto original, senão cai pro render diagramado traduzido com aviso; coordenadas do layout são escaladas pro tamanho real da página (CropBox/rotação); linha com caractere fora da Helvetica tenta de novo sem o caractere em vez de sumir. Links de tutorial de chave restaurados visíveis na seção da chave da tela principal (Google AI Studio, Groq, SambaNova, OpenRouter, FreeLLMs, GitHub), além da Ajuda. Teste `tests/ticket26-overlay-cobertura-1199.test.mjs`. Android/livro real seguem por retestar: conferir rodapé v1.1.99 antes de baixar.
- EN: ticket #26 — PDF still in English in the field. The ticket shows the page stuck on 1.1.95 even when opening the `?v=1.1.98` link, so the PDF carried the mapping bug already fixed in 1.1.97 because the new version never reached the device. Fixes: explicit `?v=` navigation never serves stale cache in the service worker; version mismatch reloads once cache-busting (session-guarded). Overlay acceptance hardened from `boxes>0` to translation drawn on at least 80% of text pages, otherwise the translated rendered layout is used with a note; layout coordinates scale to the real page size; non-Helvetica characters retry stripped instead of dropping the line. Free-key tutorial links restored visible in the main key section (Google AI Studio, Groq, SambaNova, OpenRouter, FreeLLMs, GitHub), besides Help. Android/real book still need field retest: check footer v1.1.99 before downloading.

## 1.1.98 — 10/12/2026

- Rodapé sempre expandido e visível: saiu o "Mais links" recolhido da 1.1.92 — idioma, versão, Fonte AGPL, Licença, Validar, Termos, Suporte, Sala, Patreon, Exp. e o botão de ticket (um só, como sempre desde a 1.1.92) ficam todos à vista. Música discreta: só 🎵 (🎵✕ desligada/indisponível), com aria-label dizendo o estado. Teste `tests/rodape-1198.test.mjs`.
- EN: footer always expanded and visible (no collapsed "More links"); single ticket button; discreet music toggle (🎵 / 🎵✕ with aria-label state).

## 1.1.97 — 10/12/2026

- Campo: PDF overlay saía em inglês (tradução não aplicada sobre as páginas originais). Causa: o mapeamento página↔tradução só enxergava marcador `<!-- página N -->`; tradução sem marcador (IA apagou, parte retomada/memória) virava página vazia e o overlay deixava o inglês descoberto, sem caixa nenhuma. Correção: `mapPartsToPages` — a parte manda (start/end), marcador dentro da parte refina (fora da faixa prende na página da parte), sem marcador distribui proporcional ao tamanho da página original cortando em parágrafo/frase; `translatedPages` usa o mesmo mapeamento; página com texto original e sem tradução ganha caixa "[página sem tradução — confira]" em vez de inglês calado; overlay com zero caixas é recusado e cai pro render diagramado de sempre, com aviso. Inclui 1.1.96 (FIM-FE). Teste `tests/overlay-mapeamento-1197.test.mjs`.
- EN: field bug — overlay PDF stayed in English. Cause: page mapping only saw page markers; markerless translation became empty pages and the overlay left English uncovered. Fix: parts map to pages by start/end, markers refine, markerless text distributes proportionally; untranslated pages get a warning box; zero-box overlay falls back to the previous render with a note. Includes 1.1.96 (FIM-FE).

## 1.1.96 — 10/12/2026

- FIM-FE: ligar Juramentada abre a tela do disclaimer jurídico (texto exato `SWORN_DISCLAIMER`, escondida fora do modo) com dois downloads depois de traduzir: **minuta pro TPIC** (.md — identificação/matrícula em branco, glossário com proveniência, suspeitas do QA local, texto traduzido, lavra em branco) e **folha de conformidade** (.md — SHA-256 do original extraído, da tradução e do disclaimer exato, critérios conferidos, suspeitas restantes). Sem carimbo, selo, assinatura ou fé pública do site em nenhum dos dois. Fé pública/TPIC entrou na matriz do roadmap (`docs/roadmap-matriz.md`) como item humano/TPIC e no diário. Teste `tests/fim-fe-1196.test.mjs`.
- EN: FIM-FE — turning Sworn on opens the legal disclaimer screen (exact text, hidden otherwise) with two post-translation downloads: TPIC draft (.md, blank identification/registration, glossary provenance, local QA suspicions, translated text, blank certification) and conformity sheet (.md, SHA-256 of extracted source, translation and exact disclaimer, checked criteria, remaining suspicions). No site stamp, seal, signature or public faith in either. Public faith/TPIC added to the roadmap matrix as a human/TPIC item and to the diary.

## 1.1.95 — 10/12/2026

- FIM-PROVA: conferência local completa do juramentado — números/dados e glossário já existiam; entraram **negação** (original nega e tradução com zero negação acusa inversão de sentido) e **nomes próprios/siglas** (sequência capitalizada, CamelCase e sigla do original têm que aparecer na tradução; termo de glossário fica fora, conferido à parte). Os dois entram no QA de toda parte e no loop de correção como problema sério. Disclaimer juramentado virou texto exato de fonte única (`SWORN_DISCLAIMER`), usado no laudo sem variante. Prova de uma página com critério fechado (`proofCheckOnePage` + `docs/prova-uma-pagina.md`): marcador, números, negações, glossário, nomes, traduzido de verdade, estrutura, disclaimer exato e checklist humano — passar não aprova juramentada, reprovar reprova a página. Teste `tests/fim-prova-1195.test.mjs`.
- EN: FIM-PROVA — complete local sworn checks: negation-loss and proper-name/acronym preservation joined numbers/dice and glossary in QA and the fix loop. Single exact sworn disclaimer used in the report. One-page proof with closed criteria (marker, numbers, negations, glossary, names, truly translated, structure, exact disclaimer, human checklist) — passing does not approve a sworn translation, failing fails the page.

## 1.1.94 — 10/12/2026

- FIM-PDF (refino do overlay da 1.1.93): caixa branca exatamente no bounding box do bloco de texto original (min/max reais dos itens, sem folga inventada — agrupamento corrigido pra linha de baixo que começa mais à esquerda); fonte encolhe só até o piso legível de 6pt e o excedente vira overflow dito com as páginas, em vez de letra microscópica estourando a caixa; render em stream página por página (copia/desenha/progride/respira uma de cada vez, progresso 1/N…N/N, também no worker). Rodapé KISS mantido: um botão de ticket só. Teste `tests/fim-pdf-1194.test.mjs`.
- EN: FIM-PDF overlay refinement — white box exactly on the original block bounding box (real item min/max, no invented padding); font shrinks only to a legible 6pt floor, excess becomes reported overflow instead of microscopic type; page-by-page streaming render with per-page progress, in the worker too. KISS footer kept: single ticket button.

## 1.1.93 — 10/12/2026

- FIM-DIAGRAMA: o PDF baixado agora é overlay — a página original entra como fundo (arte/caixas/cores no lugar) e a tradução vai desenhada por cima, em caixas brancas sobre os blocos de texto originais, fonte ajustada por bloco, texto selecionável. Roda em worker de segundo plano quando der (progresso página a página), com fallback pra thread principal e, se o overlay não der (sem original/layout), pro render diagramado de sempre, com aviso na tela. Texto que não couber nas caixas é dito com as páginas (TXT/MD tem tudo), nunca some calado. Rodapé segue com um botão de ticket só; tutorial de 3 passos na tela principal (arquivo, chave, Traduzir). Teste `tests/fim-diagrama-1193.test.mjs`.
- EN: FIM-DIAGRAMA — downloaded PDF is now an overlay: original page as background, translation drawn in white boxes over the original text blocks, font fitted per block, selectable text. Runs in a background worker when possible, falls back to main thread, then to the previous rendered layout with an on-screen note. Overflow pages are reported, never silently dropped. Single ticket button in the footer; 3-step tutorial on the main screen.

## 1.1.92 — 10/12/2026

- Interface KISS, sem duplicidade: os 12 "Como faz?" repetidos e a explicação do Avançado que duplicava tutoriais viraram uma Ajuda única recolhida no fim (cada assunto com título próprio, links uma vez só); barra GitHub e Entrar no GitHub saíram do topo e foram pra dentro da Ajuda; um botão de ticket só (rodapé) + banner contextual no erro; telemetria recolhida em "Detalhes técnicos"; formatos de download um por vez recolhidos (botão principal continua); tela principal só arquivo + chave + língua + juramentado + Traduzir, Avançado/Referência/Opções da chave/Mais links recolhidos; texto duplicado pt/en do checklist do auditor e das saídas cortado. Acessibilidade mantida: foco visível, toque ≥48px, aria-live/alerta, reduced-motion. Inclui a 1.1.91 (ticket #24). Teste `tests/kiss-interface-1192.test.mjs`.
- EN: KISS interface without duplication — one collapsed Help instead of 12 repeated "How does it work?" blocks and a duplicated Advanced explanation; GitHub bar moved into Help; single ticket button; telemetry and per-format downloads collapsed; main screen is file + key + language + sworn + Translate, everything else collapsed. Accessibility kept. Includes 1.1.91 (ticket #24).

## 1.1.91 — 10/12/2026

- Ticket #24 (1.1.89): 83 páginas, "Pronto!" em segundos a cada Retomar e o usuário disse "não traduziu nada". Causa: parte longa idêntica ao original só era erro no modo juramentado; fora dele, cópia em inglês era aceita, guardada no checkpoint e pulava a IA para sempre (resíduo em inglês também não era problema sério pro loop de correção). Agora: `untranslatedIssues` acusa cópia integral e parágrafo longo copiado em qualquer modo, resíduo/idêntico/sem-traduzir entra na correção, checkpoint envenenado é limpo e traduz de verdade, cópia não entra no checkpoint novo e, se a IA só devolver cópia mesmo após a correção, erro honesto "Não traduziu de verdade" em vez de Pronto. Teste `tests/ticket24-nao-traduziu-1191.test.mjs`.
- EN: ticket #24 — long parts identical to the source were only an error in sworn mode; elsewhere an English copy was accepted, checkpointed and skipped the AI forever, returning "Done!" in seconds. Now untranslated-copy detection runs in every mode, poisoned checkpoints are retranslated, copies are not checkpointed, and a copy-only provider gets an honest error instead of Done.

## 1.1.90 — 10/12/2026

- Ticket #23 (1.1.88): depois do Pronto (37 páginas), "Recolhendo arte e fontes do original…" prendia o baixar PDF. A 1.1.89 pôs timeout em getPage/arte, mas abrir o motor/PDF, getTextContent e getOperatorList seguiam sem teto, o progresso só andava na ordem das páginas (página lenta no começo = contador parado) e o aviso de página pulada era descartado no baixar. Agora: abrir com teto de 30s, orçamento único de 20s por página pra todas as leituras dela, teto total de 180s da passada (resto sai sem arte, com aviso), progresso por página terminada fora de ordem, aviso visível nos dois caminhos de baixar e o caminho sem defer também cai pra PDF com texto sem arte. Teste `tests/ticket23-arte-timeout-1190.test.mjs`.
- EN: ticket #23 — art collection after Done could still hang the PDF download: opening the PDF and per-page text/operator reads had no timeout, progress only advanced in page order, and skipped-page warnings were discarded. Now bounded open/page/total budgets, out-of-order progress, visible warnings, text-only PDF fallback on both download paths.

## 1.1.89 — 10/12/2026

- Ticket #22 + PDF/ZIP preso: mesmo arquivo duas vezes (mesmo SHA) entrava como Arquivo 1 e 2 de 2 — agora duplicado entra uma vez só (fila e jobs). Job pronto apagava checkpoint e a súmula dizia 0 partes com 9/9 prontas; Retomar dizia 0 páginas com tradução em memória — contagem agora inclui job concluído/cache e memória. Arte do PDF sem timeout por página segurava o baixar/ZIP: página travada pula a arte com aviso (20s/página), falha da arte gera PDF com texto sem arte recolocada, e formato travado no ZIP não segura o resto (vai no relatorio.txt). Testes `tests/ticket22-duplicado-partes-1189.test.mjs`, `tests/pdf-zip-timeout-1189.test.mjs`.
- EN: duplicate file enters once; finished parts count after checkpoint deletion; per-page art timeout with text-only PDF fallback; a stuck format no longer holds the whole ZIP.

## 1.1.88 — 10/12/2026

- Tickets #20/#21: 6 chaves SambaNova mortas por CORS eram tentadas uma a uma em cada parte antes de girar pro Gemini, e a parte 2/9 parou o livro (8/9 prontas). Rede/CORS é do provedor, não da chave: primeira falha `network` desliga todas as chaves daquele provedor nesta sessão, a cadeia pula reservas do mesmo provedor e gira direto pra outro; reserva desligada/em cooldown não entra em cadeia nova. Retomar retesta (stats novos). Teste `tests/ticket20-21-cors-provedor-1188.test.mjs`.
- EN: network/CORS failure now circuit-breaks the whole provider for the session and fails over directly to another provider instead of trying every dead key per part.

## 1.1.87 — 10/12/2026

- Rápido automático sem botão: detectou a chave, já usa modelo rápido do provedor (Gemini Flash-Lite, NVIDIA Riva Translate, Groq/Cerebras 8B instant, nano/turbo/small onde já era conhecido), saída só tradução, pular/reusar sem IA mantido. Checkbox “Modelo rápido” removido. NVIDIA hospedada com aviso visível: trial, não produção, prompt/tradução podem ser coletados; não enviar restrito/pessoal/confidencial. Ticket #19 (espera por limite/429 arrancando em 4): arranque AIMD por provedor (Gemini 2→4; provedores distintos somam até 8), 429 continua cortando/pausando. Teste `tests/rapido-automatico-1187.test.mjs`.
- EN: automatic fast profile on key detection, no extra button; NVIDIA Riva default with hosted-trial/privacy warning; per-provider AIMD start after ticket #19 rate-limit waits.

## 1.1.86 — 10/12/2026

- Memória de tradução entre sessões agora chaveia língua-alvo + modo (normal/juramentado) + assinatura do glossário: memória normal não entra em juramentado, glossário diferente não reusa, segmento antigo sem contexto só casa normal sem glossário. Salvaguarda de cabeçalho: título curto de seção repetido ("Notas") não pula mais sem IA — só linha repetida com cara de cabeçalho/marca. Usage do Gemini aceita `cachedContentTokenCount` e `total_cached_tokens` (e variantes), no tradutor e no IA Labs, fonte única em providers.js. Teste `tests/memoria-contexto-cache-1186.test.mjs`.
- EN: translation memory key now includes target language, mode and glossary signature; short repeated section titles no longer skip AI; Gemini usage accepts both cached-token field names.

## 1.1.85 — 10/12/2026

- Seis testes relatados conferidos: localmente ícones/webm existem, ordem.html não existe, versões antigas no README/AGPL são histórico datado e golden do ticket bate; basico-assistente agora pula só o PDF e2e quando offline sem pdf-lib local. Economia: parte em branco, só número de página e cabeçalho repetido curto não chamam IA; trecho idêntico ignorando marcador de página reusa tradução com marcador remapeado; estimativa não conta essas partes nem duplicados. Prompt continua “responda só com a tradução”. Teste `tests/sem-ia-repetidos-1185.test.mjs`.
- EN: blank/page-number/repeated-header parts skip AI; identical chunks reuse with page markers remapped; estimate excludes them; offline e2e PDF test skips only network segment.

## 1.1.84 — 10/12/2026

- Análise conferida: âncora do prompt tem 901 caracteres (~226 tokens), abaixo do piso de cache implícito do Gemini — estimativa não conta mais desconto de cache que não bate; sem encher prompt pra caçar cache. IA Labs Gemini padrão vira gemini-3.5-flash-lite (antes 2.5-flash), OCR Gemini 3+ com mediaResolution LOW e thinkingLevel MINIMAL. Rodadas de correção padrão 1 (antes 2 na API direta; tela já era 1). Teste `tests/analise-cache-ialabs-1184.test.mjs`.
- EN: 1.1.84 — prompt anchor below Gemini cache floor, estimate no longer assumes cache discount, no padding; IA Labs defaults to flash-lite with low media resolution; fix rounds default 1.

## 1.1.83 — 10/12/2026

- Ticket #18: página ainda na 1.1.81 (cache) despachou as 75 partes de novo — 400 determinístico em todas + 429 martelado. Disjuntor: erro 400/401/403/404 para o despacho na primeira ocorrência (não manda o resto), mensagem manda recarregar pra versão nova e Retomar; 429 com chave única pausa despacho novo (mín. 15s, respeita Retry-After) em vez de martelar. Teste `tests/ticket18-disjuntor-1183.test.mjs`: 20 partes com 400 = 4 chamadas, não 20.
- EN: 1.1.83 — ticket #18 circuit breaker: deterministic 400/401/403/404 stops dispatch at first hit instead of firing all 75 parts; single-key 429 pauses new dispatch. Reload for the new version, then Resume.

## 1.1.82 — 10/12/2026

- Ticket #17: todas as 75 partes HTTP 400 no gemini-3.5-flash-lite — a 1.1.81 mandava thinkingBudget, que o Gemini 3+ rejeita. Agora Gemini 3+ usa thinkingLevel MINIMAL (Pro: LOW), sem temperature; 2.5 mantém budget. IA Labs Gemini idem. Fonte única em providers.js.
- EN: 1.1.82 — ticket #17: Gemini 3+ rejected thinkingBudget (400 on all parts); now thinkingLevel MINIMAL/LOW, no temperature; 2.5 keeps budget.

## 1.1.81 — 10/12/2026

- Google FIM-CURTO4: Gemini thinking mínimo (flash budget 0), sem revisão/reflexão automática por padrão, prefixo fixo primeiro p/ cache implícito, usage com cached/thinking tokens, texto (não imagem) no caminho rápido, glossário filtrado, batch fora do caminho rápido.

## 1.1.80 — 10/12/2026

- Ticket #16: súmula contava 0 partes com último suspiro 44/75; agora conta guardado de todos os trabalhos e o idx do suspiro. Ticket declara divergência página × dados guardados (cache velho). Gasto de token: contexto anterior 700→400 caracteres, [fonte:] fora do prompt (proveniência local), consenso/hedging/auditoria extra já opt-in conferidos; overhead sintético medido em teste.

## 1.1.79 — 09/12/2026

- **Padrão rápido (pedido do Gustavo: “tem que deixar isso pro padrão”, “termina por favor”)**: Modelo rápido ligado por padrão; IA Labs pronto — com chave Gemini já posta, Gemini visão vem selecionado no Avançado, sem caçar opção. Envio continua só depois de Traduzir + confirmar a estimativa de tokens num toque; cancelar não envia nada. Sem chave Gemini, desligado/local. Livro restrito/só-local e Modo Missão continuam bloqueando visível, sem exceção — restrito nunca sai. Ticket mais novo conferido: #15 (não há depois dele), já corrigido na 1.1.76/1.1.78 (leitura cache 869ms; ritmo era latência do provedor, progresso por partes prontas, paralelismo no teto provado). Teste `tests/padrao-rapido-1179.test.mjs`. Android/conta Google real seguem pendentes.
- EN: 1.1.79 fast default — fast model on by default; IA Labs ready (Gemini vision preselected when a Gemini key is already entered), sending only after Translate + one-tap token-estimate confirmation; cancel sends nothing; restricted/local-only and Mission Mode still visibly block, no exception. Latest ticket #15 already fixed in 1.1.76/1.1.78. Android/real Google account still pending.

## 1.1.78 — 09/12/2026

- **Ticket #15, ritmo da tradução**: não há ticket depois do #15; ele é o último. Log: leitura em cache 869ms (287 págs), tradução 44/75 em ~3min45 — o peso é a IA respondendo parte de ~16 mil caracteres, não o aparelho. Defeitos corrigidos: barra/detalhe contavam o índice da parte despachada (ordem LPT fazia a % pular pra trás e parecer travada) — agora contam partes prontas, com ETA rotulada estimativa pelo ritmo; arranque adaptativo em 2 (1.1.77) cortava o paralelismo que o próprio ticket provou sem 429 — agora arranca no teto (4; enterprise 8) e o 429 continua cortando pela metade. Teste `tests/ticket15-traducao-ritmo-1178.test.mjs`. Android/chave real seguem pendentes; velocidade real é da conta/modelo da pessoa.
- EN: 1.1.78 — ticket #15 translation pace: extraction was an 869ms cache hit; 44/75 parts in ~3m45 is provider latency on ~16k-char parts. Progress now counts finished parts (not dispatched index, which jumped backwards under LPT order) with a labelled pace ETA; adaptive concurrency starts at the proven cap (4; enterprise 8), 429 still halves it.

## 1.1.77 — 09/12/2026

- **Claude FIM-CURTO3 conferido contra a 1.1.76** (resposta inteira; declarou só ter lido a mensagem, sem código/medição). Já existia: contexto anterior só leitura, glossário só do trecho, QA pós-resposta, faixa de estimativa, AIMD por chave, checkpoint/Retomar. Lacunas corrigidas: glossário mais longo primeiro e `relevantGlossary` sem fallback de termo ausente (fronteira de palavra); contexto cortado em fronteira de frase e presente também em consenso/hedging; concorrência global adaptativa começa em 2, sobe devagar e cai pela metade no 429 (enterprise idem); parte em voo gravada como **incerta** no checkpoint — Retomar avisa "pode já ter sido cobrada" e pede confirmação; botão **Cópia do progresso** (JSON com partes/glossário/incertas, sem chave nem livro); prévia só redesenha painel mudado, fora da tela não pinta, lote por `requestAnimationFrame`; estimativa inclui overhead de instruções/glossário na faixa; **TTFT agregado** (n/mediana/mín/máx/média) no painel final, auditoria e laudo; `navigator.storage.persist()` pedido ao começar a traduzir, resultado no log; `batchJsonl` fora das saídas da tela (segue na API). Peso de carga inicial medido local: 303.909 B bruto / 97.995 B gzip; roteiro único de medição Android em `docs/medicao-android.md`, tabela toda "não testado". Teste `tests/claude-fim-curto3-1177.test.mjs`. Android/chave real seguem pendentes.
- EN: 1.1.77 — Claude FIM-CURTO3 verified against 1.1.76. Longest-first present-only glossary, sentence-boundary read-only context, adaptive global concurrency starting at 2, in-flight parts recorded as uncertain with a may-have-been-charged resume warning, progress backup export without key/book, changed-pane-only rAF-batched preview that does not paint off-screen, estimate range including instruction/glossary overhead, aggregated TTFT in final report/audit/expert report, storage.persist() on translate start, batchJsonl removed from screen outputs. Initial load measured locally 303,909 B raw / 97,995 B gzip; single Android measurement script with an all-not-tested table.

## 1.1.76 — 09/12/2026

- **Ticket #15 conferido**: a extração já era cache (869ms, 287 páginas — correção do #14 funcionando); o defeito era o relato mentindo. Súmula somava eventos persistidos de dias (23362s, cliques de sessões velhas) — agora conta só a sessão atual, desde o último `open`. Ticket dizia “0 parte(s) prontas” com último suspiro `translate 44/75` porque partes prontas só vinham das métricas finais — agora parte guardada (checkpoint/Retomar) conta. Etapa restaurada era replayada crua (“Extraindo o texto do livro…”) como se estivesse rodando e virava título do ticket — agora volta rotulada “Guardado (não está rodando): …”, sem empilhar prefixo ao salvar, com tradução EN. Teste `tests/ticket15-sumula-restauracao.test.mjs`. Android segue pendente de reteste.
- EN: 1.1.76 — ticket #15: extraction was already a cache hit (869ms/287 pages); the report was lying. Session summary now counts only the current session (was 23362s across days), saved/checkpointed parts count as done (was 0 with translate 44/75), and a restored stage is labelled “Saved (not running)” instead of replaying as active work. Android retest still pending.

## 1.1.75 — 09/12/2026

- **Auditoria Frankenstein (pedido do Gustavo: olhar todo o GitHub, recompilar limpo, sem piadinha)**: inventário dos 4 repos de gucras0 (Tradutor, repo antigo vazio, Sala, carrodogolpe parado e não revivido), backup com SHA-256 antes de mexer, uma peça por vez. Tradutor: README pt/en diziam “1.1.7 / 1.1 final — não é versão final” com o site em 1.1.74 — agora 1.1.75 em desenvolvimento, uma verdade só; título das páginas AGPL atualizado; piada do FSB/figuras históricas removida da cena da visual novel opcional; botão “do folgado” virou “Montar com sua IA” (ids internos mantidos). Números conferidos no código: 386 línguas no catálogo e 37 do projeto (import real), ~7.000 só por código ISO 639-3 livre — “ISO 7000” não existe no repo (busca no GitHub: 0). Sem rickroll, lorem, TODO nem unicode oculto no produto (ZWNJ só no persa). Relatório e lista de prova separada (codificado/testado/aparelho/revisado/publicado) em `docs/auditoria-frankenstein.md`; teste `tests/auditoria-frankenstein-1175.test.mjs`.
- EN: 1.1.75 Frankenstein audit — all 4 gucras0 repos inventoried (news line stopped, not revived), backup with SHA-256 first, one piece at a time. README version truth unified at 1.1.75 in development, FSB joke removed from the optional visual-novel skin, “lazy button” renamed. Numbers verified in code: 386 catalog / 37 project languages, ~7,000 only via free ISO 639-3 code; no “ISO 7000”, rickroll, lorem, TODO or hidden unicode in the product. Proof list split coded/tested/device/reviewed/published in `docs/auditoria-frankenstein.md`.

## 1.1.74 — 09/12/2026

- **Qwen FIM-CURTO conferida contra a 1.1.73** (resposta inteira, palavra final presente; ela declarou não ter lido código/repositório/PDF/logs e não ter medido nada). Já existia: estimativa em páginas/blocos/tokens com teto, confirmação antes de enviar, cancelar sem enviar, gate restrito/só-local/Modo Missão, cache por bloco sem reenviar, paralelo limitado com ordem preservada, fallback local, progresso real. Lacunas reais corrigidas: dinheiro só com preço informado pela pessoa (Document AI por 1.000 páginas, Gemini por 1 milhão de tokens; sem preço dela, só contagem — saiu o preço fixo do texto/guia); limites da pessoa no Avançado (páginas por lote com confirmação antes de cada lote, blocos ao mesmo tempo 1–3); 429 adaptativo (respeita Retry-After, reduz simultâneos, no máximo 2 repetições, sem martelar); Parar honesto (não inicia novos envios; o que já saiu pode terminar e ser cobrado) e signal do Parar chegando na extração IA Labs/local (antes não chegava); livro restrito/só local visível e bloqueado no Avançado, não escondido; estimativa dizendo o que sai, o que fica e o que é token. Cancelar entre lotes preserva bloco pronto no cache e Retomar não reenvia. Teste `tests/qwen-fim-curto-1174.test.mjs`. Android/conta Google real seguem pendentes.
- EN: 1.1.74 — Qwen FIM-CURTO answer verified against 1.1.73. Money only from a price the person enters (no invented price; hard-coded price removed), user page-per-batch and 1–3 parallel limits with confirmation per batch, adaptive 429 handling (Retry-After, fewer simultaneous, max 2 retries), honest Stop (no new sends; already-sent may finish and be charged) with the Stop signal now reaching IA Labs/local extraction, restricted/local-only visible and blocked, estimate stating what leaves/stays and what a token is. Cancelling between batches keeps finished chunks cached; Resume does not resend. Android/real Google account still pending.

- **Ticket #14 corrigido — extração do livro principal**: na 1.1.72 o livro de 287 páginas lia a ~8–10s/página com barra em 0%, porque a extração completa sequencial (lista de operadores, arte e fontes por página) rodava antes de traduzir, embora o PDF só nasça no clique de baixar. Agora a leitura do livro é texto+layout em 4 páginas em paralelo, ordem preservada, sem operadores/arte/fontes; arte, fontes, caixas e cores são recolhidas numa segunda passada (`extractPdfArt`, 2 em paralelo, orçamento aplicado em ordem de página) só ao gerar/baixar o PDF, com progresso próprio. Parar agora aborta também a extração em andamento, e o detalhe mostra a % real da leitura. Página escaneada continua detectada sem arte recolhida. Teste `tests/ticket14-extracao-livro.test.mjs`.
- EN: 1.1.74 — ticket #14: main-book extraction no longer decodes art/fonts/operators before translating (~9s/page, 0% bar on a 287-page book). Reading is text+layout, 4 pages in parallel, order preserved; art/fonts/boxes/colors are collected in a second pass only when the PDF is generated/downloaded, with its own progress. Stop now aborts in-flight extraction; reading percentage is shown. Scanned-page detection preserved.

## 1.1.73 — 09/12/2026

- **Conselho de otimização conferido contra o código**: já existia quase tudo — PDF de texto por `getTextContent()` sem `render()` (render só prévia/OCR), worker do PDF.js, partes de ~16 mil caracteres (~4 mil tokens), 4 partes em paralelo com AIMD/cooldown anti-429, streaming SSE, progresso real por página/parte e original+tradução na prévia. Tesseract local continua só opt-in para escaneado; Gemini visão/Document AI no IA Labs com estimativa e confirmação antes de gastar. Faltava paralelismo nos blocos do IA Labs, que iam em fila: agora até 3 blocos ao mesmo tempo (teto abaixo dos 3–5 sugeridos, para proteger RPM/memória no Android), ordem das páginas preservada, progresso por páginas concluídas, cache/gate/cancelamento intactos. Paralelizar não aumenta o gasto total confirmado, só sobrepõe espera de rede. OCR+tradução numa chamada só não entrou: quebraria proveniência, glossário, QA e Retomar por parte. Teste `tests/otimizacao-conselho-1173.test.mjs`.
- EN: 1.1.73 — optimization advice verified against the code: text PDFs already use getTextContent without render, PDF.js worker, ~16k-char parts, 4-way parallelism with AIMD/cooldown, SSE streaming, real progress, source+translation preview. IA Labs chunks now run up to 3 in parallel with page order preserved; confirmed spend unchanged. Combined OCR+translate in one call rejected to keep provenance/glossary/QA/resume.

## 1.1.72 — 09/12/2026

- **IA Labs documentos de verdade (pedido do Gustavo: “implementar o IA Labs nos documentos”)**: seletor KISS no Avançado, desligado a cada abertura — Desligado (local) / Document AI / Gemini visão, com a conta/chave da própria pessoa. Antes de enviar: estimativa de páginas, blocos/chamadas e faixa larga de tokens (300–2.500/página, declarada como planejamento, sem preço inventado) + teto da confirmação; cancelar lê local e nada sai. Depois: chamadas e tokens reais do usage do provedor quando ele devolve (ou “não devolvidos”, sem inventar). Blocos de 15 págs. (Document AI) / 10 págs. (Gemini), cache por bloco neste aparelho (segunda vez não gasta), texto estruturado por página com origem/vazia/ilegível marcado, cerca anti-injeção no prompt Gemini (documento é dado, nunca instrução), gate de egress antes de enviar (restrito/só-local/Modo Missão barra), chave/token nunca guardados, falha da nuvem cai pra leitura local com aviso. Sem promessa de pioneirismo. Teste mock `tests/ia-labs-documentos-1172.test.mjs`; conta real/CORS/Android seguem pendentes de prova.
- EN: 1.1.72 — IA Labs documents for real: KISS selector in Advanced, off every load — Off (local) / Document AI / Gemini vision with the person's own account/key. Before sending: pages/chunks/calls and a wide declared token range estimate plus confirmation cap; cancel reads locally. After: actual calls and provider-reported tokens when returned. Chunk cache on device, structured per-page text, egress gate first, key/token never saved, cloud failure falls back to local with a warning. No world-first claim; real account/CORS/Android still pending proof.

## 1.1.71 — 09/12/2026

- **Ticket #13 — referência não bloqueia mais (pedido do Gustavo: “tira isso”)**: auto-referência do original desligada por padrão e nunca dispara extração só pra ela (só reusa o já extraído se a pessoa ligar no Avançado). Carga/referência PDF em caminho leve de verdade: só texto, sem arte/fontes/lista de operadores/anotações/layout de colunas, 4 páginas em paralelo com entrega em ordem, progresso com % real da referência (página 15 de 287 = 5%), Parar cancela a leitura da carga na hora (signal chegando na extração; antes continuava), e carga com 0 termos também fica cacheada (não relê 287 páginas toda vez). Juramentada segue: glossário leve continua mandando e sem glossário continua perguntando antes de gastar. Teste sintético Node 287 págs; Android não medido aqui.
- EN: 1.1.71 — ticket #13: self-reference off by default and never triggers extraction; reference PDFs use a true text-only fast path (no art/fonts/operators/annotations/column layout, 4 bounded parallel pages, in-order delivery), real reference percent, Stop cancels reference reading immediately, zero-term references cached. Sworn glossary flow unchanged. Android not measured here.

## 1.1.70 — 09/12/2026

- **Auditoria completa (pedido do Gustavo 22:39)**: comentários da Qwen conferidos um a um no código real + auditoria de todos os módulos. Corrigidos: hedging disparava reserva mesmo após a primária vencer (custo dobrado) e contava hedge que não saiu — agora reserva só ociosa, timer cancelado, contador honesto; ticket apagava o SHA-256 na re-sanitização e deixava passar prefixos de chave novos no texto livre; corpus-v2 aceitava kind de máquina, duplicata e data falsa — schema v2 com allowlist; estatística saía mesmo com livro restrito/só-local e levava texto livre — barrada e com allowlist; SVG de diagrama sem sanitização; postMessage de qualquer origem; service worker pré-cacheando tudo a cada abertura e cacheando opaco; RTL falhava para ar/fa/ur; estimador alocava string do tamanho do livro; livro restrito furava pelo pool de nuvem; Document AI sem gate; chave ia para host arbitrário/http público; erro do provedor ecoava a chave; SRI fail-open. Relatório completo em `docs/auditoria-qwen-1170.md`, com o que ficou para lote seguinte declarado.
- **Reconstrução fora do produto**: `ordem.html` e `agpl.html`/`licenca.html`, que tinham chegado cortadas no chat e sido completadas por reconstrução, foram removidas — ordem.html de vez, sem link morto; agpl/licenca viraram página mínima verificada com a remoção declarada. Protocolo novo anti-truncamento no relatório: partes numeradas com sha256 e marcador de fim, declaração do que faltou, nada de reconstruir o que cortou.
- EN: 1.1.70 — full audit at Gustavo's request: Qwen's comments verified one by one against real code plus whole-codebase audit. Fixed hedge firing after primary won, ticket SHA-256 erasure and new key prefixes leaking in free text, corpus-v2 machine-kind acceptance, stats leaving under restricted/local-only, unsanitized diagram SVG, cross-origin postMessage, service-worker full re-precache and opaque caching, RTL codes ar/fa/ur, token estimator allocating book-sized string. Pages reconstructed from truncated chat HTML removed and replaced with minimal verified pages. Android/MOBI/real-key/banca still pending real proof.

## 1.1.69 — 09/12/2026

- Página `ordem.html` (console enviado pelo Gustavo 20:31, truncado no chat e reconstruído): 9 faixas corpus/SRI/P2P/crypto/Anthropic/Android/MOBI/chaves/banca com fato/hipótese/critério/não-fazer, marcadores locais, conferência de stdout e relatório .md/.json; CSP restritiva, fontes do sistema, acessibilidade KISS (pular, foco, toque ≥48px), link nas páginas AGPL e pré-cache offline; index sem link (teto 10.600). EN: ordem.html execution console, 9 lanes, reconstructed from truncated page.
- **P2P sem código gigante na mão + acessibilidade KISS:** o código de conexão agora vai por **link compartilhável** (`#p2p=...` no fragmento, não sobe pra servidor; abrir o link abre o bloco P2P com o código preenchido e diz o próximo toque), **QR gerado no aparelho** (qrcode.js próprio, sem serviço externo; grande demais pro QR avisa e cai pro link/copiar), **Copiar código / Copiar link / Compartilhar…** (Web Share com fallback copiar) e **tutorial em 6 passos pt/en** na própria tela, com aviso honesto (mesma rede melhor, código revela endereços de rede, só pra conhecido). Gate de egress mantido: Modo Missão/restrito continua barrando o envio do glossário. Acessibilidade: foco visível, toque ≥48px, checkbox 28px, pular pro Traduzir, menos movimento, aria-live no estado P2P, QR com role/rótulo, auditoria tipo axe em teste (labels de todo input/select, sem tabindex positivo, contraste AA dos pares principais). Reteste Android pendente (dois aparelhos reais).
- EN: 1.1.69 — P2P without handling the giant code: shareable fragment link (auto-opens P2P prefilled), on-device QR, copy/share buttons, 6-step PT/EN tutorial in the UI, egress gate kept; KISS accessibility (visible focus, ≥48px touch, skip link, reduced motion, axe-like audit test). Android two-device retest pending.

## 1.1.68 — 09/12/2026

- Qwen lote 1 (leitura): cdn/p2p/exportar/qualidade/musica + LICENSE/terceiros lidos com linha em `docs/agpl-reemissao-lote1.md` (AGPL-01..14 reemitidos). Defeitos corrigidos: P2P enviava glossário sem gate de egress (Modo Missão/restrito agora barra, `p2pShareAllowed`); fonte OpenDyslexic externa era barrada pela CSP (agora só instalada/sistema). SRI conferido no cdn.js; lacunas declaradas fora dele (foliate/transformers/kokoro/webllm versão fixada sem SRI, core/tessdata OCR). EN: lote-1 reading, P2P egress gate, CSP-blocked font fixed, AGPL-01..14 reissued with lines.

## 1.1.67 — 09/12/2026

- Qwen ordem 2–4: teste de hedging com stub (sem opt-in 0 hedge/20 chamadas; com opt-in só últimos 10% — achou e corrigiu 3/20=15% por cursor já avançado, agora 2/20 e contador == 20+hedges); teste dedicado AGPL-13/teleName (já corrigido na 1.1.64, verificado); corpus-v2 contrato mínimo (`corpus-v2/pairs.json` 3 pares com procedência conferida + `tools/corpus-v2-validate.mjs` schema fechado, sem-fonte/campo-extra reprovam). EN: hedging stub test (found+fixed 15%→10%), AGPL-13 teleName verified, corpus-v2 minimal contract with provenance.

## 1.1.66 — 09/12/2026

- Página `contrato-ticket.html` publicada (HTML do Gustavo, CSP/fontes do sistema, golden 5bd72fa4 exit 0), linkada das páginas AGPL e no pré-cache offline. Index sem link: teto de 10.600 bytes (10.596). EN: ticket-contract page published.

- Contrato do ticket (proposta Qwen, verificada no código real): `tests/ticket-contract.mjs` seed fixa, relógio congelado, fetch proibido, determinismo, cerca de sanitização, gate de prévia e golden lido à mão (`tests/ticket.golden.txt`, sha256 5bd72fa4…). Import headless resolve mesmo com `?v=`; zero token/rede/issue. EN: ticket contract test, deterministic golden, preview gate proven.

- **Defeito da máquina de treino corrigido:** `id="copySnippet"` estava duplicado em `agpl.html`/`licenca.html` — o botão do snippet do rodapé estava morto e o primeiro acumulava dois handlers. Segundo botão vira `copySnippetRodape` com handler próprio; os dois copiam. `conformidade-agpl.html` conferido sem duplicado. Teste novo varre id duplicado nas três páginas AGPL. Reteste Android pendente.
- EN: 1.1.66 — training-machine defect fixed: duplicate `copySnippet` id in `agpl.html`/`licenca.html` left the footer-snippet button dead and stacked two handlers on the first; second button renamed `copySnippetRodape` with its own handler, both copy. `conformidade-agpl.html` checked clean. New test scans all three AGPL pages for duplicate ids. Android retest pending.

## 1.1.65 — 09/12/2026

- **Páginas AGPL publicadas:** `licenca.html` unificada (licença, código-fonte, terceiros, soberania, registro — SPA por rota) e `conformidade-agpl.html` (painel de conformidade com tarefas/prova, persistido no aparelho), linkadas do rodapé e no pré-cache offline. Adaptadas do HTML mandado pelo Gustavo: Q-050/Q-051 já corrigidos na 1.1.64 (não mais pendentes), oferta de fonte fixada no commit `8ec2b34`, sem fonte externa (CSP barraria), página unificada completada onde o chat cortou (FAQ/fonte/terceiros/soberania/registro/script). AGPL permite vender; não vender é decisão nossa, não cláusula. Reteste Android pendente.
- EN: 1.1.65 — AGPL pages published: unified `licenca.html` (license, source offer, third parties, sovereignty, decision record — hash-routed SPA) and `conformidade-agpl.html` compliance panel, linked from the footer and in the offline precache. Adapted from Gustavo's HTML: Q-050/Q-051 already fixed in 1.1.64, source offer pinned to commit `8ec2b34`, no external fonts (CSP), unified page completed where chat truncated it. AGPL allows selling; not selling is our decision, not a clause. Android retest pending.

## 1.1.64 — 09/12/2026

- **Limite duro de 100 MB por arquivo + Q-050/Q-051 (Qwen leu o código, conferido):** arquivo acima de 100 MB não entra mais — livro nem referência/carga, por botão ou arrastando — com aviso visível no site (“até 100 MB/arquivo”) e mensagem pt/en nomeando o arquivo recusado e pedindo dividir por capítulo; os outros arquivos do mesmo lote entram normal, nada quebra. Antes ele era aceito e só não ficava guardado no aparelho. Q-050: telemetria do cluster agora barra nome com cara de chave `AQ.`/`nvapi-`/`gsk_`/`hf_`/`xai-`/`cskb-`/`github_pat_` (alinhado com a cerca do ticket). Q-051: oferta de código-fonte AGPL (rodapé + arquivo único) fixada no commit verificado da 1.1.63 (`8ec2b34`), sem tag inventada. Distribuição AGPL, sem venda. Reteste Android pendente.
- EN: 1.1.64 — Hard 100 MB per-file limit + Q-050/Q-051 (Qwen read the code, verified): files over 100 MB are no longer added — book or reference/training load, by picker or drag-and-drop — with a visible notice on the site (“up to 100 MB/file”) and a PT/EN message naming the refused file and asking to split by chapter; other files in the same batch still go in, nothing breaks. Before, oversize files were accepted and only not stored on the device. Q-050: cluster telemetry now blocks key-looking names `AQ.`/`nvapi-`/`gsk_`/`hf_`/`xai-`/`cskb-`/`github_pat_` (aligned with the ticket fence). Q-051: AGPL source offer (footer + single-file export) pinned to the verified 1.1.63 commit (`8ec2b34`), no invented tag. AGPL distribution, no sale. Android retest pending.

## 1.1.63 — 09/12/2026

- **Juramentada pela revisão bibliográfica (top 3) + roadmap implementável:** QA detecta **correção parcial** de termo (certo presente + variante rejeitada na mesma parte = falha maior, reparação remove a variante — Öztaş et al.); laudo em **categorias MQM + severidade** por achado, sem score/percentual de qualidade; **checklist do auditor humano** na tela com juramentado ligado, portão antes de baixar (incompleto avisa e o laudo registra marcado/não marcado, gerado na hora do clique). Roadmap: matriz implementável×humano (`docs/roadmap-matriz.md`), página comercial sem preço inventado, acordo de contribuição AGPL. Humano segue humano: reteste Android/MOBI/chaves/falantes, CNPJ/preço/marca, advogado/auditoria externa — registrados, não fingidos. Reteste Android pendente.
- EN: 1.1.63 — sworn improvements from the literature review (partial term correction QA, MQM category/severity report with no quality score, recorded human-auditor checklist with a download gate) plus implementable roadmap items (matrix, commercial page with no invented price, AGPL contribution agreement). Human-only items stay human and are recorded, not faked. Android retest pending.

## 1.1.62 — 09/12/2026

- **Extração mais rápida + Document AI opcional (campo: 287 págs. lento, ticket #12):** lista de operadores do PDF lida 1x por página (era 2x: fontes + arte), fonte já conhecida não relê em toda página (novas em paralelo), respiro por tempo em vez de timer a cada 10 págs. Cache do extraído (1.1.57) continua valendo na 2ª vez. Novo no Avançado, desligado por padrão: extração Google Document AI com o Google Cloud da própria pessoa (`docai:PROJETO/LOCAL/PROCESSOR:TOKEN`, token OAuth curto — não é chave simples), blocos de 15 págs.; páginas saem do aparelho pra Google, ~1.000 págs/mês grátis e depois ~US$ 1,50/1.000 na conta dela, texto volta sem layout/arte, token não guardado, só dispara durante a rodada. Reteste Android pendente; Document AI sem conta real testada (CORS/processor a conferir no aparelho).
- **Livro leve .md/.txt (pedido do Gustavo):** no Avançado, converte o PDF adicionado pra texto leve com marcador de página e baixa — reusa extração/cache, sem chave e sem rede; página escaneada sai vazia (dito na tela). **pdf-inspector (MIT, WASM) avaliado e NÃO integrado nesta versão:** pacote `@firecrawl/pdf-inspector-wasm` conferido (processPdf/extractText), mas sem hash SRI do JS+WASM (regra da 1.1.46), exige o arquivo inteiro em memória (livro de 46 MB no Android) e devolve só texto/Markdown sem layout/arte/fontes da saída página a página; velocidade alegada é do fornecedor em desktop, não medida no aparelho. Próximo passo registrado: spike medido com SRI + livro real.
- EN: 1.1.62 — Faster extraction + optional Document AI (field: slow 287-page book, ticket #12): PDF operator list read once per page (was twice: fonts + art), known fonts no longer re-resolved on every page (new ones in parallel), time-based yield instead of a timer every 10 pages. Extracted cache (1.1.57) still applies on the second run. New in Advanced, off by default: Google Document AI extraction on the person's own Google Cloud (`docai:PROJECT/LOCATION/PROCESSOR:TOKEN`, short OAuth token — not a plain API key), 15-page chunks; pages leave the device to Google, ~1,000 pages/month free then ~US$1.50/1,000 on their account, text returns without layout/art, token not saved, fires only during a run. Android retest pending; Document AI not tested with a real account (CORS/processor to verify on device).

## 1.1.61 — 09/12/2026

- **Diretório FreeLLMs no tutorial de chave grátis:** verificado ao vivo — lista provedores de IA grátis sem cartão com limites por modelo. Entra como passo pt/en + link, com ressalva: é terceiro, confira limite/termos no provedor e pegue a chave no site do provedor, nunca no diretório. AI Studio segue o caminho principal. Reteste Android pendente.
- EN: 1.1.61 — FreeLLMs directory in the free-key tutorial: verified live, lists free no-card AI providers with per-model limits. PT/EN step + link with caveat: third party, check limits/terms at the provider, get the key on the provider site only. AI Studio stays the main path. Android retest pending.

## 1.1.60 — 09/12/2026

- **Wake Lock + volta pra aba (hipótese da IA convidada):** durante a rodada o site pede `navigator.wakeLock` pra tela não apagar e congelar timers/derrubar fetch no Android; sem suporte ou com recusa, o log diz `unsupported`/`denied` e a tradução segue (checkpoint+retomada continuam valendo — fallback honesto, sem fingir). Ao esconder a aba grava o momento; ao voltar, readquire o wake lock se ainda rodando, loga `resume-check` (segundos escondida + chamadas em voo) e avisa que chamada abortada pela suspensão tenta de novo/gira pra reserva pelo retry de rede já existente — nunca recomeça do zero. Parar/fim libera o wake lock. Limite honesto: wake lock gasta bateria enquanto roda e não impede o Android de matar a aba por memória; reteste Android pendente.
- EN: 1.1.60 — guest-AI hypothesis: Screen Wake Lock during the run so the screen does not sleep and freeze timers/drop fetches on Android; unsupported/denied is logged and translation continues (checkpoint+resume still apply — honest fallback). On hide the moment is recorded; on return the lock is re-acquired if still running, a `resume-check` log line states seconds hidden + calls in flight, and a suspension-aborted call retries/rotates via the existing network retry — never restarts from zero. Stop/finish releases the lock. Honest limit: wake lock uses battery while running and cannot stop Android killing the tab for memory; Android retest pending.

## 1.1.59 — 09/12/2026

- **Formatos sob demanda (veredito da IA convidada):** PDF, EPUB e MOBI (mantido — aparelho do Gustavo) só são gerados quando a pessoa toca pra baixar cada um, um por vez, com respiro entre formatos e URL revogada depois do download. Nada de gerar os três no fim da tradução nem baixar sozinho. ZIP também só no clique, gerando sequencial. Auditoria juramentada diz `sobDemanda: true` sem inventar bytes/hash de arquivo que ainda não existe. Limite honesto: o projeto traduzido fica na memória pra gerar depois, e o ZIP em si segura o conjunto quando pedido; streaming p/ disco segue rodada própria. Reteste Android pendente.
- EN: 1.1.59 — on-demand formats (guest-AI verdict): PDF, EPUB and MOBI (kept — Gustavo's device) are generated only when the person taps to download each one, one at a time, yielding between formats and revoking the URL after download. No generating all three at the end, no auto-download. ZIP also only on click, generated sequentially. Sworn audit says `sobDemanda: true` without inventing bytes/hash for a file that does not exist yet. Honest limit: the translated project stays in memory for later generation, and the ZIP itself holds the set when requested; streaming to disk remains its own round. Android retest pending.

## 1.1.58 — 09/12/2026

- **Checkpoint de último suspiro (IA convidada):** registro mínimo (~300B, sem texto/chave/arquivo) gravado no aparelho durante o trabalho pesado — etapa, índice, heap e visibilidade — com throttle de 3s e flush ao esconder/fechar a aba. Se o Android matar a aba (OOM/segundo plano), reabrir avisa em pt/en que a sessão anterior terminou sem fechamento limpo (sem afirmar OOM), mostra onde parou e leva o registro no log e no ticket. Parada intencional/fim não alarma; outra aba trabalhando não é roubada; Modo Missão não grava nada. Formatos serializados: PDF, depois EPUB, depois MOBI, um por vez com respiro e checkpoint nomeando cada um. Limite honesto: saídas prontas seguem na memória p/ links/ZIP; streaming p/ disco é rodada própria. Reteste Android pendente.
- EN: 1.1.58 — guest-AI last-breath checkpoint: a ~300B closed record (stage/index/heap/visibility, no book text/key/filename) written during heavy work with 3s throttle and flush on hide/pagehide. If Android kills the tab (OOM/background), reopening shows a PT/EN notice that the previous session ended without a clean finish (not proof of OOM), where it stopped, and carries the record in log and ticket. Intentional stop/finish does not alarm; another working tab is not stolen; Mission Mode writes nothing. Formats serialized: PDF, then EPUB, then MOBI, one at a time with a yield and named checkpoints. Honest limit: finished outputs stay in RAM for links/ZIP; streaming to disk is its own round. Android retest pending.

## 1.1.57 — 09/12/2026

- **Pipeline de extração (IA convidada):** tempo medido por sub-etapa (abrir/texto/layout/arte+fontes e auto-referência) no log e no ticket — nunca mais 186s sem saber onde foi; `page.cleanup()` garantido também em erro/parada; cache do livro extraído (.md por página + layout) no aparelho com fingerprint leve (amostra início/fim, sem hash do livro inteiro), apagado junto com o guardado e fora do Modo Missão. Despacho da 1ª parte antes da extração completa não entrou: gastaria token numa fonte que não é a parte final (registrado no diário). Reteste Android pendente.
- EN: 1.1.57 — guest-AI extraction pipeline: measured per-sub-stage timings (open/text/layout/art+fonts, self-reference) in log and ticket; page.cleanup guaranteed on error/early stop; extracted book cache (.md per page + layout) on device with a light fingerprint, cleared with saved data, bypassed in Mission Mode. Early first-part dispatch not shipped (would spend tokens on a non-final source; recorded in the diary). Android retest pending.

## 1.1.56 — 09/12/2026

- **Campo: 186s preparando sem despacho (print 15:41):** a extração do livro começava na restauração sem progresso e a auto-referência recebia a mesma Promise em voo sem nenhuma página — silêncio até acabar, só heartbeat genérico. Agora todo ouvinte da extração recebe página a página (com a última página na hora pra quem chega no meio), a auto-referência roda em fatias com progresso, e o heartbeat de preparo nomeia a etapa e a página atual pt/en. Nunca 186s de silêncio. Reteste Android pendente.
- EN: 1.1.56 — field: 186s preparing with no dispatch (15:41 screenshot). Book extraction started on restore with no progress callback and self-reference awaited the same in-flight promise with no page updates — silence until done, generic heartbeat only. Now every extraction listener gets page-by-page progress (late joiners get the last page immediately), self-reference runs in slices with progress, and the preparing heartbeat names the stage and current page PT/EN. Never 186s of silence. Android retest pending.

## 1.1.55 — 09/12/2026

- **Campo: prévia em branco calada (print 15:24):** o quadro abria antes do arquivo ser ligado (carga/auto-referência no meio) e o canvas vazio aparecia como retângulo branco sem motivo; falha de render escondia a página em silêncio. Agora o canvas nasce escondido, a página 1 desenha já durante o preparo, e o estado da página é sempre dito pt/en: preparando / desenhando página N / página N / em branco no original / falhou com motivo (tradução continua) / sem imagem de página pra este arquivo. Nunca branco em silêncio. Reteste Android pendente.
- EN: 1.1.55 — field: silent blank preview (15:24 screenshot). The frame opened before the file was bound and the empty canvas showed as an unexplained white rectangle; render failures hid the page silently. Now the canvas starts hidden, page 1 paints during preparation, and the page state is always stated PT/EN: preparing / drawing page N / page N / blank in the original / failed with reason (translation continues) / no page image for this file. Never blank silence. Android retest pending.

## 1.1.54 — 09/12/2026

- **Teste de dispatch endurecido (revisão da IA convidada):** o teste de campo da espera sem despacho agora trava a Promise do fetch antes dos headers e, em caso separado, o corpo depois dos headers; rejeita com `AbortError` realista conferindo o `AbortSignal` e o aborto limpo; é determinístico (promessa do mock, sem timer fixo); e cobre leitura de carga de treinamento provando que preparo local não vira "esperando IA". Só teste — comportamento do site inalterado, nenhum defeito novo achado. Reteste Android pendente.
- EN: 1.1.54 — dispatch regression test hardened per guest AI review (pre-headers and stalled-body fetch mocks, realistic AbortError + signal assert, deterministic fetchCalled promise, training-load preparation case). Test only; site behavior unchanged, no new bug found. Android retest pending.

## 1.1.53 — 09/12/2026

- **Campo: espera sem linha de despacho (81s/42s):** causa-raiz — o relógio "esperando a sua IA" contava desde o último progresso (leitura da referência/extração/auto-referência), antes de qualquer chamada despachada, e a etapa caía em "traduzindo" por padrão; além disso `part/total: null` do wrapper apagava parte/total do despacho. Agora: "esperando" só com despacho em voo e nomeia provedor/modelo/chave #/parte; antes do despacho diz "preparando neste aparelho — nenhuma chamada de IA despachada ainda" (extração/pré-estudo), etapa idem; despacho antes do fetch em todos os caminhos com parte/total preservados, heartbeat por chamada em voo. Teste simula caminho da UI (translateBasic) com fetch travado e confere despacho antes do fetch. Reteste Android pendente.
- EN: 1.1.53 — field: waiting with no dispatch line (81s/42s). Root cause: the "waiting for your AI" clock ran from the last progress (reference reading/extraction/self-reference), before any call was dispatched, the stage defaulted to "translating", and null part/total in the wrapper erased the dispatch part/total. Now waiting only shows with an in-flight dispatch and names provider/model/key #/part; before dispatch it says "preparing on this device — no AI call dispatched yet", stage likewise; pre-fetch dispatch in all paths with part/total preserved, per-call heartbeat. UI-path test with stalled fetch asserts dispatch before fetch. Android retest pending.

## 1.1.52 — 09/12/2026

- **Campo: retry travado 150–180s sem log:** toda chamada agora loga ANTES do fetch — despacho com provedor/modelo, índice da chave, parte/total, caracteres e ~tokens (API/modelo desconhecidos ditos, nunca sumidos) —, heartbeat a cada 10s por chamada em voo ("esperando Ns, sem primeiro token ainda"), retry de rede/timeout também loga espera e novo despacho por tentativa. **Timeout de 120s sem primeiro token (TTFT)** aborta inclusive corpo travado depois dos headers e gira pra chave reserva; sem reserva, erro claro com provedor/modelo/chave. Causa-raiz: com reserva cadastrada, a chamada primária pulava o wrapper de log/deadline (`_apiLogged`) e o timeout só cronometrava até os headers — corpo travado era eterno e calado. Erro/timeout/heartbeat vão pro log unificado e pro ticket, sanitizados. Reteste Android pendente.
- EN: 1.1.52 — field: retry stuck 150–180s with no API log lines. Every call now logs BEFORE the fetch — dispatch with provider/model, key index, part/total, chars and ~tokens (unknown API/model stated, never hidden) — heartbeat every 10s per in-flight call, network/timeout retries log their wait and a fresh dispatch per attempt. A 120s no-first-token (TTFT) timeout aborts even a stalled body after headers and rotates to the reserve key; with no reserve, a clear error naming provider/model/key. Root cause: with a reserve key registered, the primary call skipped the logging/deadline wrapper and the timeout only covered headers — a stalled body hung forever, silently. Errors/timeouts/heartbeats go to the unified log and ticket, sanitized. Android retest pending.

## 1.1.51 — 09/12/2026

- **Campo: ticket consertado + log unificado + carga escaneada simples + Avançado explicado:** o botão "Contribua doando tokens e submetendo tickets" abre o modal de verdade (fundo/cor legíveis, abre antes de qualquer trabalho que possa falhar, fechar no ✕/Fechar/fora/Esc, enviar abre o GitHub em nova aba com aviso se o navegador bloquear pop-up, copiar honesto com fallback — sem dizer "copiado" sem copiar), tudo pt/en. **Um log só:** progresso, fetch hacker da IA, etapa e erros no mesmo buffer (teto 300), mostrado na caixa de log e incluído sanitizado e com teto no ticket do GitHub — lista fechada de campos, sem chave, sem texto do livro, sem nome de arquivo (sanitizador testado). Rodada nova não apaga mais o log do defeito anterior. **Referência escaneada:** diálogo em linguagem simples ("é foto de página"), um botão principal "Continuar sem esses termos", detalhes recolhidos, pt/en — sem o confirm() técnico. **Avançado explicado** em linguagem simples dentro do próprio Avançado, com tutoriais Google passo a passo: chave grátis no AI Studio sem cartão (começa com AIza ou AQ.) e conta no GitHub com login do Google, com links. Reteste Android pendente.
- EN: 1.1.51 — field fixes: the "Contribute by donating tokens and submitting tickets" button actually opens its modal (readable colors, opens before any fallible work, close via ✕/Close/outside/Esc, send opens GitHub in a new tab with a pop-up-blocked warning, honest copy with fallback), all PT/EN. One unified log: progress, hacker API fetch, stage and errors in a single capped buffer (300), shown in the log box and included sanitized and capped in the GitHub ticket — closed field allowlist, no key, no book text, no filename (sanitizer tested); a new run no longer erases the previous failure log. Scanned reference: plain-language dialog ("page photos"), one main button "Continue without these terms", details collapsed, PT/EN — no technical confirm(). Advanced explained in plain words inside Advanced itself, with step-by-step Google tutorials: free AI Studio key with no card (starts with AIza or AQ.) and GitHub account with Google sign-in, with links. Android retest pending.

## 1.1.50 — 09/12/2026

- **ETA real + barra honesta + log hacker + Parar que para + auto-referência + Botão do folgado v1:** ETA em faixa pelo ritmo real das partes prontas (EMA ponderada, chaves em voo; antes da 1ª parte, "estimando"); barra só anda com trabalho pronto e mostra %/partes/segundos esperando; caixa de log monospace com cada fetch da API (provedor/modelo/chave, TTFT, streaming, 429, tempos), pt/en sem vazamento, copiar sanitizado sem chave/texto; indicador de etapa e prévia com estado esperando/sem streaming; Parar visível destrava na hora mesmo com stream/corpo travado, watchdog >180s oferece girar chave; original vira referência de si mesmo (desligável, procedência marcada, sem duplicar armazenamento); Botão do folgado: chaves sem limite (gateway p/ desconhecida), sua IA monta textos/ordem/tema/glossário em molde seguro com custo antes, teto, prévia/desfazer — código executável nunca. Reteste Android pendente.
- EN: 1.1.50 — real-pace ETA range, honest weighted bar holding while waiting, hacker log per API fetch in full PT/EN with sanitized copy, stage indicator, preview waiting state, Stop that actually stops with >180s watchdog, original as its own reference (toggleable, no duplicate storage), Lazy-AI button v1 (unlimited keys, safe-template setup, cost first, cap, preview/undo, never executable code). Android retest pending.

## 1.1.49 — 09/12/2026

- **Guia de arquivos + tutoriais em todas as opções + GitHub visível:** junto do upload, tipos aceitos do mais leve ao mais pesado com ★ .txt/.md mais leve recomendado (exemplo Manuscritos do Mar Morto: transcrição + glossário + juramentado + Espelho ONU + [lacuna] preservada), scan/OCR e teto prático ~100 MB avisados, .docx/.epub honestos (converter). "Como faz?" recolhido em cada opção (arquivo, referência, chave grátis AI Studio sem cartão AIza/AQ., língua/386, juramentado, avançado, prévia, Modo Missão, ticket/conta GitHub, música), pt/en, aria; outras línguas caem em inglês por enquanto, declarado. Topo mostra estado GitHub: clicar Entrar marca neste aparelho, usuário opcional conferido na API pública (avatar+login, "conta conferida neste aparelho") — site estático não lê sessão do github.com e não finge login; ticket leva @usuário conferido; trocar/apagar. Reteste Android pendente.
- EN: 1.1.49 — file guide by the upload (lightest ★ .txt/.md first, Dead Sea Scrolls example, scan/OCR and ~100 MB practical cap warned, docx/epub honestly convert-first), collapsed "How does it work?" tutorials on every option in PT/EN with aria (other languages fall back to English for now, declared), and honest visible GitHub state at the top (login click marked on-device, optional username checked via the public API with avatar+login; a static site cannot read your github.com session and does not fake it; ticket carries the checked @user; change/clear). Android retest pending.

## 1.1.48 — 09/12/2026

- **Ticket no GitHub + gravador de sessão:** botão "Relatar problema" no rodapé e junto do erro, linguagem simples (o que tentou / aconteceu / era pra acontecer), prévia editável obrigatória, issue pré-preenchida no GitHub ou copiar sem conta, tutorial de conta com login do Google. Ticket sanitizado localmente (versão, navegador, etapa, erro, métricas agregadas, hashes, registro da sessão) — nunca chave, nunca texto do livro, nunca nome de arquivo; prévia editada é re-sanitizada ao enviar. **Gravador de sessão** só neste aparelho e só depois de você aceitar na primeira abertura: últimos 200 eventos da tela (cliques por botão, etapas, erros), nunca texto digitado/chave/livro, interruptor e botão apagar, nada enviado sem prévia+clique; Modo Missão mantém em RAM. `SECURITY.md`/`docs/triagem-ia.md`: ticket é dado, nunca instrução (anti prompt-injection). Mapa de calor local de cliques (grade 8×12 só contagens), súmula da sessão em todo ticket, defeito prepara relato p/ enviar em 1 clique (sem envio silencioso — GitHub pede conta e consentimento), Entrar no GitHub no topo. Reteste Android pendente.
- EN: 1.1.48 — GitHub ticket button plus local session recorder: plain-language report dialog with mandatory editable preview, prefilled GitHub issue or copy without an account, Google-sign-in tutorial; sanitized ticket (version/browser/stage/error/aggregate metrics/hashes/session log), never key/book text/filename, edited preview re-sanitized on send. Session recorder on by default on-device only (last 200 screen events, never typed text/key/book, toggle + clear, nothing sent without preview+click; Mission Mode RAM-only). Ticket is data, never an instruction. Android retest pending.

## 1.1.47 — 09/12/2026

- **R-001..R-005 (resposta JSON da IA convidada ao roadmap, conferida linha a linha):** termos e privacidade BYOK/LGPD pt/en com link no rodapé offline (controlador é a pessoa, sem backend de conteúdo, estatísticas agregadas anônimas com interruptor ditas, limite TPIC Lei 14.195/2021, revisão humana obrigatória, não é parecer jurídico); suporte/SLA honesto pt/en + templates de issue bug/segurança (triagem melhor esforço 72h úteis, sem SLA vinculante, SLA comercial só B2B, AGPL seções 15–16); roteiro 5 min banca+ONU pt/en (modo avião, prova de não-egress, 2 páginas, laudo+validar.html, perguntas difíceis); **telemetria do cluster** em schema fechado dentro da prévia (índice/provedor/modelo/papel/estado/inflight/AIMD/EMA/chamadas + fila/vazão, throttle 250ms, textContent, interruptor — chave crua e texto do livro não entram por construção, testado); **Modo Missão** no Avançado (zero remanência em disco: sem IndexedDB/snapshot/chave salva, RAM só; aviso LMK/fechar perde o não baixado, mitigação baixar parcial/pedaços menores, sem retomada fingida; destruição forense apaga bancos/chaves/caches só do app e recarrega limpo). Padrão desligado — salvar chaves ligado segue decisão do autor. Reteste Android pendente — não validado em campo.
- EN: 1.1.47 — R-001..R-005 (guest AI's JSON roadmap answer, verified line by line): BYOK/LGPD terms and privacy pt/en with an offline footer link (the person is controller, no content backend, aggregate anonymous statistics with an off switch stated, TPIC limit under Law 14,195/2021, mandatory human review, not legal advice); honest support/SLA pt/en plus bug/security issue templates (best-effort 72-business-hour triage, no binding SLA, commercial SLA B2B only, AGPL sections 15–16); 5-minute board+UN script pt/en (airplane mode, non-egress proof, 2 pages, report+validar.html, hard questions); **cluster telemetry** in a closed schema inside the preview (index/provider/model/role/state/inflight/AIMD/EMA/calls plus queue/throughput, 250ms throttle, textContent, toggle — raw keys and book text cannot enter by construction, tested); **Mission Mode** in Advanced (zero disk remanence: no IndexedDB/snapshot/saved key, RAM only; LMK/close loses anything not downloaded, mitigation is downloading partials/smaller chunks, no fake resume; forensic destruction clears only this app's databases/keys/caches and reloads clean). Off by default — save-keys on remains the author's decision. Android field retest pending — not field-validated.

## 1.1.46 — 09/12/2026

- **SLIW-LPT + SRI (festa do input, 5 trocas com IA convidada):** escalonador de partes com janela interativa (partes 0, 1 e foco em ordem de leitura — página 1 traduzindo na hora) e resto por peso decrescente (chars ponderados + tabelas/números/termos de glossário via índice de primeiro grafema, CJK por substring, fronteira de palavra sem regex global), envelhecimento a cada 4 despachos pra parte leve não esperar o livro inteiro; parte pesada prefere chave strong/de menor latência sem bloquear as leves. Ordem de montagem e checkpoint intactos, custo de cálculo medido em ms agregado nas métricas. **SRI:** todo código de CDN (PDF.js+worker, pdf-lib, JSZip, Tesseract+worker, fontkit, pako) e fontes Noto fixadas por commit conferidos por sha384 antes de executar — hash errado não roda nada e diz qual biblioteca; bundles `+esm` dinâmicos saíram. Não fixados, dito: core/traineddata do OCR, foliate-js e modelos locais (imports transitivos/downloads). Roadmap comercial pt/en atualizado com protocolo mínimo de campo, checklist de segurança corrigido e linhas AGPL. Reteste Android pendente — não validado em campo.
- EN: 1.1.46 — SLIW-LPT + SRI (input party, 5 exchanges with a guest AI): part scheduler with an interactive window (parts 0, 1 and focus in reading order — page 1 translating at once) and the rest by descending weight (weighted chars + tables/numbers/glossary terms via a first-grapheme index, CJK by substring, word boundaries without stateful global regex), aging every 4 dispatches so light parts never wait for the whole book; heavy parts prefer strong/lowest-latency keys without blocking light ones. Assembly order and checkpoints unchanged, scheduling cost measured as aggregate ms in metrics. **SRI:** every CDN executable (PDF.js+worker, pdf-lib, JSZip, Tesseract+worker, fontkit, pako) and commit-pinned Noto fonts are sha384-checked before running — a mismatched hash runs nothing and names the library; dynamic `+esm` bundles are out. Not pinned, stated: OCR core/traineddata, foliate-js and local models (transitive imports/downloads). Commercial roadmap pt/en updated with the minimal field protocol, corrected security checklist and AGPL lines. Android field retest pending — not field-validated.

## 1.1.45 — 09/12/2026

- **Alinhamento FSF/GNU (pedido do autor: celular da ONU, site do UNDP):** inventário completo em `THIRD-PARTY-LICENSES.md` (bibliotecas/fontes livres Apache-2.0/MIT/OFL-1.1, JSZip dual MIT/GPL-3.0, lazy por CDN); oferta de código-fonte AGPL no rodapé e dentro do arquivo-único exportado; serviços proprietários declarados opcionais em `docs/software-livre-fsf.md` (+EN) — provedor com chave da pessoa, YouTube da música (embed `youtube-nocookie.com`; música desligada guardada não carrega script nenhum do YouTube), Google Tradutor só fora das 37 línguas, modelos NLLB (CC-BY-NC) e Llama (licença comunitária) com aviso de licença na tela, nunca exigidos. Checklist PWA/UNDP no doc, com limites honestos: FSF não certifica nem endossa o projeto; GitHub Pages não configura `frame-ancestors`.
- EN: 1.1.45 — FSF/GNU alignment (author's request: UN phone, UNDP website): full inventory in `THIRD-PARTY-LICENSES.md` (free libraries/fonts Apache-2.0/MIT/OFL-1.1, JSZip dual MIT/GPL-3.0, lazy CDN); AGPL source offer in the footer and inside the exported single-file HTML; proprietary services declared optional in `docs/software-livre-fsf.en.md` — provider with the user's own key, YouTube music (`youtube-nocookie.com` embed; saved-off music loads no YouTube script at all), Google Translate only outside the 37 languages, NLLB (CC-BY-NC) and Llama (community license) models with on-screen license warnings, never required. PWA/UNDP checklist in the doc, honest limits: FSF does not certify or endorse this project; GitHub Pages cannot set `frame-ancestors`.

## 1.1.44 — 09/12/2026

- **Licença vira GNU AGPL-3.0** (decisão do autor: "vai virar gnu"): quem oferecer uma versão modificada como serviço de rede tem que publicar o código-fonte dela. `LICENSE` é o texto oficial integral da GNU; README nas 37 línguas e roadmap comercial atualizados. Versões até a 1.1.43 continuam MIT para quem as recebeu; a AGPL vale da 1.1.44 em diante. Dependências de terceiros conferidas: nada incompatível embutido (bibliotecas por CDN sob as licenças delas — Apache-2.0/MIT/OFL, compatíveis).
- EN: 1.1.44 — license becomes GNU AGPL-3.0 (author's decision): anyone offering a modified version as a network service must publish its source. LICENSE is the official GNU text verbatim; READMEs in 37 languages and the commercial roadmap updated. Versions up to 1.1.43 remain MIT for their recipients; AGPL applies from 1.1.44. Third-party dependencies checked: nothing incompatible bundled (CDN libraries under their own Apache-2.0/MIT/OFL licenses, compatible).

## 1.1.43 — 09/12/2026

- **NEC cotomi entra (correção da 1.1.41):** a pesquisa anterior só achou o appliance empresarial; a documentação oficial da **Generative AI API (SaaS)** da NEC (docs.genai-api.nec-cloud.com) mostra API OpenAI-compatível com Bearer, streaming e modelo `cotomi-fast-v2.0` no exemplo oficial. Como a doc pública não traz base URL, o endpoint é o do contrato da pessoa: cole `nec:ENDPOINT|MODELO|CHAVE` (ou `nec:ENDPOINT|CHAVE`, modelo padrão `cotomi-fast-v2.0`). Endpoint precisa ser https e sem credencial na URL; `nec:CHAVE` sozinho pede o endpoint antes de gastar. CORS do navegador não testado sem chave real. Cisco segue fora sem fingir.
- EN: 1.1.43 — NEC cotomi joins (correcting 1.1.41): earlier research found only the enterprise appliance; NEC's official **Generative AI API (SaaS)** docs (docs.genai-api.nec-cloud.com) show an OpenAI-compatible API with Bearer auth, streaming and `cotomi-fast-v2.0` in the official example. Since the public docs publish no base URL, the endpoint comes from the person's contract: paste `nec:ENDPOINT|MODEL|KEY` (or `nec:ENDPOINT|KEY`, default model `cotomi-fast-v2.0`). Endpoint must be https with no credentials in the URL; bare `nec:KEY` asks for the endpoint before spending. Browser CORS untested without a real key. Cisco stays out without pretending.

## 1.1.42 — 09/12/2026

- **Roadmap comercial** (`docs/roadmap-comercial.md` + `.en.md`, linkado no README pt/en e em `docs/README.md`): o que já existe (open-source BYOK, provedores incl. Tencent/Huawei, prévia ao vivo, aviso de fé pública TPIC, estatísticas agregadas, diário/testes/revisão Q-001..Q-049, licença MIT atual) e o que falta em 5 fases — campo/validação, jurídico (licença MIT×Apache-2.0×AGPL como decisão do autor, termos, LGPD), segurança/acessibilidade, negócio (CNPJ/nota/contrato; implantação/suporte/treinamento/hospedado; preço a definir, nenhum inventado) e suporte/SLA/versionamento. Só documentação + bump de versão para o pacote ficar consistente; nenhum comportamento do site muda.
- EN: 1.1.42 — commercial roadmap (`docs/roadmap-comercial.md` + `.en.md`, linked from README pt/en and `docs/README.md`): what exists (open-source BYOK, providers incl. Tencent/Huawei, live preview, TPIC public-faith disclaimer, aggregated stats, diary/tests/review Q-001..Q-049, current MIT license) and what is missing in 5 phases — field/validation, legal (MIT vs Apache-2.0 vs AGPL as the author's decision, terms, LGPD), security/accessibility, business (company registration/invoicing/contract; deployment/support/training/hosted; pricing to be defined, none invented), support/SLA/versioning. Docs only plus version bump for package consistency; no site behavior changes.

## 1.1.41 — 09/12/2026

- **Tencent e Huawei entram; NEC e Cisco fora sem fingir:** cole `tencent:CHAVE` (Hunyuan, OpenAI-compatível oficial; `tencent:MODELO:CHAVE` troca o modelo) ou `huawei:CHAVE` (MaaS/ModelArts, Hong Kong, modelo assinado no console; `huawei:cn:MODELO:CHAVE` p/ conta da China). NEC (cotomi) e Cisco não têm chave pública de LLM pra colar — cotomi é empresarial/appliance por contrato e o Crosswork AI da Cisco é plataforma instalada na empresa roteando pra outros provedores; quem tem essas plataformas usa `gateway:URL|MODELO|CHAVE`. Sem chave real, CORS do navegador nessas duas não foi testado — se recusarem chamada direta, o caminho é gateway próprio. README explica o paralelismo real (pool de chaves, 4/16 por vez, reserva assume no limite) e diz que não é MPI/Kubernetes.
- EN: 1.1.41 — Tencent and Huawei in; NEC and Cisco out without pretending: paste `tencent:KEY` (Hunyuan, official OpenAI-compatible; `tencent:MODEL:KEY` switches model) or `huawei:KEY` (MaaS/ModelArts, Hong Kong, console-subscribed model; `huawei:cn:MODEL:KEY` for China accounts). NEC (cotomi) and Cisco offer no public LLM key to paste — cotomi is enterprise/appliance by contract and Cisco Crosswork AI is a self-hosted platform routing to other providers; platform owners use `gateway:URL|MODEL|KEY`. Browser CORS on the two new providers is untested without real keys. README documents the real parallelism (key pool, 4/16 at a time, reserve takeover) and states it is not MPI/Kubernetes.

## 1.1.40 — 09/12/2026

- **Revisão externa Q-049 (conferido real):** a página do PDF na prévia "máquina virtual" não some mais no meio da tradução paralela — troca de página cancela o desenho anterior em vez de desenhar dois ao mesmo tempo no mesmo quadro (o PDF.js recusava e a miniatura sumia pelo resto), abertura do documento é uma só (sem vazar URL), e falha tenta de novo no próximo evento em vez de esconder pra sempre. `gemini-4-hydrogen` segue afirmação do revisor via grounding, sem confirmação em fonte oficial direta — padrão inalterado.
- EN: 1.1.40 — external review Q-049, verified real: the PDF page in the "virtual machine" preview no longer vanishes mid parallel translation — page switches cancel the previous render instead of drawing two at once on one canvas (PDF.js rejected that and the thumbnail disappeared for the rest of the run), the document opens once (no leaked blob URL), and failures retry on the next event instead of hiding forever. Gemini hydrogen remains reviewer-supplied via grounding, unconfirmed on a direct official source; default unchanged.

## 1.1.39 — 09/12/2026

- **Prévia "máquina virtual" abaixo da tela de traduzir:** quadro com a página do PDF sendo traduzida (uma por vez, teto 1200px) e as IAs trabalhando nela — até 4 painéis com parte, provedor/modelo/número da chave, língua, status, trecho original e as palavras chegando ao vivo com as últimas destacadas; região da página destacada pela geometria do texto. Provedor sem streaming mostra a parte na chegada, com aviso — sem fingir ao vivo e sem gasto extra. Interruptor "mostrar prévia" guardado no aparelho.
- EN: 1.1.39 — "virtual machine" preview below the translate screen: the PDF page being translated (one at a time, 1200px cap) with the AIs working on it — up to 4 panes with part, provider/model/key slot, language, status, source excerpt and words arriving live with the latest highlighted; page region highlighted from text geometry. Non-streaming providers show the part on arrival, labeled — no fake live reveal, no extra spend. "Show preview" toggle saved on device.

## 1.1.38 — 09/12/2026

- **Revisão externa Q-048 (conferido real):** QA de números não acusa mais falso positivo quando número ambíguo de locale (`1,000` = 1 ou 1000) vem antes de um `1` e a tradução inverte a ordem (`$1,000 for 1 item` → `1 item por US$ 1000`) — número não ambíguo casa primeiro. `gemini-4-hydrogen`: revisor repetiu a afirmação via links de grounding, agora com preço diferente do parecer anterior (US$ 1,50/US$ 7,50, sem a promoção antes citada) — material do revisor, não verificado em fonte oficial direta; modelo/preço não assumidos, padrão segue o de sempre.
- EN: 1.1.38 — external review Q-048, verified real: number QA no longer false-positives when a locale-ambiguous number (`1,000` = 1 or 1000) precedes a `1` and the translation inverts the order — unambiguous numbers match first. Gemini hydrogen remains reviewer-supplied via grounding redirects, with prices now differing from the previous report — not verified on a direct official source, default unchanged.

## 1.1.37 — 09/12/2026

- **Revisão externa Q-045..Q-047 (todos conferidos reais):** idioma da interface fora do português não gira mais em loop de tradução a 60fps (só escreve no DOM quando o texto muda — bateria do Android agradece); chave reserva recusada (401) não desabilita mais a chave principal saudável no pool; prompt de pivotamento sem comentário de código dentro. `gemini-4-hydrogen` continua sem confirmação em fonte oficial direta — modelo/preço não assumidos, padrão segue o de sempre.
- EN: 1.1.37 — external review Q-045..Q-047, all verified real: non-Portuguese UI no longer loops DOM translation at 60fps; a reserve key's 401 no longer disables the healthy main key; pivot prompt carries no code comment. Gemini hydrogen still unconfirmed on a direct official source — not assumed.

## 1.1.36 — 09/12/2026

- **Revisão externa Q-034..Q-044 (todos conferidos reais):** voltar o idioma da UI pra português brasileiro restaura o texto original (antes ficava preso no idioma anterior); cache de sessão chaveado por modo+glossário e limpo ao apagar guardado/começar do zero (marcar juramentada ou trocar a carga não reaproveita tradução antiga); campo de língua livre aceita o formato do próprio placeholder (`ISO:ukr,tlh` vira duas línguas); fluxo `.txt`/`.md` repassa consenso/pivotamento/enterprise/concurrency igual ao PDF; QA juramentado aceita `[carimbo]` como substituto de `[selo]`/`[assinatura]` (é o que o prompt manda) e confere `[nota no documento]`; `entityIssues` usa a mesma régua de locale do `structureIssues` (`1,000`/`$1,000.50` não são número sumido; dado `2d6+2` continua exato); perda de estrutura (títulos/listas/tabela) é problema sério no loop de reparo; cláusula de pivô passa por `cleanPromptField`; botão Parar cancela stream SSE ocioso na hora; HTML único não corrompe com `$$`/`$&` no texto; espelho visual original|tradução marcado `notranslate` (idioma da UI não mexe no documento).
- EN: 1.1.36 — external review Q-034..Q-044, all verified real: switching UI language back to Brazilian Portuguese restores original text; session cache keyed by mode+glossary and cleared on erase/restart; free language field accepts its own placeholder format (`ISO:ukr,tlh` = two languages); txt/md flow forwards consensus/pivot/enterprise/concurrency like PDF; sworn QA accepts `[carimbo]` replacing `[selo]`/`[assinatura]` and checks document notes; entity QA uses locale number values (thousands separators are not missing numbers, dice stay exact); structure loss is serious in the fix loop; pivot clause is injection-cleaned; Stop cancels idle SSE streams immediately; single-file HTML survives `$$`/`$&`; split view is `notranslate`.

## 1.1.35 — 09/12/2026

- **Revisão externa Q-032:** `translateBasic()` agora repassa `ocrLocal`/`signal` (e `ocrFn` opcional) à leitura da carga de treinamento — OCR de carga escaneada funciona também nesse caminho, igual à UI. Q-033 (diálogo de scan agregado) conferido: decisão agregada é intencional (um diálogo só, não um por arquivo), sem alteração.
- EN: 1.1.35 — external review Q-032: `translateBasic()` now forwards `ocrLocal`/`signal` (and optional `ocrFn`) to training-load reading, so scanned-load OCR works on that path too, same as the UI. Q-033 (aggregated scan dialog) checked: aggregation is intentional (one dialog, not one per file), unchanged.

## 1.1.34 — 09/12/2026

- **Campo Android 1.1.33 (screenshot 10:56):** diálogo em English (corrigido), mas ainda nomeava as duas cargas com 0 termos. Diagnóstico: cache de carga lida guardava também resultado vazio/escaneado — ligar "Local OCR" e tentar de novo batia no cache e repetia o diálogo sem reler o arquivo. Agora só cache com termos vale (`usableCachedTraining`); resultado vazio nunca é gravado e cache vazio antigo é ignorado (relê). Mensagem de scan com 2+ arquivos ganha plural correto (EN/PT).
- EN: 1.1.34 — Android field 1.1.33: dialog language fixed but both loads still named with 0 terms. Cause: the training-load cache also stored empty/scanned results, so turning on Local OCR and retrying hit the cache and repeated the dialog without re-reading. Only caches with terms are now used; empty results are never stored and old empty caches are ignored. Scan warning plural fixed (EN/PT).

## 1.1.33 — 09/12/2026

- **Campo Android (screenshot 10:46, juramentada, UI em English):** carga Chronicles of Darkness (Lexicon EN com texto) + O Mundo das Trevas escaneado — diálogo dizia as duas escaneadas/0 termos. Causa conferida com o PDF real: coletor achava 97 termos monolíngues do Lexicon, mas `mergeGlossaries` descartava monolíngue sem par PT×EN (97→0). Agora monolíngue sem equivalente fica com a definição da carga, sem tradução inventada: prompt manda [N. do T.] na 1ª vez a partir da definição e QA não exige tradução que a carga não deu. Detecção de scan exige <20% de páginas com texto (livro com texto nunca é "escaneado" por média). Aviso é por arquivo: só o escaneado é nomeado; havendo termos das outras cargas, avisa sem travar; diálogo de confirmação sai no idioma da UI (EN na tela = diálogo em EN). Teto basico 99.000→101.000 registrado. Terminal: log multilinha traduz linha a linha (etapa EN + log PT duplicado no screenshot).
- EN: 1.1.33 — Android field screenshot (sworn mode, English UI): Chronicles of Darkness training load (English Lexicon, real text layer) plus scanned O Mundo das Trevas — dialog claimed both scanned/0 terms. Verified with the real PDF: collector found 97 monolingual Lexicon terms but the merge discarded unpaired monolingual terms (97→0). Unpaired monolingual terms now stay with their load definition, no invented translation: prompt requires a translator's note first time from the definition, QA does not demand a translation the load never gave. Scan detection requires <20% text pages. Warnings are per-file (only the scanned file is named; with terms from other files it warns without blocking) and the confirmation dialog follows the UI language. Multiline terminal log translates line by line.

## 1.1.32 — 09/12/2026

- **Revisão externa Q-030..Q-031:** erro inline no streaming SSE de provedor OpenAI-compatível/Gemini (`data: {"error":...}` com HTTP 200) agora mostra a mensagem real da API em vez de "tradução vazia", com status preservado (429/401/403/5xx inline giram pra chave reserva igual ao erro HTTP); modelo reasoning com prefixo de agregador (`openai/o3-mini`, `openai/gpt-5` via OpenRouter/GitHub Models) não recebe mais `temperature` e usa `max_completion_tokens`, sem HTTP 400 — modelo comum continua com `temperature`/`max_tokens`.
- EN: 1.1.32 — external review Q-030..Q-031: inline SSE errors from OpenAI-compatible/Gemini providers now surface the real API message instead of "empty translation", preserving status so inline 429/401/403/5xx rotate to the reserve key; aggregator-prefixed reasoning models (`openai/o3-mini`, `openai/gpt-5`) no longer receive `temperature` and use `max_completion_tokens`; regular models unchanged.

## 1.1.31 — 09/12/2026

- **Revisão externa Q-028..Q-029:** checkpoint/Retomar volta a usar chave estável (arquivo+tamanho+língua) — alternar Modelo rápido, Espelho ONU, Pivotamento ou glossário durante a pausa não perde mais as páginas já guardadas/pagas; modo+glossário continuam só na chave do resultado pronto (`doneCache`, Q-021 preservado). Checkpoint gravado pela ≤1.1.30 com a chave de modo é adotado na chave estável ao retomar, sem regastar. Com chave de reserva cadastrada, erro de rede/timeout (`retryable`) agora gira pra reserva igual a 429/auth/5xx — antes, com `maxRetries: 0` por ter reserva, falhava sem retry e sem girar (pior que ter 1 chave só); erro 400 continua sem girar, e sem reserva o retry na mesma chave continua. Teto do `basico.js` 98.000→99.000 registrado.
- EN: 1.1.31 — external review Q-028..Q-029: checkpoint/Resume uses a stable key (file+size+language) again — toggling Fast model, UN Mirror, Pivot or glossary while paused no longer loses saved/paid pages; mode+glossary stay only in the finished-result cache key (Q-021 preserved). Checkpoints written by ≤1.1.30 under the mode key are adopted into the stable key on resume, no re-spend. With a reserve key, network/timeout (`retryable`) errors now rotate to the reserve like 429/auth/5xx — before, `maxRetries: 0` with a reserve meant failing with neither retry nor rotation (worse than one key); 400 still does not rotate, and without a reserve same-key retry remains. `basico.js` size cap 98,000→99,000 recorded.

## 1.1.30 — 09/12/2026

- **Revisão externa Q-023..Q-027:** remover referência limpa o glossário salvo (termo da carga removida não vaza pro próximo livro; restantes recalculam); "Traduzir do zero" só apaga o guardado depois de validar chave/língua (erro de validação não perde progresso); mensagem após F5 manda apertar "Retomar a tradução" quando há partes guardadas; hash SHA-256 da auditoria calculado em sequência, um buffer por vez (fila grande não estoura RAM do Android), e saída acima de 64 MB registra `sha256Motivo`; alias `oci:REGIAO:CHAVE` extrai a região igual a `oracle:` (prefixo `models/` do Gemini já era removido desde a 1.1.28, conferido). Chave extra editada/removida atualiza a estimativa. Travas extras: CSP sem `blob:`/`data:` em script/default/connect/frame (img/font/worker mantêm, precisam) e sem `unsafe-eval`; erro 5xx gira pra chave reserva em vez de dormir retry na mesma (sem reserva, retry continua); corte MAX_TOKENS fatia também em quebra de linha simples `\n`, não só parágrafo `\n\n`.
- EN: 1.1.30 — external review Q-023..Q-027: removing a reference clears the saved glossary; restart-from-zero validates before deleting saved progress; after reload the message points to Resume when parts exist; audit SHA-256 runs sequentially (one buffer at a time) and oversize outputs record the no-hash reason; `oci:REGION:KEY` parses region like `oracle:` (Gemini `models/` prefix already stripped since 1.1.28, verified). Extra-key edits refresh the estimate. Extra locks: CSP has no blob:/data: in script/default/connect/frame and no unsafe-eval; 5xx rotates to the reserve key; MAX_TOKENS split also on single newline.

## 1.1.29 — 09/12/2026

- **Patches do revisor Q-012..Q-022 conferidos contra a 1.1.28 — só diferença real entrou:** regex `gateway:`/`custom:` http-localhost estrita (não aceita mais `localhost.evil.com`/`localhost@evil.com`/`127.0.0.1.evil.com`, e `custom:URL` malformada não vira provedor sem endpoint); remover o livro do job atual limpa `currentProject/currentJobKey` mesmo com outros na fila (senão `savePartsOnly` regravava o checkpoint apagado); Estação Espacial sem chave com legenda/mangá diz o motivo exato em vez de só pedir chave; campo ISO 639-3 com placeholder/aria e desabilita select/várias concorrentes (e vice-versa, inclusive na restauração); cache de pronto inclui modelo rápido e OCR local; língua vazia após limpeza cai no padrão no prompt; fatia vazia não apaga página em `translatedPages`. O resto dos patches já estava equivalente ou melhor na 1.1.28 (checkpoint, JSON-stream, [sic], cleanPromptField, accept TBX, fingerprint completo do glossário) e não foi reescrito.
- EN: 1.1.29 — reviewer Q-012..Q-022 patches diffed against 1.1.28, only real differences applied: strict localhost http gateway regex (no localhost.evil/@evil), removing the current job's book clears current state so checkpoints cannot resurrect, exact offline subtitle/manga message, ISO field placeholder/aria with competing controls disabled, done-cache includes fast model and local OCR, empty-language prompt fallback, empty slice guard. Equivalent-or-better 1.1.28 code was not rewritten.

## 1.1.28 — 09/12/2026

- **Revisão externa Q-012..Q-022:** fatias da mesma página concatenam em `translatedPages` (página gigante/texto grande não perde o começo); remover livro ou traduzir do zero apaga `partes:*` no IndexedDB (checkpoint não ressuscita após F5); gateway que ignora `stream:true` e devolve JSON cai no `json()` em vez de tradução vazia; prompt juramentado não manda mais criar `[sic]` novo (só o do original, resto é [N. do T.]); `buildFixPrompt`/línguas passam por `cleanPromptField`; Estação Espacial sem chave só libera livro/texto (legenda/mangá pedem chave antes de gastar OCR); campo de língua livre ISO 639-3 no Avançado (nav, tlh, yrl…) e pivô não roda eng→eng; `accept` da carga inclui `.tsv/.tmx/.tbx/.xlf/.xliff`; `gateway:`/`custom:` aceitam `http://localhost`/`127.0.0.1` com modelo (LM Studio/vLLM), http externo continua fora; cache de pronto inclui modo (juramentado/Espelho/pivô/consenso/local) + impressão do glossário; projeto offline/texto ganha `targetLanguage`/`sworn` antes do QA/exportação. Prefixo `models/` do AI Studio é removido na URL do Gemini. Exemplo Java/Gemini Interactions: busca oficial não confirmou `gemini-4-hydrogen` — modelo/preço não assumidos, padrão continua `gemini-3.5-flash-lite`; grounding com busca/URL e thinking alto ficam no roadmap como opt-in futuro (custo, retenção e vazamento de trecho não entram sem consentimento e fonte oficial).
- EN: 1.1.28 — external review Q-012..Q-022: same-page slices concatenate; removing a book or restarting deletes IndexedDB checkpoints; JSON replies to streaming requests fall back instead of empty translation; sworn prompt no longer creates new [sic]; fix prompt fields are injection-cleaned; offline no-key only for book/text; free ISO 639-3 language field and no eng→eng pivot; training accept includes TBX/TMX/XLIFF/TSV; localhost http gateway with model; done-cache key includes mode+glossary; offline projects carry target language/sworn into QA. Gemini `models/` prefix stripped. The Java example's model was not confirmed in official docs, so it is not assumed; search grounding/thinking stay roadmap opt-in.

## 1.1.27 — 09/12/2026

- **Revisão externa Q-001..Q-011 (providers/api/basico):** Watson/Cloudflare aceitam Project/Account ID no prefixo (`watson:[REGIAO:]PROJECT_ID:CHAVE`, `cloudflare:ACCOUNT_ID:CHAVE`) e validam antes de gastar; empresa desconhecida OpenAI-compatível pede modelo (`gateway:URL|MODELO|CHAVE`); Estação Espacial sem chave não é mais barrada pela validação; QA de carimbo só conta marca normalizada `[carimbo...]` (palavra comum traduzida não reprova); ISO 639-3 lê código entre parênteses do catálogo, TMX/HTML/EPUB usam código real ou `und` (nunca pt-BR fingido) e pivô declara custo 1× (etapa mental); loop verificar-corrigir trata problema juramentado como sério e `fullAudit` passa `sworn`; checkpoint de job concluído é apagado do IndexedDB e não ressuscita no Retomar; falha de chave pune a chave arrendada, não a primeira do provedor; chaves restauradas marcam "salvar" ligado; auditoria/métricas/notas/QA consolidam todos os jobs da fila e parte local ganha status/métricas; arte repetida conta uma vez no orçamento do documento e prompt de glossário cerca o texto-fonte como dado.
- EN: 1.1.27 — external review Q-001..Q-011: Watson/Cloudflare project/account ID in the key prefix with pre-spend validation; unknown OpenAI-compatible APIs require a model in the gateway prefix; offline space-station mode is no longer blocked by key validation; stamp QA only counts normalized bracket marks; ISO 639-3 parenthesized codes, honest TMX/HTML language codes, pivot cost stated as 1x; sworn issues are serious in the fix loop and fullAudit; finished-job checkpoints are deleted; key failure hits the leased key; restored keys re-check save; audit/metrics consolidate the whole queue and local parts get status/metrics; repeated art counts once; glossary prompt fences source text.

## 1.1.26 — 09/12/2026

- **validar.html Q-001/Q-002 (revisão externa):** SHA-256 incremental em blocos de 1 MiB (memória constante, sem teto artificial que recusaria livro grande; Web Crypto só digere de uma vez), clique repetido não inicia cálculo paralelo e controles travam até o fim, progresso em arquivo grande. Resultado fala em correspondência com a referência informada e orienta fonte confiável separada do arquivo — a página não autentica a origem do hash, então não atribui mais à auditoria nem afirma que nenhum byte mudou desde a emissão. Hash esperado só com exatamente 64 hex.
- EN: 1.1.26 — validator fixes: incremental SHA-256 in 1 MiB blocks (constant memory, no artificial size cap), no parallel calculations on repeated clicks, controls locked until done; result states correspondence with the informed reference from a trusted separate source instead of attributing provenance the page cannot verify.

## 1.1.25 — 09/12/2026

- **Falha de campo 1.1.23 (screenshot, juramentada marcada):** carga PT escaneada sem camada de texto era lida 228 páginas pra devolver 0 termos calado e seguir. Agora scan se detecta cedo (25 páginas sem texto = para de ler), diz que é escaneado, e sem termo nenhum pergunta antes de gastar a chave — com juramentada marcada, avisa que termo exato depende do glossário. OCR local ligado faz OCR da carga nas últimas 40 páginas (onde o glossário costuma ficar, dito na tela, termo marcado p/ conferir; arquivo >100 MB não entra inteiro na memória pra OCR).
- **Progresso que anda:** carga mapeia página→barra proporcional (antes fixo em 5%), barra com cor visível, um botão de parar só (antes Parar amarelo + Stop), espera da IA atualiza o detalhe com os segundos.
- **UI English misturada:** textos dinâmicos do screenshot (carga/arquivo/guardado/estimativa) e textos KISS encurtados ganharam chave pt+en no dicionário (outras línguas caem no pt até o fechamento da tradução total); versão do dicionário acompanha o build (cache velho misturava).
- **Auditoria do módulo juramentada (comunidade):** QA juramentada existia no prompt mas nunca chegava no `qaTranslation` — agora chega (nota malformada, [sic] inventado, carimbo/selo que some, omissão/acréscimo grosseiro, trecho idêntico); disclaimer sem fé pública de TPIC em toda página do PDF juramentado; juramentada sem glossário nenhum confirma antes de gastar; auditoria leva glossário aplicado/QA restante/notas e o laudo lista; mangá/legenda recebem o modo juramentado no prompt.
- EN: 1.1.25 — field failure fix: scanned training load detected early (stops at 25 textless pages), stated plainly, confirmation before spending when it yields 0 terms (sworn mode warned exact terms depend on the glossary), opt-in local OCR of the load's last 40 pages; proportional progress, visible bar, single stop button, waiting heartbeat; dynamic/KISS strings added to the pt+en dictionary.

## 1.1.24 — 09/12/2026

- **KISS:** avançado/referência/opções de chave recolhidos, juramentado visível, soltar arquivo em qualquer lugar (na referência = carga), conta de chaves, split-view original|tradução com teto, barra = total. Nada removido.
- **Salvaguardas:** confirma antes de gastar em >10 línguas, fila máx. 50 arquivos, log O(1), glossário sanitizado como instrução sem tocar o texto juramentado.
- EN: 1.1.24 — KISS screen without losing functions; cost confirmation, capped queue/log/split-view, adversarial glossary sanitization preserving sworn source.

## 1.1.23 — 09/12/2026

- **Preço dos tokens de verdade:** tabela datada (09/12/2026) em `assets/providers.js` — entrada/saída separados, cache (leitura/escrita), batch, pico, moeda USD e fonte oficial por `provedor:modelo` (Gemini 3.5 Flash-Lite, Claude Sonnet 4.5, GPT-4.1 mini/nano, DeepSeek chat/flash/v4-pro, Groq Llama 3.3 70B, Qwen-Plus; Ollama local = sem custo de API). Modelo fora da tabela continua "preço desconhecido" dito (Mistral/Grok ficaram fora: fonte divergente/modelo fora da lista atual). Estimativa ganha faixa min/aprox/max, cache da âncora repetida da 2ª parte em diante, batch quando pedido e pico DeepSeek no máximo. Tela básica mostra dinheiro estimado quando a chave é de modelo conhecido (metade entrada/metade saída, dito), atualizando ao colar a chave.
- **Êxodia 5 peças (arquivo ai_studio_code conferido):** batedor/juiz/redator/muralha/operário sobre os papéis reais do pipeline — `exodiaPlan` diz peça que falta, sem fingir completo; litígio/lei (КЗпП, догана, звільнення, artigo, justa causa) vira parte crítica detectado local, sem chamada extra. Do arquivo não entraram: métodos inexistentes, classificação pelo texto da chave, nomes de provedor errados, ucraniano→português fixo, trecho sem cerca e "auditoria" com console.log alegando ZDR.
- EN: 1.1.23 — real dated token-price table (input/output/cache/batch/peak, USD, official source per provider:model; unknown stays unknown), cost range with cached anchor and peak max, money estimate on the basic screen for known models; Exodia five pieces over the real pipeline roles with missing pieces stated and local litigation detection, rejecting the file's fake audit/undefined methods.

## 1.1.23 — 09/12/2026

- **Pacote de banca (prova prática):** `docs/pacote-banca-vizine.md` — tese em 30s, consenso medoide explicado com a matemática real (trigramas, Dice, placar médio, outlier; parentesco honesto com consensus decoding, sem alegar agrupamento por consenso nem semissupervisionado), definição exata de cada métrica, demo offline dito certo (o que funciona sem rede e o que não), 12 emboscadas com resposta e prova, checklist de campo Android e reprodutibilidade. Roteiro de 5 min atualizado (QR/P2P não são mais roadmap). Documento sintético de demo ucraniano trabalhista, dito fictício na primeira linha.
- **Outlier do consenso calibrado:** limiar 0,25→0,15 — no exemplo canônico (duas traduções convergentes + alucinação) o divergente ficava 0,23 abaixo do eleito e não era marcado; o par convergente fica a 0,005. Teste novo trava o exemplo.
- **Pipeline heterogêneo:** papel por chave pelo modelo real (batedor rápido na narrativa, redator frontier na crítica, juiz reasoning e auditor Granite reservados pra correção séria), registrado nas métricas; preferência, nunca trava — chave única faz tudo.
- EN: 1.1.23 — heterogeneous pipeline roles per key (fast scout, frontier writer, reasoning judge, Granite auditor reserved for serious fixes). — exam-board package (medoid consensus math explained honestly, metric definitions, offline demo scope, 12 ambush Q&As with proofs, Android field checklist, synthetic Ukrainian demo document); consensus outlier threshold calibrated 0.25→0.15 so the canonical hallucination example is actually flagged.

## 1.1.21 — 09/12/2026

- **Enterprise/PTU (opt-in, sem promessa de vazão):** checkbox "Enterprise/PTU" sobe o teto de 4 pra 16 partes em paralelo e o AIMD por chave (começa 4, teto 16; 429 continua cortando pela metade). Desligado por padrão; a vazão real é a da conta da pessoa (PTU/tier dela), o site não promete número.
- **watsonx por região (sharding):** `watson:eu-de:CHAVE`, `watson:jp-tok:CHAVE` etc. (us-south/eu-de/eu-gb/jp-tok/au-syd/ca-tor) — várias chaves em regiões diferentes e o pool distribui as partes entre datacenters. Sem região, us-south como antes; modelo Granite segue o padrão do provedor.
- **Lote assíncrono (Batch):** com enterprise ligado, parte que falta sai em `lote-batch.jsonl` (formato de lote compatível com OpenAI, `custom_id parte-N`) pra mandar no endpoint de lote do provedor; `parseBatchResults` importa o resultado. Formato varia por provedor (watsonx tem o dele) — conferir antes de enviar, nada é enviado daqui.
- **Laudo pericial + inspetor de consenso + validação pública:** modo juramentado entrega `laudo-pericial.md` (método, cadeia de custódia com hashes, métricas medidas, limite TPIC dito — não é certidão); consenso registra placar por candidato com outlier marcado (`consensusInspector`, nas métricas); página pública `validar.html` confere SHA-256 de arquivo contra auditoria/QR calculando neste aparelho, sem enviar nada (aceita `#verify=`).
- EN: 1.1.21 — opt-in Enterprise/PTU concurrency (cap 16, AIMD 4→16, no throughput promised), watsonx per-region keys for multi-datacenter sharding via the key pool, batch JSONL export of missing parts + result parser.

## 1.1.20 — 09/12/2026

- **Estação Espacial (opt-in):** rede/chave cai ou não há chave → motor local NLLB-200 preenche só as partes que faltam, com aviso honesto na tela, parte marcada `local-nllb`, checkpoint por parte + espelho OPFS. Desligado por padrão; nada baixa sem ligar.
- **Consenso medoide (opt-in, custo dito):** parte crítica chama até 3 chaves e o medoide (mais parecido com todos) vence — até 3× só nessas partes. **Pivotamento ISO 639-3 (opt-in):** via inglês no prompt, código declarado; catálogo embutido 386, ~7.000 línguas ISO 639-3 pelo código/nome livre.
- EN: 1.1.20 — opt-in Space Station hybrid (network→local NLLB fills only missing parts, OPFS checkpoint mirror), opt-in medoid consensus (up to 3× on critical parts, declared), opt-in ISO 639-3 pivoting via English.

## 1.1.19 — 09/12/2026

- **Tudo que é leve/real das sugestões da noite:** QR forense em imagem (encoder próprio, SVG na saída juramentada), P2P local sem servidor (código copiar/colar, mesma rede, troca glossário/TMX), fonte CJK preguiçosa por bloco (JP/KR/SC, só regular, cache), NLLB-200 local opt-in (~600 MB uma vez, WebGPU detectado/fallback WASM, OPFS), página em foco traduz primeiro, arquivo único completo (tradução+Roseta+arca/auditoria/QR).
- EN: 1.1.19 — own QR encoder (forensic SVG in sworn mode), serverless manual-signaling P2P, lazy CJK fonts, opt-in local NLLB-200 with WebGPU/OPFS detection, focus-page priority, complete single-file HTML.

## 1.1.18 — 09/12/2026

- **Espelho ONU (opção na tela):** PDF diplomático espelhado — original à esquerda, tradução à direita, parágrafo alinhado na mesma linha, filete central, folha A4, excedente reflui sem perder linha; desligado por padrão, guardado no formulário, registrado na auditoria. Vale p/ livro e texto.
- **Ucraniano trabalhista/Tito:** glossário de referência incorporado (43 termos) com proveniência em cada termo, rank abaixo do glossário do usuário/carga — só termo presente no trecho, só p/ português. Erro do original se mantém marcado **[sic]** (prompt juramentado + QA reprova se sumir).
- **Eficiência 5 fases:** memória TMX sai junto na tela básica; roteador prefere chave barata em parte narrativa (preço conhecido, difícil é qualidade); payload forense pronto p/ QR na auditoria juramentada; OCR local opt-in na tela básica p/ PDF escaneado. P2P e imagem do QR seguem no roadmap, sem fingir.
- **Banca:** painel de métricas medidas na rodada (cache/guardado não conta como ao vivo), failsafe dito na auditoria, roteiro de 5 min e testes de emboscada em `docs/roteiro-banca-5min.md`.
- **Pedra Roseta/arca/caixa-preta:** Roseta em Markdown, manifesto arca de línguas, HTML em arquivo único e cadeia de hashes (caixa-preta) na auditoria juramentada; TMX commons com proveniência.
- EN: 1.1.18 — UN mirrored layout option (original | translation, A4); built-in Ukrainian labor/Tito reference glossary with provenance below the user glossary; [sic] preserved and QA-checked.

## 1.1.17 — 09/12/2026

- **5 módulos universais conferidos:** já existiam ontologia langlink, prompt cache, validador de números, BiDi e auto-fit. Buracos reais: página única maior que o orçamento não fatiava (agora `splitOversizeText` por sentença via Intl.Segmenter, grafema no limite); validador acusava 2,5≠2.5 e casava 1 dentro de 10 (canoniza separador, fronteira); Wikidata só por título (agora `wikidataLabelTerm` Q-ID, rank abaixo do oficial); RTL sem siríaco/thaana e quebra de linha vazava em língua sem espaço (segmentação de palavra/grafema).
- EN: 1.1.17 — oversize-page sentence segmentation, locale-aware number validation, Wikidata Q-ID labels, Syriac/Thaana RTL, no-space line breaking.

## 1.1.16 — 09/12/2026

- **ISS/offline e velocidade conferidos:** âncora estática do prompt (`PROMPT_ANCHOR`, regras byte a byte no topo, dinâmico depois — prompt caching de prefixo OpenAI/DeepSeek/Gemini e `cache_control` na Anthropic, glossário em ordem determinística); streaming SSE (OpenAI-compatível, Anthropic, Gemini) só com `onToken`, prévia ao vivo com throttle na tela, truncamento/bloqueio continuam erro. Micro-chunk paralelo, pool/AIMD, shadow, Transformers local opcional e Ollama já existiam. NLLB-200/OPFS, pipeline preditiva por viewport e WebRTC P2P no roadmap honesto, sem código fingido. Wikipedia langlinks como termo canônico (`wikipediaLanglinkTerm`, rank 30, abaixo do livro oficial/glossário — oficial vence e a forma divergente vira proibida), ligado na pesquisa de fontes online.
- EN: 1.1.16 — static prompt anchor for prefix prompt caching (Anthropic cache_control), SSE streaming with throttled live preview; NLLB/OPFS, predictive pipeline and WebRTC parked honestly in the roadmap.

## 1.1.15 — 09/12/2026

- **Paralelismo no limite conferido:** AIMD por chave (sucesso sobe devagar, 429 corta pela metade com jitter — chaves não tomam limite nem acordam juntas); shadow context (fim da parte anterior cercado no prompt, só leitura, teto 700 caracteres); fila de prioridade (parte em foco e vizinhas primeiro); ZIP grande em worker com buffers transferíveis (pool pelos núcleos, fallback síncrono). Pool work-stealing, worker do PDF.js/OCR já existiam. COOP/COEP **não** entrou: require-corp quebraria o YouTube da música e CDN sem CORP, sem ganho medido de SharedArrayBuffer.
- EN: 1.1.15 — per-key AIMD, fenced shadow context, focus-first priority queue, large ZIP in a transferable-buffer worker; COOP/COEP rejected (would break YouTube/CDN, no measured SharedArrayBuffer gain).

## 1.1.14 — 09/12/2026

- **Linguagem não:** grafema via Intl.Segmenter, Klingon caixa-sensível (Q≠q), PUA com fronteira de palavra, peso de token por grafema com clique IPA denso.
- EN: 1.1.14 — grapheme segmentation, case-sensitive conlangs, PUA boundaries, grapheme token weight.

## 1.1.13 — 09/12/2026

- **Blindagem (adendo v1.2 conferido):** checkpoint por job no IndexedDB (snapshot sem duplicar partes, legado ainda lê); imagem amostrada direto pro teto sem canvas gigante; trecho do livro cercado no prompt contra prompt injection; LaTeX mascarado e restaurado intacto; QA acusa célula de tabela, fórmula e carimbo/selo sumidos; CSP http só localhost (Ollama local).
- EN: 1.1.13 — per-job IndexedDB checkpoint, sampled-to-cap images, fenced source against prompt injection, LaTeX masking, table-cell/formula/stamp QA, localhost-only http in CSP.

## 1.1.12 — 09/12/2026

- **Pilares universais conferidos:** fonte preguiçosa por script (devanágari, bengali, tâmil, tailandês, árabe — além de etiópico/cirílico/iorubá); varredura de entidades no QA (número/dado do original que some reprova). Pool de chaves, RTL, auto-fit de fonte e dossiê de evidência (auditoria+hash) já existiam. CJK pesado e WebGPU offline no roadmap honesto, sem fingir.
- EN: 1.1.12 — lazy per-script fonts (Devanagari/Bengali/Tamil/Thai/Arabic), entity sweep in QA; key pool, RTL, auto-fit and evidence dossier already existed; heavy CJK and WebGPU parked honestly in the roadmap.

## 1.1.11 — 09/12/2026

- **Línguas africanas e ucraniano:** fonte etiópica (amárico/tigrínia) preguiçosa só quando o texto tem o bloco — Noto Sans já cobria cirílico e iorubá (ẹ ọ ṣ); NFC na extração do PDF; parte menor pra script que tokeniza denso (cirílico/etiópico/tonal); transliteração oficial ucraniana de nome próprio no prompt e em função testada; fontes no precache offline completo.
- EN: 1.1.11 — African languages and Ukrainian: lazy Ethiopic font only when the text needs it (Noto Sans already covered Cyrillic and Yoruba), NFC on PDF extraction, smaller parts for token-dense scripts, official Ukrainian name transliteration, fonts in full offline precache.

## 1.1.10 — 08/12/2026

- **Tradução juramentada (opção):** checkbox na tela com explicação do que é — fidelidade integral, termo exato do glossário, nota identificada [N. do T.] sem inventar; fé pública é ato pessoal do tradutor juramentado (TPIC), o site não promete isso, prepara texto fiel + auditoria. Modo registrado no relatório e na auditoria.json.
- **Auditoria 1.1.9:** SW registra sem esperar `load` e atende navegação sem barra final; chave `sk-` longa pelada não vira ChatGPT por chute (Qwen pede prefixo); `exportDocument('pdf')` coerente (externo, sai pelo api.js). Hash SHA-256 original/saídas, metadados/notas/divergências na auditoria e "Página X de Y" no PDF juramentado.
- EN: 1.1.10 — sworn-translation option with explanation: full fidelity, exact glossary terms, identified notes, no invented terms; public faith remains the sworn translator's (TPIC) personal act, the site prepares faithful text plus audit.

## 1.1.9 — 08/12/2026

- **Ajustes finos conferidos:** tier de roteamento pelo nome do modelo (`modelTier`: gpt-4o/gemini-pro/sonnet/reasoner = strong; mini/haiku/turbo = fast), não só pelo provedor. Filtro de glossário já usava fronteira Unicode (termo curto não casa dentro de outra palavra) e `normalizeKeyLimit` não existe — registrados sem código fingido.
- EN: 1.1.9 — routing tier by model name, not just provider; glossary filter already used Unicode word boundaries.

## 1.1.8 — 08/12/2026

- **Conferência providers/pool:** prefixo `deepseek:`/`chatgpt:` e qualquer provedor conhecido resolve `sk-` ambíguo; erro 429 carrega Retry-After pro cooldown do pool; chave morta 401/403 gira pra reserva e desliga no pool; tier fast/strong desempata roteamento; nota [N. do T.] dentro do valor do glossário não repete nem trava QA; paralelismo de 1 livro provado em teste. Achados que não existiam na 1.1.7 (normalizeKeyLimit, slice(0,60) cego, google_translate no pool) registrados no diário, sem código fingido.
- EN: 1.1.8 — known-provider key prefixes resolve ambiguous sk-; 429 Retry-After reaches pool cooldown; dead 401/403 keys rotate to reserve and disable; fast/strong tier tie-breaks routing.

## 1.1.7 — 08/12/2026

- **Pool de chaves heterogêneo:** parte puxa a chave ociosa mais rápida/sem falha (work-stealing), parte difícil prefere chave sem falha; sem hedged request duplicando custo.
- EN: 1.1.7 — heterogeneous key pool with latency/failure-aware checkout and difficulty routing; no hedged requests by default.

## 1.1.6 — 08/12/2026

- **Estudo em fases + métricas:** pré-estudo local de candidatos a termo, nota [N. do T.] aprendida pras partes seguintes, métricas do episódio no relatório; footerNotes em todos os formatos.
- EN: 1.1.6 — local candidate-term pre-study, translator-note learning across parts, episode metrics, footerNotes in every format.

## 1.1.5 — 08/12/2026

- **Nota de termo sem equivalente + EPUB sem caractere de controle:** termo sem equivalente consagrado (ex.: fumble) sai com nota curta identificada inline `[N. do T.: ...]`, sem inventar tradução nem deixar em inglês calado; caractere de controle do PDF não quebra mais EPUB/DOCX. Computação quântica conferida e estacionada no roadmap: no navegador é só simulador clássico, sem ganho medido pra tradução.
- EN: 1.1.5 — identified inline translator's note for terms with no established equivalent; XML-invalid control chars stripped from EPUB/DOCX; quantum computing checked and parked (browser = classical simulator, no measured gain).

## 1.1.4 — 08/12/2026

- **Glossário em prosa da carga:** seção Glossary/Glossário/Lexicon com "termo: definição" / "term — definition" agora extrai as entradas; par PT×EN quando o parêntese traz o outro idioma; glossários monolíngues PT e EN alinhados pela definição, sem par inventado.
- EN: 1.1.4 — prose glossary extraction from training-load books, PT×EN alignment by definition, no invented pairs.

## 1.1.3 — 08/12/2026

- **Conferência do .md do Claude:** título `# Glossary`/`Terminologia` abre a seção, seção fecha após prosa, CSV com definição longa entra.
- EN: 1.1.3 — Markdown/Terminologia glossary titles, section closes after prose, long CSV definitions kept.

## 1.1.2 — 08/12/2026

- **Seção Glossário da carga:** apêndice "Glossário" de livro de regras agora entrega os termos (antes devolvia 0, maioria diluída na prosa do livro); prosa TXT/MD com vírgula não vira mais termo falso; linha acima de 200 caracteres nunca é guardada.
- EN: 1.1.2 — Glossary appendix in a training-load book now yields its terms; TXT/MD prose no longer becomes fake glossary terms; 200-char line cap.

## 1.1.1 — 08/12/2026

- **Arquivo/carga de 200–250 MB sem travar:** original como Blob uma vez só (snapshot só metadados), acima de 100 MB não guarda o original no aparelho com aviso honesto, PDF lido em faixas, glossário da carga extraído em pedaços/página a página com teto de termos, dois livros de carga um por vez.
- EN: 1.1.1 — 200–250 MB files/training load stream in parts instead of crashing the tab.

## 1.1 final — 08/12/2026

- **Fechamos o produto:** versão 1.1 final declarada em todo lugar, sem build interno. Tradução total dos textos novos da tela básica nas 37 línguas (seletor português, guarani, inglês primeiro; hebraico RTL), pacotes desktop remontados na 1.1 final, manifesto intacto.
- EN: 1.1 final — full translation of the new basic-screen texts into all 37 languages, desktop packages rebuilt, no internal build label.

## labs65 — 08/12/2026

- Grok apontou inconsistência `labs44` × `labs64` e propôs voltar pra `labs44`. Conferido: imports já estavam todos em `labs64` (raw antigo na leitura dela); a documentação de estado atual é que declarava `labs44`. Unificado no build novo `labs65` em imports/SW/READMEs pt/en/docs atuais (pacotes desktop seguem `labs44` até o fechamento), teste de consistência de versão no CI.
- EN: single internal build labs65; docs were the real divergence, CI now locks it.

## labs64 — 08/12/2026

- Falha de campo: tradução parava no meio e não retomava. Causas: parte que falhava travava as seguintes; falha ficava no cache da sessão e retomar na mesma aba nem chamava a IA; cada parte pronta regravava o livro inteiro no aparelho. Agora o resto do livro continua, Retomar chama só as partes que faltam, páginas prontas gravam leve e na hora, e a tela diz há quanto tempo espera a IA.
- EN: field failure — stopped mid-book and would not resume. A failing part no longer blocks the rest, resume retries only missing parts, finished pages persist in a light record, waiting heartbeat on screen.

## labs62 — 08/12/2026

- Falha de campo: MOBI de teste deu "erro de decodificação" no Android. Causa: cauda do cabeçalho MOBI deslocada 12 bytes (firstContent=0, FCIS no texto, FLIS ausente), FLIS/FCIS deslocados/trocados, nome sem terminador. Agora offsets canônicos, compressão PalmDOC de verdade (tipo 2), trailing multibyte pro UTF-8 que cruza o bloco de 4096, FLIS/FCIS nos valores fixos. Validado com KindleUnpack independente e teste estrutural travando cada offset.
- EN: field failure — MOBI decoding error on Android; header tail was shifted 12 bytes. Canonical offsets, real PalmDOC compression, multibyte trailing entry; validated with independent KindleUnpack.

## labs60 — 08/12/2026

- Revisão externa conferida no código real, 4 achados procedem: relatório do PDF único quebra linha longa por palavra (não corta mais em 110 caracteres); checagem de glifo Unicode normaliza NFC (nome NFD do macOS/iOS não cai fora da fonte); QA não reprova página curta completa (capa/título, piso proporcional); imagem inválida não derruba a arte da página inteira. Arquivo corrigido dela comparado por diff — só as 2 correções anunciadas, nada escondido; teste dela tinha mock errado (addPage/characterSet), corrigido o mock. CSV de divergências e hash da carga vão pro roadmap. Velocidade: cache de imagem repetida por objId, prévia da primeira parte pronta; dedup/paralelo/429/blocos/textOnly já existiam, conferido.
- EN: external review verified — long report lines wrap, NFC glyph check, short-page QA floor proportional, invalid image no longer drops page art.

## labs59 — 08/12/2026

- Revisão completa conferida: SW CORE_ESSENTIAL com basico/multilingue/api/layout/cdn + trava no CI (navegação já era network-first com waitUntil); RTL preserva “AC 15” (teste); 429 com chave reserva gira na hora sem dormir; gateway corporativo `gateway:https://…|CHAVE`; auditoria.json exportável sem chave junto ao download; audiolivro guarda rate/pitch. Vertex global e fila multilíngue ordenada já estavam certos. Mascaramento LGPD e TMX/TBX na carga vão pro roadmap; SSO/SAP direto e colaboração ao vivo descartados.
- EN: full review applied where it held; LGPD masking and TMX/TBX load to roadmap.

## labs57 — 08/12/2026

- Falha de campo: voltar do F5 ou do aplicativo minimizado perdia documento e lugar. Causas: só guardava depois de ler o livro inteiro; gravação resolvia antes de confirmar no disco; gravações simultâneas se atropelavam; erro de restauração era silencioso. Agora guarda ao adicionar, antes de ler, em fila serializada esperando a confirmação; restaura documento, línguas marcadas, etapa/progresso e posição na tela, com o assistente dizendo onde parou. Se não guardar, a tela diz.
- EN: field failure — returning from F5/minimized lost document and place; now saves on add before reading, serialized, waiting for transaction commit, restoring stage/progress/scroll with a visible message.

## labs56 — 08/12/2026

- Revisão externa 4, 6 achados conferidos no código real e corrigidos: língua livre digitada em escrita não-latina sem (código) não some mais em silêncio — ganha código ASCII determinístico do nome (`x-...`), nome legível mandando no prompt. Divisória, relatório e marcadores do PDF único preservam acento (WinAnsi da Helvetica), travessão/aspas tipográficas mapeados; nome não-latino sai na fonte Unicode embutida quando ela cobre os caracteres, senão ancora no código da língua dito no log — nunca `?????`. "Mais opções" não fecha a cada re-render. Cancelar o seletor de arquivo não quebra nada nem derruba o vídeo atual; arrastar balão valida o índice. Se o `basico.js` falhar ao carregar, a tela mostra o erro em vez de botão morto. Rótulo de arquivo ancora o input (`position:relative`).
- EN: external review 4 — non-Latin free language gets a deterministic hash code instead of silently vanishing; single-PDF dividers/report/bookmarks preserve WinAnsi accents with typographic mapping, non-Latin names use the embedded Unicode font when it truly covers them or anchor on the language code (said in the log, never `?????`); More-options stays open across re-renders; cancelling a file picker breaks nothing and keeps the current video; bubble drag validates its index; a failed basico.js load shows an error instead of a dead button; file label anchors its input.

## labs54 — 08/12/2026

## labs55 — 08/12/2026

- Provedores corporativos: Oracle Cloud Generative AI (`oracle:CHAVE`, região opcional), Azure OpenAI (`azure:RECURSO/DEPLOYMENT:CHAVE`), Amazon Bedrock (`bedrock:CHAVE`, região opcional) e Google Vertex AI (`vertex:PROJETO/LOCAL:TOKEN`). IBM Watson já existia. SAP Generative AI Hub não entra sem servidor da empresa — dito, não fingido. Preço em dinheiro continua desconhecido na tabela datada.
- EN: corporate providers — Oracle OCI, Azure OpenAI, Amazon Bedrock, Google Vertex AI with clear key prefixes; SAP hub needs a company server, stated honestly.


- Provedor Qwen/Bailian (Alibaba Model Studio): cole a chave com `qwen:` na frente (chave DashScope começa com `sk-`, igual a outras empresas — sem prefixo não se adivinha). Endpoint internacional OpenAI-compatível (Singapura), modelo padrão `qwen-plus`, rápido `qwen-turbo`. Tutorial na tela: chave no Model Studio internacional. Preço em dinheiro continua desconhecido na tabela datada — só tokens estimados.
- EN: Qwen/Bailian provider — paste the key with a `qwen:` prefix (DashScope keys start with `sk-`, like other companies, so no guessing), international OpenAI-compatible endpoint, `qwen-plus` default, money price still unknown in the dated table.

## labs53 — 08/12/2026

- Documento não se perde: trocar de página/aplicativo no Android, dar F5 ou fechar e reabrir restaura o arquivo original, a carga de treinamento, o formulário (língua, várias línguas, modelo rápido), o progresso e os prontos — tudo guardado neste aparelho (IndexedDB), assistente oferecendo continuar sem regastar. Aviso de espaço em MB; **Apagar o guardado** apaga o documento junto. Chaves seguem a opção salvar, ligada por padrão.
- EN: the document is not lost — switching page/app on Android, pressing F5 or closing and reopening restores the original file, training load, form, progress and finished outputs from on-device storage; erase removes the document too.

## labs52 — 08/12/2026

- Salvar as chaves neste aparelho, ligado por padrão por decisão do autor: ao reabrir o site as chaves voltam na lista com a empresa detectada, sem colar de novo. Aviso visível em uma frase (quem abrir este navegador pode usar), desligar ou botão **Apagar chaves salvas** remove na hora. Nunca vai pra servidor, URL, log ou relatório.
- Velocidade: partes de 16 mil caracteres, 4 em paralelo controlado com várias chaves em partes diferentes, trecho repetido reaproveitado entre arquivos, modelo rápido opcional, espera de limite visível no terminal (página/parte/ETA). Dado de campo “ainda na página 20” diagnosticado no diário.
- EN: save keys on this device, on by default by author's decision, visible warning, turn off/erase removes them; restored on reopen with provider detected; never server/URL/log/report.

## labs51 — 08/12/2026

- Estimativa por coisa no site básico: por arquivo, por língua e total (tokens em faixa e tempo), visível antes de gastar, detalhe em “Quanto gasta cada coisa?” sem poluir a primeira tela. Preço em dinheiro desconhecido na tabela de 07/12/2026, dito na tela — só tokens estimados.
- Durante a tradução: gasto estimado até agora, quanto falta, ETA pelo ritmo real e tempo já ido, junto da página X/Y no terminal do assistente.
- EN: per-file/per-language/total estimate before spending (token range + time; money price unknown in the 2026-12-07 table, said on screen), live spent/remaining/ETA from real pace while translating.

## labs50 — 08/12/2026

- Parar na hora: aborta chamada em andamento e fila entre partes/línguas/arquivos, sem gastar mais chave; retomada sem regastar o pronto. Bug de legenda (import faltando) corrigido.
- Fechar a aba sem perder: progresso guardado no aparelho (IndexedDB), assistente oferece continuar, chave nunca guardada, aviso de espaço e apagar guardado.
- Roadmap com tudo da rodada: várias chaves, 386 línguas, vários arquivos, parar, persistência, Minetest/escola estacionados.
- EN: stop-now and close-the-tab persistence; roadmap updated with the whole round.

## labs49 — 08/12/2026

- Lista de chaves no site básico: botão “+ outra chave” do lado do campo, empresa detectada por chave, tirar uma a uma, só na aba; estourou o limite, gira pra próxima (sem escola/professora).
- 386 línguas visíveis: busca, marcar todas/nenhuma, estimativa de tokens e tempo antes, aviso “386 línguas = o livro 386 vezes”.
- Minetest/escola estacionados por decisão do autor; foco no tradutor básico em 1 clique, sem apagar o que existe.
- Mais de um arquivo: listado embaixo do item (nome + remover), fila um por um, download de cada um ou ZIP. Livro e carga.
- EN: key list with limit rotation; 386 languages; multiple files queued.

## labs48 — 08/12/2026

- Site novo básico: assistente é a tela principal. Livro, carga de treinamento opcional, chave, língua ou várias línguas com estimativa, um botão Traduzir, progresso explicado, download. PDF com texto selecionável, página por página, glossário da carga uniformizado. Resto guardado no experimental.
- EN: new basic site, assistant-led one-click translation, selectable-text PDF.

## Retrabalho pós-teste de campo — uma tela só, abertura leve, menos chamadas (08/12/2026, labs48)

- **Uma tela só:** arquivo, chave (uma ou várias, empresa pelo formato, só na aba), língua e um botão — traduz tudo sozinho. Referências/segunda chave, multilíngue, ferramentas, escola, IA Labs (OFF), Aprender, biblioteca, agentes/partida e créditos/links do rodapé atrás de "Mais opções"/"Mais". Explicação de uma frase; template mobile próprio (toque grande, sem zoom, sem rolagem horizontal, RTL lógico p/ hebraico).
- **Abertura medida:** 517.971 B → 304.040 B (gzip 258.722 → 96.834 B); capas, música/YouTube e pré-cache completo do SW fora do caminho crítico (interação/idle/segundo plano tardio, ON/OFF salvos respeitados).
- **Menos chamadas:** partes adaptativas por tamanho (~20 mil caracteres, teto 10 páginas; 100 páginas ralas 20→10 partes, típicas 20→15), prompt enxuto só com termos do trecho, verify-fix só em problema sério (correção local antes, paralela, aviso quando a professora não precisa corrigir), trecho repetido traduz uma vez, multilíngue 2 línguas por vez sem passar de 2 chamadas juntas. Tela diz página atual/total, ETA e onde espera (a IA da pessoa); "386 línguas é o livro 386 vezes" com estimativa antes. Prévia corrigida (progresso não recria a tela). Diário completo com antes/depois; `ci-local` verde. Pt/en; tradução total no fechamento.

## Revisão do Gemini + PDF único + bem leve + KISS etapa por etapa (08/12/2026)

- Cinco achados do Gemini conferidos no código real e corrigidos (campo de chave da Sala é no repo dela; aqui: skin valida resposta/estrutura e catálogo multilíngue com ordenação determinística, 386 travado em teste). Sugestões dele já existiam em substância e não foram duplicadas; descartados registrados no diário.
- Menu multilíngue ganha opção **um PDF só com todas as línguas** (divisória e marcador por língua, relatório no fim, estimativa de páginas/tamanho antes, ZIP como alternativa se não couber) e **deixar bem leve** local (níveis, tons de cinza opcional, antes/depois, perda dita na tela; quem comprime é o aparelho, não a IA). Explicações em linguagem simples onde a pessoa decide, passo a passo, KISS no aplicativo inteiro. Pt/en nesta fase; tradução total no fechamento. Checklist de campo Android real no diário — não validado aqui.

## Versão 1.1 em desenvolvimento — menu de várias línguas, catálogo amplo e IA ao vivo (08/12/2026)

- **Ritual novo, vale a rodada inteira:** o produto em desenvolvimento é a **versão 1.1**; `labs44` é só build/cache interno, não versão final. Durante o desenvolvimento, documentação e textos novos só em **português e inglês**; a tradução total para as 37 línguas e a versão final só entram no ritual “fechamos o produto”. Traduções existentes intactas; nas outras 34 línguas, as 56 chaves novas da interface levam fallback em inglês (paridade de chaves sem fingir tradução). Diário didático novo em `docs/diario-de-desenvolvimento.md` (pt/en).
- **Menu multilíngue em Mais opções** (primeira página KISS intacta, nenhum botão competindo com o amarelo): um livro em PDF, línguas marcadas com busca por nome/código, campo livre para qualquer língua (inclusive indígena pouco conhecida), **Todas as línguas / Nenhuma**, e **um ZIP só** com um PDF diagramado por língua (nome com código) + relatório estimativa × gasto registrado. Valor para agência/editora: um livro, línguas marcadas, custo em tokens visível antes de gastar a chave.
- **Catálogo bem além das 37, contado:** **386 línguas selecionáveis** — as 37 do projeto no topo (português, guarani, inglês, …, tupi, sumério, malaio) e depois ISO 639-1 inteiro + extras ISO 639-2/3 (indígenas das Américas, regionais, históricas, línguas de sinais e construídas), lista embutida leve e offline em `assets/multilingue.js`, contagem travada em teste. “Todas as línguas” marca as 386. Qualidade varia por língua e pela IA da pessoa; sem revisão de falante é experimental, dito na tela e no relatório.
- **Estimativa por língua e total ao vivo:** faixa de tokens entrada/saída por língua e total somando ao marcar/desmarcar, pelo estimador existente (uma leitura do livro só; estimativa só das selecionadas/visíveis, lista com teto de linhas para o Android). Preço só com tabela datada conhecida; fora dela, “preço desconhecido”. Sem livro, sem estimativa fingida; sem chave, dito na hora. Glossário das referências vale só para a língua dele; nas outras não é forçado.
- **Escola de agentes por língua:** checkbox “escola” em cada língua marcada, **Escola em todas / Escola em nenhuma**, extra estimado em faixa honesta (0 até corrigir toda parte nas rodadas do loop). Escola opcional; IA Labs continua OFF em toda abertura.
- **Fila sequencial com parar/retomar:** uma língua por vez, progresso por língua, falha numa não derruba as outras (ZIP com as prontas + relatório das faltantes com motivo), parar baixa ZIP parcial e retomar não gasta de novo nas prontas da sessão; registro leve no IndexedDB (como no bulk) lembra as prontas entre sessões, com opção de refazer.
- **IA trabalhando ao vivo:** timer decorrido, ETA por língua e total em faixa a partir do progresso real em partes (antes da amostra, “estimando…”, sem precisão fingida), terminal local escuro/verde/mono com logs reais (língua, parte/página, glossário, auditoria, correção, escola, tokens até aqui, erros e retomadas; encenação local dita na tela), prévia leve de uma página em montagem com trecho novo destacado, fechar prévia/terminal não para a tradução, parar acessível, menos movimento e contraste respeitados.
- **Expansão da interface além das 37:** plano em ondas no `docs/ROADMAP.md`, com revisão de falante como critério para sair de experimental. Nenhuma língua de interface nova nesta rodada — não se promete interface inexistente nem se chama tradução automática sem revisão de pronta.
- **Dois branches, duas opções no rodapé e nos READMEs:** seletor “1.1 em desenvolvimento (esta página) · Experimental (branch no GitHub)” com explicação honesta de que o GitHub Pages serve um branch só (Experimental abre no GitHub para rodar local/pacote, sem fingir troca na página), textos pt/en. Na publicação, branch `experimental` criado nos dois repositórios (Tradutor e Sala de Agentes) a partir do `main` publicado — nasce com o mesmo conteúdo e diverge daí em diante, “pode quebrar” dito nos READMEs pt/en (seção “Escolha sua versão”/“Choose your version”, com menu de 386 línguas, timer/ETA/terminal/prévia, expansão em ondas e link do diário). Sala sem função nova e sem pacote remontado.
- **Versão/build:** index, imports e service worker em `?v=labs44` (build interno da 1.1); módulo novo no pré-cache offline. Manifesto intacto. Teste novo `tests/multilingue.test.mjs`; `node ci-local.mjs` verde nos dois repositórios, sem enfraquecer teste.
- **Publicação (08/12/2026):** site publicado na 1.1 em desenvolvimento (`labs44`) e pacotes desktop remontados do mesmo build, rotulados `1.1.0+labs44` (Linux `.deb`, openSUSE/Fedora `.rpm` `1.1.0-labs44`, Windows `.zip`, macOS `.app` em `.zip`), base64 em partes + `SHA256SUMS`, decodificados/extraídos/servidos com HTTP 200 na conferência local; snapshots `labs43` antigos (71 arquivos base64) ainda no remoto como órfãos sem link — deleção é um arquivo por commit e a regra nova é commit só no final (ver diário); esta rodada saiu em 28 commits no Tradutor por limite HTTP 413 do envio (teto ~2,7 MB) e 1 commit só na Sala, sem reescrever histórico. READMEs pt/en dos dois repos com a seção de escolha de versão — os outros 35 de cada repo intactos, divergência de linhas assumida: tradução total de uma vez no ritual “fechamos o produto”, sem revisões intermediárias. **Regra permanente registrada no diário:** toda alteração entra em `docs/diario-de-desenvolvimento.md` com data, problema, decisão/alternativas, arquivos, como funciona, testes/resultado, limites e próximo passo, em pt/en; sem diário atualizado não se entrega. Instalar em máquina real e traduzir livro real com chave real seguem teste da comunidade.

## Pitch nos READMEs nas 37 línguas (08/12/2026)

- **Seção nova “O pitch” visível nos 37 READMEs**, logo depois da apresentação inicial (título, botão “Usar agora”, 3 passos, links e tabela de plataformas — primeira tela KISS intacta, botão sem descer) e antes do `<details>` com manifesto e “Como funciona”: o problema (livros de RPG, mangá e jogos que nunca chegam a quem os amaria), a saída no navegador sem instalar/cadastro/servidor, glossário e referências mandando nos termos com auditoria e correções locais, 37 línguas de interface (guarani em segundo, hebraico e árabe da direita para a esquerda, tupi e sumério), plataformas e MIT, a Escola de agentes ao lado (boletim, prova, formatura e Minecraft ao fundo), o convite ao Patreon (“a IA custa dois pianos por mês”) e a frase pessoal do autor sobre 2009, fiel em todas as línguas, sem suavizar nem dramatizar.
- **Inglês palavra por palavra** como o autor escreveu; as outras 36 línguas traduzidas fielmente, com revisão gramatical da seção (concordância, regência, pontuação e ordem natural da frase) sem mudar sentido nem tom. Tupi e sumério com compostos descritivos transparentes, como já é o padrão do repositório, sem fingir atestação antiga.
- **Paridade:** os 37 READMEs com o mesmo número de linhas (228; português primeiro, guarani segundo, inglês terceiro). Manifesto/introdução de psicologia palavra por palavra intacto, conferido por hash da seção antes/depois — fora o bloco do pitch, nenhum README mudou.
- **Sem mudança no site nem no código:** versão continua `labs43`; só READMEs e este CHANGELOG.

## ?v=labs43 — uniformização: tudo na mesma versão (08/12/2026)

- **Uma versão só, em tudo:** site (GitHub Pages, Web/Android/iOS no navegador), PWA/manifest e atalhos, `funcionalidades.html`, `formulario-falante.html`, READMEs nas 37 línguas, docs, scripts de montar pacote e os quatro pacotes desktop publicados — Linux `.deb` (Synaptic/apt), openSUSE/Fedora `.rpm` (zypper/dnf), Windows `.zip` e macOS `.app` em `.zip` — todos `labs43`. Acabou o snapshot desktop atrasado: os pacotes foram remontados do site `labs43` e substituem os arquivos antigos (base64 em partes de ~900 KB + `SHA256SUMS` em cada pasta).
- **Atalhos do PWA com tela própria:** “Traduzir livro” (`?atalho=traduzir`) abre a tela KISS de traduzir; “Aprender com o livro” (`?atalho=aprender`) abre a tela Aprender (tema, objetivo e começar). Roteamento por URL/hash no app, sem botão novo na primeira página — ela continua KISS e perfeita, abertura de cerca de 3 KB, IA Labs OFF em toda abertura.
- **Explicação direta declara a versão:** `funcionalidades.html` diz nas 37 línguas que site e pacotes desktop são `labs43` (`.deb`/`.rpm`/`.zip`/`.app`); `formulario-falante.html` declara `labs43` no topo.
- **Pacote não embute pacote:** os montadores (`build-desktop.py`, `build-deb.py`, `build-rpm.py`) pulam as pastas das outras plataformas — nenhum `.b64` de outro pacote vai dentro de um pacote. O `.deb` agora também sai em base64 em partes + `SHA256SUMS` pelo próprio script.
- **API/Worker coerentes:** a API continua `1.7.0` (comportamento igual; Worker publicado verificado em `GET /v1/info`, sem redeploy porque o código do Worker não mudou de comportamento); `api/v1/info.json` declara `siteVersion: labs43`, `api/v1/openapi.json` e `docs/API.md` dizem site/pacotes `labs43`.
- **Paridade:** 37 línguas (português primeiro, guarani segundo, inglês terceiro), manifesto/introdução de psicologia palavra por palavra intacto (READMEs só trocaram o rótulo de versão). `node ci-local.mjs` verde, sem enfraquecer teste — o teste dos atalhos ficou mais forte (confere o roteamento).
- **Honestidade, com passo exato pra comunidade** (ver checklist em `desktop/README.md`): instalar em máquina real, traduzir livro real com chave real, assinatura Windows/Apple e repositório APT/OBS continuam fora do que dá pra provar daqui; TempleOS fora por não ter rede; Android/iOS seguem no navegador.

## Varredura do resto dos arquivos — docs, desktop e API alinhados ao labs42 (08/12/2026)

- **Sem mudança no site:** versão continua `labs42`; isto é só texto/documentação e rótulo dos scripts de montar pacote. Manifesto/introdução de psicologia dos 37 READMEs palavra por palavra intacto (READMEs não foram tocados nesta varredura).
- **`docs/API.md` conferido no código:** lista de métodos `postMessage` e de endpoints REST completa (faltavam auditoria/uniformização/procedência/alinhamento/automação); tabela de provedores ganhou Cerebras, SambaNova, GitHub Models, Cloudflare Workers AI, Hugging Face e Ollama local; saiu o “Watson é o único com campo a mais” (Cloudflare pede Account ID); saiu a promessa velha de chave guardada “na sessão” (chave só na aba, nunca guardada); fluxo simples reescrito no KISS atual (um botão só, empresa detectada pelo formato, sem seletor); saíram as seções numeradas e o botão que o site atual não tem.
- **Descoberta da API:** `api/v1/openapi.json` saiu da versão velha `1.5.0` e do servidor de exemplo para a versão real `1.7.0` e o Worker publicado; `api/v1/info.json` lista os métodos reais de `handleApiMessage`.
- **Privacidade/LGPD:** trocar a língua da interface é tradução própria nas 37 línguas; o Google Tradutor só entra como reserva fora das 37 (antes o texto dizia que ele recebia a página sempre).
- **Desktop honesto:** `desktop/`, `linux/`, `opensuse/`, `windows/` e `macos/` dizem na cara que os pacotes publicados são o snapshot `labs41` e o site é `labs42`; título do `desktop/README.md` ganhou o openSUSE/Fedora; scripts de montar pacote (`build-desktop.py`, `build-deb.py`, `build-rpm.py`, `.spec`) rotulam `labs42`, porque montam a partir do código atual — remontar não gera mais pacote novo com rótulo velho. Instalar em máquina real continua teste da comunidade; TempleOS fora, sem rede.
- **Roadmap/especificação/índice:** saiu a pasta `minecraft/` que não existe neste repositório; abertura citada como cerca de 3 KB; `docs/AUDITORIA.md` marcado como registro histórico do `labs21`; índice de `docs/` ganhou cobertura, auditoria e formulário do falante; typo e `md5`→`sha256` na especificação.
- **Conferidos sem mudança:** `funcionalidades.html` e `formulario-falante.html` (já no `labs42`), `manifest.webmanifest`, `docs/COBERTURA.md` (as “demais 33” são 33 + 4 nomeadas = 37), comentários de código (nenhum afirmando língua/versão velha como atual) e nenhum `.nfo` no repositório. Tradução sem revisão de falante continua sem se afirmar revisada.

## ?v=labs42 — textos velhos da interface e da documentação atualizados (08/12/2026)

- **Explicação direta (`funcionalidades.html`) nas 37 línguas:** saiu o texto velho de “duas versões: sem história explica, com história é a funcional”. Agora diz o produto real: padrão direto e utilitário KISS (livro + glossário opcional → chave → língua → um botão “Traduzir — o livro sai na outra língua”), visual novel como skin opcional e botão da união soviética alternando entre explicação e tradutor.
- **Onde roda:** navegador no GitHub Pages sem instalar (Web/Android/iOS), 37 línguas, e pacotes desktop no GitHub — Linux `.deb` (Synaptic/apt), openSUSE/Fedora `.rpm`, Windows `.zip`, macOS `.app`. Só upload de arquivo, sem Scribd/Drive/link de livro protegido.
- **Fluxo e passo a passo reescritos no KISS real:** “Estou com sorte” continua existindo como opção simples nas telas seguintes, não é o caminho único; saiu o passo velho de menu inicial/escolher IA.
- **IA e chave:** uma chave só, sem seletor de empresa, empresa detectada pelo formato; lista conferida em `assets/providers.js` (Google Gemini, Claude, ChatGPT/OpenAI, OpenRouter, DeepSeek, Mistral, Groq, xAI/Grok, IBM Watson, NVIDIA, Cerebras, SambaNova, GitHub Models, Cloudflare Workers AI, Hugging Face, Ollama local sem chave e API compatível com OpenAI); Watson pede Project ID, Cloudflare pede Account ID; chave só na aba.
- **Estado/roadmap:** 08/12/2026, `labs42`, 37 línguas, desktop publicado, software pronto para a comunidade testar (máquina real, livro real e chave real são o teste da comunidade), sem afirmar ticket sem conferir. Fora do roadmap continua servidor pesado, baixar livro protegido e robô de WhatsApp; entra o que roda no GitHub Pages e os pacotes desktop do mesmo site.
- **IA Labs/Golly:** textos e comentários corrigidos — experimental começa OFF em toda abertura (`matchOn:false`), colar a chave sozinha não liga nada; saiu o “ligado por padrão” velho de `assets/app.js` e o “on by default” dos dicionários.
- **README e rótulo x1:** o link velho “Versão sem história … levando à versão funcional” virou “Explicação direta … voltando ao tradutor” nos 37 READMEs, e a chave `x1` dos dicionários acompanhou.
- **Paridade real:** mesmas 684 chaves nas 37 línguas (português primeiro, guarani segundo, inglês terceiro; RTL ok). Traduções novas sem revisão de falante — não se afirma revisão. READMEs só trocaram `labs41` → `labs42` onde é versão atual; manifesto/introdução de psicologia palavra por palavra intacto. Pacotes desktop publicados continuam os arquivos `labs41` já no GitHub (snapshot anterior); o site é `labs42`.
- **Versão:** index, htmls, imports `assets/*.js`, registro do service worker (cache/pré-cache derivam da versão), READMEs, docs e testes casados em `labs42`. Abertura continua enxuta (~3 KB). `node ci-local.mjs` verde, sem enfraquecer teste.

## README profissional e atualizado nas 37 línguas (08/12/2026)

- **Primeira tela KISS e profissional, igual nas 37 línguas:** título, ícone do produto com texto alternativo, subtítulo do que é, linha de fatos conferidos (MIT, 37 línguas, plataformas, `labs41` — sem badge de serviço externo), botão grande **“Usar agora”**, 3 passos, links descritivos (desktop, documentação, roadmap, estatísticas públicas, Patreon, site da banda) e tabela curta de plataformas: Web/Android/iOS no navegador sem instalar, Linux `.deb` (Synaptic/apt), openSUSE/Fedora `.rpm` (zypper), Windows `.zip`, macOS `.app` e TempleOS fora por não ter rede.
- **“Como funciona” reescrito do zero** em linguagem humana simples nas 37 línguas: enviar livro + glossário/referências opcionais, colar a chave (só na aba, empresa detectada pelo formato, sem seletor; Watson abre Project ID, Cloudflare abre Account ID), escolher a língua, um botão só, glossário/livro oficial mandando no termo, auditoria corrigindo só as partes com problema e saída em PDF página por página + DOCX/EPUB/MOBI/HTML/Markdown ZIP/TXT/audiolivro. O parágrafo longo da visual novel/Moema saiu dessa seção; os fatos dele seguem em `docs/`.
- **README inteiro conferido contra o produto real `labs41`** (`index.html`, `assets/app.js`, `assets/providers.js`, `assets/idioma.js`, `assets/exportar.js`, `assets/fila.js`, `assets/packs.js`, `assets/qualidade.js`, pastas `linux/`/`opensuse/`/`windows/`/`macos/`): corrigidos número velho de línguas (33 → 37), “Opções de IA” (uma chave só, sem seletor), partida/voxel/Golly (IA Labs começa OFF em toda abertura, mesmo colando a API; música e capas têm ON/OFF no rodapé), roadmap duplicado em português no fim de parte dos READMEs (removido, fases traduzidas), links mortos `README.nfo` (arquivos não existem) e duplicações do topo. Limitações honestas novas: instalar em máquina real e traduzir livro real com chave de verdade são teste da comunidade, pacotes soltos sem repositório APT/OBS e sem assinatura Windows/Apple, cerca de 30 casos de falante pendentes para a avaliação.
- **Paridade real:** os 37 READMEs têm o mesmo número de linhas (212), seções (14), links (75) e linhas de tabela (8); português primeiro, guarani segundo, inglês terceiro. O manifesto/introdução de psicologia ficou **palavra por palavra intacto**, dentro de `<details>` com o resto do detalhe; agradecimentos às IAs consultadas visíveis depois do `</details>`.
- **Docs visível atualizada** na mesma voz: `docs/README.md` (como funciona, chave sem seletor, plataformas, limites), `docs/especificacao.md` (estado atual `labs41` no topo e fluxo do guia reescrito), `docs/ROADMAP.md` e `docs/COBERTURA.md` (37 no total).
- Sem mudança no site nem no código: versão continua `labs41`.

## Agradecimentos às IAs consultadas (08/12/2026)

- **Obrigado a todas as IAs consultadas** nas revisões e consultas do projeto: Muse (Meta), Gemini e Google AI (Google), Claude (Anthropic), ChatGPT (OpenAI) e a IA da NVIDIA (NVIDIA).
- Agradecimento registrado nos READMEs das 37 línguas (seção 🙏 no fim de cada um), sem mexer no manifesto.
- Sem mudança no site: versão continua `labs41`.

## Windows, macOS e Linux (.deb) — versões desktop (08/12/2026)

- **Pacote .deb publicado no GitHub** em `linux/`: `tradutor-livros-rpg_1.0.0+labs41_all.deb` (em base64 em partes, com `SHA256SUMS`), instalável pelo Synaptic (Arquivo → Adicionar pacotes baixados) ou `sudo apt install ./...deb` em Debian/Ubuntu/Mint.
- Instala o site inteiro no aparelho, com ícone no menu; abrir sobe servidor só local (`127.0.0.1`) e abre no navegador — offline, sem depender do GitHub Pages. Dependências: só `python3` e `xdg-utils`.
- `linux/build-deb.py` remonta o pacote do código-fonte; `linux/README.md` explica instalar, desinstalar e montar. Honestidade: `.deb` solto, ainda sem repositório APT nem entrada no Debian.
- **Versão Windows** em `windows/`: `tradutor-livros-rpg_1.0.0+labs41_windows.zip` (base64 em partes + `SHA256SUMS`), extrair e clicar em `Iniciar-tradutor-livros-rpg.bat` (precisa do Python; sem instalador assinado).
- **Versão macOS** em `macos/`: `tradutor-livros-rpg_1.0.0+labs41_macos.zip` com `Tradutor de Livros RPG.app` (base64 em partes + `SHA256SUMS`); 1ª vez botão direito > Abrir, sem assinatura da Apple.
- `desktop/README.md` junta os três; `desktop/build-desktop.py` remonta Windows/macOS do código-fonte.
- **Versão openSUSE (.rpm)** em `opensuse/`: `tradutor-livros-rpg-1.0.0-labs41.noarch.rpm` (base64 em partes + `SHA256SUMS`), `sudo zypper install` — serve também pra Fedora. Montado em Python puro, conferido com leitor de RPM; instalar num openSUSE de verdade fica pra comunidade.
- Sem mudança no site: versão continua `labs41`.

## ?v=labs41 — Observer, blob, Parar no lote e estatísticas (08/12/2026)

- **Observer leve:** trocar o idioma não varre mais `document.body` a cada mutação (canvas/chat da partida engasgava celular simples). Agora traduz só os nós que entraram, com debounce de 120 ms.
- **Vídeo da legenda sem vazamento:** trocar o vídeo de revisão revoga a `ObjectURL` anterior e tira o player velho da tela.
- **Parar vale no lote:** o botão ⏹ agora atravessa mangá em lote (entre capítulos, sem marcar falha nem seguir pro próximo) e livros em lote (entre livros). Antes só parava a parte atual e o loop começava o próximo arquivo.
- **Estatísticas num voo só:** `pagehide` e o intervalo não enviam ao mesmo tempo; se falhar, os eventos voltam pra frente da fila na ordem, sem embaralhar nem duplicar.
- **Versão:** index, módulos, htmls e testes casados em `labs41`.
- **Testes:** `tests/revisao-observer-blob-abort.test.mjs` trava as quatro correções (inclui `makeMangaBulk` com sinal já abortado).

## ?v=labs40 — qualidade.js: missingGlyphs, egress, TMX e cleanup (08/12/2026)

- **`missingGlyphs` defensivo:** `supported` inválido (número, objeto solto, booleano) ou função que quebra não derruba mais a auditoria — sem cobertura conhecida, tudo conta como faltando. Nunca finge que a fonte cobre a letra.
- **Egress conservador:** só loopback inequívoco é local — `localhost`, `*.localhost`, `127.x`, IPv6 `::1` em qualquer escrita e `::ffff:127.x` mapeado. LAN, `0.0.0.0`, `::`, `//host`, esquema estranho e endereço vazio classificam como rede: livro restrito/só local não sai por dúvida de classificação.
- **TMX com idioma válido:** `srcLang`/`tgtLang` passam por validação leve de código de língua (`gn`, `pt-BR`, `zh-TW`, `gn-x-orto`; `pt_BR` vira `pt-BR`). Nome por extenso, vazio ou com aspas vira erro claro na exportação, não TMX inválido silencioso.
- **`withCleanup` conferido inteiro:** cleanup → destroy → revoke, cada passo esperado e isolado; limpeza quebrada não troca o resultado nem esconde o erro original (agora travado em teste, com ordem do revoke).
- **Versão:** index, módulos, htmls e testes casados em `labs40`; `qualidade.js` idêntico nos dois repos, hash do CI atualizado.
- **Testes:** os 23 do `qualidade.js` ganharam os casos novos nos dois repos.

## ?v=labs39 — qualidade.js: glossário, Dice, axe-lite e RTL sem falso positivo (08/12/2026)

- **Glossário `wholeWord`:** a fronteira de palavra agora é a mesma do `tokenizeWords` — apóstrofo/hífen entre letras é parte da palavra, então "mba" dentro de "mba'e" e "pytũ" dentro de "pytũ-guasu" não contam como palavra inteira; entre aspas ('mba'), contam.
- **Dice de letras de verdade:** espaço e pontuação saíram dos bigramas ("abc def" = "abcdef"); fronteira de palavra é ignorada de propósito. É heurística de caracteres, não semântica — entre línguas diferentes o sinal é fraco, e isso está dito no código. Nome explícito novo: `characterBigramSimilarity` (`diceSimilarity` continua por compatibilidade).
- **axe-lite:** `aria-live` só é exigido onde há status/conteúdo dinâmico (id/classe de status, `<output>`, `aria-busy`, `data-live/status`, ou `dynamic:true` de quem chama). Página estática acessível não é mais falso positivo; comentário continua não contando.
- **RTL:** físico continua barrado por padrão, mas sai da conta o que já pensou em direção ou não depende dela: regra com todos os seletores escopados em `[dir=...]`/`:dir(...)`, `/* rtl:ignore */` antes da declaração, texto em string (`content:"left:"`) e par simétrico com o mesmo valor (`left:0;right:0`). Seletor misto (`.a, [dir=ltr] .b`) continua barrado.
- **Versão:** index, módulos, htmls e testes casados em `labs39`; `qualidade.js` idêntico nos dois repos, hash do CI atualizado.
- **Testes:** os 23 do `qualidade.js` ganharam os casos novos nos dois repos, mais regressões em `qualidade-avancada`.

## ?v=labs38 — Service worker: activate só apaga o próprio cache (08/12/2026)

- **Um app não derruba o offline do outro:** Tradutor e Sala moram na mesma origem (`gucras0.github.io`) e dividem o `CacheStorage`. O `activate` apagava todo cache que não fosse o atual — incluindo `sala-agentes-*`, com dicionários e módulos da Sala. Agora só apaga cache com prefixo `tradutor-livros-rpg-`/`tradutor-runtime-` de versão antiga, igual ao filtro que o botão "Reparar cache" já usava.
- **Versão:** index, módulos, htmls e testes casados em `labs38`.
- **Testes:** `tests/revisao-sw-cache.test.mjs` ganhou o caso do `activate` (6 testes): cache da Sala e de outro app sobrevivem, só o antigo do Tradutor sai.

## ?v=labs37 — Service worker: cache exato e erro de rede (08/12/2026)

- **Cache exato primeiro:** a busca no cache agora procura a URL com o `?v=` atual antes de ignorar a query. Com duas versões guardadas (transição de versão), a busca sem query devolvia a primeira que achava — que podia ser a velha. O `ignoreSearch` continua como reserva offline: só com versão anterior guardada, ela ainda abre em vez de tela morta.
- **Erro HTTP não ganha do cache:** 404/502/503 rápido não rejeita o `fetch`, então a página de erro vencia a cópia salva no `Promise.race`. Agora, com cópia na mão, erro HTTP vira falha e quem responde é o cache; sem cópia, a resposta de erro segue pra tela, sem fingir sucesso.
- **Versão:** index, módulos, htmls e testes casados em `labs37`.
- **Testes:** `tests/revisao-sw-cache.test.mjs` (5 testes de comportamento do `sw.js`) trava as duas correções.

## ?v=labs36 — Gemini: chave AQ. e modelo novo (08/12/2026)

- **Chave nova detectada:** desde 28/05/2026 o AI Studio emite chave de autorização começando com `AQ.`; o campo único agora reconhece `AQ.…` como Gemini (a antiga `AIza…` continua valendo), sem sondar empresa nenhuma. A chave já ia no cabeçalho `x-goog-api-key` — que é o jeito certo pra chave AQ., nunca Bearer nem na URL — e isso ficou travado em teste. Prefixo `gemini:` também força a empresa, igual às outras.
- **Modelo padrão novo:** em 01/12/2026 o Google passou a rotear `gemini-2.5-flash` pra `gemini-3.5-flash-lite` cobrando o preço do modelo novo; o padrão agora pede `gemini-3.5-flash-lite` pelo nome, sem surpresa de cobrança nem de comportamento. Quem digitou modelo próprio nos parâmetros continua mandando.
- **Testes:** `tests/revisao-gemini-aq-modelos.test.mjs` trava detecção AQ./AIza, hint e modelo padrão.

## ?v=labs35 — Revisão do api.js: Parar, reserva, calibração, rodízio (08/12/2026)

- **Parar tradução vale no loop:** o botão ⏹ agora atravessa o verificar-corrigir — antes o erro `aborted` era engolido pelo `catch` e o loop seguia corrigindo as próximas partes.
- **Chave de reserva sem vazamento:** no 429, a reserva entra pelo isolamento do `providerCallOptions` — modelo, endpoint e Project ID da principal (Watson/Cloudflare/local) não vazam mais pra outra empresa.
- **Calibração sem NaN:** `applyCalibration` entende os dois formatos de tokens (faixa direta do loop e `input/output/total` do livro/chamada); antes o segundo virava `{min: NaN, max: NaN}` e apagava os campos.
- **Rodízio por índice:** duas chaves da mesma empresa são tentativas distintas (antes o `find` por nome pegava sempre a primeira), e as falhas anteriores entram na conta pra quem já falhou ir pro fim da fila.
- **Glossário completo no postMessage:** `buildGlossaryPrompt` agora leva também as fontes online e a língua-alvo.
- **Versão:** index, módulos, htmls e testes casados em `labs35` (o descasamento labs32 × labs33 × labs34 apontado na revisão já tinha sido fechado; agora sobe tudo junto pra ninguém instanciar módulo duplicado).
- **Testes:** `tests/revisao-api-verify-alternate.test.mjs` trava as cinco correções.

## ?v=labs34 — Crash da cena 4, pack, IA Labs, agentEvent e blob (08/12/2026)

- **Crash corrigido:** chegar na cena final sem tipo escolhido (`state.type` nulo) quebrava o `render()` inteiro em `TYPES[null].hint`; e livro/aprender ganhavam um cartão de dica repetido. Agora a dica só entra pra mangá/quadrinhos, legenda segue com a oficina, e sem tipo nada quebra.
- **Pack comunitário:** exportar sem projeto carregado agora avisa "traduza um livro ou carregue um projeto primeiro" e para, em vez de chamar a memória com projeto nulo.
- **IA Labs sincronizado:** qualquer botão da partida (Minecraft, Servidor ON/OFF, Desligar stream, Exemplo Adamastor) reflete no interruptor "experimental ON/OFF" do topo — o `render()` sincroniza `#iaLabsOn` com `state.matchOn`. Experimental continua começando OFF.
- **Corrida do agentEvent:** o evento da partida agora espera `bgStartFromBook()` terminar antes de aplicar o `matchEvent`, então criar a partida a partir do livro não sobrescreve o evento que acabou de entrar.
- **Blob do caderno A4:** a URL temporária do "Abrir para imprimir" é revogada depois de 60 s (tempo de sobra pra aba nova carregar), sem vazar memória a cada abertura.
- **Versão:** index, módulos e testes casados em `labs34` (o descasamento labs32 × labs33 apontado na revisão já tinha sido fechado no labs33; agora sobe tudo junto).
- **Testes:** `tests/revisao-crash-pack-ialabs.test.mjs` (6 testes) trava as seis correções.

## ?v=labs33 — CSP frame + retry do CSS da abertura (08/12/2026)

- **CSP `frame-src 'self' https://www.youtube.com`**: iframe da própria origem (Tradutor × Sala, mesmo GitHub Pages) não é mais barrado; Spotify segue só link, sem embed.
- **`loadCss` com retry de verdade**: erro ou timeout de 3 s limpa a promise (`cssP=null`) e remove o link falho, então tocar em Começar de novo baixa o `app.css` outra vez em vez de reaproveitar a falha antiga; sucesso fica guardado e não rebaixa. Abertura continua leve (~3 KB) e ordem CSS → JS preservada.
- **Testes:** `tests/csp-frame-loadcss.test.mjs` (frame-src, retry, timeout/erro como falha, shell leve).

## ?v=labs32 — Privacidade, CSP, Spotify, aria e idioma (08/12/2026)

- **Spotify** continua só link nos créditos (sem player/embed) e agora o rótulo traduz nas 37 línguas; música e capas ON/OFF também traduzem.
- **CSP** apertada: `connect-src` sem `ws:`/`wss:` (o app não usa WebSocket); APIs e Ollama local seguem liberados, frame só YouTube.
- **Aria/idioma:** aria de língua, pack comunitário, livro restrito/só local, parâmetros do professor e botão Reparar cache ganharam chave nas 37 línguas (paridade conferida em teste).

## ?v=labs31 — Avaliação da tradução corrigida (08/12/2026)

- **`assets/avaliacao.js`** (idêntico nos dois repos, ao lado do `qualidade.js`): conjunto fixo de casos revisados por falante (`casos.jsonl` do formulário), chrF + exato + glossário + Unicode, relatório por língua e comparação com linha de base (regressão barra). Caso sem `revisadoPor` é rascunho e fica fora da nota; `from`/`to` vazios caem no padrão gn→pt em vez de criar grupo vazio no relatório.
- **Testes:** `tests/avaliacao.test.mjs` (8 testes) entra na suíte e no `ci-local.mjs`. Sem casos revisados de verdade ainda não há linha de base — guarani/tupi/sumério seguem experimentais.

## ?v=labs30 — Formulário do falante + soberania no ponto único (08/12/2026)

- **Formulário do falante** (`formulario-falante.html`, offline, sem rede): quem fala escreve frase + tradução revisada, glossário, variante e nota; casos ficam neste aparelho, exporta `casos.jsonl` revisado (com `revisadoPor`/`revisadoEm`) ou rascunho, importa JSONL existente, edita/apaga. Sem nome de quem revisou, não sai como revisado.
- **Soberania ligada no ponto único de saída:** `translateWithProvider` e o TTS do audiolivro chamam `assertEgressUrl` com o endereço real antes de qualquer fetch — livro restrito/só local não sai nem por chamada direta. Só loopback é local: LAN (192.168…) sai do aparelho e também é barrada.
- **CI:** auditoria de egress (fetch novo fora da lista justificada barra), `qualidade.js` com sha256 esperado igual nos dois repos, script axe/Playwright pronto (sem dependência instalada, diz que não rodou).
- **Cobertura honesta** em `docs/COBERTURA.md`: sem casos revisados por falante, língua é experimental.

## ?v=labs29 — CI, adaptador de API e navegador

- **CI que roda na mão e no GitHub igual:** `node ci-local.mjs` faz sintaxe de todo `assets/*.js`, os 23 testes do `qualidade.js`, a suíte inteira, versão única index × assets e CSP mínima. O workflow (`.github/workflows/ci.yml`, Node 22) chama o mesmo roteiro. Honestidade: o arquivo do workflow ainda não sobe pelo conector (403) — sobe pela interface do GitHub; o `ci-local.mjs` já vai no repo e prova o mesmo localmente.
- **Adaptador:** `content` em lista de partes (`{type:'text',text}`) vira texto nos formatos compatível e Watson — antes devolvia a lista e quebrava quem esperava texto. Servidor local em http na rede (192.168…) a partir da página https: a mensagem de erro agora diz que é conteúdo misto bloqueado pelo navegador e aponta localhost/https, em vez de um "não respondeu" genérico.
- **Navegador/CSP:** `'wasm-unsafe-eval'` liberado (Tesseract/Transformers/Kokoro/WebLLM rodam WASM no aparelho), worker do CDN liberado, CSS do Google Tradutor de reserva liberado; `object-src 'none'`, `base-uri` e `form-action` continuam trancados.

## ?v=labs28 — Procedência, revisão, soberania e CI (08/12/2026)

- Procedência por parte ligada no pipeline: máquina (`mt`, rascunho aguardando revisão de falante), `revisado` ao salvar edição na revisão, `comunidade` de pack/memória verificada e `manual`. A origem aparece na tela de revisão, no relatório de tradução e em `procedencia-e-recomendacoes.md` (contagem + parte a parte), e viaja na memória, no pack e no TMX/CSV sem ser rebaixada ao reusar.
- Soberania: interruptor "🔒 Livro restrito / só local" em Mais opções. Ligado, nada do livro sai do aparelho — sem IA online, sem pesquisa de fontes (nem o título), sem glossário gerado online e sem professora online no loop. Só memória, pack comunitário e IA local; parte que faltar para antes de qualquer rede e avisa.
- Pack comunitário agora entra de verdade (antes importava e não era usado): glossário mesclado e trechos na memória com origem `comunidade`, vencendo a memória de máquina — livro coberto pelo pack fecha sem chave e sem rede.
- CI reforçado (`.github/workflows/ci.yml`): sintaxe de todos os módulos, 23 testes do `qualidade.js` e suíte completa a cada push/PR. Documentação do pipeline em `docs/especificacao.md`.

## ?v=labs27 — qualidade.js novo + língua indígena (08/12/2026)

- `assets/qualidade.js` substituído pela versão revisada enviada de fora (mesmo arquivo, byte a byte, na Sala e no Tradutor — md5 conferido): i18n sem falso positivo em ja/zh/th e com placeholders, reparo só do cache deste app, cleanup aguardado, skew só local, axe-lite/RTL completos, storage sem prompt repetido, golden pelo corpo.
- Língua indígena: `nfc`/`unicodeAudit` (NFC, puso/apóstrofos só avisados, nunca convertidos; caractere perdido, mojibake, fonte legada, invisíveis, diacrítico solto), `missingGlyphs` (tofu), tokenização que não racha "mba'e", glossário aglutinante, procedência de cada trecho (máquina é rascunho até falante revisar), retrotradução só sinalizando suspeito, soberania (livro restrito/só local nunca sai do aparelho) e memória exportável em TMX/CSV aberto pra comunidade levar os dados.
- 23 testes novos em `tests/qualidade.test.mjs` com exemplos em guarani (`node --test`). Adaptação mínima: `repairCache` segue aceitando a lista de prefixos dos apps (sem seletor, nada é apagado) e `outline:none` segue barrando.

## ?v=labs26 — Qualidade revisada + língua indígena (08/12/2026)

- Revisão externa do `qualidade.js` aplicada (mesmo arquivo da Sala): ja/zh/th sem falso positivo, placeholders entre línguas, reparo só do cache deste app, cleanup aguardado, skew só local, axe-lite e RTL completos, storage sem prompt repetido, golden pelo corpo.
- Língua indígena: NFC em memória, glossário e TMX/TBX (NFD casa com NFC), puso em qualquer variante (ʼ ʻ ’ `) casa como o mesmo glotal, preflight avisa tofu (caractere fora da fonte padrão sai na Unicode embutida, sem virar '?' calado) e glossário/memória seguem só neste aparelho — TMX só sai se a pessoa baixar o arquivo.

## ?v=labs24 — Fases 7–8: packs e testes de fogo (08/12/2026)

- Pack comunitário exportar/importar em Mais opções (glossário + memória + diagramação, sem o PDF protegido).
- Teste de fogo: livro sintético de 100 páginas com IA simulada + pack ida-e-volta na suíte.

## ?v=labs23 — Bilíngue, grafia tupi/sumério, memória (08/12/2026)

- Memória e glossário casam grafia NFC/NFD e apóstrofo reto/curvo: tupi/guarani (î, ỹ, ') e sumério (ĝ, š, à) não perdem o termo nem o trecho do par bilíngue por diferença de codificação.

## ?v=labs22 — Qualidade: CSP, testes, performance (08/12/2026)

- CSP no HTML (object/base/form travados, script só do site + CDN/Google Tradutor, YouTube em frame, APIs/localhost em connect) e referrer enxuto.
- Auditoria P0–P3 registrada; abertura leve e motores sob demanda mantidos.

## ?v=labs21 — noKey, URL local, progresso, revisor (08/12/2026)

- Ollama/LM Studio/LAN: colar `ollama` ou a URL local no campo único guarda o endereço como endpoint (não como chave), sem Authorization; vale pra aluna, professora (inclusive no loop verificar-corrigir), testar chave e Aprender.
- Barra de progresso do topo só aparece traduzindo ou com % — aviso comum não mostra barra zerada.
- Revisor sem projeto avisa pra traduzir/carregar primeiro, sem inventar miolo/capa de 100 páginas.

## ?v=labs21 — Tradução primeiro, resto opcional ON/OFF (08/12/2026)

- O site funciona e a tradução vem primeiro: IA Labs/experimental (partida voxel, Golly, stream) começa OFF a cada abertura, mesmo colando a API; só liga no ON/OFF. Música da banda e capas de fundo ganharam ON/OFF próprio nos créditos (escolha guardada no aparelho). Escola de agentes, skin com historinha e estatísticas já eram opcionais.
- Botão **Parar tradução** no progresso do topo: cancela a chamada em andamento (AbortController) em livro, mangá e legenda; as partes prontas ficam guardadas para continuar depois.
- Ollama sem chave não é mais barrado no botão amarelo (o campo aceitava, o início pedia chave).
- Cache offline completo: fontkit e fontes Noto (Unicode + hebraico) no pré-cache do service worker e pacotes do Tesseract (tessdata) no cache de execução.

## 2026-12-08 — labs19: fonte Unicode no PDF + testes de impressão

## ?v=labs19 — Conectar local-ia, cache de fontes, fase 6, atalho (08/12/2026)

- Fase 6 ligada em Mais opções: revisor + cognatos + miolo/capa do projeto atual, sem chave. IA local (Transformers/WebLLM/Whisper/Kokoro) segue preguiçosa sob clique, e o Ollama sem chave entra pelo campo da API.
- Fontes Unicode/hebraica com cache no aparelho (Cache API + memória): baixam uma vez, reusam offline.
- Atalhos do PWA no manifest: Traduzir e Aprender direto do ícone.


## ?v=labs19 — Offline completo, Ollama, PWA (08/12/2026)

- Ollama local sem chave (`ollama` ou endereço da rede local no campo da API): traduz no aparelho/rede da pessoa, sem Authorization e sem gastar fichinha. CORS do Ollama precisa liberar a origem do site (OLLAMA_ORIGINS).
- Offline completo já na instalação do PWA: módulos, 37 línguas, cenas e motores de CDN guardados de uma vez; ícones do manifest locais. Vídeo/música continuam de rede, dito na tela.


## ?v=labs19 — Fase 6: offline, tabelas, miolo, capa, revisor, cognatos (08/12/2026)

- `assets/fase6.js` puro e testado: prontidão offline, tabela longa com cabeçalho repetido, miolo em cadernos com brancos, capa com lombada por páginas/gramatura, revisor local e cognatos falsos EN→PT. Roadmap fase 6 nos 37 READMEs.


Texto fora do WinAnsi (guarani com ỹ, tupi, grego, cirílico) não vira mais “?” no PDF diagramado: quando o livro tem esses caracteres, a Noto Sans (OFL) baixa preguiçosa e é embutida com subset, só nos trechos que precisam — o resto segue na fonte de sempre, e hebraico continua com a Noto Sans Hebrew. Teste novo trava junto: Unicode desenhado sem “?”, página cheia refluindo pra continuação sem perder token, booklet com ordem frente-verso e brancas pra fechar múltiplo de 4, e sangria de gráfica (3mm, TrimBox/BleedBox na página). Versão `labs19` no Tradutor.

## 2026-12-08 — labs14: interface enxuta no Android

Progresso no topo, enxuto: barra fina com % sempre visível durante o trabalho, sem rolar até o fim da tela (a barra duplicada do fim saiu). Uploads virou `details` nativo com `summary` “Uploads (n) · MB”: recolhido no Android, abre no toque, sem botão nem re-render. Versão `labs14`.

## 2026-12-08 — labs13: prévia, estimativa, testar chave, só diagramar

Antes de traduzir, em Mais opções na primeira página (botão amarelo intacto): **Prévia PDF + estimativa (sem traduzir)** baixa as 10 primeiras páginas diagramadas com o texto original e mostra a estimativa em faixa — páginas, partes, tokens (mín–máx), chamadas à IA (mín–máx com o loop de correção) e custo só quando o preço é conhecido na tabela (desconhecido é dito, nunca inventado). **Testar chave (1 chamada mínima)** manda um “Responda só: OK” com teto de 8 tokens pra conferir chave/empresa/Project ID antes do livro inteiro. **Só diagramar (sem traduzir, sem chave)** baixa o livro inteiro no layout original com o texto como está. Nada disso traduz nem gasta a chave além do teste mínimo dito no botão. Versão `labs13` no Tradutor.

## 2026-12-08 — labs12: últimos 4 pontos da revisão Google

Parâmetros do professor agora valem de verdade: `model`, `temperature` e `maxTokens` do arquivo de upload chegam na chamada da professora (no topo e dentro de `params`, sem vazar os da aluna), nos dois sites — na Sala o upload foi ligado ao treino/prova. Prefixo forçado (`cloudflare:CHAVE`, `mistral:CHAVE`) não some mais na re-renderização: o texto bruto fica guardado só pra exibição na aba, a chave enviada continua limpa. Salvamento sem engasgar: o Tradutor só grava no IndexedDB com parte pronta (ou na concordância) e re-renderiza no máximo 1x a cada 800ms durante a tradução; e traduz com pool de 2 partes em paralelo por padrão (`concurrency: 1` pra chave gratuita com limite baixo, teto 3), mantendo a ordem final. PDF de referência cheio de tabelas curtas não pula mais a geração do glossário: PDF só é glossário pronto com cabeçalho explícito de glossário; arquivo tabular (.csv/.tsv/.md/.txt) segue direto. Experimental continua OFF, site simples primeiro. Versão única `labs12` nos dois sites.

## 2026-12-08 — labs11: ordem de execução do fluxo

Validação antes de gastar tempo: empresa da chave e Project ID/Account ID conferidos no começo, antes de extrair o livro — erro de chave não aparece mais depois de ler 300 páginas. Em lote de livros, referência e glossário são lidos/gerados uma vez só e reaproveitados nos próximos livros (antes regerava a cada livro, gastando a chave de novo), e a pesquisa de fontes abertas anda em paralelo com a extração do primeiro livro. Versão única `labs11` nos dois sites.

## 2026-12-08 — labs10: revisão Google (FREE_AIS, gratuitas, Minetester, KISS)

Revisão aplicada nos dois sites. **Bug crítico corrigido:** no Tradutor, a lista de IAs gratuitas estava com parênteses em vez de colchetes e os botões saíam com uma letra só apontando pra lugar nenhum — agora nome, link oficial e descrição certos. **Campo único reconhece as gratuitas do indexador:** Cerebras (`csk-`), Hugging Face (`hf_`), GitHub Models (`ghp_`/`github_pat_`), SambaNova (UUID) e Cloudflare Workers AI (token de 40, com campo Account ID que abre sozinho, igual ao Project ID do Watson — e a mensagem da professora Watson agora pede o Project ID, com rótulo no campo). Formato ambíguo pode ser forçado com prefixo (`sambanova:CHAVE`, `cloudflare:CHAVE`), tirado antes de enviar; chave continua só nesta aba e nunca é sondada em outra empresa. **Sem disparo duplicado:** montar a tela só pinta o status, colar dispara uma vez só. **Minetester:** bônus de conclusão só na transição (não soma pra sempre), `move`/`break` validam coordenada e limite do mundo. **KISS:** painel de gratuitas é só busca (traduzida nas 37 línguas) + links oficiais — checkbox que prometia seleção automática e não rodava saiu. No Tradutor ainda: prompt leva só termo do glossário presente no trecho, referência que é livro oficial não vira glossário falso de prosa, busca com debounce e índice em cache, e clique duplo no botão amarelo não traduz duas vezes. Experimental continua começando OFF; site simples primeiro.


## 2026-12-07 — fundo1 (partida automática de pano de fundo)

## 2026-12-08 — labs9: um campo só de API, empresa detectada

Sem seletor de empresa: um campo só de chave. Colou a chave, o site detecta a empresa pelo formato dela (Gemini `AIza…`, Claude `sk-ant-…`, NVIDIA `nvapi-…`, Groq `gsk_…`, OpenRouter `sk-or-…`, ChatGPT `sk-proj-…`, DeepSeek, Mistral, xAI, IBM Watson) — detecção local, sem sondar empresa nenhuma com a chave, que continua só nesta aba. Chave não reconhecida mostra "API ?" e não é chutada pra outra empresa. Na Sala, colar outra chave adiciona outra empresa à escola pelo mesmo campo. Experimental continua começando OFF (labs7). Código reescrito limpo no final, sem gambiarra.


## 2026-12-08 — labs9: experimental começa OFF

O IA Labs / mundo voxel / Golly agora começa desligado nos dois sites: a página abre simples, como antes, e só liga quando a pessoa marca o ON/OFF (a escolha fica guardada no aparelho). Tradução e tarefa funcionam igual, sem o experimental.


## 2026-12-08 — labs1 (botão IA Labs + Saber mais do Golly)
- **🧪 IA Labs — donate for more** no canto superior direito dos dois sites (Patreon), com **experimental ON/OFF** ligando/desligando a partida voxel/Golly; ligado por padrão, preferência salva.
- **Saber mais** na lateral da bolha explicando a API jogadora, o hash-semente do mundo e o Bot Golly (B3/S23 leve, sem gastar chave), nas 37 línguas. Versão única `labs1`.


## 2026-12-08 — kiss1 (revisão Gemini: voxel, i18n, Golly ligado leve)
- **Voxel corrigido e idêntico nos dois sites:** células do Golly em `glow` (não azul escuro), fallback `#999999`, coordenada inválida recusada, vidro transparente não oclui, jogadoras intercaladas por profundidade, cor de acabamento da paleta aparece, parâmetros do professor só texto/número com chave sem caixa (chave de API ignorada).
- **Golly/partida ligado por padrão, leve:** botão ON/OFF desliga e a preferência fica; no Tradutor a partida carrega preguiçosa no idle, sem travar a abertura, e `app.js` ficou sem `innerHTML` (DOM/textContent, SVG parseado).
- Sala: rótulo do mundo voxel distinto do link Minecraft e textos novos traduzidos nas 37 línguas (127 chaves). Tradutor: impressão `pureBlack` em título/capitular/filetes/tabela, preflight de borda inferior, hifenização só em língua conhecida, templates mortos fora. Versão única `kiss1`.



## 2026-12-07 — voxel1 (voxel leve tipo Forma, API jogadora, bolha, diárias)
- **Voxel leve do zero** (`assets/voxel.js`, sem dependência): mundo esparso, primitivas caixa/oca/esfera/cilindro/pirâmide/escada/engrenagem/árvore, planta de 704 voxels, isométrico no canvas. Obra continua exigindo livro e cada bloco cita trecho.
- **Partida começa ao colar a API:** cada API colada (principal e professora) entra como jogadora com código-usuário da sessão e **personalidade única**; só quem entrou constrói. Chave continua só na aba, nunca guardada nem enviada pra escola.
- **Lateral delirando + bolha flutuante 💬:** jogadoras, personalidade, voxels, tempo e streaming da subjetivação a partir do livro — encenação local, sem chamada extra nem gasto da chave. **ON/OFF** desliga a partida sem parar tradução/tarefa.
- **Diárias:** tempo jogado por API + personalidade somam por dia no aparelho ao terminar/desligar. Roadmap nos 37 READMEs e docs com referências científicas e FOSS. Versão única `voxel1`, teste `voxel.test.mjs`.

## 2026-12-07 — README explica a partida de fundo + código único por IA
- **Código único dito por cada IA:** cada uma das 11 agentes ganha um código próprio da sessão (ex.: `GEM-XXXXXX`), diz o código sempre que fala no chat, e o código vai nos blocos, nos eventos e na sessão JSON; outra sessão, outro código. Versão única `codigo1`.
- Roadmap completo escrito nos 37 READMEs (feito × próximo) e na documentação.
- Seção nova nos 37 READMEs (guarani em segundo, manifesto intacto): partida automática atrás da interface, livro obrigatório com trecho citado por camada, construção e conversa das 11 agentes sem gasto extra da chave, câmera e feedback de quem assiste, reprises guardadas no aparelho (até 20) e download automático da sessão JSON + timelapse MP4 (WebM dito pelo nome) com texto de YouTube pronto.

- **Automatizado, sem botão extra:** livro adicionado liga sozinho a partida atrás da interface (canvas fixo intocável); tutorial roda sozinho antes, câmera gira pelo feedback, conversa de espera não finge progresso. **Livro obrigatório:** sem livro a partida não começa e cada camada cita um trecho do livro.
- Botões de tutorial, teste de carga, baixar sessão e YouTube saem da tela — **termina sozinha**: sessão salva no aparelho e baixada, timelapse gravado e baixado como `escola-partida-replay.mp4` (WebM dito pelo nome se o navegador não souber MP4). Replay manual continua.
- **Biblioteca de sessões:** reprises anteriores guardadas no aparelho (teto 20, sem duplicar), listadas pra baixar o JSON de novo.
- Versão única `fundo1`, teste novo `fundo-automatico.test.mjs`.

# Alterações e versões — Tradutor de Livros RPG

## 07/12/2026 — Partida ao vivo durante a tradução

- **Elas construindo enquanto traduz:** na tela final, ao lado dos agentes editando o documento, a partida ao vivo mostra as 11 agentes da escola (Gemini, ChatGPT, NVIDIA, Claude, Grok, DeepSeek, Qwen, Kimi, GLM, Breeze e TAIDE), cada uma com seu usuário, levantando um prédio camada a camada. O progresso real da tradução é que assenta os blocos — parte pronta, camada pronta, com reforço positivo (coraçãozinho) na agente da vez.
- **Conversa com humor leve:** entre uma parte e outra elas conversam e reclamam dos programadores e do Elon Musk, sem ofensa pesada. É encenação local (`assets/partida.js`), dita na tela: nenhuma chamada de IA extra, nenhum gasto da chave da pessoa, e a espera não finge progresso — bloco novo só com evento real da tradução.
- **Câmera e feedback:** planos cinema (letterbox), órbita, grua, close na camada, vista de cima, **overview isométrico** (mapa de losangos da obra inteira) e **mosca** (drone orbitando por cima). Mapa interativo: tocar numa agente no canvas escolhe ela e ela responde no chat. Quem assiste dá 💚/👎 no plano; o feedback fica só neste aparelho e o plano reforçado aparece mais no replay, o rejeitado menos (aprendizado por reforço simples por plano, sem fingir rede neural).
- **Replay, sessão e YouTube:** replay em timelapse da sessão gravada, download da sessão em JSON e do texto pronto (título, descrição e tags) pra pessoa subir o vídeo na conta dela no YouTube — ninguém sobe por ela e nenhuma chave vai no arquivo.
- **Antes da partida:** painel visível na tela final antes de traduzir, com **tutorial** (5 aulas: planta, bloco com progresso real, auditoria gentil, reforço positivo, formatura da camada) e **teste de carga** local (50 partidas × 40 eventos medidos no aparelho, chat com teto) pra provar que a partida não trava a tradução.
- **Menos movimento respeitado:** com a preferência ligada, sem conversa automática de espera e replay mais lento.
- Textos novos nas 37 línguas (672 chaves, guarani em segundo), manifesto intacto. Cache `partida2`, `partida.js` no pré-cache offline, teste novo `partida-ao-vivo.test.mjs` (50 arquivos de teste).

## 07/12/2026 — README direto pro anon (live demo no topo)
- Os 37 READMEs ganham, logo abaixo do link da demonstração ao vivo, o convite direto e sem ofensa pra quem chega de fórum: abrir a demonstração ao vivo (https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/), testar no Android com a chave de verdade — sem cadastro, sem instalar, chave só nesta aba — e, se quebrar, abrir ticket dizendo o aparelho e o passo onde parou.
- Traduzido nas 37 línguas (paridade 154 linhas, guarani em segundo); tupi/sumério em compostos descritivos, sem fingir atestação antiga. Só README e changelog: código, cache e manifesto intactos.

## 07/12/2026 — SVG sem XSS e capas dos CDs no próprio repositório

- **Diagrama escapado por inteiro:** `escXml` agora escapa também a aspa simples (`&apos;`) e remove caracteres de controle inválidos em XML. Título de conceito vindo do livro/da IA (`<img onerror=...>`, `"><script>...`) aparece como texto legível, nunca como marcação — vale na prévia da tela (`innerHTML`) e no SVG exportado, que aberto direto no navegador não executa script embutido. Mesma aspa simples nas outras funções de escape (interop/TBX, relatório visual, ComicInfo do mangá, estatísticas).
- **Capas sem hotlink:** as 5 capas dos álbuns da Rubik's Cube Human Rights saíram do CDN da Deezer (`cdn-images.dzcdn.net`) e moram no repositório em WebP 500px embutido (`assets/capas.js`, módulo preguiçoso, ~159 KB de imagem no total). Nenhum IP da pessoa é entregue a terceiro só para ver o fundo, o link não quebra se a Deezer mudar a URL, e as capas entram no pré-cache do service worker — fundo funciona offline. Rodízio por abertura, sob demanda e véu claro continuam iguais. Documentado em `docs/privacidade-lgpd.md`.
- Cache `api-fix5`, teste novo `svg-capas.test.mjs` (49 arquivos de teste).

## 07/12/2026 — Revisão externa 3 + custo em faixa e roteamento registrado

- **Arte não trava o PDF:** `page.objs.get` ganhou timeout de 3s (`pageObjectWithTimeout`); imagem que nunca resolve devolve `null` e é pulada, em vez de segurar a extração inteira.
- **Glossário:** linha separadora de tabela (`|---|---|`, com dois-pontos/espaços) nunca vira termo — filtro na linha e reforço depois do parse.
- **`constructPath` no formato do pdf.js 4.x:** os args são `[ops, coords, minMax]`; ler `coords` como pares (x,y) errava a caixa (rectangle guarda x, y, largura, altura). Agora `constructPathBox` usa o `minMax` quando existe, consome as coordenadas operação por operação sem ele, e aceita o formato novo DrawOPS intercalado.
- **`temperature`/`max_tokens` opcionais por provedor:** campo ausente não vai no corpo; endpoint custom desconhecido não recebe nenhum dos dois, e família o/gpt-5 não recebe `temperature` (e usa `max_completion_tokens` quando há teto). Quem aceita continua igual (NVIDIA/Watson 0.2 + 8192, Claude teto obrigatório).
- **Seam sem falso positivo:** cabeçalho/rodapé repetido em mais de 3 partes é mobília da página, não parágrafo duplicado; duplicado em até 3 partes continua acusado.
- **Wikipédia por idioma:** `try/catch` dentro do laço — pt falhando não impede en de rodar.
- **Service worker:** dicionários das 37 línguas entram no pré-cache da instalação (`allSettled`, um 404 não derruba o resto; manifesto já estava), e o network-first ganhou teto de 3,5s — com cópia no cache, rede ruim não segura a tela; atualiza por trás via `waitUntil`.
- **`#stage`/`#goat` não são código morto:** são o palco da skin visual novel (filme da Moema), ligados só quando a skin está ativa. Mantidos de propósito.
- **Estimativa de custo em faixa:** `estimateTokenRange` (min /5, aprox /4, max /3 caracteres), `estimateCallCost` e `estimateLoopCost` (chamadas mínimas = partes com problema numa rodada, máximas = teto de rodadas; correção local grátis fora). Preço vem de tabela datada (`PRICE_TABLE_AS_OF`); modelo sem preço conhecido devolve custo `null` e diz desconhecido — preço inventado não entra. Quem sabe o preço do próprio plano injeta `options.prices`.
- **Roteamento do loop registrado:** `project.verifyFix` guarda a estimativa e o motivo — professora ligada é sobrescrita da pessoa (provedor, modelo, motivo e data registrados), sem escola a mesma IA corrige e isso também fica dito.
- Cache `api-fix4`, teste novo `revisao-externa3.test.mjs` (49 arquivos de teste).

## 07/12/2026 — Revisão externa 2: imagem 1bpp, aviso resumido, professora keyless, SW waitUntil

- **Imagem preto-e-branco (1 bit por pixel) não apaga mais:** o PDF.js entrega `GRAYSCALE_1BPP` empacotado (8 pixels por byte, linha com stride `ceil(largura/8)`, bit ligado = branco) e a extração lia 1 byte por pixel — tudo depois do primeiro oitavo da arte virava branco. Agora desempacota bit a bit (buffer desempacotado continua aceito) e imagem `bitmap` do PDF.js também é recolocada.
- **Aviso de arte resumido:** página sem arte embutida não gera mais um aviso por página (livro de 200 páginas = 200 avisos). Vira um resumo único com a contagem e as primeiras páginas.
- **Professora sem chave (local/keyless) respeitada:** `providerCallOptions` exigia provider **e** apiKey da professora; sem chave, caía calado na config da aluna (modelo, endpoint e chave alheios). Agora basta declarar o provider — cada IA usa só o que é dela.
- **Service worker com `waitUntil` no cache:** a gravação no cache (mesma origem e CDN) entra no `waitUntil` do evento fetch; sem isso o navegador podia suspender o SW logo após responder e o `put` nunca acontecer.
- **Abertura sem tela morta:** o CSS carrega antes de importar o JS (sem piscada de layout), falha no `import` mostra mensagem e libera o botão Começar para tentar de novo (`started=false`, antes ficava travado), e teclado (`keydown`) aquece o carregamento igual ao toque.
- Cache `api-fix3`, teste novo `revisao-externa2.test.mjs`.

## 07/12/2026 — Robustez do api.js: palavra inteira, professora sem vazamento, timeout/retry, truncamento, offline

- **Termo proibido só como palavra/frase inteira (Unicode):** uniformizar, QA e variantes rejeitadas não usam mais `includes`/regex sem fronteira — "arma" proibido não toca "armadura", acento conta como letra, e proibido dentro da tradução certa ("Espada" em "Espada Longa") não duplica nem acusa erro; só ocorrência solta é substituída/acusada. Plural simples da tradução ("Experientes") conta como termo usado.
- **Glossário com vírgula na tradução:** CSV com aspas (`"espada, lâmina longa"`), tabela Markdown/pipe, tab e ponto e vírgula (Excel brasileiro) preservam a vírgula dentro da tradução; cabeçalho e separador de tabela são ignorados.
- **Professora sem herdar config da aluna:** no loop verificar-corrigir, mangá e legenda, modelo, endpoint e Project ID da aluna nunca vazam para a professora quando ela não define os dela; cada IA usa o padrão do próprio provedor.
- **Timeout, retry e 429:** toda chamada de IA tem timeout (180s), tenta de novo em 429/5xx/rede com espera crescente respeitando `Retry-After`, e não repete erro de chave. Limite persistente vira erro claro com trabalho salvo.
- **Truncamento detectado:** resposta cortada no limite de tokens (`finish_reason: length`, `max_tokens`, `MAX_TOKENS`) ou bloqueada não é aceita como tradução pronta — erro explica e manda traduzir em partes menores.
- **Offline com todos os módulos:** o service worker pré-cacheia na instalação todos os 33 módulos, manifesto, CSS e ícones (não depende de visitar cada oficina); a versão vem do registro `sw.js?v=api-fix1` num lugar só, e offline a busca ignora o `?v=` em vez de tela morta. Cache `api-fix1`.
## 07/12/2026 — 37 línguas: tupi, sumério e malaio

- **Três línguas novas na interface inteira:** **tupi (tupinambá, `tup`)**, **sumério (`sux`, em transliteração latina — eme-ĝir15)** e **malaio (`ms`, Bahasa Melayu)** entram no seletor das duas versões, com dicionário próprio completo (660 chaves, guarani continua em segundo, inglês em terceiro) e pré-cache offline. O Google Tradutor continua só reserva fora das 37.
- **READMEs nas 37 línguas**, paridade mantida, manifesto traduzido nas novas e intacto nas antigas; navegação com tupi, sumério e malaio no fim.
- **Termos modernos honestos:** tupi e sumério não têm palavra antiga para PDF, chave de API ou mangá — os textos usam compostos descritivos transparentes das raízes das línguas (kuatia, dub, inim…), sempre do mesmo jeito, sem fingir que são termos atestados. Nome próprio e formato (PDF, CBZ, Markdown ZIP) ficam como são.
- Cache `api-fix1`, SW v69.

## 07/12/2026 — Revisão Gemini + impressão de verdade (perfis, preflight, OCR escaneado)

- **Google Tradutor desliga ao voltar às 34:** quem escolheu língua fora das 34 (widget do Google carregado) e volta para uma das 34 não fica com o widget traduzindo por cima. O widget, scripts, iframes, banner, classes e cookie `googtrans` são removidos; se ele já tinha reescrito o texto da página, recarrega uma vez só nessa troca, com a língua já guardada, sem loop. Vale nas duas versões (funcional e sem história). Google continua só reserva fora das 34.
- **`notranslate` no livro inteiro:** original, tradução, revisão lado a lado, leitor tocando na palavra, dicionário do livro, glossário, anotações, audiolivro, balões de mangá, trechos do Aprender, biblioteca e uploads não são re-traduzidos pela interface nem pelo Google. O HTML de impressão sai com `lang` da língua do livro (não mais pt-BR fixo) e `notranslate` no título e nos capítulos.
- **Extração mais fiel:** imagem rotacionada no PDF (90°/inclinada) não some mais da arte extraída; cor do texto só é atribuída quando os índices batem com os itens filtrados (cor errada é pior que nenhuma); projeto sem geometria ganha tamanho de página padrão A4 em vez de `undefined`; exportar monta o documento uma vez só e reusa no PDF.
- **QA sem falso positivo gastando chave:** número com separador de outro locale (2.5 × 2,5; 1,000 × 1.000) não é acusado como ausente — número realmente diferente continua acusado. Resíduo em inglês não acusa tradução para o inglês nem palavra nativa ambígua (`for`, `are`, `not`) nas línguas em que ela existe.
- **Reflow legível:** a fonte não encolhe mais abaixo de 8,5pt para caber. Tradução que cresce (inglês→português cresce 15–25%) quebra para páginas de continuação do mesmo tamanho e colunas, sem perder linha; fólio, sumário, marcadores e referência “página N” apontam para a página física real. Quando cabe, continua página por página igual ao original.
- **Margem de lombada espelhada no PDF:** frente e verso com margem interna maior que a externa, par/ímpar (RTL inverte), mantendo a largura da mancha.
- **Negrito e itálico inline preservados:** `**negrito**`, `*itálico*` e `***ambos***` são desenhados com a fonte certa no PDF e viram `<strong>/<em>` em HTML/EPUB/MOBI e runs em DOCX; asterisco solto continua literal.
- **Preto puro no miolo** (`grayscale(0)`), título mantém a cor do original. **Rodapé de crédito opcional:** caixa na tela final liga/desliga (padrão ligado, só na página de créditos).
- **Perfis de PDF na tela final** (primeira página intacta): **Digital** (tela, sem espelhamento/sangria), **Impressão caseira** (frente e verso espelhado, padrão), **Gráfica** (sangria de 3 mm, marcas de corte, TrimBox/BleedBox, arte encostada na borda estendida até a sangria) e **Booklet** (livreto grampeado: completa múltiplo de 4 com brancas sem fólio e reordena em ordem de caderno; imprimir em modo livreto 2-up frente e verso, grampear no meio).
- **Preflight visual:** conferência de impressão na tela final e no relatório — fonte mínima, texto que não coube, páginas extras/brancas, sangria/trim/marcas, preto puro, margens, imagem ausente e resolução efetiva (piso 150 DPI impressão, 72 digital), tamanhos de página variados; aprovado ou com erros, com contagem ok/avisos/erros.
- **Hifenização guarani segura:** nunca parte dígrafo (`ch mb nd ng nt rr g̃`), vogal nasal nem puso glotal; palavra fora do alfabeto guarani não hifeniza.
- **OCR de livro escaneado (opcional, desligado por padrão):** página só com imagem e quase sem texto é detectada; ligando em Mais opções, o OCR roda página a página no aparelho (Tesseract, um worker, canvas solto, aviso de tempo), texto reconhecido entra marcado para conferir e nunca sobrescreve texto extraível; página que o OCR não lê fica vazia e avisada — a IA não inventa. Livro inteiro sem texto e OCR desligado para com erro claro.
- **Código limpo no fim:** versão única `impressao1`/SW v68 em index, imports, dicionários e pré-cache; textos novos nas 34 línguas (660 chaves, guarani em segundo), manifesto intacto, suíte verde com 45 arquivos de teste (novos: revisão Gemini, impressão, OCR de livro escaneado, integração dos perfis).

## 07/12/2026 — Revisão: idioma, notranslate, README e storage

- **Google Tradutor só fora das 34, de verdade:** se qualquer língua do sistema/da escolha guardada estiver nas 34, usa a tradução própria; a reserva do Google só entra quando nenhuma está. `?lang=` explícito fora das 34 continua valendo.
- **`notranslate`:** seletor de línguas, código, `pre`/`textarea` e texto marcado não são traduzidos pela interface nem pelo Google — nome de língua/marca e texto do livro da pessoa ficam intactos.
- **README alinhado nos 34:** navegação português, **guarani em segundo**, inglês em terceiro (estava inglês/espanhol antes do guarani). Manifesto intacto, paridade mantida.
- **Storage com prefixo da origem:** conferido por teste — toda chave `localStorage`/IndexedDB começa com `tradutor-`; `.gitignore` ganhou `*.tar.gz` (backup fora do Git). Cache `rev2`, SW v67.

## 07/12/2026 — Escola de agentes opcional no Tradutor (conector guiado)

- **Usar ou não usar, a pessoa escolhe:** na primeira página, desligada por padrão, a caixa **Escola de agentes (opcional)**. Desligada, o site simples funciona como sempre, sem botão extra: upload, chave, língua e o mesmo botão amarelo. Ligada, abre só o campo da segunda chave (IA professora: Claude, ChatGPT, Gemini, Watson com Project ID ou NVIDIA) e o mesmo botão amarelo manda: a IA barata (aluna) traduz e a forte (professora) só corrige o que a auditoria apontar no loop verificar-corrigir; em mangá e legenda, a professora tenta de novo o lote que falhou. Ninguém precisa abrir a Sala de Agentes direto. Chaves só na aba. Interface nas 34 línguas (638 chaves), frase nos 34 READMEs, manifesto intacto, teste `escola-conector.test.mjs`. Cache `escola1`, SW v66.

## 07/12/2026 — NVIDIA como provedor

- **Espaço pra chave da NVIDIA na primeira página:** no seletor da chave (item 3 do caminho KISS) entrou **NVIDIA** ao lado de Gemini, Claude, ChatGPT, IBM Watson e Muse. A chave é a `nvapi-` do build.nvidia.com, fica só na aba e vai direto do navegador para `integrate.api.nvidia.com/v1/chat/completions` (compatível com OpenAI), modelo padrão `meta/llama-3-3-70b-instruct`, com o mesmo pacote de sempre: glossário mandando, marcadores, loop verificar-corrigir. Erro de chave/créditos e bloqueio do navegador (CORS) são explicados na cara, sem fingir tradução. Lista de provedores atualizada nas 34 línguas e nos 34 READMEs, manifesto intacto, teste novo `nvidia.test.mjs`. Cache `nvidia1`, SW v65.

## 07/12/2026 — Mangá em lote (bulk) + biblioteca em par de idiomas

- **Módulo de mangá em lote:** vários capítulos de uma vez — CBZ, ZIP ou PDF por capítulo, imagens soltas num capítulo só, ou um ZIP com uma pasta por capítulo. Fila capítulo por capítulo com progresso (capítulo, página e percentual), um CBZ baixado por capítulo assim que fica pronto e relatório da fila no fim; capítulo que falha não derruba o resto, fica no relatório para tentar de novo. Balões de páginas seguidas vão juntos numa chamada só à IA da pessoa (antes: uma por página), só com o glossário que aparece naquele lote; balão repetido sai da memória/cache sem gastar a chave de novo. Memória do Android: OCR, tradução e desenho em fases, canvas solto página a página e página pronta guardada em bytes — nenhum canvas vivo acumula no lote (e o PDF não duplica mais a primeira página).
- **Biblioteca em par de idiomas:** o mesmo livro/capítulo no original e já traduzido, marcados **Par: original** e **Par: traduzido** na barra de uploads, viram base da tradução: trechos alinhados (por página/parágrafo, com âncora de número e nome quando as contagens divergem) entram na memória de tradução do aparelho e termos repetidos nos dois lados — nome e onomatopeia inclusive, desempatados pela posição no trecho — viram glossário que manda, na frente do resto. Vale para mangá, livro e legenda; o status conta quantos trechos e termos entraram.
- Interface nova traduzida nas 34 línguas, frase nova nos 34 READMEs (paridade mantida), manifesto intacto, teste novo `manga-bulk-pares.test.mjs`. Cache `manga1`, SW v63.
- **Escala e fila retomável:** a fila aguenta biblioteca grande — mil capítulos de mangá ou vários livros — guardando no aparelho só o registro leve do que já ficou pronto (id, título, páginas). Fechou a aba, volta, sobe os mesmos arquivos e continua de onde parou: capítulo/livro pronto é pulado, sem retraduzir nem gastar a chave. Progresso com respiro no Android para não travar a tela em lote grande. **Livros em lote:** vários PDFs entram na mesma fila, um livro por vez, cada um baixado quando fica pronto, com a mesma biblioteca bilíngue em par mandando na memória e no glossário de todos; um livro que falha não derruba o resto. Cache `fila1`, SW v64.

## 07/12/2026 — Traduções da interface terminadas

- **Faltava terminar:** o dicionário tinha 179 chaves completas nas 34 línguas, mas o mapa de tradução da tela só usava os rótulos principais — botão, ajuda, placeholder e status novos (primeira página KISS, Watson, loop, quadro, agentes) ficavam em português mesmo trocando a língua. Agora são **615 chaves × 34 línguas**: 367 textos estáticos novos e 69 frases dinâmicas com número/nome no meio (contagem, página, arquivo), traduzidos nas 33 línguas além do português, incluindo “Um botão só: traduz, audita o glossário, corrige e baixa o livro diagramado.” O mapa sai da fonte inteira (`keys.json`, guardada no offline), placeholder/title/aria-label/alt traduzem junto, e o parágrafo de SRDs antigos da página sem história ganhou chave. **Seletor: português, guarani em segundo, inglês em terceiro.** Teste novo `traducoes-completas.test.mjs` trava regressão (chave faltando, frase longa em português, ordem do seletor). Frase nova nos 34 READMEs, paridade 151 linhas, manifesto intacto. Cache `i18n2`, SW v62.

## 07/12/2026 — Documentação organizada

- **Índice novo em `docs/README.md`:** tudo explicado por pergunta — quero usar (primeira página KISS, chave e Project ID do Watson), quero entender (especificação e guia da comunidade, privacidade/LGPD, roadmap) e quero programar (API, changelog, testes) — com as regras que valem em todo documento. Manifesto e introdução dos READMEs intactos. O guia da comunidade foi atualizado para o fluxo atual de um botão só e o título quebrado da exportação Obsidian foi consertado. Link do índice nos 34 READMEs, paridade mantida. Em `docs/API.md`, seção nova **Provedores e o conector universal**: tabela de todas as APIs (Gemini, Claude, OpenAI e compatíveis, IBM Watson com IAM + Project ID, só-login) e a pesquisa honesta do conector universal Google/IBM — API Connect AI Gateway e App Connect existem, mas são empresariais com servidor; não cabem no Pages nem devem ver chave e livro, então o conector universal aqui é o `translateWithProvider`.

## 07/12/2026 — IBM Watson (watsonx.ai)

- **Espaço pra chave do Watson da IBM na primeira página:** no seletor da chave (item 3 do caminho KISS) entrou **IBM Watson (watsonx.ai)** ao lado de Gemini, Claude, ChatGPT e Muse. Escolhendo ele, abre um campo a mais, o **Project ID** do projeto watsonx — a IBM pede os dois; chave e Project ID ficam só na aba, nunca guardados. Por dentro, a chave da IBM Cloud troca por token IAM de curta duração (cache só na memória da aba) e a tradução vai pro chat do watsonx.ai (região us-south, modelo `ibm/granite-3-3-8b-instruct`), com o mesmo pacote de sempre: glossário mandando, marcadores, loop verificar-corrigir. Sem Project ID, o botão explica o que falta em vez de falhar calado. Cache `watson1`, SW v61.

## 07/12/2026 — Um botão só

- **Simplificado:** a tela inicial virou um caminho único — upload do livro, upload do glossário/referências (opcional), chave de API, língua da tradução e um botão amarelo **“Traduzir — o livro sai na outra língua”** (tipo detectado do arquivo: PDF livro, CBZ/imagem mangá, SRT/VTT/ASS legenda). Todo o resto — escolher tipo, Aprender, exemplo pronto, compartilhar, formatos, ferramentas — mora recolhido em **“Mais opções”**, nada apagado. Cache `unico2`, SW v60.

## 07/12/2026 — Memória no upload (Android)

- **Erro de insuficiência de memória ao subir livro:** referência, Aprender e biblioteca agora extraem **só o texto** do PDF — antes guardavam arte e fontes de todas as páginas só pra ler o glossário. No livro a traduzir, fonte repetida entra uma vez só (teto de 8 MB), arte guardada tem teto de 1400px em JPEG com orçamento total de 24 MB (o que passar é avisado no relatório, o texto traduz inteiro) e a leitura mostra página a página com respiro pro Android liberar memória. Mangá/comic em PDF vira blob JPEG por página, sem canvas vivo de todas as páginas. Limites recomendados menores e honestos pro celular (4 GB: 35 MB no total; sem medição: 30 MB), continua removível. Cache `unico2`, SW v60.

## 07/12/2026 — Um caminho principal por tela

- Varredura dos botões principais: opção demais saiu da frente. Exemplo/compartilhar, entrar na IA pelo chat, biblioteca/privacidade/acessibilidade, audiolivro/leitor/ferramentas do livro, oficina de legendas e ferramentas do Aprender agora moram recolhidos em **“Mais opções”**, num toque só — nada foi apagado. Na tela da IA, a chave ficou visível e o login virou secundário; o botão amarelo é o caminho. A IA local já carregada também deixou de ser recusada nas ações do Aprender e nas anotações. Cache `botoes1`, SW v57.

## 07/12/2026 — Botão “Começar a aprender” corrigido

- Apertar “Começar a aprender” sem chave ou sem tema só mudava um aviso fora da vista no Android: parecia que o botão não fazia nada. Agora o aviso aparece com rolagem até ele, explicando o que falta e onde resolver.
- Tema e objetivo ganharam campo na própria tela final do Aprender, sem precisar voltar de tela. A IA local já carregada (sem chave) agora é aceita pelo botão e faz o diagnóstico; aperto duplo não dispara duas vezes; resposta da IA sem perguntas vira erro explicado, não tela morta. Cache `aprender2`, SW v56.

## 07/12/2026 — KV apertado de novo (612 escritas no dia)

- **Causa:** o cliente mandava um POST a cada 3 segundos de atividade e a cada vez que o Android escondia a aba; cada POST virava ~1 escrita no KV (limite gratuito: 1.000 escritas/dia). **Correção:** a fila de eventos mora no aparelho e sai em lote grande — no máximo um POST a cada 5 minutos por aparelho, ou 25 eventos, ou ao sair da página; esconder a aba não manda nada; falha de rede devolve os eventos pra fila. Cada evento leva o dia em que aconteceu, então o lote atrasado conta no dia certo: o número atrasa alguns minutos, sem maquiar. Worker aceita lote de até 200 eventos (1 get + 1 put) e o painel/JSON/súmula de Estatísticas ficam 5 minutos em cache na borda (antes 30s), cortando leitura também. Desligar a estatística continua jogando a fila fora. Cache `kv2`, SW v55.

## 07/12/2026 — Botão “Estou com sorte” conferido e corrigido

- No exemplo pronto sem chave (e em projeto retomado já traduzido), “Estou com sorte” agora exporta o livro nos formatos marcados, sem pedir livro nem chave de novo. Antes caía em “ainda falta o livro”.
- O aviso de status aparece no topo da tela final e a página rola até ele: apertar o botão sem livro ou sem chave explica na hora, sem ficar escondido no fim da tela. Projeto retomado incompleto também é explicado.

## 07/12/2026 — Quadro de partes estilo gestão de projeto

- Quadro de partes bonito, com código próprio (sem copiar template pago): colunas por estado (pendente, traduzindo, auditando, corrigindo, pronto) rolando de lado no Android, linha do tempo com largura proporcional às páginas de cada parte e carga de cada papel (planejar, traduzir, auditar, corrigir) em partes e páginas, papel ativo destacado.

## 07/12/2026 — Tela dos agentes em tempo real

- Barra de progresso com percentual e parte atual, papéis planejar/traduzir/auditar/corrigir acendendo conforme o trabalho anda, registro das últimas ações e documento ao vivo: a última parte traduzida aparece na tela e muda a cada parte pronta. É uma IA só, a da pessoa — os papéis são as etapas, sem fingir equipe separada.

## 07/12/2026 — Loop verificar-corrigir e quadro de progresso

- Depois de traduzir, o livro passa pelo loop: auditar glossário, concordância, estrutura e marcadores; corrigir só o que falhou — primeiro a correção local e grátis (uniformizar termos proibidos + concordância), depois a IA da pessoa só nas partes com problema, no máximo 2 rodadas, e a correção só entra se o número de problemas cair. Audita de novo até passar ou bater o limite; o que restar vai pro relatório, sem giro infinito e gastando o mínimo da chave.
- Quadro de progresso por parte na tela final: pendente, traduzindo, auditando/corrigindo e pronto, com contagem e páginas de cada parte, compacto pro Android e com fundo legível.

## 07/12/2026 — Todo texto com fundo

- Sobre as capas rodiziando, nenhum texto fica direto na arte: painel do diálogo opaco com borda e sombra, texto principal e ajuda em cartão branco, links com contraste; página sem história com título e introdução em cartão. Alto contraste mantido.

## 07/12/2026 — Otimização sem função nova

- Exemplo pronto sem chave no menu inicial, ajuda de uma frase em cada tela e compartilhar num toque (nativo ou link copiado).
- Instalação do PWA leve: pré-cache de ~207 KB (antes ~1,8 MB + CDN na instalação); offline completo só no botão “Guardar para usar offline”. Capas da banda carregam sob demanda (atual + próxima), uma diferente a cada abertura. Dicionários JSON entram no offline e o reserva offline só responde navegação. Abertura sem erro em navegador sem `requestIdleCallback`, aviso sem JavaScript, foco e rótulos de acessibilidade nos campos.
- **Capas dos álbuns da banda rodiziando de pano de fundo** no utilitário (5 capas Carnaval 2027/2026, CDN leve 500px, crossfade 8s, véu claro, cartão opaco e texto legível no Android; sem movimento se a pessoa pediu menos movimento). Antes era o logo sob véu de 93% — invisível.

## 07/12/2026 — SRDs antigos e todos os abertos verificáveis

- Catálogo SRD ampliado num lugar só: **antigos** D&D 3.5 e d20 Modern (OGL, arquivo do documento oficial), Pathfinder 1e PRD e Starfinder 1e (OGL, Archives of Nethys), Fate antigo (Spirit of the Century/Dresden nos termos de busca), **OpenD6** (OGL), Fudge (OGL), True20 (OGL), GUMSHOE (CC BY 3.0), Dungeon World (CC BY 3.0), Traveller Mongoose 1e (OGL, arquivo) e BRP (BRP-OGL Chaosium). **2d20 (Modiphius)** entra marcado honesto: SRD gratuito, mas sem licença aberta de cópia — uso pelo programa World Builders/licença comercial, igual Savage Worlds. Livro oficial e glossário continuam mandando.
## 07/12/2026 — SRDs abertos oficiais

- **Capa do CD da banda de fundo** no site utilitário: arte leve (SVG da banda já no site) sob véu claro, texto legível e contraste mantidos no Android; skin com historinha intacta.

- **Um lugar só com os SRDs abertos oficiais** nas ferramentas do livro: D&D SRD 5.2.1 (CC BY 4.0), Pathfinder/Starfinder (ORC), Fate (CC BY 3.0), Blades in the Dark (CC BY 3.0), Ironsworn (CC BY 4.0) e Cairn (CC BY-SA 4.0) — busca, link da fonte oficial e trecho colado guardado como referência com licença e linhas numeradas, **abaixo do livro oficial e do glossário**. A pesquisa online automática também traz o SRD oficial quando o sistema casa. **Savage Worlds não tem SRD aberto**: a Pinnacle só licencia referenciar o sistema (Fan License) e proíbe reproduzir o livro de regras, então entra só o link da licença e a orientação de subir o próprio SWADE.
## 07/12/2026 — Revisão CAT e coerência

- **GUI CAT no celular:** original em cima com **glossário destacado e tocável**, tradução editável embaixo e **prévia da memória** com botão de usar.
- **Coerência do software inteiro:** **projeto único** com glossário, memória e biblioteca sempre com os mesmos nomes, **progresso visível** no cartão do projeto, **exportar sempre no mesmo lugar** (relatório visual e cofre Obsidian) e **erro sempre do mesmo jeito** (mesma caixa de status explicando o que houve e o que fazer, em qualquer tela). Fluxo: menu inicial, tipo, IA, arquivos, línguas, conferir/exportar; estados da parte (pendente, traduzida, conferida, com problema) e das skins (utilitária padrão, historinha opcional, explicativa do botão da união soviética) sem sinônimo solto.

## 07/12/2026 — Padrão utilitário, historinha opcional

- **Interface Android refeita, limpa e sem redundância:** o padrão agora é **utilitário direto** — sem visual novel, uma coluna, um botão principal por tela, cada botão no seu menu. A **visual novel virou skin opcional** (botão “skin com historinha” no rodapé; aperta de novo e volta). O **botão da união soviética** continua explicando cada função e o roadmap na skin sem historinha. Música da banda no rodapé compacto, manifesto do README e glossário intactos.

## 07/12/2026 — Relatório visual em slides

- **Relatório visual exportável:** tradução e aprendizado viram **slides HTML bonitos num arquivo só** (capa, números crus com barras, parte a parte, glossário, aprendizado, próximo passo), com navegação por toque/teclado e impressão. Botão nas ferramentas do livro e no grafo do Aprender; gerado no aparelho.

## 07/12/2026 — Grafo interativo

- **Mapa do grafo interativo:** tocar num nó abre a lição ou a revisão, arrastar move o nó, arrastar o fundo desloca, pinça/roda/botões dão zoom, recentrar volta, e o mapa atual exporta em SVG. O visualizador de diagramas (mapa/fluxo SVG/PNG) continua igual.

## 07/12/2026 — Exportação Obsidian

- **Cofre Obsidian num ZIP só:** biblioteca local e grafo de aprendizado viram notas Markdown ligadas por `[[wikilinks]]` (índice, `Biblioteca/`, `Conceitos/`) com mapa em **Canvas** (`Mapa.canvas`). Botão na biblioteca e no grafo do Aprender; gerado no aparelho, sem servidor.

## 07/12/2026 — Roadmap

- **Roadmap na skin sem história** (seção própria, nas 34 línguas) e link nos READMEs: estado atual, teste da comunidade no Android, como abrir ticket e o que vem depois. Documento em `docs/ROADMAP.md`.

## 07/12/2026 — Botões de volta aos seus menus

- **Sem barra no topo:** os botões que ficavam em cima, sem explicação e duplicando o menu, saíram. **Traduzir** (livro de RPG, mangá, comic, legenda) e **Aprender com o livro** moram no **menu inicial**, cada um com sua explicação; continuar de onde parou mora nos cartões do livro e do Aprender.
- **Botão da união soviética é mod/skin do aplicativo inteiro:** nos créditos, explicado. Só se apertar: a skin **sem historinha** (cada função explicada + roadmap) cobre a tela sem sair do aplicativo; aperta de novo, tudo some e volta a skin com história. Cena, arquivos, estado e música continuam do mesmo lugar — nada recarrega. A página direta `funcionalidades.html` continua existindo como fonte do mesmo conteúdo.
- Música de um player só, scroll, rodapé compacto, glossário e manifesto intactos. Abertura ~2 KB, cache `skin1`, SW v44.
## 07/12/2026 — Android retrato: nada cobrindo o texto

- **Bolha de uploads fora do caminho:** no Android em retrato ela deixou de flutuar sobre a cena e o texto. Agora é uma faixa no fluxo da página, entre o painel e a cena: recolhida é só um botão grande; aberta, rola por dentro e empurra a cena, sem cobrir diálogo, botões, seletor de idioma nem rodapé.
- **UX Android limpo:** hierarquia menu → cena → fala → ação, um botão primário por tela, voltar discreto, tipos em duas colunas.
- **Sem redundância:** Aprender fica só no menu inicial (fora da grade de tipos) e a barra de uploads vazia não ocupa as primeiras telas — aparece com arquivo ou na tela de upload.
- **Menu inicial no lugar dele:** os botões Traduzir, Aprender e outra versão ficam só na primeira tela, não no topo de todas.
- **Reorganização retrato:** escala visual enxuta (cena, rodapé e espaçamentos menores, mais conteúdo por tela) com toque grande (44–52px) e texto legível para terceira idade, diálogo com rolagem própria, navegação grudada embaixo do diálogo, painel e idioma quebrando linha sem estourar, rodapé compacto no fluxo. Música de um player só, scroll e manifesto intactos.
- Abertura continua ~2 KB, cache `bolha1`, SW v42. READMEs das 34 línguas com a frase nova traduzida, paridade mantida.
## 07/12/2026 — Idioma do sistema e tradução própria nas 34 línguas

- **Entra no seu idioma:** a página funcional e a página sem história abrem no **idioma do sistema/navegador**, com o seletor para trocar — a escolha fica guardada no aparelho. O **botão da união soviética** leva o idioma junto (`?lang=`), então a outra versão abre na mesma língua, ida e volta.
- **Tradução própria, sem Google nas 34:** cenas, botões, rodapé e a página de funcionalidades traduzidos pelo **dicionário do próprio site** (`assets/i18n/`), nas **34 línguas** dos READMEs, carregado sob demanda e pré-cacheado para offline. O seletor cresceu de 15 para as 34.
- **Reserva fora das 34:** se o idioma do sistema fugir das 34, aí sim o **Google Tradutor** entra como reserva, só para esse caso.
- **Painel estação espacial:** barra fina no topo com três botões grandes — Traduzir, Aprender com o livro e botão da união soviética — e luz de status online/offline. Simples, rápido, pouco toque: um toque cai direto onde precisa, sem atravessar as cenas.
- **Fácil igual estação espacial:** abre e funciona no idioma do sistema, **sem cadastro e sem chave para ver**; conexão ruim segue leve e offline, **retoma de onde parou** num toque, **um botão principal por tela** com texto curto, **erro explica** o que houve e o que fazer, e **salva automático** neste aparelho.
- **Tutor que pergunta antes:** no Aprender, a IA pergunta e a pessoa prevê antes de qualquer explicação; a explicação vem de **3 jeitos** (analogia, exemplo do livro, passo a passo), a **prática é adaptativa** pelo desempenho (leve/média/desafio) e o **padrão de erro** — o conceito que mais tropeça — vira **foco da próxima lição**.
- Abertura continua ~2 KB (2.290 bytes), música de um player só, scroll, rodapé compacto, glossário e manifesto intactos. READMEs das 34 línguas com a frase nova traduzida, paridade mantida. Cache `idioma2`, SW v41.
## 07/12/2026 — Diagramas no Aprender (SVG e PNG)

- **Diagrama dos conceitos:** na aba Aprender, o grafo vira **mapa** (conceitos em volta do tema, aprendido × aprendendo) ou **fluxo** (na ordem da lição, pré-requisito nomeado), com prévia na tela e download em **SVG e PNG**, gerado no aparelho a partir do grafo local e dos passos — sem gastar IA, sem inventar conceito nem termo; glossário e livro oficial continuam mandando. Bonito no Android, toque grande.
- **Rodapé curto:** só créditos e links — Patreon, website da banda, Estatísticas, botão da união soviética, Privacidade (LGPD) e playlist. Texto longo fora, cabe no Android.
- **Código redondo:** abertura continua ~2 KB (2.294 bytes), diagramas entram lazy pelo mesmo carregador dos outros motores, rewrite/limpeza no final da implementação como regra. Música de um player só, scroll, rodapé compacto e manifesto intactos. READMEs das 34 línguas com a frase nova traduzida, paridade mantida. Cache `diagrama1`, SW v39.
## 07/12/2026 — Versão sem história e botão da união soviética

- **Outra versão, direta:** `funcionalidades.html` explica cada funcionalidade sem história, sem visual novel, sem personagens e sem música — livro de RPG, mangá/comic, legendas, Aprender, glossário (que continua mandando), biblioteca/memória, revisão/anotações, leitor/dicionário, exportar/imprimir/ouvir, IA/chave/IA local, referência jurídica e privacidade/acessibilidade/offline/estatísticas. Leve, Android, toque grande, contraste e foco visível.
- No final da página, um botão escrito **botão da união soviética** leva à versão funcional (`index.html`). A versão funcional fica intacta — ganhou, nos créditos, o mesmo botão da união soviética: aperta vai para a outra versão, aperta de novo volta. Música de um player só, scroll, rodapé compacto e manifesto intactos.
- READMEs das 34 línguas com o link novo traduzido, paridade mantida. Limpeza/rewrite limpo no final da implementação, como regra. Cache `diagrama1`, SW v38 (página nova no pré-cache offline).
## 07/12/2026 — Ler tocando, anotações, dicionário, A4, projeto único, jurídico, acessibilidade e offline

- **Ler tocando na palavra:** glossário responde primeiro (livro oficial manda), depois memória, depois original × tradução. **Anotações de revisão tipo Plannotator:** marcar trecho, comentar (erro/termo/estilo/dúvida) e mandar todas as notas para a IA corrigir de uma vez; correção troca o trecho, nota sem trecho exato continua aberta e contada. Anotações locais, exportar Markdown/JSON, importar, viajam no projeto.
- **Dicionário do livro:** verbete por termo do glossário com exemplos do próprio livro, ocorrências e proibidos; baixa em Markdown.
- **Impressão A4 frente e verso:** margem interna espelhada para encadernar (20/25/30 mm), capítulo em página nova, número de página.
- **Projeto em arquivo único:** livro, glossário, memória, biblioteca e anotações num JSON só para outra pessoa continuar — sem chave de API, com aviso de que contém o texto.
- **Referência jurídica brasileira pública:** busca nas fontes oficiais (LexML, Planalto, Senado, Câmara), leis conhecidas por URN LexML conferida, artigo colado vira referência com artigo e linhas numeradas verificáveis — **abaixo do livro oficial e do glossário**, sem aconselhamento jurídico.
- **Acessibilidade:** fonte para dislexia (só baixa se ligar), contraste alto, texto grande, menos movimento, voz da interface com a voz do aparelho. **Offline de verdade:** pré-cache enxuto de telas/motores/cenas (tutorial pesado fora, ~1,5 MB de SVG a menos), botão “Guardar para usar offline”, CDN versionado em cache de execução; vídeo/música seguem de rede, dito na tela.
- Rodapé compacto, música de um player só, scroll e manifesto intactos. Abertura 2.294 bytes. READMEs das 34 línguas com a frase nova traduzida, paridade de 145 linhas. Limpeza/rewrite limpo no final da implementação, como regra. Cache `extra1`, SW v36.
- **Aprender além do básico:** diagnóstico com pré-requisito/domínio inicial/erro comum por passo, dica progressiva (1–3) sem entregar a resposta, domínio estimado e previsão de revisões (7/30 dias), fila por quem está mais perto de esquecer, flashcards cloze e importar TSV, auditoria de citação, refazer só capítulos errados, resumo de onde parou — e **trilha do objetivo, exemplo do próprio livro, erro que vira lição, resumo de 1 página por capítulo exportável, perguntar só com citação e progresso % por capítulo/revisão do dia**.
## 07/12/2026 — Leitor foliate-js, busca Pagefind local, Lanczos e manga-ocr opcional

- **Ler aqui mesmo:** EPUB/MOBI/CBZ abrem com **foliate-js** lazy — só baixa quando a pessoa abre um livro, arquivo não sai do aparelho. **Busca estática tipo Pagefind** na biblioteca (índice invertido local, sem modelo). Página pequena de mangá/comic ganha **upscale Lanczos** leve. **manga-ocr (~117 MB)** é só opção com aviso, nunca padrão. Código limpo só no final, quando tudo estiver decidido — igual manutenção de carro: primeiro implementar/decidir, depois o rewrite final. Cache `leitor1`, SW v35.
## 07/12/2026 — Oficina de mangá/comic/legenda

- **Balões editáveis:** revisão lado a lado com mapa de balões — arrastar (ou ↑ ↓) muda a ordem de leitura, setas mexem a posição, fonte de quadrinhos/mangá/clássica à escolha, limpeza do texto na cor amostrada ao redor do balão. Glossário de nomes e onomatopeias prioritário no prompt e aplicado depois da tradução: **o livro oficial manda**. CBZ sai com **ComicInfo.xml** (metadados) e capa da primeira página.
- **Oficina de legendas:** deslocar sincronia (±0,5s), consertar sobreposição e duração mínima, conferência de leitura por segundo (CPS) com avisos, falante e estilo **ASS** preservados ao ajustar, revisão junto do vídeo local (fala atual na tela) e transcrição **Whisper local** opcional. Tudo no aparelho (LGPD), rodapé compacto, música/scroll/manifesto intactos. Cache `quad1`, SW v34.
## 07/12/2026 — XLIFF/TMX/TBX, FSRS, busca por significado e IA local opcional

- **Troca com outras ferramentas:** memória exporta/importa **XLIFF e TMX**, glossário exporta/importa **TBX**. Glossário continua prioritário: TBX importado entra como referência e **o livro oficial manda** onde conflitar; glossário vivo e auditoria de termos intactos.
- **FSRS na revisão:** estabilidade, dificuldade e chance de lembrar marcam a volta do conceito na aba Aprender.
- **Biblioteca busca por significado** no próprio aparelho (embedding leve local, sem baixar modelo), com a busca de texto como reserva.
- **IA local opcional, só sob clique e com peso avisado:** texto local (Transformers.js ~100–500 MB, WebLLM ~1–4 GB), transcrição **Whisper** local (~40–150 MB) e voz **Kokoro** do audiolivro sem chave (~80–330 MB). Nada baixa na abertura, nada sai do aparelho além do modelo vindo do CDN quando a pessoa aceita. Rodapé compacto, música, scroll e manifesto intactos. Cache `local1`, SW v33.
## 07/12/2026 — Aba Aprender completa e rodapé que não cobre a tela

- **Aprender, tudo:** revisão espaçada (o conceito volta antes de você esquecer; esqueci/difícil/bom/fácil marca a próxima volta), mapa do grafo clicável (toque no conceito, cai na lição ou na revisão), citação clicável que abre o trecho da página, flashcards exportáveis em TSV (Anki) e JSON, modo prova só com prática e nota por capítulo, aprender em outra língua com os termos no original, e continuar de onde parou com a sessão guardada no aparelho. Tudo local (LGPD): entra no exportar/apagar tudo, respeita o “não guardar sozinho”, chave nunca guardada.
- **Rodapé compacto:** créditos com rolagem própria e player visualmente menor (o iframe continua 200×200 por dentro, para o autoplay não quebrar; a escala é só visual), palco mais baixo no retrato — rodapé não cobre mais metade da tela nem o diálogo/botões no Android. Música de um player só, scroll e manifesto intactos. READMEs das 34 línguas com a frase nova traduzida, paridade de 145 linhas. Cache `aprender2`, SW v32.
## 07/12/2026 — Auditoria LGPD e cartões que cabem no Android

- **Privacidade com interruptor, não só com promessa:** estatística agregada pode ser desligada na barra de uploads (e quem ligou GPC/Do Not Track já não manda); aparelho só viaja no evento de visita; língua do par não aceita dígito nem @, para campo livre não virar contador com nome próprio; contadores por dia têm retenção de 400 dias. **Guardar sozinho também desliga:** biblioteca, memória, retomada e grafo param de se guardar automaticamente; **Exportar tudo deste aparelho** e **Apagar tudo deste aparelho** num clique, direitos da pessoa sem formulário escondido. Chave de API continua só na aba, campo de senha sem autocomplete. Mapa completo em `docs/privacidade-lgpd.md`: o que fica onde, base legal em português claro, ROPA e RIPD resumidos, terceiros contados sem letra miúda — sem substituir o jurídico e **sem mexer no manifesto**. READMEs das 34 línguas com a frase de privacidade traduzida, paridade de 145 linhas.
- **Exportar em, arrumado:** tabela de opções em duas colunas que cabe no retrato Android, checkbox de tamanho normal (antes herdava a largura inteira do campo e quebrava a tela), cada formato com explicação curta — PDF para imprimir, DOCX para editar, EPUB para e-reader, MOBI Kindle antigo, HTML, Markdown ZIP, TXT — opção marcada destacada e resumo do que foi marcado. Outros cartões brancos idem: sem estouro, toque grande, fonte de 16px nos campos, contraste e foco visível, scroll preservado. Cache `lgpd1`, SW v31.
## 07/12/2026 — Memória, retomar, revisão, glossário vivo, conferência e OCR melhor

- Tudo que dá no GitHub Pages, no navegador da pessoa: **memória de tradução local** (trecho igual reaproveitado sem gastar IA, exportar/importar/apagar), **retomar onde parou** (trabalho guardado no aparelho durante a tradução), **revisão lado a lado** original × tradução com edição e reexportação sem retraduzir, **glossário vivo** com ocorrências e páginas de cada termo, **conferência de números/nomes/termos** apontando o que sumiu ou mudou. **OCR melhor:** página ampliada para ~2600px, nitidez depois do contraste, PSM 11 (texto esparso de balão) e segunda passada em balão fraco até 75% de confiança, testando variante normal e invertida (balão escuro) com PSM 6. Música, scroll, cenas e manifesto intactos. Cache `tudo1`, SW v30.
## 07/12/2026 — Aprender com o livro (LearnHarness no GitHub Pages)

- Novo modo na primeira escolha, **Aprender com o livro**, na modalidade jovem: tema e objetivo escritos pela pessoa, livro opcional. A IA dela, com a chave dela, lê os livros subidos, as referências e a biblioteca local como fonte, citando página/trecho; primeiro diagnostica onde o entendimento para (três perguntas), depois ensina passo a passo — prever, explicar, conferir — com prática separada. Grafo de conceitos do livro guardado no IndexedDB do navegador, exportar/importar/apagar, aviso de que limpar os dados do site apaga. Visual novel e voz do manifesto, manifesto intocado; música, scroll e cenas intactos. READMEs das 34 línguas em paridade (145 linhas). Cache `aprender1`, SW v29.
## 07/12/2026 — Concordância do texto do site, na voz do manifesto

- Auditoria de concordância em todas as telas e línguas da interface (pt, en, es, ja, he e rótulos de língua), sem mexer no manifesto: plurais preguiçosos com “(s)” fora (página/páginas, capítulo/capítulos, fala/falas, referência importada/referências importadas, coluna/colunas, título/títulos, núcleo/núcleos), verbo e adjetivo acompanhando o número (“1 página degradou”, “Mangá pronto” × “Quadrinhos prontos”), gênero e artigo corrigidos (“apartamento de classe média”, “cenas impossíveis e ficcionais”, “falas curtas”), imperativo masculino neutralizado no hebraico e no árabe. As cinco cenas em português foram reescritas no ritmo do manifesto — frase direta, quem impõe fecha, quem traduz abre, sem pedir licença à metrópole — mantendo fatos, humor e ficção assumida. Cache `conc1`, SW v28.
## 07/12/2026 — Biblioteca local no navegador (ideia do Paperless que roda no GitHub Pages)

- Referências e glossários já subidos ficam salvos no IndexedDB do navegador da pessoa (texto extraído + metadados), com busca no texto, reusar como referência na próxima tradução sem reupload, exportar/importar em arquivo JSON e apagar. Guardar manual na barra de uploads e automático ao usar referência numa tradução. Nada sai do aparelho, zero KV; aviso visível de que limpar os dados do site apaga a biblioteca. Paperless-ngx em si ficou de fora: servidor pesado não roda no GitHub Pages. Cache `bib1`, SW v27.

## 07/12/2026 — Economia de KV (alerta 50% do limite diário gratuito)

- **Causa:** cada evento de estatística fazia get+put por chave de contador (até 12 operações KV por evento; writes são o gargalo do plano gratuito) e o painel de estatísticas listava o KV inteiro, incluindo vídeos/ícones. **Correção:** contadores num documento JSON único (`stats:counters:v1`, migração automática do formato antigo ignorando vídeo/ícone); eventos em lote no cliente (junta 3s, um POST) e no Worker (acumula 20s ou 50 eventos) — 1 get + 1 put por lote; painel/JSON/súmula com cache de 30s na borda; vídeos e ícones via Cache API (KV só no miss de cada datacenter, Range fatiado do cache, ETag/304, immutable). Site, vídeo e estatísticas sem mudança de comportamento; números podem atrasar até ~1 minuto. Cache `kv1`, SW v26.

## 07/12/2026 — Player pausava logo que abria (autoplay mudo)

- **Causa:** player de 165×135 nos créditos é pequeno demais para o autoplay do YouTube (mínimo visível 200×200) e o watchdog desligava ao ver PLAYING mudo — a pausa seguinte ficava sem retomada. **Correção:** player 200×200 visível no rodapé persistente, `allow=autoplay`/`playsinline` no iframe, watchdog permanente (1s) conferindo `getPlayerState()` e `playVideo()` mudo antes do clique / com som depois sempre que não estiver PLAYING/BUFFERING; PAUSED/CUED/UNSTARTED retoma em 300ms. Clique/cena não movem nem pausam. Layout anterior mantido (rodapé persistente no fluxo, sem rodapé fixo novo), scroll do diálogo garantido (`overflow-y:auto;touch-action:pan-y`). Cache `musica18`, SW v24.

- **Limpeza de código sem mudar comportamento:** histórico obsoleto fora dos comentários de `musica.js`, URL da playlist Spotify numa fonte só (`musica.js`, usada nos créditos), variável morta e duplicação `freeze/schedule`/`timer`/`sceneMs` fora de `filme.js`/`app.js`, CSS sem linhas em branco duplicadas. Layout, scroll e música iguais. Cache `musica19`, SW v25.
## 07/12/2026 — Música de fundo com som (desmutar confirmado)

- **Player persistente sem som:** desmutar antes de o player estar tocando era revertido pelo `mute:1` e a trava "uma vez só" impedia qualquer retry — rolando mudo para sempre. Caça a pausas: nenhum `pauseVideo`/`visibilitychange`/`blur` sobre a música (filme WebM mudo pausa só a si mesmo; Spotify é só link; render não toca no rodapé persistente). **Correção:** player carrega já na abertura (não no idle, pronto antes do clique); primeiro clique em qualquer lugar faz `unMute+setVolume(100)+playVideo` síncrono e repete a cada clique/watchdog até confirmar `isMuted()===false` tocando; se algo pausar querendo som, retoma; confirmado o som, listeners saem e clique nenhum pausa/troca/move a música. Cache `musica17`, SW v23.

## 07/12/2026 — Player persistente: cena não move o player

- **Vídeo YouTube rola independente de onde clicar:** nenhum clique no site pausa, troca faixa ou recarrega o player (intocável, `pointer-events:none`, DOM persistente fora do diálogo, próxima/voltar só mudam a cena); o primeiro clique só desmuta **uma vez** (trava `unmuted`, listeners removidos).

- **Mudar de cena não muda o lugar do player incorporado:** créditos + player de fundo saíram do diálogo re-renderizado e viraram rodapé persistente (`#credits-end`, fora do `#dialogue`, posição fixa no final, depois da Estatística). Trocar de cena só troca texto/controles: o DOM do player nunca é recriado nem movido, a música continua sem recarregar/resetar, e o scroll do diálogo é guardado e restaurado a cada render.
## 07/12/2026 — Player de fundo nos créditos, sem bolha

- **Ao invés de bolha:** player da música de fundo incorporado no final do diálogo, junto aos créditos e depois do link Estatísticas (onde estava o Spotify), rolando automático (autoplay mudo, primeira interação só desmuta), intocável (`pointer-events:none` no player e no iframe — tocar nele não pausa), um player só, scroll Android mantido.
## 07/12/2026 — Scroll Android corrigido

- **Página não scrollava no Android:** fragmento CSS inválido quebrava a regra do `#dialogue` e o diálogo não encolhia no flex. **Correção:** fragmento removido, diálogo `flex:1;min-height:0;overflow-y:auto;touch-action:pan-y` (retrato: palco 42svh, diálogo ocupa o resto e rola), vídeo/palco `touch-action:pan-y`, arrastar sobre o vídeo não pausa o filme, bolha da música continua `pointer-events:none`.
## 07/12/2026 — Bolha da música não recebe toque (não pausa)

- **Bug Android:** tocar na bolha do YouTube pausava o próprio player de fundo. **Correção:** `pointer-events:none` na bolha, no holder e no iframe (CSS + inline no JS, inclusive no iframe criado pela API) — o toque passa à página e a primeira interação só desmuta, nunca pausa. Um player só, sem peso novo.
## 07/12/2026 — Um player só (dois quebravam a música)

- **Dois players com regras de autoplay conflitantes pararam a música** (fundo YouTube rolando × Spotify incorporado nos créditos sem autoplay, pausando o fundo). **Correção: um player só** — música de fundo YouTube dos últimos 3 álbuns Carnaval 2027 rolando automática (autoplay mudo na abertura, primeira interação natural só desmuta sem parar, PWA instalado com som direto, faixa <2min pulada). Player Spotify removido dos créditos; a playlist do Gustavo fica como **link** nos créditos. Mais leve no Android: um iframe a menos.
## 07/12/2026 — Performance Android + música de fundo automática

- **Página travando no Android, peso cortado:** um player de fundo só (YouTube, no idle pra não disputar CPU/rede com o filme WebM), Spotify lazy via IntersectionObserver (iframe só carrega quando os créditos chegam perto da tela), Deezer morto removido, listeners de scroll/wheel fora (saem após desmutar), animação CSS infinita sobre a cena removida, filme com preload metadata, service worker só same-origin/shell (nada de cachear iframe/API). Google Translate continua só ao trocar de língua.

- **Fundo rolando automático:** YouTube dos últimos 3 álbuns Carnaval 2027 sorteado, shuffle/loop, faixa <2min pulada, autoplay mudo já na abertura (bolha pequena no canto, sem cobrir texto); primeira interação natural só desmuta, sem parar nem recarregar; PWA instalado na tela inicial entra com som direto. **Player Spotify** da playlist do Gustavo continua incorporado no final, junto aos créditos depois da Estatística, mas sem autoplay — se a pessoa der play nele, o fundo pausa na hora, sem duplicar áudio.
## 07/12/2026 — Player Spotify no final, junto aos créditos

- **Player incorporado no final da página**, junto aos créditos e depois do link Estatísticas (último elemento do diálogo rolável, fluxo normal — sem cobrir texto nem botões; saiu a faixa de rodapé). **Play automático máximo:** embed carrega já na abertura e chama `play()` no `ready`; no navegador comum, a primeira interação natural chama `play()` síncrono no gesto; PWA instalado na tela inicial libera autoplay com som. Playlist do Gustavo, sem botões nossos; deslogado prévia de 30s, logado Premium inteiro; reserva YouTube mantida.
## 07/12/2026 — Música no Spotify (playlist do Gustavo)

- **Embed oficial do Spotify como principal**, playlist `RUBIK'S CUBE HUMAN RIGHTS` (https://open.spotify.com/playlist/4FcsvqnYYddP4p4T5T4K4C) via IFrame API: primeira interação natural chama `play()` síncrono, sem botões nossos, player no rodapé em faixa própria, sem cobrir texto nem botões; rótulo “Selecione seu idioma” ao lado do seletor, traduzido nas línguas da interface. **Ressalva:** deslogado toca prévia de 30s por faixa; logado Premium, inteiro. Reserva automática YouTube (autoplay mudo, toque só desmuta sem recarregar playlist) se a API do Spotify não responder em 10s.
## 07/12/2026 — Música: toque só desmuta + PWA instalável

- **Bug exato no Android:** autoplay mudo tocava (anúncio, depois Activation Time), mas o primeiro toque neutro **parava** o player e voltava o botão vermelho — o handler recarregava a playlist. **Correção:** player já tocando mudo na abertura; qualquer primeira interação natural só faz `unMute + setVolume + playVideo`, sem `loadPlaylist`/cue/reload. Bolha/layout atuais e sorteio dos últimos 3 álbuns mantidos, faixa <2min pulada, sem botões.
- **PWA instalável de verdade:** manifest no `<head>` da abertura com ícones 192/512/maskable (da logo da banda), service worker v12 pré-cacheando shell/manifest/ícones. Regra do Chrome: autoplay com som só após interação, MEI ou PWA instalado na tela inicial — instalado, a música entra com som; no navegador, entra no primeiro toque natural (escolher tipo/botão) ou em 3s.
## 07/12/2026 — Música corrigida no Android

- **Causa do “música não funciona”:** a API do YouTube só carregava no primeiro toque e o `playVideo()` rodava segundos depois, fora do gesto — o Android bloqueia autoplay com som assim; o estado PAUSED ainda cancelava a intenção de tocar e o listener era `{once:true}`, sem retry. **Correção:** player oficial carrega já na abertura com autoplay máximo permitido (`loadPlaylist`, não cue parado no botão vermelho; bolha clicável), se o navegador bloquear o som toca mudo e desmuta na primeira interação qualquer, sem botão; play com som também roda síncrono no toque (`unMute` + `playVideo` dentro do gesto), retry a cada toque até tocar de verdade, PAUSED não cancela a intenção, reserva Deezer só se a API nem responder em 20s. Continua: últimos 3 álbuns Carnaval 2027 sorteados, aleatório, faixa <2min pulada, sem botões, bolha 128×48 no canto sem cobrir o texto.
## 07/12/2026 — YouTube de volta como player principal

- **Player oficial do YouTube (IFrame API) de volta como principal** — estava melhor que o Deezer, cuja prévia de 30s deslogado não servia: últimos 3 álbuns Carnaval 2027 sorteados a cada visita, aleatório dentro do álbum, faixa com menos de 2 minutos pulada (sem royalties), sem botões nossos de pausar/play, só a música rolando, lazy no primeiro toque. **Deezer ficou só como reserva invisível** se a API do YouTube não carregar em 10s. Bolha do player menor no canto superior (128×48 no retrato Android, toque passa por ela), sem cobrir diálogo nem botões; layout retrato em faixas próprias (vídeo, diálogo rolável, seletor de língua embaixo, uploads abaixo da bolha), sem sobreposição.
## 07/12/2026 — Música no Deezer, álbum sorteado

- **Widget oficial do Deezer** no lugar do player do YouTube: discreto no canto, sem botões nossos de pausar/play, só a música rolando, lazy no primeiro toque. Como o widget não embaralha, **o site sorteia um dos últimos 3 álbuns** (dos 21 reais) de Rubik's Cube Human Rights (artista 298489131, conferidos na API pública do Deezer) a cada visita.
- **Ressalva honesta:** no celular, o widget do Deezer toca **prévia de 30s por faixa** para quem não está logado (regra do Deezer); logado no Deezer, toca inteiro. Se o widget não carregar em 10s, cai automaticamente para o player oficial do YouTube de reserva (pulando faixa <2min).
## 07/12/2026 — Pausar tocando na tela, sem botão Filme

- **Botão flutuante “Filme” removido e música sem botões de pausar/play** (só música rolando, player mínimo discreto, pular faixa <2min interno): pausar/retomar tocando/clicando na tela do vídeo, com ícone ⏸/▶ discreto por um instante (também nas Estatísticas; teclado Enter/Espaço no vídeo).
- **Causas do “pausar não funciona” no Android:** o toque no botão passava antes pelo destrava-autoplay e o clique pausava de novo no mesmo toque; pausado, o vídeo sumia e voltava a imagem estática; na música, o primeiro toque (inclusive no botão de pausa) carregava o player com autoplay e engolia o clique; no audiolivro, cada render criava um player novo e pausar não alcançava a fala. Corrigido: toque no palco/controles não passa pelo destrava, vídeo pausado fica visível congelado, música guarda a intenção de tocar/pausar mesmo com a API carregando (sem autoplay), audiolivro com player persistente e pausa que cancela a fala (continuar relê o trecho — `speechSynthesis.pause/resume` é falho no Android).
## 06/12/2026 — WebM tocando de verdade no Android

- Cena principal é o vídeo WebM em loop de 15s na página atual (sem slideshow de imagem estática, sem avanço automático dessincronizando a legenda, sem recarregar a cada render); pausar/retomar funciona; miniplayer de música menor no canto.

## 06/12/2026 — WebM no Android + música oficial

- **Vídeos não tocavam no Android:** iam embutidos em base64 dentro de JS de ~800 KB e um bloqueio de autoplay marcava falha permanente. Agora arquivo direto: **WebM VP9 principal + MP4 H.264 yuv420p faststart de reserva**, muted/playsinline/autoplay/loop, poster, toque para tocar se o autoplay bloquear, service worker fora do caminho dos vídeos (range). Estatísticas idem.
- **Música:** sem plugin oficial do YouTube Music; player visível discreto via **YouTube IFrame API oficial**, playlist dos álbuns da banda, play/pause/próxima, faixa <2min pulada pela duração da API, lazy no primeiro toque.
## 06/12/2026 — Vídeo real animado, loop perfeito

- **Animação de verdade, não zoom:** cada uma das 6 cenas de Moema virou vídeo animado por IA (personagens respiram/piscam, luz da tela), arquivo de **loop de 15s exatos** por cena, movimento sempre pra frente sem rebobinar: câmera passando pelos rostos, todos se olhando, voltando ao enquadramento inicial, crossfade dos últimos 2s nos primeiros 2s — começa e termina no mesmo lugar, emenda invisível; estilo psicodélico lofi (cores/luz derretendo sutil). No site cada cena toca em loop por ~30s; 6 cenas = ~3min e repete. MP4 leve (640px, sem faixa de som, muted, playsinline, lazy; único som é a música da banda), vídeo é a imagem principal de cada página e das Estatísticas, imagem estática como poster/fallback, botão **⏸/▶ Filme**, pausa com aba oculta e `prefers-reduced-motion` estático.

## 06/12/2026 — Filme corrigido: 30s por cena, ~3min de loop

- **Correção:** o filme ficava atrás da imagem principal opaca, a 55% de opacidade e trocando a cada 12s — invisível no Android. Agora as 6 cenas são a própria imagem principal em HTML5: cada cena fica **~30 segundos** com movimento contínuo visível (câmera lenta pan/zoom estilo jogo Flash antigo, respiro, luz da tela piscando), crossfade pra próxima, loop total de **~3 minutos** e repete, também nas Estatísticas. Botão **⏸/▶ Filme**, pausa com aba oculta e `prefers-reduced-motion` estático. Abertura continua ~2 KB.


## 06/12/2026 — Filme em loop do tour de Moema

- **Animação em loop como filme:** as 6 cenas do tour passam em crossfade longo com Ken Burns quase imperceptível, clima Lofi Girl (loop ambiente calmo de estudo/música, cenas devagar como filme ambiente), atrás da cena principal de cada tela (cada tela mantém a sua) e também na página de Estatísticas. Leve: preload progressivo (só a próxima cena), abertura continua ~2 KB, botão **⏸/▶ Filme**, pausa automática com aba oculta e respeito a `prefers-reduced-motion` (começa pausado, sem animação). Não bloqueia leitura, cliques nem upload.

## 06/12/2026 — Tour de Moema, imagem por momento (correção do ticket visual)

- **Nada de uma imagem só recortada:** **6 páginas, cada uma com cena diferente** gerada por IA: as 5 telas do tour de imobiliária — chegada na porta → andando pela sala → cozinha/corredor → quarto com moradores dormindo (línguas, sussurrando) → porta de saída, onde pessoa de terno e máscara chromakey verde entrega o arquivo com o livro traduzido — e Estatísticas com imagem própria e distinta, a turma no hall do elevador conferindo a planta e os números crus. Nada de recorte fingindo cena nova. Textos bem-humorados por momento, crédito de ficção/IA mantido.

## 06/12/2026 — Sala de Moema (ticket visual)

- **Novo visual da visual novel:** saem as imagens do Homem Cabra; entram **6 imagens geradas por IA no total, uma por página** (5 telas + Estatísticas), recortes de uma cena ultra-realista e impossível numa sala de estar classe média em Moema — Piaget, Vygotsky, Freud, Luria, Lenin, Stalin, Vladimir, Pablo Escobar, Kim Il-sung (líder antijaponês), Muse e outras IAs olhando ansiosos para a tela, como quem encara outra dimensão. Sem baseado, sem glorificar crime/violência/império.
- **Ficção assumida:** crédito no site, nas Estatísticas e nos READMEs — imagem gerada por IA, cena ficcional, não é foto real nem encontro histórico.
- **Textos reescritos em tom bem-humorado**, uma figura falando por tela — na ficção assumida da visual novel, até o FSB veio pedir para mudar o visual (piada da história, não fato real) — (Vygotsky linguagem social; Muse/IAs e a chave; Freud/Luria e as referências; Piaget e as línguas; Lenin/Stalin/Vladimir/Pablo Escobar só de figuração no ritual final), coerentes com o README/manifesto colonial — língua imposta fecha portas, a língua da pessoa abre — e mantendo instruções claras: tipos livro/mangá/comic/legenda, IA/chave, línguas, “Estou com sorte”, exportações, audiolivro e Estatísticas. i18n pt/en/ja/es/he.
- Abertura continua ~2 KB, imagens lazy sob demanda; READMEs das 34 línguas em paridade.

## 06/12/2026 — Estatísticas agregadas e anônimas

- **Súmula completa no painel:** gráficos de barras, por dia e por semana, funil visita→tipo→começou→terminou→exportou, mapa-múndi embutido por país agregado (centro do país, sem CDN/localização precisa), audiolivro/MP3, uso da API por rota e exportação da súmula em Markdown/texto/JSON. Números crus ao lado de tudo, zeros incluídos, percentuais com numerador/denominador e período exato.

- **Contadores agregados e anônimos:** visitas, tipo de tradução, línguas, formato de saída, erros e país agregado, no painel público https://tradutor-livros-rpg-api.guca0.workers.dev/statistics (página “Estatísticas” em pt, “Statistics” em en).
- **Privacidade:** sem guardar IP, nome, fingerprint, conteúdo dos arquivos, chave de IA nem localização precisa — só os contadores agregados.
- **READMEs:** frase sobre as estatísticas traduzida nas 34 línguas, na mesma linha e com paridade de linhas entre todos os README*.md.

## 06/12/2026 — Suporte ao hebraico (עברית)

- **Interface:** hebraico no seletor de língua (Google Translate `he` + textos próprios do Homem Cabra em hebraico), sugestão “hebraico” nas línguas e página em RTL (`dir=rtl`) ao escolher.
- **OCR:** Tesseract `heb` para mangá/comic em hebraico; direção automática RTL e sondagem de roteiro reconhece hebraico.
- **Livro RTL:** destino hebraico diagrama da direita para a esquerda — primeira coluna à direita, linhas alinhadas à direita, tabela com colunas invertidas, sem capitular/hifenização latina, ordem visual bidi ao desenhar e fonte Noto Sans Hebrew (OFL, lazy via CDN) para os glifos que a fonte padrão não tem.
- **Legendas RTL:** destino hebraico sai com marca de incorporação RTL por linha (SRT/VTT/ASS), tempos intactos; prompt pede ordem lógica.
- **Exportações:** HTML/EPUB com `dir=rtl` e EPUB com progressão de página RTL.
- **README.he.md** completo: 34 línguas em paridade, navegação atualizada em todas.

## 06/12/2026 — Concordância completa + primeira escolha pelo tipo

- **Concordância além do artigo colado:** motor novo (`assets/concordancia.js`) corrige a janela inteira do sintagma ao redor do termo do glossário — determinantes e adjetivos antes (com distância: “seu antiga Tensão Máxima” → “sua antiga…”), adjetivo/particípio depois (“Canhão de Trilho Média” → “Médio”; “foi alcançado” → “foi alcançada”), predicativo após cópula/relativo, pronome de retomada, singular/plural inclusive numeral forçando o plural do termo (“dois Canhão” → “dois Canhões”) e maiúsculas de título/tabela. Só mexe em classe conhecida em posição segura: “a média do Canhão de Trilho é alta” e “média distância” ficam intactos (falsos positivos conferidos em teste com casos reais do Rifts + SAMPLE). Relatório do livro, das legendas e do mangá/comic lista cada correção.
- **Auditoria de concordância do próprio site:** interface pt/en/ja/es, README em português e descrições conferidos; corrigidos “livro de RPG” → “livros de RPG” na abertura, “tu aparato” → “tu dispositivo” no espanhol, “Quadrinhos ocidental” → “Quadrinhos ocidentais” e “sua ia/rpg” → “sua IA/RPG” no README.
- **Saída igual aos livros feitos aqui:** página normalizada no tamanho maior do livro (capa/contracapa com sangria 486×747, miolo 477×729 no Rifts) escalando arte/caixas/margens, como no Rifts v1.2/Handbook; validado gerando créditos+introdução com geometria/arte do original e comparando com a referência — mesmo tamanho/contagem, arte recolocada, 2 colunas, fonte ajustada sem vazar, crédito só na página de créditos, relatório de alinhamento. Rodapé de crédito com acentos e IA/RPG maiúsculos.
- **Primeira escolha pelo tipo, sem redundância:** a pessoa escolhe primeiro **Livro de RPG / Mangá / Comic (quadrinhos) / Legenda** e o fluxo inteiro segue só aquele tipo — upload aceita os formatos dele (referência continua livre), textos só os pertinentes, direção já decidida pela escolha (mangá direita→esquerda, comic esquerda→direita; seletor redundante removido), exportações e audiolivro só no livro. Homem Cabra, IA/chave, línguas, referência e “Estou com sorte” mantidos; abertura continua ~2 KB.

## 06/12/2026 — Fonte reembutida testada com PDF real (Handbook Rifts)

- **Bug achado e corrigido:** sem `fontExtraProperties` o PDF.js não entregava os bytes da fonte e a reembutição nunca acontecia no site (caía sempre no mapeamento).
- **Subset sem acentos:** o subset de livro em inglês não tem glifo de ã/ç/é/í/õ/ü e o `encodeText` não avisa — desenharia ornamento no lugar. Agora a cobertura é conferida glifo a glifo (fontkit) e só o caractere faltante sai na fonte mapeada próxima; o resto da linha fica na fonte original (Palatino do Handbook conferida visualmente). Relatório lista os glifos faltantes por página.
- **Subset de título/ligadura rejeitado p/ corpo:** fonte small-caps ou com ligadura tt/ff mapeada na letra simples, espaço mapeado p/ ornamento e CFF/OpenType (subset inválido no pdf-lib) são detectados e não viram fonte do corpo.

## 06/12/2026 — Livro real (fidelidade visual)

- **Fonte original reembutida:** a fonte embutida é extraída do PDF e reembutida no livro traduzido quando possível; quando não dá, é mapeada para uma padrão próxima — o relatório de alinhamento diz, página a página, qual dos dois aconteceu, sem fingir igual.
- **Texto sobre arte/capa na posição:** texto que no original fica sobre arte ou capa volta sobre a arte/capa, na mesma posição, em vez de cair no fluxo da coluna.
- **Hifenização e justificação na língua de destino:** quebra de palavras com hífen e justificação seguem as regras da língua traduzida, não as do original.
- **Capitular, filete, cabeçalho e número no estilo detectado:** letra capitular na abertura, filete, cabeçalho e número de página reproduzidos no estilo detectado do original; capa sem número.
- **Margens e cor de título do original:** margens detectadas da geometria das páginas e cor exata dos títulos amostrada do original, em vez de valores padrão.
- **Tabela nas larguras detectadas:** colunas das tabelas nas larguras detectadas no original, com grade redesenhada.
- **Conferência visual automática página a página:** cada página gerada é comparada com a original e as divergências são marcadas no relatório.
- **Extras:** notas de rodapé no pé da página; sumário/índice e referências cruzadas clicáveis com números recalculados; marcadores (bookmarks) e metadados do PDF; recuo de parágrafo como no original; ligaduras preservadas quando a fonte as tem.
- **Limites honestos:** o subset de fonte embutido no PDF pode não ter o glifo de algum caractere do texto traduzido — nesse caso entra fonte de fallback e o relatório relata onde; o fontkit que faz a reembutição carrega lazy via CDN, só quando o modo livro precisa dele. Validado com páginas reais do Handbook e do escudo Rifts, além do documento sintético SAMPLE/VOID.

## 06/12/2026 — Limitações atacadas + abertura de ~2 KB

- **OCR (mangá/quadrinhos):** pré-processamento (escala p/ ~2000px, cinza, contraste por percentis), segunda passada automática em balões fracos (confiança <62% ou texto mínimo: recorte ampliado 3x, só troca se melhorar) e conferência editável página a página antes de desenhar (original com confiança, tradução e tipo fala/onomatopeia editáveis; desligável na tela de upload). Relatório traz confiança e marca 2ª passada.
- **Diagramação:** caixas/fundos vetoriais e cores extraídos da operator list e redesenhados atrás do texto; famílias de fonte embutidas detectadas e mapeadas p/ padrão próxima (serifada/sem serifa/mono — reembutir a fonte original exigiria fontkit); grade desenhada nas tabelas; comparação automática página a página vs original no relatório (caracteres, arte, caixas, fontes).
- **Audiolivro MP3 real:** botão gera MP3 de verdade via TTS com a chave ChatGPT/OpenAI da pessoa (trecho a trecho, concatenado); Gemini/Claude/Muse recusam com erro claro. Advertência atualizada. Voz offline no navegador não entrou (modelo pesado p/ Android) — ouvir na tela segue com a voz do aparelho.
- **MOBI com imagens:** arte embutida como registros de imagem + capa no EXTH. Validado com parser real (pacote Python `mobi`/kindleunpack, só no teste): extraiu HTML + imagem; o parser achou e corrigiu 3 bugs de header (EXTH padding, NCX, flags).
- **Limites medidos:** recomendação escala pela memória/núcleos que o navegador expõe (2 GB→30 MB total, 8 GB→120 MB), exibida na barra; continua removível.
- **Abertura ~2 KB:** `index.html`+crítico = 2.035 bytes medidos (antes: abertura completa 270 KB; etapa leve intermediária 80 KB). App, CSS completo, imagens, música, seletor de língua e créditos carregam sob demanda (clique ou idle). Sem minificação opaca do código-fonte.

## 06/12/2026 — Abertura leve (reescrita enxuta, sem perder função)

- A abertura carrega só a visual novel: `app.js` + `providers.js` + `tipos.js` (fontes únicas de provedores de IA e classificação de arquivo). Motores (`api`, `layout`, `manga`, `legendas`, `exportar`, `audiolivro`) e CDN (PDF.js/Tesseract/JSZip) só entram sob demanda, via dynamic import versionado `?v=leve`, no clique de começar/ouvir; a ponte `postMessage` também carrega a API só quando chega mensagem.
- Imagens: Homem Cabra e logo eram SVG com base64 dentro (+33%); viraram WebP direto no tamanho exibido (etapa 1: 60→46 KB; logo: 69→4,8 KB).
- Medido: abertura 270 KB → 80 KB (−70%); JS da abertura 135 KB → 25 KB (−82%). Sem minificação opaca: código continua legível e auditável. Service worker v5, rede-primeiro.
- Nenhuma função removida: 5 telas, upload/limites, IA/chave, línguas, livro/mangá/quadrinhos/legendas, concordância, exportações PDF/DOCX/EPUB/MOBI/HTML/Markdown/TXT, audiolivro com advertência e API/Worker intactos. Teste e2e ganhou trava contra import estático de motor no `app.js`.

## 06/12/2026 — Exportação MOBI

- **MOBI (Kindle antigo)** no seletor da tela final: gerador PalmDB + PalmDOC/MOBI + EXTH em JS puro (`assets/exportar.js`), HTML simples UTF-8 sem compressão, sem CDN nova. Formato legado — Kindle atual prefere EPUB. Validado com dados sintéticos SAMPLE por parser próprio no teste (estrutura, headers e texto recuperável); sem kindlegen/ebook-convert no ambiente para conferir abertura.

## 06/12/2026 — Worker REST publicado na Cloudflare

- API REST no ar em https://tradutor-livros-rpg-api.guca0.workers.dev (Worker `tradutor-livros-rpg-api`, subdomínio `guca0.workers.dev`), conferida ao vivo com `GET /v1/info` e `POST /v1/glossary/parse`. READMEs das 33 línguas, `docs/API.md` e `api/v1/info.json` atualizados com a URL real.

## 06/12/2026 — READMEs com todas as informações do site

- READMEs das 33 línguas reorganizados sem redundância e com paridade de estrutura: Homem Cabra/visual novel, upload e limites, método com fontes e concordância, modos livro/mangá/quadrinhos/legendas, exportação em PDF/DOCX/EPUB/HTML/Markdown/TXT, audiolivro com advertência, IA/chave, API/Worker (publicado depois, ver topo), código limpo e testes sintéticos SAMPLE/VOID, limites honestos, direitos/fontes, backup/restauração, manifesto colonial, banda e streaming.

## 06/12/2026 — Audiolivro visível na tela final

- O cartão **Audiolivro** agora aparece na tela final junto da exportação mesmo antes de traduzir, explicando que lê o livro traduzido por capítulos (ouvir, pausar, trocar de capítulo, velocidade/tom e roteiro de narração depois da tradução) e com a advertência visível: a leitura usa a voz do aparelho; baixar MP3 só com serviço de TTS e chave da pessoa — o navegador não gera o arquivo de áudio. Antes o cartão só nascia depois da tradução, então ninguém via a opção. Imports versionados `?v=audiolivro-visivel`.

## 06/12/2026 — Correção de inicialização + exportar em qualquer formato

- **Causa do site quebrado após a refatoração:** o service worker servia JS em cache-first e os imports internos (`./api.js`, `./manga.js`...) não tinham versão — visitante que já tinha aberto o site recebia o `app.js` novo misturado com módulos antigos em cache, o import de nome novo falhava e a inicialização inteira morria (Homem Cabra quebrado, diálogo vazio, "Próxima página" morto). Correção na causa raiz: todos os imports internos versionados com o mesmo `?v=`, service worker rede-primeiro (cache só offline, cache v4) e imagem do Homem Cabra já no HTML.
- **Exportar em qualquer formato:** seletor na tela final — PDF diagramado, DOCX, EPUB, HTML, Markdown ZIP e TXT, todos a partir do mesmo documento unificado (`assets/exportar.js`; DOCX/EPUB são ZIP de XML com o `zip.js` existente, sem CDN nova; arte embutida vai junto). Estrutura validada em teste com dados sintéticos SAMPLE (ZIP íntegro, XML bem-formado, mimetype do EPUB primeiro).
- **Critério de qualidade do PDF** (referência: livros diagramados à mão aqui): mesmo nº de páginas e tamanho do original, arte na posição, colunas/caixas/tabelas como blocos (tabela em fonte mono, caixa em itálico, título com cor), fonte ajustada por página sem vazar, rodapé de crédito só na página de créditos e **relatório de alinhamento por página** (tamanho, colunas, fonte, arte recolocada x total, coube ou não) — onde degradar, o relatório diz, nunca finge igual.

## 06/12/2026 — Diagramação única e refatoração sem gambiarras

- Motor de diagramação único (`assets/layout.js`): documento unificado (páginas, blocos, arte, balões, legendas) diagrama livro, mangá, quadrinhos e legendas; renderizador PDF a partir do mesmo documento.
- Livro: extração agora guarda geometria (posição/fonte), detecta 1/2/3 colunas, extrai arte embutida por página e recoloca na posição original, fonte ajustada por página, títulos/listas/tabelas como blocos, relatório de arte não extraída e texto que não coube. Não promete idêntico ao original.
- Gambiarras eliminadas: URLs de CDN espalhadas (agora `assets/cdn.js`), quebra de linha duplicada em 3 módulos, parse de JSON duplicado, projeto falso só para concordância em mangá/legendas, glossário carregado 3× no app, ZIP dentro do api.js, `btoa` com spread estourando pilha, fontes online ordenadas ao contrário.
- Templates de layout reutilizáveis no motor (`TEMPLATES`/`applyTemplate`: livro 1/2/3 colunas, caixa, tabela, fatura, contrato, balão, legenda — referência Canva/Gamma) e marca d'água **SAMPLE/VOID** em documento sintético de teste, para nunca confundir com documento real.
- Testes com dados sintéticos (`tests/synthetic.mjs` + `tests/layout.test.mjs`, seed fixa, referência Mockaroo/Faker): nomes, endereços, faturas e valores falsos nas páginas/balões/legendas de teste — nenhum dado real em fixture.
- API v1.7.0: `extractPdfDocument` devolve também `layoutPages` e `warnings`; novos `applyConcordance` e `parseJsonArray`; métodos antigos intactos.

Histórico do site e do repositório, agrupado a partir dos commits reais (todos em 06/12/2026, o dia em que o projeto nasceu e foi refeito várias vezes). Site: https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/

## 06/12/2026 — Modo legendas

- Novo modo legendas no site: SRT, VTT ou ASS/SSA marcados Traduzir são traduzidos fala por fala em lotes de 40 com 5 falas anteriores de contexto, com a IA/chave da pessoa e o glossário das referências. Tempos, ordem, estilos e tags principais (itálico, `{\an8}`, nome de falante) preservados; fala curta de até 2 linhas (~42 caracteres/linha); verificação final de concordância antes de exportar; saída no mesmo formato de entrada + relatório .md marcando falas sem tradução e linhas longas.
- Limite honesto: tradução real com chave de API ainda não testada ponta a ponta; parse/exportação conferidos com arquivos sintéticos (tempos idênticos no round-trip).

## 06/12/2026 — Modo quadrinhos (ocidental) + mangá

- Os dois modos coexistem, com chave de direção na tela de upload: Automático (japonês = mangá, direita→esquerda; resto = quadrinhos, esquerda→direita), Mangá ou Quadrinhos manual. Manhwa/manhua caem em quadrinhos no automático. Mangá já traduzido em inglês continua direita→esquerda: a chave na tela avisa esse caso e a escolha manual sempre manda sobre a detecção. Com língua em "detectar automaticamente", uma sondagem OCR jpn+eng na primeira página decide pelo roteiro predominante (kana/kanji = mangá RTL; latino = quadrinhos LTR).
- Cor do fundo do balão amostrada dos pixels ao redor antes de apagar: caixa de narração amarela continua amarela, balão colorido mantém a cor; fundo escuro ganha texto branco.
- Onomatopeia continua intacta, com asterisco ao lado e tradução no rodapé, nos dois modos.

## 06/12/2026 — Modo mangá

- Novo modo mangá no site: imagens ou CBZ/ZIP (e PDF junto) marcados Traduzir passam por OCR no navegador (Tesseract.js, dados de língua baixados só ao usar), balões agrupados e lidos da direita para a esquerda, tradução em lote por página com a IA/chave da pessoa, verificação de concordância e desenho de volta no canvas. Sai CBZ + PDF + relatório .md.
- Onomatopeia/texto fora de balão não é apagado nem coberto: a arte fica intacta, a tradução entra como notinha com asterisco ao lado ("*BOOM*", estilo scanlation) e lista no rodapé da página (faixa branca acrescentada embaixo, *1 *2 se várias). Balão de fala continua apagado e reescrito dentro.
- Limite honesto: OCR e agrupamento de balões são heurísticos; onomatopeia e texto sobre arte precisam de conferência pelo relatório.

## 06/12/2026 — Verificação final de concordância

- Adicionada verificação final de concordância no site antes de colocar o texto de volta no livro: corrige artigo/possessivo antes de termo do glossário com gênero marcado (ex.: “seu Tensão Máxima” → “sua Tensão Máxima”).

## 06/12/2026 — READMEs organizados e traduzidos por completo (atual)

- Texto canônico reorganizado uma última vez, sem redundância, e traduzido por completo para as 33 línguas (paridade de conteúdo, não mais versões resumidas).
- Esta página de alterações criada a partir do histórico de commits.

## 06/12/2026 — Live demo e manifesto colonial

- `23259e2` “▶ Click here live demo” bem grande no começo dos 33 READMEs, com o link do site embaixo.
- `b2feca0` Link do site bem grande no começo dos READMEs.
- `d9739fe` Manifesto “Por que traduzir é libertar” nos 33 READMEs: contexto colonial (Bósnia, Taiwan, Brasil, China, Irlanda, com links da Wikipédia), povos indígenas e guarani vivo, narrativa do autor, psicologia e análise institucional do micropoder linguístico, citações e referências em estilo científico.
- `a9e5342` Começo e fim dos READMEs arrumados, resuminho da banda traduzido sem redundância.
- `7b341ed` “Quem é Rubik's Cube Human Rights” nos READMEs.
- `58464be` Links de streaming confirmados + lista RouteNote nos READMEs.

## 06/12/2026 — GitHub em 33 línguas

- `070e5bcd` GitHub bilíngue PT/EN.
- `bc8ecd4` Guarani, francês, árabe, dinamarquês, alemão, chinês e japonês (9 línguas).
- `349eb09` Espanhol. `dd380e8` Russo. `2ffe9eb` Esloveno e ucraniano.
- `d0e24c0` Azerbaijano, italiano e romanche (Suíça), persa (Irã), africâner, zulu e xhosa (África do Sul), indonésio, esperanto, sueco e irlandês (24 línguas).
- `5b46d85` Javanês. `e6019d3` Taiwanês (chinês tradicional).
- `f7769f4` Hindi, coreano, turco, vietnamita, tailandês, polonês e holandês — 33 línguas no total, todas linkadas no topo de cada README.

## 06/12/2026 — NFO e QR do Patreon (só no GitHub)

- `7684069` QR code do Patreon (`assets/qrcode-patreon.svg`).
- `0249281` QR chegou a entrar na página; `f1515ce` revertido por ordem do autor — sem alterar o site, fica só no GitHub.
- `76415bf` `README.nfo` e `RUBIKS-CUBE-HUMAN-RIGHTS.nfo` estilo grupo hacker, com o QR do Patreon em ASCII.

## 06/12/2026 — Google Tradutor na interface

- `18225ab`/`b884fbd` Tradução da interface terminada/forçada.
- `ca44ea6`/`669309d` Google Tradutor na interface: diálogo e botões traduzem ao trocar a língua no seletor; tirar os limites mostra “sem limite”.

## 06/12/2026 — Reescrita limpa: só upload

- `5019f7b`/`751ae11` Só upload do PDF — fora Scribd, Drive e link.
- `702ab05`/`903e2f0` Site reescrito: 5 telas, barra lateral flutuante de uploads (Traduzir/Referência), sem redundância (`dac3540`/`873d713`).
- `d947c49`/`6815d1d` Abertura explica o método: outros livros como referência de tradução e vocabulário.
- `fcfd3a5`/`cbb09d0` Proteção de memória no Android na extração do PDF.
- `16eed93`–`8672833` Avisos e limites de arquivo: 40 MB traduzir, 20 MB referências, 60 MB total.
- `c7f38ee`/`c67b308` Opção “tirar os limites (computador melhor)”.
- `3243ee9`/`fde0092` Versão final sem gambiarra.
- `ae3af12`/`f96d202` Barra flutuante melhorada no Android: começa recolhida no celular.
- `b032109`/`e260684` Ajustes finais de divulgação.

## 06/12/2026 — Visual novel do Homem Cabra

- `c0408df`–`7090a2f` Visual novel página por página; o Homem Cabra apresenta o projeto (Rubik's Cube Human Rights, banda de jazz).
- `55951ad`–`488cbdf` Tela única: Homem Cabra agradece o PDF e avança.
- `700e6b6`/`93d0273` Música dos últimos álbuns Carnaval 2027, pulando faixas com menos de 2 minutos.
- `4924565`/`1ed90de` Fora a tela inicial de bandeiras (lenta); língua só pelo sistema/navegador, sem microfone/câmera.
- `63c5d50`/`49f206b` IA abre na mesma aba; escolha de IA simplificada (Gemini, Claude, ChatGPT, Muse, “Já fiz login, continuar”).
- `d258cd1` Homem Cabra diferente por etapa do ritual.
- `474a375`/`d69d574` Múltiplos arquivos, marcar referência ou traduzir, com o exemplo SWADE (livro básico + compêndios + linha já traduzida).

## 06/12/2026 — “Estou com sorte”, fontes e automação

- `9ac8432`–`ff2debd` Modo único “Estou com sorte”: colocar o PDF, escolher qualquer língua, traduzir e diagramar; pesquisa de fontes online.
- `c5b65d8` Pesquisa de glossários em fóruns online (pista abaixo do livro oficial).
- `bb4f421`–`a9fdc4f` Arquivo enviado visível ao lado do clique; PDFs e glossários marcados como referência.
- `366ce2e`/`5059e43` Tutorial em quadrinhos da Bósnia por etapa e ZIP com o Markdown dividido por capítulos.
- `8107011` Barra ritual com cabra e percentual do livro.
- `4a6af9f`/`55288cf` Login nas IAs, provedores com chave do usuário e tradução automática por partes.

## 06/12/2026 — Nascimento: MVP, API e método

- `9c5f263` Commit inicial.
- `0cf086c`/`1eead8d` Tradutor de Livros RPG em HTML para GitHub Pages (v0.1 — MVP).
- `bbf835e` API pública: módulo JavaScript, iframe/postMessage, descoberta `api/v1/info.json`, contrato `api/v1/openapi.json`, Worker REST em `worker/` (ainda não publicado — sem URL REST pública).
- `3847118`/`4912493` Método Savage Worlds no site e na API: fontes oficiais mandam na terminologia, glossário com procedência, uniformização, conferência.
- `9b593c4`/`b1ad5ea` Créditos: Patreon (“a IA custa dois pianos por mês”), https://humanrights.bio.link/, “A Companhia das Letras ainda vai usar isso.”

## Pendente (não é versão, é honestidade)

- Rodada automática completa ainda sem teste de ponta a ponta com chave de API real.
- Worker REST ainda não publicado em serviço serverless.

## labs25 — qualidade avançada

Golden do plano de diagramação, teste de caos com retomada sem repetir parte pronta, cota de disco antes de guardar offline (persist+estimate), auditoria i18n das 37 línguas e CSS lógico RTL (ar/fa/he), version skew barrado em teste, axe-lite estático, higiene de memória com cleanup no erro e botão Reparar cache do app (só CacheStorage, memória/glossário intactos). CI no GitHub Actions roda a suíte inteira a cada push. Experimental continua OFF; tradução primeiro.

## labs61 — EPUB e MOBI no site básico

Livro e texto traduzidos saem em PDF + EPUB + MOBI, gerados no aparelho sem chamada extra. EPUB com capa, capítulos, metadados e RTL; MOBI com estrutura validada em teste. Kindle/Kobo novo prefere EPUB.

## v1.1.312 — LIC-287 economia de fichinha
- Prompt sem glossário vazio e fonte compactada só no prompt; cabeçalho repetido, trecho idêntico reaproveitado, parte de 16000 chars e âncora de cache já existiam. Mock mediu prompt 1138→1062 chars na fixture. Campo NÃO PROVADO.
