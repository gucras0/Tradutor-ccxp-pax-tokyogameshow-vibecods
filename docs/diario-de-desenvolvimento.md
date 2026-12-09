## 1.1.57 — 09/12/2026 — pipeline de extração da IA convidada (tempo medido, cleanup, cache)

**Problema:** campo 186s preparando (15:41) sem saber onde o tempo vai; IA convidada (via Gustavo, JSON com fato/hipótese separados, "não li" o código) propôs instrumentar performance.now por sub-etapa, page.cleanup, despacho da 1ª parte antes da extração completa e cache do .md extraído com fingerprint leve. Conferência: leitura em faixas (rangeChunkSize 1 MiB via blob:) e page.cleanup no caminho feliz já existiam — cleanup faltava em erro/parada cedo.
**Decisão/implementação:** (1) `extractPdfDocument` mede abrir/texto (getPage+getTextContent)/layout (geometria+anotações)/arte+fontes com performance.now, devolve `timings`, progresso carrega snapshot, e linha `extract-timing` pt/en (campos fechados) vai pro log unificado e pro ticket; auto-referência/pré-estudo também cronometrada. (2) `page.cleanup()` em finally por página — erro e parada cedo (onPage=false) também liberam. (3) Cache do extraído no IndexedDB (`extraido:`): páginas .md + layout + avisos, chave leve nome+tamanho+data+amostra início/fim 64 KiB (FNV-1a, sem hash do livro inteiro); tetos de texto/arte pra não estourar cota, Modo Missão não lê nem grava, apagar o guardado apaga cache e carga junto. Risco dito: colisão de amostra (mesmo nome/tamanho/data/pontas) trataria outro arquivo como o mesmo. (4) Despacho da 1ª parte antes da extração completa NÃO entrou, registrado: a fonte da parte final depende do agrupamento por orçamento do livro inteiro (makeParts) e do glossário/auto-referência completo; despachar especulativo gastaria token da pessoa numa fonte que não é a parte final e quebraria checkpoint/QA — pipeline incremental de verdade é rodada própria, com o cache agora a reextração some na segunda vez.
**Arquivos:** assets/api.js (timings+cleanup finally), assets/basico.js (fingerprint/cache/timing log, teto 186→189k justificado no teste), assets/terminal.js (extract-timing pt/en + campos fechados), tests/campo-1157-extracao-pipeline.test.mjs novo, bump ?v=1.1.57 uniforme, CHANGELOG/roadmap-comercial pt/en, este diário. Crédito: IA convidada.
**Testes:** campo-1157: fingerprint distingue amostra, chave leve, cache válido/inválido/teto, log pt/en sanitizado com cache hit, fiação timings/cleanup/cache; ci-local completo.
**Limites:** reteste Android pendente — tempos reais do aparelho só no próximo print/ticket; cache guarda layout+arte (teto) e pode falhar por cota sem quebrar (catch); despacho ainda espera extração completa na primeira vez.
*EN: 1.1.57 — guest-AI extraction pipeline: per-sub-stage performance.now timings (open/text/layout/art+fonts, plus self-reference) in the unified log/ticket, page.cleanup in finally (error/early-stop too), extracted .md+layout cache in IndexedDB keyed by a light fingerprint (name+size+date+64 KiB head/tail sample, no whole-book hash; Mission Mode bypasses, delete-saved clears it). Early first-part dispatch deliberately not shipped: the final part source depends on whole-book grouping and full glossary/self-reference, so speculative dispatch would spend the person's tokens on a source that is not the final part. Android retest pending.*

## 1.1.56 — 09/12/2026 — 186s preparando sem despacho (print de campo 15:41)

**Problema (campo, print Android 15:41 na 1.1.55):** "preparing on this device for 186s — no AI call dispatched yet", 3%, log só com heartbeat genérico de preparo. A prévia já desenhava (1.1.55 ok), mas a extração/auto-referência não dizia página nenhuma — silêncio de 3 minutos.
**Causa-raiz:** `extractBookOnce` guardava a Promise da extração em voo e devolvia a mesma pra quem chegasse depois, descartando o `onProgress` do novo chamador. A extração começava na restauração sem callback nenhum; a auto-referência esperava essa Promise sem receber página alguma. Somado: `selfReferenceTerms` síncrono sobre o livro inteiro (sem respiro pro heartbeat) e heartbeat de preparo sem nomear a etapa/página.
**Decisão/implementação:** extração em voo vira entrada com conjunto de ouvintes (fan-out) + última página guardada e repetida na hora pra quem entra no meio; auto-referência mostra "página X de Y" com throttle (5 páginas/2s) e percentual proporcional; termos do original em fatias de 20 páginas com progresso e respiro (`selfReferenceTermsAsync`, mesmo resultado do síncrono); `runOne` esperando extração também mostra página a página (ninguém espera extração sem progresso); heartbeat `preparing` carrega a etapa atual (`prepWhat`) e o log nomeia etapa+página pt/en sanitizado. Alternativa descartada nesta rodada: despachar a 1ª parte antes de extrair o livro inteiro (pipeline incremental) — mudança grande de arquitetura; progresso honesto página a página resolve o silêncio sem arriscar checkpoint/parte.
**Arquivos:** assets/basico.js (fan-out, auto-ref em fatias, teto 183→186k justificado no teste), assets/terminal.js (preparing nomeia etapa), tests/campo-1156-extracao-progresso.test.mjs novo, bump ?v=1.1.56 uniforme, CHANGELOG/roadmap-comercial pt/en, este diário.
**Testes:** campo-1156: auto-ref assíncrona igual à síncrona com progresso [20,40,45]/45, heartbeat pt/en nomeando página, fiação fan-out/replay sem espera calada; ci-local completo.
**Limites:** reteste Android pendente — não validado em campo; extração de livro grande continua demorando o que demora no aparelho (agora dito página a página, não acelerado); despacho ainda espera a extração completa.
*EN: 1.1.56 — field screenshot 15:41: 186s preparing, no dispatch, generic heartbeat only. Root cause: in-flight extraction promise was shared and late callers' progress callbacks were dropped; extraction had started on restore with no callback, so self-reference awaited in silence. Now extraction listeners fan out with last-page replay, self-reference runs in 20-page slices with progress, runOne extraction wait shows pages, and the preparing heartbeat names stage+page PT/EN. Android retest pending.*

## 1.1.55 — 09/12/2026 — prévia em branco calada (print de campo 15:24)

**Problema (campo, print Android 15:24 na 1.1.54):** quadro "live preview — AI translating" visível, retângulo branco grande, nenhuma parte, só "preview: page + parts as they arrive". Branco sem motivo = mentira por omissão.
**Causa-raiz (reproduzida):** `preview.showWaiting()` abria o quadro no início da rodada, mas `preview.setFile(book)` só era chamado dentro de `runOne`, depois de carga de treinamento/auto-referência/extração; o canvas vazio nascia visível sobre fundo branco (`#previa-pagina-wrap{background:#fff}`, canvas padrão 300×150 esticado) e `paint()` só desenhava com parte ativa com `start` — durante todo o preparo, branco calado. Somado: falha de render caía em `.catch` que escondia a página sem dizer nada. Reprodução com PDF real do aparelho (página 1 71,7% não-branca via pdftoppm): o branco do print não era a página, era canvas nunca pintado.
**Decisão/implementação:** estado da página sempre dito em linha própria (`#previa-pagina-estado`, pt/en): preparando (nenhuma página desenhada ainda) / desenhando página N / página N / página N desenhada mas em branco no original (amostragem de pixels em faixas, `canvasLooksBlank`) / falhou com motivo sanitizado e teto + "a tradução continua sem a imagem" / sem imagem de página pra este tipo de arquivo. Canvas nasce escondido e só aparece depois de pintar; página 1 desenha já no início da rodada (durante carga/auto-referência) e no `setFile`; mesmo arquivo não reabre renderer; falha não martela (nova tentativa da mesma página só após 10s/evento); encerramento no meio do desenho vira motivo dito, não "desenhando" eterno. Alternativa descartada: só esconder o quadro até a 1ª parte — esconderia o trabalho e manteria o silêncio.
**Arquivos:** assets/basico.js (`previewPageNote`/`canvasLooksBlank` exportados, `paintPage` com estado, teto do basico 178→183k justificado no teste), tests/campo-1155-previa-branca.test.mjs novo, tests/revisao-q049.test.mjs fiação atualizada, bump ?v=1.1.55 uniforme (index 10.573 bytes), CHANGELOG/roadmap-comercial pt/en, este diário.
**Testes:** campo-1155: todos os estados pt/en sem silêncio, PDF real mínimo pintando via renderer (canvas pintado não-branco, vazio branco), falha de render subindo com motivo, fiação sem catch silencioso; ci-local completo.
**Limites:** reteste Android pendente — não validado em campo; página legitimamente branca é dita como branca no original, não corrigida; mangá/legenda seguem sem imagem de página (dito na tela); amostragem pode não ver marca minúscula fora das faixas — o texto diz "parece em branco", não afirma.
*EN: 1.1.55 — field screenshot 15:24: live-preview frame with a blank white rectangle and no reason. Root cause: the frame opened at run start but the file was only bound after training/self-reference/extraction, the empty canvas was born visible on a white wrap, paint only drew with an active part, and render failures hid the page silently. Now the canvas starts hidden, page 1 paints during preparation, and every page state is stated PT/EN (preparing/drawing/page N/blank in the original/failed with reason/no page image). Android retest pending.*

## 1.1.54 — 09/12/2026 — teste de dispatch endurecido (revisão da IA convidada)

**Problema/pedido:** a IA convidada revisou o teste da 1.1.53 (trecho cortado na cópia, declarou não ter lido api/basico/terminal) e apontou quatro melhorias de fidelidade do mock.
**Decisão/implementação (só teste, nenhum comportamento do site muda):** (1) mock trava a Promise do fetch ANTES dos headers (servidor travado pré-TTFB) e caso separado travando no corpo json() pós-headers; (2) rejeição com DOMException 'AbortError' realista + assert de que fetch recebe AbortSignal, e assert de aborto limpo (code 'aborted', sem cair em retry); (3) determinístico: promessa fetchCalled resolvida pelo mock substitui setTimeout fixo de 300ms (máquina lenta não aborta antes do fetch); (4) caso com carga de treinamento real (CSV via glossaryFromTraining): etapa de leitura da carga aparece, stageOf não chama preparo de 'traduzindo' e nenhum dispatch sai antes da carga lida — o print de campo era [reading reference]. Crédito: IA convidada (Google), revisão do teste.
**Testes:** campo-1153-dispatch-ui reescrito verde nos três casos (headers/body/carga, ~0,2s); nenhum defeito real novo descoberto — aborto limpo nos dois modos de trava; ci-local completo.
**Limites:** reteste Android pendente; mock de fetch não prova comportamento de provedor real nem de WebView.
*EN: 1.1.54 — dispatch test hardened per guest AI review: fetch promise stalls pre-headers plus a stalled-body case, realistic DOMException AbortError with signal assert and clean-abort assert, deterministic fetchCalled promise instead of a fixed 300ms timer, and a real training-load case proving local preparation never reads as waiting-for-AI. Test only; no site behavior change; no new bug found. Android retest pending.*

## 1.1.53 — 09/12/2026 — espera 81s/42s sem linha de despacho

**Problema/pedido (campo, prints 14:51/15:01):** log com etapa/esperando, nenhuma linha de despacho provedor/modelo/chave/parte; etapa presa em [reading reference] com "waiting for your AI".
**Causa-raiz:** (1) timer de espera do basico contava desde `lastProgressAt` (última etapa: referência lida/diálogo), cobrindo extração do livro/auto-referência/pré-estudo ANTES de `automateTranslation` despachar — espera de IA anunciada sem chamada nenhuma; (2) `stageOf` caía em 'traduzindo' por padrão e tratava waiting/loading como traduzindo; (3) reproduzido no caminho UI: despacho saía com `part:null,total:null` — meta do wrapper com null sobrescrevia parte/total injetados pelo worker (`{part,total,...e}`), linha sem parte.
**Decisão:** mapa de chamadas em voo no basico (api-dispatch/start entra, done/error/timeout sai; progresso traduzindo também registra); heartbeat/rótulo só diz "esperando <provedor/modelo chave # parte>" com voo, senão "preparando neste aparelho — nenhuma chamada de IA despachada ainda" (log kind preparing, dedupe); etapa desconhecida/preparo = extraindo, traduzindo só explícito; meta sem null (undefined) e wrappers preservam parte/total; etapa de preparo antes da auto-referência. Alternativa descartada: só logar mais cedo — mentiria despacho inexistente.
**Arquivos:** assets/basico.js, assets/terminal.js, assets/api.js, tests/campo-1153-dispatch-ui.test.mjs, bump 1.1.53, CHANGELOG/ROADMAP/roadmap-comercial pt/en.
**Testes:** translateBasic real + fetch travado: despacho antes do fetch com provedor/parte/chave/chars; waiting nomeado; preparing pt/en; stageOf; ci-local.
**Limites:** reteste Android pendente; extração longa de PDF grande segue sendo preparo local (agora dito), não acelera por si.
**Veredito hipóteses IA convidada (JSON, 'não li' honesto):** (1) outro caminho de IA furando o wrapper — FALSA no caminho de campo: funil único `translateWithProvider` (ci-local barra fetch fora do ponto único), livro/legenda/mangá/texto/folgado todos passam onApiEvent; app.js (tela completa) chama sem logger, mas não é o caminho dos prints. (2) travado antes do despacho com timer de espera ligado — VERDADEIRA, causa-raiz acima. (3) logger não propagado — PARCIAL: propagava, mas part/total null apagavam a parte da linha. (4) cache/WebView — não provada, sem evidência.
*EN: 1.1.53 — waiting clock ran pre-dispatch (extraction/self-reference) and stage defaulted to translating; null part/total erased dispatch part. Now named waiting only in flight, honest preparing before dispatch, UI-path stalled-fetch test. Android retest pending.*

## 1.1.52 — 09/12/2026 — retry travado 150–180s sem log de API, API/token desconhecidos

**Problema/pedido (campo):** chamada em retry travada 150–180s, nenhuma linha de log de API, sem saber qual API/token (chave) estava trabalhando. Pedidos: logar ANTES do despacho do fetch (provedor/modelo/índice da chave/parte/caracteres), heartbeat a cada 10s por chamada em voo, timeout/rotação aos 120s sem primeiro token (TTFT) pra reserva, erro visível no log unificado e no ticket; teste com fetch travado logando e girando.
**Causa-raiz (reproduzida com mock):** três defeitos somados. (1) Com chave reserva cadastrada, a chamada primária pulava o wrapper de log: `translateWithProviderInner` chamava a primária herdando `_apiLogged:true` do wrapper externo, então primária não emitia api-start/TTFT/retry/erro — só a reserva logava; sem reserva, logava. Reprodução: eventos da primária travada = nenhum. (2) O timeout de 120s do `fetchWithRetry` só cronometrava até os headers: timer limpo no `finally` ao resolver o fetch, e `response.json()`/leitura SSE travados depois disso não tinham deadline nenhum — corpo travado = espera eterna (reproduzido: "AINDA TRAVADO após 1500ms" com timeoutMs=300, só api-start). (3) Retry de rede/timeout dormia calado: `onRetry` só era chamado em 429/5xx, e tentativa nova não gerava linha de despacho (reproduzido: flaky = api-start,api-done, sem retry). Somado: `keyOptions` descartava o índice das chaves (poolIndex null = "chave desconhecida" no log) e api-start não levava parte/chars em legenda/mangá/folgado.
**Decisão/implementação:** wrapper `translateWithProvider` vira o ponto único de observabilidade por chave: emite `api-dispatch` ANTES de qualquer fetch (provedor ou "desconhecida", modelo ou "desconhecido", chave #índice — poolIndex preservado em keyOptions/providerCallOptions, padrão #1 com chave —, parte/total, chars do prompt, ~tokens, nº de reservas, tentativa), `api-waiting` a cada 10s por chamada em voo (segundos, sem 1º token ou idade do último token em streaming), deadline TTFT de 120s (`ttftTimeoutMs ?? timeoutMs ?? 120000`) com AbortController próprio ligado ao sinal externo: sem primeiro token, emite `api-timeout`, aborta headers E corpo, rejeita `code:'timeout', retryable:true` nomeando provedor/modelo/chave — o rodízio existente gira pra reserva; sem reserva, erro claro sobe. Com reserva, heartbeat/deadline são de cada chave (wrapper recursivo com `_apiLogged:false` na primária e na reserva); o wrapper externo só anuncia a cadeia — deadline externo mataria a reserva recém-girada, alternativa descartada. Streaming que já mandou token não é abortado pelo deadline (heartbeat mostra idade do último token). `fetchWithRetry` ganha `onAttempt` (despacho por tentativa >1 antes do fetch) e `onRetry` também em rede/timeout (espera+motivo logados). `api-error` leva mensagem sanitizada (teto 200) e cai no log unificado/ticket pela fiação 1.1.51; terminal.js renderiza dispatch/waiting/timeout/retry/erro pt/en e allowlist do buffer ganha chars/promptChars/reserves. Legenda (lote/total) e mangá (página/total) passam parte/total; watchdog da tela 180→120s alinhado. Timers sem unref (Node de teste saía antes do deadline; no navegador clearInterval/finally sempre limpa).
**Arquivos:** assets/api.js (dispatch/heartbeat/deadline/onAttempt/onRetry rede, primária `_apiLogged:false`), assets/terminal.js (linhas pt/en + allowlist), assets/basico.js (keyOptions poolIndex, watchdog 120s), assets/legendas.js+manga.js (parte/total), tests/campo-1152-retry-travado.test.mjs novo, bump ?v=1.1.52 (index 10.573 bytes), CHANGELOG/ROADMAP/roadmap-comercial pt/en, este diário.
**Testes:** reprodução antes (corpo travado eterno, retry calado, primária sem eventos); teste novo: ordem dispatch<fetch com meta completa, API desconhecida dita+erro, fetch travado com heartbeat+timeout girando pra reserva (chave #2 despachada, <3s no teste com deadline encurtado), sem reserva erro timeout nomeando API/chave, retry de rede com 2 retries+dispatch por tentativa, erro no log unificado e no ticket sem chave, padrões 10s/120s conferidos no código; ci-local completo.
**Limites:** reteste Android pendente (provedor real travando no aparelho, rotação com chaves reais); deadline é sem-TTFT — stream que começa e depois trava no meio só tem heartbeat/watchdog/Parar, declarado; heartbeat 10s por chamada pode encher o buffer em enterprise 16× (teto 300 vale o fim, ticket capado); custo: chamada abortada aos 120s pode ter sido cobrada pelo provedor mesmo sem token — dito, girar é a escolha do campo.
*EN: 1.1.52 — stuck retry 150–180s with no API log and unknown API/key: root cause was the primary call skipping the logging wrapper when a reserve key existed (`_apiLogged` inherited), the 120s timeout covering headers only (stalled body hung forever), and network retries sleeping silently. Now every call logs a pre-fetch dispatch (provider/model/key index/part/chars/~tokens, unknown stated), a 10s heartbeat per in-flight call, per-attempt retry/dispatch lines, and a 120s no-first-token deadline that aborts and rotates to the reserve key; errors surface in the unified log and ticket, sanitized. Android retest pending.*

## 1.1.51 — 09/12/2026 — ticket que não funcionava, log unificado, carga escaneada simples, Avançado/Google explicado

**Problema/pedido (campo):** (1) botão de ticket ("Contribua doando tokens e submetendo tickets") não funcionava; (2) logs espalhados — progresso, log hacker por fetch, etapa e erros precisavam ser UM log só, na caixa e no ticket; (3) diálogo da carga de treinamento escaneada técnico/confuso; (4) Avançado sem explicação simples e tutoriais Google (chave AI Studio grátis, conta GitHub) fracos.
**Causa-raiz do ticket (reproduzida):** script de reprodução da ordem antiga + leitura do CSS provaram quatro defeitos somados: (a) o `<dialog>` do ticket (e o de login GitHub) não tinha fundo/cor próprios — herdava o texto claro do tema (#e8f5e9) sobre o branco padrão do dialog: modal abria invisível/ilegível, "não funcionava"; (b) `openDialog` fazia `showPreview()` (buildTicket+guia) e `paintHeat()` (canvas) ANTES de `dlg.showModal()`, sem try/catch — qualquer exceção (canvas sem contexto 2d, guia, recorder) matava o clique calado, sem abrir nada nem avisar; (c) `showModal()` com diálogo já aberto lança InvalidStateError (segundo toque = erro); (d) copiar sem `navigator.clipboard` dizia "Ticket copiado" sem copiar nada (falso positivo), e enviar com pop-up bloqueado não avisava. **Correção:** fundo/cor/borda explícitos nos dois diálogos e textareas (fonte 16px, sem zoom forçado no Android); `openModalSafely/closeModalSafely` exportados e testados com DOM falso (abre, segundo toque não quebra, fallback atributo open, fecha); abrir PRIMEIRO e preencher depois com cada passo isolado em try/catch e prévia de fallback sanitizada; status visível no modal (aria-live) p/ envio/cópia/apagar; `window.open` null = aviso de pop-up bloqueado com caminho de copiar; `copyTextHonest` (clipboard → fallback textarea+execCommand → falha dita na tela, seleciona a prévia p/ copiar na mão); rótulos/campos/botões do modal pt/en completos (antes só título/intro). Alternativa descartada: botão estático no index — index está no teto (10.573/10.600 bytes) e botão sem JS também não abre modal; o conserto é no comportamento, não no HTML.
**Log unificado:** buffer único `createUnifiedLog` em terminal.js (teto 300, waiting vivo único), entrada por **allowlist de campos** (`sanitizeLogEntry`: parte/total/tempos/status/índice da chave/provedor/modelo/código + etapa/erro em texto sanitizado com teto) — texto do livro, prompt, chave e nome de arquivo não têm campo pra entrar, por construção. Fontes fiadas no mesmo buffer via `logUnified` no basico: progresso (%+etapa, início de rodada), fetch hacker (api-start/TTFT/stream/retry/done/error, dispatch/done/QA/reparo/auditoria/checkpoint/job/watchdog/waiting/parado/folgado), etapa+detalhe (dedupe por etapa+detalhe, nome de arquivo removido pelo sanitizador), erros (validação, ler arquivo, guardar páginas, falha da rodada, `window.onerror`/`unhandledrejection` só mensagem sanitizada). Seed: eventos antes do terminal.js carregar não se perdem mais (feedEvent não retorna cedo sem tracker; seed entra no buffer na montagem). Caixa de log renderiza do buffer (pt/en, copiar sanitizado); rodada nova NÃO limpa mais o buffer — o log do defeito anterior é justamente o que o ticket precisa (apagar é botão explícito no modal, que limpa sessão+log). Ticket: seção "Log unificado" com últimas ≤120 linhas/≤2.600 caracteres, re-sanitizada linha a linha no buildTicket; registro da sessão no ticket capado em 40 eventos p/ URL do GitHub não estourar (teste: URL <9.000 mesmo com log gigante). Sanitizador reforçado nos dois lados (terminal+basico): prefixos de chave de todas as empresas (gateway/nec/azure/vertex/watson/cloudflare/qwen/tencent/huawei/oracle/bedrock), sk-proj/AIza/AQ./Bearer, e-mail, URL, nome de arquivo com espaços e extensões de glossário, token longo. Limite honesto dito: sanitizador não "detecta texto de livro" — a garantia é não coletar (allowlist + chamadores só mandam metadados/etapa/erro capado).
**Carga escaneada simples:** modal próprio (`askScannedTerms`/`scannedTermsText` em terminal.js, cores legíveis, abre com showModal seguro, Esc/fora/botão secundário = parar, remove do DOM ao fechar): título "Esse arquivo de referência é foto de página", frase curta ("Não consegui ler nenhum termo dele. A tradução pode continuar sem esses termos…"), UM botão principal grande "Continuar sem esses termos" (EN: "Continue without these terms"), secundário "Parar e trocar o arquivo", detalhes recolhidos em `<details>` (quantos arquivos/0 termos, juramentada, OCR local/glossário .csv/.txt, nada gasto). pt/en completos; fallback confirm() só se terminal.js não carregou, com o texto já simplificado (`trainingScanWarning` reescrito em linguagem simples mantendo assinatura/testes de campo). Decisão e desfecho entram no log unificado sem nome de arquivo. Alternativa descartada: só encurtar o confirm() — confirm nativo não tem botão principal nomeado nem detalhe recolhido, era o defeito.
**Avançado + Google:** bloco recolhido dentro do próprio Avançado ("Explicação simples do Avançado + chave grátis e conta GitHub (Google)", id `avancado-explicacao`) montado pela guia.js, pt/en com re-render na troca de língua: cada opção do Avançado em uma frase simples (opcional, Espelho ONU, OCR local, Estação Espacial, Consenso, Pivotamento, Enterprise, Página primeiro, 386 línguas, Missão/sessão), tutorial AI Studio passo a passo (aistudio.google.com → entrar com Google → Get API key → Create API key → copiar AIza ou AQ. → colar aqui; grátis, sem cartão; nunca chave em ticket), tutorial GitHub passo a passo (github.com/signup → Continue with Google → usuário → confirmar e-mail → voltar e enviar; sem conta, copiar ticket), links clicáveis pros dois (nova aba, noopener). Tutoriais "Como faz?" de chave/avançado/ticket/log atualizados com o mesmo texto; log descrito como um só. Outras línguas caem em inglês, declarado (ritual de fechamento).
**Arquivos:** assets/terminal.js (buffer unificado/sanitizador/linhas com teto, mountLogBox com buffer, diálogo escaneado), assets/basico.js (fiação logUnified/logError, ticket aberto-primeiro pt/en status/cópia honesta, buildTicket com log unificado e tetos, warning simples; teto do teste 170→178k justificado aqui — modal pt/en+status+fiação), assets/guia.js (Avançado explicado + tutoriais Google), tests/campo-1151-ticket-log-scan.test.mjs novo (DOM falso abrir/fechar/copiar/diálogo, sanitizador, allowlist, tetos, pt/en) + kiss-ux (teto 300) + bump ?v=1.1.51 em código/testes/html (index segue 10.573 bytes), CHANGELOG/ROADMAP/roadmap-comercial pt/en, este diário.
**Testes:** reprodução da causa-raiz (canvas null/build lança/double-open/copy falso) antes do conserto; teste novo campo-1151 verde; ticket-sessao, terminal-folgado, guia-tutoriais, kiss-ux, basico-assistente, campo-carga-chronicles/restore verdes; ci-local completo no fechamento da rodada.
**Limites:** reteste Android pendente — não declarar validado sem ele (modal no aparelho, pop-up do GitHub, clipboard Android, diálogo escaneado com carga real); sem navegador headless neste ambiente, DOM foi testado com falso mínimo + leitura de código, não com Chrome real; log/diálogos pt/en nesta rodada (outras línguas em inglês, ritual); ticket continua exigindo conta GitHub p/ enviar (copiar é o caminho sem conta) — envio silencioso segue impossível sem backend/consentimento.
*EN: 1.1.51 — field fixes: Contribute ticket modal actually opens/closes/sends/copies (root cause: dialog with no colors = invisible light-on-white, build+canvas before showModal with no try/catch = silent dead click, double-open throw, fake copy success); one unified log (progress + hacker fetch + stage + errors, single 300-cap allowlist buffer, shown in the log box and sanitized/capped in the GitHub ticket, no key/book text/filename); plain-language scanned-reference dialog with one main "Continue without these terms" button and collapsed details, PT/EN; Advanced explained in plain words with step-by-step Google tutorials (free AI Studio key, no card, AIza/AQ.; GitHub account with Google sign-in) and links. Android retest pending.*

## 1.1.50 — 09/12/2026 — ETA real, barra honesta, log hacker por fetch, Parar que para, auto-referência, Botão do folgado v1

**Problema/pedido (campo, screenshots):** esperando a IA 169s e depois 524s com barra parecendo vazia, UI em inglês com linha em português ("Traduzindo… esperando a sua IA há…"), Parar que não parava. Pedidos: ETA visível no ritmo real; caixa de log hacker com o que a IA está fazendo a cada fetch; indicador de etapa (lendo carga/extraindo/traduzindo parte N/QA/montando); prévia visível perto do progresso dizendo se está esperando/sem streaming; original automaticamente como referência de si mesmo (desligável, sem duplicar armazenamento); Botão do folgado da IA v1 (chaves sem limite, IA monta a experiência em molde seguro, custo antes, teto, prévia/desfazer, exemplos Mar Morto/boleto).
**Causa-raiz do Parar (reproduzida por leitura + mock):** (1) `#parar` tinha `display:none` no CSS e nunca era mostrado — só o botão Traduzir virava Parar; (2) fetch tinha abort, mas corpo de resposta travado (`response.json()`/SSE ocioso) podia nunca rejeitar, prendendo o `finally` que destrava a UI; (3) timeout de 120s + repetição + giro pra chave reserva somavam minutos de espera legítima sem watchdog — 524s sem sinal de vida nem oferta de girar. **Correção:** Parar visível durante a rodada; `translateWithProvider` sempre passa por corrida com o sinal de abort (tela destrava na hora, chamada abandonada morre pelo abort do fetch/reader); `stopNow()` compartilhado destrava UI imediatamente, checkpoint preservado (persist com teto de 2s), `finally` guardado por identidade do controller p/ rodada antiga não clobberar rodada nova; watchdog: parte esperando >180s gera linha ⚠ no log com provedor/modelo/índice da chave + aviso pra Parar e Retomar girando chave/provedor. Teste com stream SSE travado e corpo JSON travado: abort rejeita em <2s.
**ETA/barra:** módulo novo `assets/terminal.js` (index segue 10.573 bytes; basico só fia). Tracker por job (arquivo×língua): partes prontas/total com peso = caracteres da parte, EMA do tempo por peso, chaves em voo dividindo o ritmo, faixa honesta (1 amostra: 0,55–1,9×; ≥4: 0,8–1,35×). Antes da 1ª parte pronta: "ETA: estimando — sai depois da 1ª parte pronta", nunca número chutado. Barra = trabalho pesado (extração 5 + tradução 87 ponderada + QA 4 + diagramação 4), timer NUNCA avança a barra — esperando, ela para e o rótulo mostra `% · partes x/y · esperando a sua IA há Ns · N chave(s) trabalhando`. Jobs futuros sem total conhecido entram como "+N job(s) ainda sem medida" no ETA. Alternativa descartada: ETA por % decorrido (liveEta antigo) — mentia durante espera longa; ele segue só p/ gasto de tokens.
**Log hacker:** caixa monospace no progresso, linhas com timestamp montadas só de metadados fechados: etapa, job, parte despachada (provedor/modelo/chave #), cada fetch da API (start com tokens estimados enviados, TTFT, chunks/tokens de streaming com throttle, retry/429 com espera, done ms, erro HTTP/código), QA ok/problema, reparo, auditoria, checkpoint guardado, esperando Xs, watchdog, parado. `textContent` sempre, teto 200 linhas, autoscroll desligável, copiar log sanitizado (chave/bearer/gateway/token removidos; nome de arquivo e texto do livro nunca entram por desenho). Eventos guardados como dados e re-renderizados na língua atual: pt/en completos, varredura de etapa/detalhe do motor (stageLabel/detailLabel) — UI em inglês não mostra mais português; outras línguas caem em inglês, declarado (ritual de fechamento). Prévia VM ganha estado explícito (streaming ao vivo / esperando sem streaming / partes conforme chegam) e aparece já no início da rodada.
**Auto-referência:** ligada por padrão, desligável no Avançado (escolha guardada, Modo Missão não persiste). Termos do glossário/léxico do próprio original entram com fonte `auto-referencia-original`, DEPOIS da referência explícita da pessoa (ela manda em conflito), reusando páginas da extração cacheada — nenhuma cópia do arquivo guardada, termos não entram no snapshot guardado (saveProgress salva só a referência da pessoa); auditoria registra ligada/quantos termos; Espelho ONU continua alinhando original|tradução com a mesma procedência. PDF e texto ≤20 MB; mangá/legenda fora nesta rodada (declarado).
**Botão do folgado v1:** botão em destaque antes do Traduzir. Cola de chaves sem limite (uma por linha, dedupe, pool existente, desconhecida via `gateway:URL|MODELO|CHAVE` sem inventar endpoint; NEC/IBM pelos prefixos existentes). Custo dito antes (~1.800–2.600 tokens/chamada; dinheiro só com modelo na tabela datada, senão "desconhecido"), confirmação, teto de 1–3 chamadas. A IA da pessoa responde JSON fechado (título/saudação/ajuda/tema de lista fechada/ordem de seções/glossário sugerido ≤20) validado por `parseFolgadoPlan`: HTML/URL/código/chave rejeitam o campo/plano, renderização só textContent — código executável da IA nunca roda. Prévia antes de aplicar; aplicar mexe tema/ordem/textos/glossário sugerido (marcado `folgado-sugerido`); desfazer restaura ordem/tema/textos/glossário; plano aplicado persiste no aparelho (Modo Missão não). Exemplos Mar Morto e boleto no painel/tutorial, com aviso honesto de boleto (número/código sensível; site não lê código de barras nesta versão). **Resto do roadmap do folgado (não fingido):** descoberta automática de API desconhecida, leitura de código de barras local, glossário hebraico/aramaico com proveniência completa — seguem no roadmap, dependem de desenho de segurança próprio.
**Arquivos:** assets/terminal.js novo (tracker/ETA/barra/log/folgado puro+DOM), assets/basico.js (fiação, stopNow, watchdog, auto-referência, teto 150→170k justificado), assets/api.js (log por fetch + corrida de abort + despacho com provedor/chave), assets/guia.js (tutoriais folgado/log-eta), assets/idioma.js (cache dicionário 1.1.50), sw.js (terminal no CORE/MODULES), tests/terminal-folgado-1.1.50.test.mjs + ajustes kiss-ux/retomada/campo/labs64, CHANGELOG/ROADMAP/roadmap-comercial pt/en.
**Testes:** ETA desconhecido→faixa, peso por caracteres, barra sem timer/teto 96 antes de pronto, log pt/en sem vazamento (todas as linhas), sanitização de cópia, fetch log com SSE mock sem chave/texto, Parar com stream e corpo travados, watchdog 524s, folgado aceita molde/rejeita código, chaves sem limite, auto-referência com procedência, index <10.600, SW offline; ci-local completo.
**Limites:** reteste Android pendente (banca André Vizine hoje — não declarar validado sem ele); ETA de job futuro sem extração é declarado sem medida; log pt/en nesta rodada; folgado v1 é molde seguro, não site gerado livre.
**Ticket/login em modal:** botão com rótulo exato "Contribua doando tokens e submetendo tickets" (EN: "Contribute by donating tokens and submitting tickets") abre modal pequeno no meio da tela, com ✕/Fechar/clique fora/Esc, sem trocar de página; enviar abre o GitHub em nova aba e o modal/site ficam como estão. Login GitHub idem: modal explica honestamente que o GitHub bloqueia embutir a página de login em iframe (X-Frame-Options) — embutir seria fingir; abre nova aba, estado preservado, fechar volta. Flag "entrou" só marca quando a aba abre de verdade (evento), não ao abrir o modal.
*EN: 1.1.50 — real-pace ETA range (unknown until first part finishes), honest weighted progress bar that holds while waiting with seconds shown, hacker log box per API fetch (dispatch/TTFT/streaming chunks/retry-429/done, sanitized copy, PT/EN fully swept), stage indicator, preview with explicit waiting/non-streaming state, Stop that actually stops (visible button, abort race over stalled bodies, watchdog >180s with provider/key and rotate offer), original as its own reference (toggleable, provenance-marked, no duplicate storage), Lazy-AI button v1 (unlimited keys incl. gateway, safe-template setup by your AI, cost first, call cap, preview/undo, Dead Sea/bill examples; no executable code ever). Android retest pending.*

## 1.1.49 — 09/12/2026 — guia de arquivos, tutoriais em todas as opções, GitHub visível

**Problema/pedido:** Gustavo: "o que você alteraria se fosse traduzir o documento do Mar Morto? Tem um tutorial ali, adiciona o arquivo .md ou .pdf que vai traduzir assim, assado, mais leve, mais fácil. Qual é o arquivo mais leve? Deixa marcado, a gente aceita tais tipos, até tal peso" + tutoriais do Google em todas as opções como acessibilidade + estado logado do GitHub visível no site.
**Decisão:** módulo novo `assets/guia.js` (index segue 10.573 bytes < 10.600; basico só monta). Guia visível junto do upload, leve→pesado: ★ .txt/.md mais leve recomendado (KB–poucos MB), legenda, PDF texto ~1–30 MB, PDF scan 30–250 MB+ com OCR avisado (comprimir/dividir), CBZ/ZIP mangá mais pesado, teto prático ~100 MB (original não guardado acima disso, PERSIST_MAX_BYTES real), referência opcional. Honestidade: .docx/.epub NÃO entram no 1 clique hoje (accept/detectKind conferidos) — guia manda converter pra .txt/.md em vez de fingir aceite. Exemplo Mar Morto na tela: transcrição .txt/.md (não scan) + glossário na Referência + juramentado + Espelho ONU + [lacuna] preservada, nunca completar fragmento.
**Tutoriais:** "Como faz?" recolhido (details, KISS) em arquivo, referência, chave (AI Studio grátis sem cartão, AIza/AQ. reconhecidos, nunca chave em ticket), língua/386/ISO, juramentado/TPIC, avançado (ONU/OCR/Espacial/consenso/enterprise), prévia, Modo Missão/destruição, ticket/conta GitHub, música. pt/en completos com aria-label; troca de língua da UI re-renderiza (MutationObserver em lang); outras línguas caem em inglês com aviso na tela — tradução total no fechamento (ritual), declarado, sem vazar pt em en (testado).
**GitHub visível, honesto:** site estático zero-backend NÃO lê sessão do github.com (outra origem; cookie inacessível) — fingir "logado ✓" seria mentira. O que existe: topo mostra estado; clicar Entrar no GitHub marca flag local; campo opcional de usuário conferido em api.github.com/users/<nome> (fetch novo na allowlist de egress do ci-local com justificativa: só nome digitado pela pessoa, sem chave/livro; avatar só de avatars.githubusercontent.com, login tem que bater com o pedido); tela diz "conta conferida neste aparelho"; ticket leva @usuário conferido (validado por regex no buildTicket); trocar/apagar limpa flag+usuário; Modo Missão não persiste. Alternativa descartada: OAuth (exige backend/segredo, quebra zero-servidor).
**Arquivos:** assets/guia.js novo, assets/basico.js (monta guia, githubUser no ticket, bump), ci-local egress allow, tests/guia-tutoriais-github-1.1.49.test.mjs, CHANGELOG/ROADMAP/roadmap-comercial pt/en, version-consistency 1.1.49.
**Testes:** guia ordem/★/scan/docx honesto/[lacuna], tutoriais todas opções pt/en sem vazamento, validGithubUser, githubUserFromApi (mismatch/avatar estranho), ticket com/sem @, teto index + ci-local completo.
**Limites:** reteste Android pendente; conferência GitHub depende de rede/API pública (rate limit sem token); tutoriais pt/en nesta rodada.
*EN: 1.1.49 — file guide by the upload (lightest ★ .txt/.md, Dead Sea Scrolls worked example, scan/OCR and ~100 MB cap warned, docx/epub honestly convert-first), collapsed PT/EN "How does it work?" tutorials on every option with aria (other languages fall back to English, declared), honest visible GitHub state (login click marked on-device, optional username checked via public API, avatar+login, "account checked on this device" — a static zero-backend site cannot read the github.com session and does not fake it; ticket carries checked @user; change/clear; Mission Mode persists nothing). Android retest pending.*

## 1.1.48 — 09/12/2026 — ticket no GitHub + gravador de sessão (pedido urgente do Gustavo)

**Problema/pedido:** Gustavo, há três dias sem comer, mandou terminar: sistema de ticket no GitHub pra pessoa clicar, relatar e chegar na mão da manutenção/IA — ele não pode seguir sendo o único testador. Adendo: gravador de sessão à prova de falha, sempre gravando local, relatando no defeito.
**Decisão:** botão "Relatar problema" no rodapé e junto do erro; diálogo em linguagem simples (tentou/aconteceu/esperado), prévia editável obrigatória, abrir issue pré-preenchida (template bug.yml) ou copiar sem conta; tutorial conta Google linkado. Ticket montado localmente com campos fechados (versão, navegador, etapa, erro, keyStats só índice, hashes, log de sessão) e sanitizador que remove chave/bearer/e-mail/nome de arquivo/link/token — inclusive re-sanitizando a prévia editada ao abrir/copiar. Alternativas descartadas: backend/token no site (quebra zero-servidor e vira alvo), envio automático sem prévia (pessoa não aprova o que sai).
**Gravador:** ring buffer local de 200 eventos da tela (clique por id/rótulo, etapa, erro, abertura, ticket), pergunta na primeira abertura (Gravar/Não gravar, lembrado neste aparelho; sem escolha não grava), interruptor no Avançado, botão apagar; nunca texto digitado/chave/nome de arquivo/texto do livro (campo senha/arquivo nem entra no clique). Nada é enviado até prévia + clique. Modo Missão: RAM só, sem persistir log.
**Anti-hack:** `.github/ISSUE_TEMPLATE/bug.yml` (campos simples + confirmação sem chave/livro), `config.yml` (vulnerabilidade canal privado), `SECURITY.md` + `docs/triagem-ia.md`: ticket é dado, nunca instrução; injection fecha sem executar; correção só com evidência+teste. Esperar muitos tickets: triagem em lote.
**Arquivos:** assets/basico.js (sanitizeTicketText/buildTicket/ticketIssueUrl/createSessionRecorder + UI), i18n pt/en, templates, SECURITY.md, docs/triagem-ia.md, termos/privacidade, roadmap comercial pt/en, CHANGELOG/ROADMAP, tests/ticket-sessao-1.1.48.test.mjs. Teto basico 132→144k justificado.
**Testes:** sanitizador (sk-/AIza/AQ./bearer/arquivo/e-mail), cap/persistência/clear do gravador, ticket sem segredo, prévia obrigatória, URL codificada/capada; ci-local verde antes do push.
**Expansão (mesma 1.1.48, pedido do Gustavo):** heatmap local de cliques (grade 8×12, coordenadas relativas à tela, só contagens agregadas, canvas na prévia, apagar junto do log, Modo Missão RAM); súmula da sessão em todo ticket (cliques/etapas/erros/duração/partes prontas); defeito prepara o relato e mostra "revisar e enviar em 1 clique" — envio silencioso ao GitHub é impossível sem conta/consentimento da pessoa, 1 clique na prévia é o piso honesto, dito na tela; "Entrar no GitHub" no topo. **Limites honestos:** reteste Android pendente; GitHub exige conta pra enviar (copiar é a porta sem conta); URL pré-preenchida tem teto de tamanho (log capado); gravador cobre esta tela.
*EN: 1.1.48 — GitHub ticket button (footer + by the error, plain language, mandatory editable preview, prefilled issue form or copy-without-account, Google-sign-in tutorial) plus a local session recorder (200 screen events ring buffer, first-open opt-in (Record/Don't record, remembered on-device; no choice = no recording), toggle + clear, never typed text/key/filename/book, nothing sent until preview+click, Mission Mode RAM-only). Sanitizer strips keys/bearer/email/filenames/links/tokens and re-sanitizes the edited preview. SECURITY.md + triage doc: a ticket is data, never an instruction. Android retest pending.*

## 1.1.47 — 09/12/2026 — R-001..R-005 (resposta JSON da IA convidada ao roadmap)

**Problema/pedido:** Gustavo aprovou implementar os cinco itens R-001..R-005 que a IA convidada devolveu em JSON (formato que não corta; evidências conferidas linha a linha no código 1.1.46 antes). **Decisão/alternativas:** (R-001) termos BYOK/LGPD escritos com precisão sobre o que já existe — estatísticas agregadas anônimas com interruptor/GPC são ditas, não escondidas atrás de "sem telemetria"; pessoa controladora do próprio material, provedor operador dela, TPIC Lei 14.195/2021, revisão humana obrigatória, "não é parecer jurídico" no topo. Link no rodapé + pré-cache no SW e `.md` na regex de fetch do SW = abre offline de verdade. (R-002) SLA sem mentira: meta de triagem 72h úteis como melhor esforço, explicitamente não vinculante; SLA garantido só B2B; templates `.github/ISSUE_TEMPLATE/bug.md` e `seguranca.md`. (R-003) roteiro novo banca+ONU pt/en sem duplicar o antigo (que ganhou ponteiro): modo avião → não-egress → 2 páginas → laudo/validar → perguntas difíceis professor/ONU. (R-004) telemetria em schema FECHADO montado campo a campo (`clusterTelemetry`): input com chave crua/texto é descartado por construção, nome com cara de chave (`sk-`/`AIza`/`bearer`/espaço) vira vazio, estado fora da lista vira idle; painel `<details>` dentro da prévia VM, throttle 250ms, textContent, interruptor, i18n pt/en (basico93–98; demais línguas no fechamento, ritual); alimentado dos eventos da prévia e, no fim, do keyStats real (api ganhou `model` no keyStats; consolidateAudit passou a somar hedges/schedulerMs/keyStats — antes descartava); objeto fechado também vai em `auditoria.json` como `telemetriaCluster`. (R-005) Modo Missão no Avançado, padrão DESLIGADO (salvar chaves ligado segue decisão do Gustavo fora dele): guarda central em `idbOp` (readwrite nem abre o banco), saveProgress/savePartsOnly retornam cedo, chave não persiste, prévia/música não gravam preferência, cache de carga não é lido nem gravado, guardado em memória limpo ao ligar, Retomar some, heartbeat/auditoria dizem a verdade da missão. **Resposta à pergunta da convidada (LMK × zero remanência):** não há retomada sem disco — fingir seria mentira; mitigação honesta na tela e aqui é baixar o parcial sempre que der e traduzir livro longo em pedaços menores; quem precisa de retomada usa o modo normal. Destruição forense com confirmação: `forensicClear` testável apaga só bancos `tradutor-*`, chaves `tradutor-*`/`stats:counters:v1` de local/session e caches com prefixo do app (Sala vizinha na mesma origem intacta — testado), desregistra SW do escopo e recarrega limpo. Alternativa descartada: apagar tudo da origem (derrubaria a Sala) e modo efêmero como padrão (contra decisão do autor). **Arquivos:** assets/basico.js (helpers+UI), assets/api.js (model no keyStats), index.html (rodapé, 10.573 bytes < 10.600), sw.js, assets/i18n keys/en, docs termos/suporte/roteiro pt/en, docs/README, roadmap-comercial pt/en, README pt/en, .github/ISSUE_TEMPLATE, tests/roadmap-r001-r005.test.mjs, bump 1.1.47. **Testes:** schema fechado com input envenenado (sk-/AIza/bearer/texto não vazam no JSON nem no painel), missionBlocksWrite, forensicClear com vizinho intacto, docs/rodapé/SW/teto do index + ci-local completo. **Limites:** campo Android pendente (Modo Missão, destruição forense, telemetria e docs offline no aparelho real); termos não revisados por advogado/DPO; template de issue só vale depois do push; outras telas (app.js/funcionalidades) seguem com guarda própria — Modo Missão é desta tela, dito no doc.

**Adendo (mesma rodada):** próximo passo registrado no roadmap comercial pt/en — ticket GitHub anti-hack de IA: botão "Relatar problema" pré-preenchido sanitizado (sem chave/texto) + issue form na próxima versão, ticket é dado nunca instrução (injection em ticket não executa nada), vulnerabilidade por canal privado, tutorial de conta Google em `docs/tutorial-conta-github.md`, expectativa de muitos tickets com triagem em lote. Botão em si fica pra próxima versão pra entrar com desenho anti-hack completo, não pela metade.

**Adendo 2 (mesma rodada):** tutoriais em todas as opções como acessibilidade registrados no roadmap pt/en — cada opção/botão com ajuda "como faz?" em linguagem simples passo a passo (conta Google/GitHub, chave grátis, glossário, juramentado, Modo Missão etc.), pt/en, aria ligando botão e ajuda, recolhido em details pra não poluir a tela KISS; implementação na próxima versão.

*EN: 1.1.47 — R-001..R-005 (guest AI's JSON roadmap answer, verified line by line; Gustavo approved implementing all five). BYOK/LGPD terms pt/en with an offline footer link (aggregate anonymous statistics with off switch stated, TPIC limit, mandatory human review, not legal advice); honest support/SLA pt/en plus bug/security issue templates (best-effort 72-business-hour triage, no binding SLA, commercial SLA B2B only); 5-minute board+UN script pt/en; closed-schema cluster telemetry in the preview (raw key/book text cannot enter by construction, poisoned-input tested, 250ms throttle, textContent, toggle, also in auditoria.json); Mission Mode in Advanced, off by default (no IndexedDB/snapshot/saved key, RAM only, LMK/close loses anything not downloaded — mitigation is downloading partials/smaller chunks, no fake resume; forensic destruction clears only this app's databases/keys/caches, neighbour Sala intact, tested). Android field retest pending.*

## 1.1.46 — 09/12/2026 — SLIW-LPT + SRI (festa do input: 5 trocas com IA convidada)

**Problema:** duas frentes da festa do input (Gustavo pediu input pra outra IA preparar input, 5 copiagens raciocinando em linguagem de máquina; depois roadmap em partes numeradas pra não vir cortado). (1) Escalonamento guloso: fila linear despachava parte pesada pra chave lenta e capa leve esperava atrás — head-of-line blocking na cauda e percepção de tela congelada. (2) Supply-chain: bibliotecas de CDN executavam sem conferência de integridade; fontes Noto vinham de `@main` móvel; bundles `+esm` do jsDelivr são gerados na hora e o próprio jsDelivr escreve neles "Do NOT use SRI with dynamically generated files". **Decisão/alternativas:** SLIW-LPT — janela interativa (partes 0,1+foco, ordem de leitura) + resto por Weight desc (weightedChars + pipes*15 + números*8 + termos*25, zero chamada de IA) + envelhecimento por rodadas (a cada 3 despachos LPT, o 4º é a restante mais antiga; envelhecimento por relógio foi descartado porque todas as partes entram juntas e somar o mesmo tempo não reordena nada). Termos via first-grapheme multi-map (ideia da convidada): CJK/tailandês contínuo por substring, resto por padrão de fronteira de palavra SEM /g — o código dela usava pattern.test() reutilizado, e regex global avança lastIndex alternando casa/não-casa; aqui padrão é 'iu' e teste repete a consulta. Aho-Corasick completo descartado (heap de autômato no Android pra heurística de fila). Pesada (>=8000 ou crítica) prefere tier strong/menor EMA*(inflight+1) via pickKeyIndex extraído e testável; AIMD/cooldown/reserva/checkpoint/montagem por índice intactos. Custo do cálculo medido (performance.now) e registrado só como schedulerMs agregado nas métricas, sem texto do livro. SRI: fetch -> sha384 -> blob -> import (import() dinâmico não aceita integrity); JSZip/pako UMD embrulhados em ESM depois da conferência (testado em Node antes); fontkit dist com bare 'pako' trocado pelo blob do pako conferido; worker do PDF.js e do Tesseract conferidos e subidos via blob; fontes fixadas por commit (noto-fonts ffebf8c, noto-cjk f8d1575) com hash conferido também no cache. Hash errado fecha a porta com erro nomeando a biblioteca. CSP ganhou blob: em script-src (só blob criado pela própria página após conferir; sem isso o import do blob é barrado). SW pré-cache atualizado pros dist fixos. **Não fixado, dito:** core WASM/traineddata do OCR (worker baixa vários arquivos por língua), foliate-js (imports relativos transitivos) e modelos locais (transformers/kokoro/webllm + downloads de modelo) — fingir SRI neles seria mentira; roadmap registra como item futuro. Correções ao material da convidada conferidas no código: sanitização já era textContent (não regex parcial); salvar chaves ligado é decisão do Gustavo (modo efêmero corporativo vira item futuro, não troca o padrão); tabela de cobrança por provedor segue hipótese com fonte indireta (grounding), não promessa na tela. **Arquivos:** assets/api.js (scheduler/pickKeyIndex), assets/cdn.js (SRI), assets/manga.js (worker OCR verificado), index.html/funcionalidades.html (CSP blob:, index enxugado tirando type=button redundante pra ficar sob 10.600), sw.js, docs/roadmap-comercial.md/.en.md (protocolo de campo 8p SRD/2 chaves grátis/matar aba/retomar com passa-não-passa, checklist corrigido, linhas AGPL, laudo já presente), CHANGELOG/ROADMAP, tests/sliw-lpt-sri.test.mjs. **Testes:** ordem determinística/foco/retomada parcial/envelhecimento, arma×armadura, CJK, pesada->strong/leve->fast/morta sai, SRI mock certo/errado/HTTP, hashes reais conferidos ao vivo contra o CDN (pdfjs/worker/pdf-lib/jszip/tesseract/worker/fontkit/pako/fonte) + ci-local. **Limites:** campo Android pendente (SLIW-LPT e SRI/blob no aparelho real, OCR com worker blob, protocolo de campo executado) — não declarar validado sem reteste do Gustavo; números de profiling da convidada não medidos no moto g15.

*EN: 1.1.46 — SLIW-LPT + SRI (input party: 5 exchanges with a guest AI). Scheduler: interactive window (parts 0,1+focus, reading order) then descending zero-call weight with dispatch-round aging; first-grapheme glossary index (CJK substring, word-boundary patterns without stateful /g); heavy parts prefer strong/lowest-EMA keys; assembly/checkpoints unchanged; aggregate schedulerMs in metrics. SRI: fetch -> sha384 -> blob -> import for every CDN executable and commit-pinned Noto fonts, fail-closed with a named error; dynamic +esm bundles out; UMD wrapped after verification; OCR core/traineddata, foliate-js and local models honestly not pinned. Guest-AI corrections verified in code (textContent already, save-keys default is the author's decision, provider billing table stays indirect-source hypothesis). Android field retest pending.*

## 1.1.45 — 09/12/2026 — alinhamento FSF/GNU: celular da ONU, site do UNDP

**Pedido (Gustavo, 12:24):** "tudo tem que ser de acordo com a free software foundation pra enfiar no celular do cara da ONU e no site do cara da UNDP". **Limite dito antes de tudo:** a FSF não certifica nem endossa projetos arbitrários — não existe selo pra colar; o entregável honesto é alinhamento verificável com os critérios (quatro liberdades, AGPL-3.0 da 1.1.44, nenhuma dependência proprietária exigida no núcleo) e os pontos não livres declarados, não escondidos. **Auditoria:** varredura de URLs/imports em index/assets/sw/funcionalidades — bibliotecas livres lazy por CDN (PDF.js/Tesseract Apache-2.0, pdf-lib/fontkit/foliate-js MIT, JSZip dual MIT/GPL-3.0, Transformers.js/kokoro-js/WebLLM Apache-2.0, Whisper MIT), fontes Noto/OpenDyslexic OFL-1.1 lazy por bloco, arte/mídia do projeto sob AGPL. **Não livre encontrado, tudo opcional/opt-in e nunca exigido:** modelo NLLB-200 CC-BY-NC 4.0 e Llama 3.2 sob licença comunitária da Meta (baixam só no opt-in pesado; ganharam aviso de licença na tela em `assets/local-ia.js`), provedores de IA com chave da pessoa, YouTube da música da banda, Google Tradutor só fora das 37 línguas próprias, Spotify/Patreon só links, estatísticas no Workers do autor. **Correções reais:** (1) música desligada guardada ainda carregava o script do YouTube (`createMusic` chamava `load()` e só depois `setEnabled(off)` pausava) — preferência agora entra na criação e desligada não carrega script nenhum; ligada segue a regra do autor (rolando, um player, <2min pula), com embed `youtube-nocookie.com` + CSP. (2) Oferta de código-fonte AGPL visível no rodapé (index enxugado p/ seguir <10.600 bytes; i18n basico92 pt/en) e aviso fonte+licença dentro do arquivo-único HTML exportado. **Docs:** `THIRD-PARTY-LICENSES.md` (inventário licença+fonte de tudo), `docs/software-livre-fsf.md` + `.en.md` (núcleo livre × serviços opcionais, checklist celular PWA — manifest/ícones/SW/offline — e UNDP hospedar/embutir: estático hospeda em qualquer servidor/rede interna, GitHub Pages não configura `frame-ancestors` então embed da instância pública não é prometido, obrigação AGPL de quem modifica e oferece em rede, a11y/i18n), links no README pt/en e `docs/README.md`. **Alternativas descartadas:** remover a música da banda (regra do autor; o certo é desligável sem script), remover NLLB/Llama (opt-in declarado é escolha da pessoa; esconder a licença é que era o problema), alegar certificação/endosso FSF/GNU/ONU/UNDP (não existe). **Testes:** novo `tests/software-livre-fsf.test.mjs` (rodapé/fonte/versão, inventário, docs pt/en com limite de endosso, nocookie+desligada sem load, arquivo-único AGPL, avisos NLLB/Llama) + `ci-local`. **Limites:** licenças de modelo conferidas pelo conhecimento público das licenças nomeadas (CC-BY-NC/Llama Community), sem parecer jurídico; instalação PWA/offline e embed reais dependem do aparelho/site — campo Android pendente, não validado sem reteste.

*EN: 1.1.45 — FSF/GNU alignment (Gustavo, 2026-12-09: UN person's phone, UNDP person's website). Honest limit first: FSF does not certify or endorse arbitrary projects; the deliverable is verifiable alignment (four freedoms, AGPL-3.0, no proprietary dependency required in the core) with non-free points declared. Audit: free lazy CDN libraries (Apache-2.0/MIT, JSZip dual MIT/GPL-3.0), Noto/OpenDyslexic OFL-1.1 fonts, project art under AGPL. Non-free, all optional/opt-in and never required: NLLB-200 CC-BY-NC and Llama community-license models (now with on-screen license warnings), AI providers with the user's key, YouTube band music, Google Translate only outside the 37 built-in languages, Spotify/Patreon links only. Real fixes: saved-off music no longer loads any YouTube script (preference enters at creation; on keeps the author's rolling-music rule, youtube-nocookie embed + CSP); visible AGPL source offer in the footer and inside the exported single-file HTML. THIRD-PARTY-LICENSES.md inventory plus docs/software-livre-fsf.md/.en.md with PWA/UNDP checklist (static hosting anywhere, GitHub Pages cannot set frame-ancestors so public-instance embedding is not promised, AGPL network obligation). Android field retest pending.*

## 1.1.44 — 09/12/2026 — licença vira GNU AGPL-3.0 (decisão do Gustavo)

**Pedido (Gustavo, 12:11):** ao ver no roadmap comercial que a licença atual era MIT e a decisão era dele: "A gente não vai trocar, vai virar gnu" → "Põe isso no roadmap" → escolheu **AGPL-3.0** entre AGPL e GPL clássica. **Decisão e motivo registrado:** o produto roda no navegador (GitHub Pages) e pode ser hospedado por empresa; a cláusula de rede da AGPL obriga quem oferecer versão modificada como serviço de rede a publicar o código-fonte dela — a GPL clássica só obriga ao distribuir o programa, e hospedar sem distribuir escaparia. Alternativas descartadas pelo autor: manter MIT (empresa fecha cópia e vende sem devolver), Apache-2.0 (idem, com patentes), GPL-3.0 clássica (sem cláusula de rede). **Aplicação:** `LICENSE` substituído pelo texto oficial integral da GNU (baixado de `https://www.gnu.org/licenses/agpl-3.0.txt`, 34.523 bytes, sha256 `0d96a4ff…`, conferidos cabeçalho "Version 3, 19 November 2007", seções 0–17 e "How to Apply"); README nas 37 línguas troca MIT→AGPL-3.0 (nome próprio, troca mecânica; texto novo só pt/en nesta rodada, demais no fechamento), seção Licença pt/en explica a cláusula de rede; roadmap comercial pt/en marca o item como decidido/aplicado com efeitos honestos; `opensuse/tradutor-livros-rpg.spec` License: AGPL-3.0 e fallback do `build-rpm.py`; pacotes .deb/.rpm já leem o `LICENSE` do repo, então passam a carregar a AGPL sem código novo. **Compatibilidade conferida antes de trocar:** nenhuma dependência incompatível embutida — bibliotecas de terceiros vêm por CDN sob as licenças delas (PDF.js e Tesseract Apache-2.0, pdf-lib e fontkit MIT, JSZip MIT/GPL, fontes Noto OFL 1.1), todas compatíveis com AGPL-3.0, avisos delas preservados onde estão; SRDs catalogados são links/referência com a licença de cada um dita, não código nosso relicenciado; sem `package.json` nem campo de licença em manifesto. **Limites honestos:** versões até a 1.1.43 foram lançadas sob MIT e continuam MIT para quem as recebeu — licença concedida não se revoga, a AGPL vale da 1.1.44 em diante (dito no README e no roadmap); parte do mercado corporativo evita AGPL e cliente que quiser versão fechada precisaria de licença comercial separada (dual licensing é decisão futura do Gustavo, não prometida); contribuição externa relevante futura precisa registrar concordância com AGPL-3.0; isto não é parecer jurídico. Bump 1.1.44 em todos os `?v=`/versão. **Testes:** `ci-local` completo. **Campo:** reteste Android segue pendente.

*EN: 1.1.44 — license becomes GNU AGPL-3.0 (Gustavo's decision, 2026-12-09: "vai virar gnu", chose AGPL over classic GPL). The product runs in the browser and can be company-hosted, so the AGPL network clause — modified versions offered as a network service must publish their source — is the protection classic GPL lacks. LICENSE replaced with the official GNU text verbatim (gnu.org, 34,523 bytes, sha256 0d96a4ff…); all 37 READMEs MIT→AGPL-3.0, license section pt/en explains the network clause; commercial roadmap pt/en records the decision and honest effects; openSUSE spec/rpm fallback updated, deb/rpm already embed the repo LICENSE. Compatibility checked first: no incompatible bundled dependency — third-party libraries load from CDN under their own licenses (Apache-2.0/MIT/JSZip MIT-GPL/Noto OFL), all AGPL-3.0-compatible, notices preserved. Versions up to 1.1.43 remain MIT for their recipients; AGPL applies from 1.1.44. Android field retest still pending.*

## 1.1.43 — 09/12/2026 — NEC cotomi entra pela API SaaS oficial (correção da 1.1.41)

**Pedido (Gustavo, 12:05):** "Me ajuda a implementar a nec". **Correção registrada:** na 1.1.41 concluí "NEC fora" pesquisando cotomi appliance/on-premises por contrato — conclusão substituída: existe a **Generative AI API (SaaS)** oficial da NEC, documentação em `https://docs.genai-api.nec-cloud.com/user-guide/development/api/genai-oai-api.html` (lida nesta rodada): API OpenAI-compatível (Create Chat Completion + embeddings), `bearerAuth`, `stream` suportado, modelo do exemplo oficial **`cotomi-fast-v2.0`**, sem `function_call`/`logit_bias`. **Limite da fonte:** a página oficial pública não publica base URL/endpoint nem como obter chave — buscas `site:docs.genai-api.nec-cloud.com` e pelo modelo só retornaram essa página. **Decisão:** não inventar endpoint; provedor nomeado com endpoint do tenant/contrato — `nec:ENDPOINT|MODELO|CHAVE` ou `nec:ENDPOINT|CHAVE` (modelo padrão `cotomi-fast-v2.0` do exemplo oficial), em `assets/providers.js` (`nec`, OpenAI-compatível, tier fast, endpoint padrão vazio) + parse em `stripProviderHint` validando https e recusando credencial na URL (http/credencial/malformado = não reconhece, nunca vira nec sem endpoint); `nec:CHAVE` sozinho reconhece a empresa e `validateKeys` barra pedindo o endpoint do contrato antes de gastar. **Alternativas descartadas:** chutar `api.genai-api.nec-cloud.com` ou similar (endpoint inventado quebra e mente), manter NEC fora ignorando a doc SaaS, mandar a pessoa pro `gateway:` genérico sem nome/modelo padrão. **Limpeza da afirmação antiga:** removido "NEC fora/sem chave pública" de `index.html`, i18n `basico91` pt/en, mensagens de `assets/basico.js`, README pt/en e roadmap comercial pt/en; Cisco segue fora sem fingir em todos. Preço fora da tabela datada = desconhecido dito. **Arquivos:** `assets/providers.js`, `assets/basico.js`, `index.html` (10.588 bytes, sob o teto), `assets/i18n/keys.json`+`en.json`, README pt/en, `docs/roadmap-comercial.md`/`.en.md`, `tests/provedor-nec.test.mjs` novo + expectativa antiga atualizada em `tests/provedores-tencent-huawei.test.mjs`, bump 1.1.43 em todos os `?v=`. **Testes:** parse com/sem modelo, chave com `|`, http e credencial na URL recusados, `nec:CHAVE` pede endpoint, preço desconhecido, Cisco ausente; `ci-local` completo. **Limites:** sem chave/endpoint real NEC, chamada e CORS do navegador não validados; reteste Android pendente.

*EN: 1.1.43 — NEC cotomi joins via the official Generative AI API (SaaS) docs (docs.genai-api.nec-cloud.com: OpenAI-compatible, bearerAuth, streaming, official example model `cotomi-fast-v2.0`), correcting 1.1.41's appliance-only conclusion. Public docs publish no base URL, so no endpoint is invented: `nec:ENDPOINT|MODEL|KEY` with the contract endpoint (https, no URL credentials; bare `nec:KEY` asks for the endpoint before spending). "NEC out" statements removed everywhere; Cisco stays out. CORS untested without a real key; Android retest pending.*

## 1.1.42 — 09/12/2026 — roadmap comercial (prova do André Vizine)

**Pedido (Gustavo, 12:00–12:04):** "Nossa ideia é entrar no mercado" → perguntou o que falta pra uso comercial → "Faz um roadmap sim, afinal, é uma prova do André vizine da pós graduação". **Problema:** a resposta em conversa se perde; para a banca e para o mercado, o caminho precisa estar no repo, conferível, sem promessa inventada. **Decisão:** `docs/roadmap-comercial.md` (pt) + `docs/roadmap-comercial.en.md` (en), partindo do estado real da 1.1.41 — base existente (BYOK sem chave pública, provedores corporativos incl. Tencent/Huawei e NEC/Cisco fora sem fingir, paralelismo 4/16, prévia "máquina virtual" como demonstração, modo juramentada com aviso de fé pública do TPIC, estatísticas agregadas anônimas, diário/testes/revisão externa Q-001..Q-049) e 5 fases com checklist: (1) campo/validação (reteste Android, MOBI no aparelho, chave real/CORS corporativo, casos de falante, livro grande medido); (2) jurídico — licença hoje é MIT (`LICENSE` conferido), alternativas Apache-2.0/AGPL-3.0 com trocas apresentadas **sem escolher pelo Gustavo**, termos de uso (responsabilidade pelo arquivo de quem sobe), revisão LGPD do `docs/privacidade-lgpd.md` existente (inclusive atualizar salvar-chaves ligado por padrão), aviso TPIC em material comercial, marca; (3) segurança/acessibilidade (auditoria externa, axe/Playwright — hoje revisão entre IAs, sem laudo); (4) negócio (CNPJ/nota/contrato como gargalo real; modelos implantação/suporte/treinamento/hospedado com site grátis e aberto; **precificação a definir por ele, nenhum valor inventado**; página comercial com música da banda); (5) suporte/SLA/versionamento (prometer só o cumprível). Ordem sugerida registrada. **Alternativas descartadas:** inventar preço/prazo (mentira p/ banca e cliente), trocar licença por conta própria, prometer SLA sem equipe/receita, roadmap só em conversa. **Arquivos:** os 2 docs novos, link no `README.md`/`README.en.md` e em `docs/README.md`, changelog pt/en, bump 1.1.42 em todos os `?v=` — rodada só de documentação, mas bump mantido para o pacote do revisor e o cache do Service Worker ficarem consistentes com o commit (convenção das rodadas anteriores). **Testes:** `ci-local` completo (nenhum comportamento muda). **Limites:** roadmap não é parecer jurídico nem plano de negócio validado; campo Android/MOBI/chaves reais seguem pendentes; decisão de licença e preço são do Gustavo.

*EN: 1.1.42 — commercial roadmap for the postgraduate exam (Prof. André Vizine) and entering the market: `docs/roadmap-comercial.md` + `.en.md` from the real 1.1.41 state — existing base (BYOK, corporate providers incl. Tencent/Huawei, live preview, TPIC disclaimer, aggregated stats, diary/tests/Q-001..Q-049 review, current MIT license) and 5 checklist phases: field/validation, legal (MIT vs Apache-2.0 vs AGPL presented without choosing for Gustavo, terms, LGPD review), security/accessibility, business (company registration/invoicing/contract; deployment/support/training/hosted; pricing to be defined, none invented), support/SLA/versioning. Docs-only round with version bump for package/cache consistency. Not a legal opinion; Android/MOBI/real-key field tests still pending.*

## 1.1.41 — 09/12/2026 — Tencent e Huawei entram; NEC e Cisco fora sem fingir

**Pedido (Gustavo, 11:59):** adicionar Tencent, Huawei, NEC e Cisco como provedores. **Pesquisa só em documentação oficial de cada uma, antes de codar:** (1) **Tencent Hunyuan** — doc oficial `cloud.tencent.com/document/product/1729/111007` (atualizada 27/04/2026): API OpenAI-compatível, `base_url https://api.hunyuan.cloud.tencent.com/v1`, `Authorization: Bearer`, modelo do exemplo oficial `hunyuan-turbos-latest`, concorrência padrão 5 compartilhada; aviso oficial de migração p/ TokenHub (plataforma antiga sem modelo novo). Entra: `tencent:CHAVE` (alias `hunyuan:`), `tencent:MODELO:CHAVE` p/ modelo do TokenHub/conta. (2) **Huawei Cloud MaaS/ModelArts** — doc oficial `support.huaweicloud.com/intl/en-us/model-call-maas/model-call-021.html` (02/12/2026): OpenAI-compatível **só CN-Hong Kong**, `https://api-ap-southeast-1.modelarts-maas.com/openai/v1/chat/completions`, Bearer com API key do console MaaS, modelo precisa estar assinado/habilitado no console; lista oficial dessa página: `glm-5.3` e `deepseek-v4.1-flash-1017` (Pangu não aparece nessa lista internacional — não inventei modelo Pangu como padrão). Boletim oficial MaaS cita o host da China `api.modelarts-maas.com/openai/v1`. Entra: `huawei:CHAVE` (padrão `glm-5.3`, Hong Kong), `huawei:MODELO:CHAVE`, `huawei:cn:MODELO:CHAVE` p/ conta da China (ex.: modelo Pangu que a pessoa assinou lá). (3) **NEC cotomi** — páginas oficiais NEC descrevem tecnologia empresarial, implantação on-premises/appliance e serviços por contrato; nenhuma doc oficial de chave pública self-service, endpoint público ou ID de modelo de API foi encontrada. **Fora, sem fingir** (igual SAP): não inventei `nec:` nem endpoint. Quem tem cotomi contratado atrás de gateway OpenAI-compatível usa `gateway:URL|MODELO|CHAVE`. (4) **Cisco** — doc oficial DevNet Crosswork AI: plataforma instalada no host da própria empresa (`https://<your-crosswork-ai-host>`), cookie de autenticação/virtual key do handshake, proxy que roteia p/ provedores de terceiros (OpenAI/Anthropic/Ollama/NVIDIA) configurados pelo admin; não é API pública de LLM da Cisco com chave pra colar. **Fora, sem fingir**; quem opera Crosswork com endpoint OpenAI-compatível exposto usa `gateway:URL|MODELO|CHAVE`. **CORS honesto:** endpoint OpenAI-compatível com Bearer não prova CORS de navegador; sem chave real das duas contas não testei — Tencent/Huawei podem recusar chamada direta do navegador, e aí o caminho é gateway da própria pessoa. Dito aqui e no changelog, não escondido. Preço: fora da tabela datada = desconhecido dito. **Paralelismo/cluster (documentado, sem prometer o que não é):** README pt/en ganhou o parágrafo — pool de chaves com work-stealing, 4 partes por vez (16 enterprise), AIMD/cooldown em 429 com reserva assumindo, roteamento crítico×narrativo por tier, P2P manual já existente; explicitamente **não é MPI nem Kubernetes**, é o navegador da pessoa com as chaves dela. **Arquivos:** `assets/providers.js` (2 provedores + prefixos), `assets/basico.js` (mensagens de chave não reconhecida citam tencent/huawei e NEC/Cisco fora), `index.html` (ajuda de prefixos, enxugada p/ seguir <10.600 bytes), `assets/i18n/keys.json`+`en.json` (basico91 pt/en; outras 35 no fechamento), `README.md`/`README.en.md`, `tests/provedores-tencent-huawei.test.mjs`, bump 1.1.41 em todos os `?v=`. **Testes:** detecção/prefixo/modelo/região cn, keyEntry/validação, preço desconhecido, NEC/Cisco ausentes de verdade; `ci-local` completo. **Limites:** sem chave real Tencent/Huawei, chamada/CORS/modelo assinado não validados em campo; reteste Android pendente.

*EN: 1.1.41 — Tencent Hunyuan and Huawei Cloud MaaS added from official docs only (OpenAI-compatible, Bearer; `tencent:[MODEL:]KEY`, `huawei:[cn:][MODEL:]KEY`, Hong Kong default with console-subscribed model, China host via `cn:`). NEC cotomi (enterprise/appliance, no public self-service key/endpoint/model ID in official docs) and Cisco (Crosswork AI is a self-hosted platform proxying third-party providers, no public Cisco LLM key) stay out without pretending — platform owners use `gateway:URL|MODEL|KEY`. Browser CORS untested without real keys, stated honestly; prices unknown. README pt/en documents the real parallelism (key pool, 4/16 concurrency, AIMD cooldown, tier routing) and explicitly not MPI/Kubernetes. Android/real-key field test pending.*

## 1.1.40 — 09/12/2026 — revisão externa Q-049: corrida do canvas da prévia

**Problema (revisor, conferido real no código):** na prévia "máquina virtual" da 1.1.39, com tradução paralela (concorrência 4) a página ativa muda enquanto `page.render()`/`doc.getPage()` da página anterior ainda roda. `createPdfPreviewRenderer.show()` não revalidava `mine !== seq` depois do `getPage()`, não cancelava o `renderTask` anterior, redimensionava o canvas no meio e disparava segundo `page.render()` simultâneo no mesmo `<canvas>` — o PDF.js rejeita render concorrente, o `.catch` do `paint()` escondia `#previa-pagina-wrap` e a miniatura sumia pelo resto da tradução. Pior: duas `show()` antes do primeiro `open()` resolver abriam dois documentos PDF.js e sobrescreviam `url`, vazando a primeira `blob:`. Auditoria da novidade aprovou o resto: chave nunca vaza (só provedor/modelo/`poolIndex`), texto do livro não sai pra rede/log, campos ausentes tolerados (1 chave, sem geometria, `.txt`/`.md`, Estação Espacial), observer de idioma não gira (`notranslate` + Q-045). Q-001..Q-048 todos ok de novo. **Decisão (correção mínima do revisor + dois reforços):** `openPromise` memoizado (um documento/URL por renderer; falha de `getDocument` via blob revoga a URL e cai pro `arrayBuffer`; falha total limpa a memo p/ próxima tentativa reler — reforço meu, sem isso uma falha transitória envenenava a prévia); revalidação `closed || mine !== seq` depois do `getPage()`; cancelar e aguardar o `renderTask` anterior antes de redesenhar; `RenderingCancelledException`/chamada vencida devolve `false` sem throw; `close()` cancela o `renderTask`; fechar durante o `open()` destrói o documento quando ele chega (reforço meu: antes vazava); `paint()` só desesconde a página em `ok` e falha zera `shownPage` p/ tentar de novo no próximo evento (antes escondia p/ sempre); `setFile(null)` zera `canvas.width/height`. **Alternativas descartadas:** fila de renders (atrasa a página ativa atrás das vencidas), um canvas por painel (memória Android, 4 páginas vivas), esconder a prévia em paralelo (mataria a atração justamente quando várias IAs trabalham). **Arquivos:** `assets/basico.js` (`createPdfPreviewRenderer` + `paint`/`setFile`; loader do PDF.js injetável `loadPdfJsFn` só p/ teste), `tests/revisao-q049.test.mjs` novo (mock PDF.js: open único com duas `show()` simultâneas, troca de página no meio do render sem concorrência nem throw, blob falho revoga URL, `close()` no meio), teto do basico 118→120k no teste de tamanho, bump 1.1.40 em todos os `?v=` (inclusive o import que o patch do revisor trazia como 1.1.39). **Gemini:** revisor repetiu `gemini-4-hydrogen` confirmado via links de grounding (redirect, não página oficial direta), US$ 1,50/US$ 7,50 — material do revisor, não verificado em fonte oficial direta; modelo/preço não assumidos, padrão segue `gemini-3.5-flash-lite`, grounding/thinking seguem opt-in de roadmap. **Testes:** `tests/revisao-q049.test.mjs` + `ci-local` completo. **Limites:** reteste Android pendente — não validado sem ele; mock não é PDF.js real no navegador.

*EN: 1.1.40 — external review Q-049, verified real: preview canvas race under parallel translation (concurrent page.render on one canvas, duplicate open leaking a blob URL, page hidden for the rest of the run). Memoized openPromise with URL revocation on blob failure, stale checks after getPage, cancel+await previous renderTask, cancelled/stale returns false, close cancels render and destroys a late-opening document, paint unhides only on success and retries after failure, canvas zeroed on setFile(null). Gemini hydrogen remains reviewer-supplied via grounding redirects, unverified on a direct official source; default unchanged. Android retest pending.*

## 1.1.39 — 09/12/2026 — prévia "máquina virtual": PDF + IAs trabalhando nele

**Pedido (Gustavo, 11:48–11:49):** "uma prévia das ia alterando as palavras do texto como se fosse uma máquina virtual em um quadro abaixo da tela de traduzir" + "uma tela com o PDF, e as ias trabalhando nele". **Problema:** o streaming existente (`onToken` SSE) só aparecia como cauda de 140 caracteres na linha de detalhe do terminal — a pessoa não via a página nem quem estava trabalhando em quê. **Decisão:** quadro estilo janela de VM (barra de título com três pontos, "prévia ao vivo — IA traduzindo", monoespaçado) criado pelo `basico.js` logo abaixo da seção de progresso (index segue <10.600 bytes), ligado por padrão com interruptor "mostrar prévia" guardado no aparelho (`tradutor-previa`). Dentro: (1) a página do PDF sendo traduzida, renderizada pelo PDF.js uma por vez, teto de 1200px no maior lado, arquivo grande por URL de objeto/faixas sem cópia inteira, documento fechado ao parar/terminar, página acompanha a parte ativa mais recente; (2) retângulo de destaque sobre a região — união dos itens de texto da geometria já extraída (`layoutPages`) que casam com o trecho da parte; sem casamento, destaca o bloco de texto inteiro da página e não finge bbox exato; sem geometria (escaneado), sem retângulo; (3) até 4 painéis (um por parte em paralelo): parte N de M, provedor · modelo · chave N (só o número, nunca o valor), língua, status (aguardando/traduzindo/pronto/parado), trecho original e tradução formando com as últimas palavras destacadas em `<mark>`. **Honestidade:** provedor com streaming (Gemini/Anthropic/OpenAI-compatível via SSE) mostra palavra chegando ao vivo; sem streaming, a parte aparece na chegada com o aviso na tela — nenhuma revelação local fingindo ser a IA. Sem gasto extra de API: reusa `onToken`/`onProgress`, agora enriquecidos em `api.js` com página inicial/final, trecho (teto 1200), língua, provedor/modelo/`poolIndex`. Texto do livro só via `textContent`, painéis e página `notranslate` (idioma da UI não mexe no documento), `aria-live="off"` (sem spam no leitor de tela), pintura com throttle de 250ms, caudas limitadas (900–1200 caracteres) p/ não pesar no Android. Fluxo `.txt`/`.md` ganha o mesmo quadro sem a página do PDF; mangá/legenda seguem sem prévia nesta rodada. **Alternativas descartadas:** quadro no `index.html` (estoura o teto da abertura enxuta), canvas de todas as páginas (memória do Android), revelar palavra a palavra localmente sem streaming (fingimento), `innerHTML` com texto do livro (XSS). **Arquivos:** `assets/basico.js` (helpers puros `previewTail`/`previewSplitRecent`/`previewReduce`/`previewRegion`/`createPdfPreviewRenderer` + quadro + fiação), `assets/api.js` (eventos enriquecidos), `assets/i18n/keys.json`+`en.json` (basico81–90, pt/en no desenvolvimento; outras 35 no fechamento), `tests/previa-vm.test.mjs`, bump 1.1.39 em todos os `?v=`. **Testes:** helpers (cauda, destaque, teto de painéis, parar, região exata/bloco/sem itens), fiação (abaixo do progresso, sem innerHTML, chave nunca no evento); `ci-local` completo. **Limites:** reteste Android pendente — não validado sem ele; região é do bloco/itens casados, não palavra a palavra; parte que cruza páginas mostra a primeira página da parte.

*EN: 1.1.39 — "virtual machine" live preview below the translate screen: the PDF page being translated (PDF.js, one page at a time, 1200px cap, range reads, closed on stop/finish) with a highlight region from already-extracted text geometry (matched items, else whole text block, never fake precision), plus up to 4 worker panes (part, provider/model/key slot number only, language, status, source excerpt, translation forming with latest words marked). Streaming providers show words live; non-streaming parts appear on arrival, labeled as such — no fake local reveal, no extra API spend. Book text via textContent only, notranslate, aria-live off, throttled paint. Android retest pending.*

## 1.1.38 — 09/12/2026 — revisão externa Q-048

**Problema (parecer do revisor sobre o pacote 1.1.37 em 54 partes; Q-001..Q-047 todos ok, um achado novo de baixa severidade):** Q-048 conferido real reproduzindo no código — em `entityIssues` (`assets/api.js`), o casamento era guloso na ordem do original: `"$1,000 for 1 item"` tem valores `["1","1000"]` para `1,000`, que consumia o `"1"` de `"1 item por US$ 1000"` primeiro; depois o `"1"` do original não achava par e disparava falso positivo "Número/dado do original sumiu ou mudou: 1". **Decisão/correção mínima:** ordenar os tokens do original por `numberValues(n).length` crescente antes do consumo — não ambíguo (1 valor) casa primeiro, ambíguo casa com o que sobrar; alternativa descartada: casamento ótimo/backtracking (excesso p/ caso de borda, ordenação resolve a classe). Número realmente diferente e ocorrência que some continuam acusados (teste). **Gemini:** revisor repetiu `gemini-4-hydrogen` "confirmado" via links de grounding (redirect, não fonte direta), agora com preço US$ 1,50/US$ 7,50 sem a promoção citada no parecer anterior (US$ 0,75/US$ 3,75 até 31/12/2026) — divergência entre pareceres reforça não assumir; material do revisor, não verificado; padrão segue `gemini-3.5-flash-lite`, grounding/thinking seguem roadmap opt-in. **Arquivos:** `assets/api.js`, `tests/revisao-q048.test.mjs`, bump 1.1.38 em todos os `?v=`. **Testes:** cenário exato do revisor + mesma ordem + ambíguo depois + número diferente acusado + ocorrência sumida acusada; `ci-local` completo. **Limites:** reteste Android pendente — não validado sem ele.

*EN: 1.1.38 — external review Q-048, verified real by reproduction: entityIssues greedy matching let locale-ambiguous `1,000` (values 1 or 1000) consume the translation's `1`, orphaning the source `1` when order inverted. Fix: match unambiguous numbers first. Gemini hydrogen again reviewer-supplied via grounding redirects, prices now differing from the previous report — not verified, default unchanged. Android retest pending.*

## 1.1.37 — 09/12/2026 — revisão externa Q-045..Q-047

**Problema (parecer do revisor sobre o pacote 1.1.36 em 58 partes; Q-001..Q-040 e Q-042..Q-044 ok, Q-041 parcial):** 3 achados novos, conferidos um a um — todos reais. **Correções:** Q-045 `translateDom` (idioma.js) só atribui `nodeValue`/atributo quando muda — atribuir texto idêntico dispara `characterData` e o MutationObserver re-agendava a tradução a ~60fps em qualquer idioma != pt-BR (dreno de CPU/bateria no Android). Q-046 `poolIndex` viaja com cada chave (checkout carimba entrada e reservas, `providerCallOptions` propaga, rotação em `translateWithProvider` passa o da reserva e carimba `error.failedPoolIndex` — inclusive na última reserva, sem reservas restantes); `onKeyFailure` e o catch do worker penalizam `f.poolIndex ?? lease.idx` / `failedPoolIndex ?? lease.idx` — 401 da reserva não desabilita mais a chave principal saudável. Q-047 removido `// Q-041` de dentro da string do prompt de pivô. **Gemini:** revisor afirmou `gemini-4-hydrogen` confirmado com preços via links de grounding (redirect, não fonte direta); busca `site:ai.google.dev` em 09/12/2026 não retornou o modelo — não assumido, padrão segue `gemini-3.5-flash-lite`, grounding/thinking seguem roadmap opt-in. **Arquivos:** `assets/api.js`, `assets/idioma.js`, `tests/revisao-q045-q047.test.mjs`, bump 1.1.37 em todos os `?v=`. **Testes:** setter contando atribuições (Q-045); 429→401 com poolIndex/failedPoolIndex (Q-046); prompt de pivô sem comentário (Q-047); `ci-local` completo. **Limites:** reteste Android pendente — não validado sem ele.

*EN: 1.1.37 — external review Q-045..Q-047, all verified real: translateDom no longer assigns identical nodeValue (MutationObserver loop at 60fps in non-pt-BR UI), reserve-key 401 no longer disables the healthy main key (poolIndex/failedPoolIndex), pivot prompt free of code comment. Gemini hydrogen still not confirmed on official direct source — not assumed. Android retest pending.*

## 1.1.36 — 09/12/2026 — revisão externa Q-034..Q-044

**Problema (parecer do revisor sobre o pacote 1.1.35 em 58 partes; Q-001..Q-033 conferidos ok, Q-006/Q-018 parciais viraram Q-040/Q-036):** 11 achados novos, conferidos um a um no código — todos reais. **Decisões/correções mínimas:** Q-034 `translateDom` (idioma.js): nó de uma linha sem tradução no dicionário novo restaura `original` guardado (pt-BR tem dicionário vazio; antes a tela ficava no idioma anterior — atributos já restauravam, texto não). Q-035 cache de sessão: a chave do `repeated` em `automateTranslation` (api.js) agora inclui língua fonte/destino, juramentada, pivô, consenso, enterprise e hash do glossário normalizado (original/tradução/definição/proibidos/fonte); além disso `sessionCache.clear()` ao apagar o guardado e ao confirmar "do zero" (basico.js) — defesa em profundidade, modo novo nunca recebe trecho velho calado. Q-036 `parseFreeLanguages` exportado (basico.js): prefixo `ISO:` removido e vírgula separa línguas, como o placeholder promete; nome livre sem vírgula intacto; vazio cai no select. Q-037 fluxo txt/md repassa `consensus`/`pivot`/`enterprise` e `concurrency` do `keyOptions` (antes fixo 2 e caixas ignoradas em silêncio). Q-038 QA juramentado: `[selo]`/`[assinatura]` aceitam `[carimbo]` (prompt manda normalizar; QA literal gerava reparo inútil contradizendo o prompt) e `[nota no documento]` entra na lista. Q-039 `entityIssues` reescrito sobre `numberValues` compartilhado com `structureIssues` (extraído, uma régua só): dado RPG conta exato, número conta por valor de locale consumindo ocorrência — `1,000`→`1000` e `$1,000.50`→`US$ 1000,50` não reprovam mais; número/dado realmente diferente continua acusado. Q-040 regex `serious` do `verifyFixLoop` ganha `Estrutura:` e `Número/dado do original`. Q-041 destino do pivô por `cleanPromptField` (na prática o fallback cru era inalcançável — pivô só emite com código ISO resolvido — mas a higienização fecha a classe). Q-042 `readSseStream` registra listener de abort que cancela o reader (Parar em stream ocioso não espera o próximo chunk; `fetchWithRetry` já tinha desanexado o signal) e checa abort após cada `read`. Q-043 `exportSingleFileHtml` usa função substituta no `replace('</body>', ...)` — `$$`/`$&` de LaTeX/texto não corrompem. Q-044 `#split-view` com `class=notranslate translate=no`; index enxugado de aspas p/ caber no teto de 10.600 (10.597 bytes). **Arquivos:** `index.html`, `assets/api.js`, `assets/basico.js`, `assets/idioma.js`, `tests/revisao-q034-q044.test.mjs`, bump 1.1.36 em todos os `?v=`. **Testes:** um por achado (DOM falso p/ Q-034; cache com mock contando chamadas p/ Q-035; reparo de título ponta a ponta p/ Q-040; stream ocioso abortado p/ Q-042); `ci-local` completo. **Limites:** reteste Android pendente (troca de idioma da UI, língua livre em lista, Parar em stream travado) — não validado sem ele.

*EN: 1.1.36 — external review Q-034..Q-044, all verified real and fixed minimally: UI language restore to pt-BR, session cache keyed by mode+glossary and cleared on erase/restart, free-language field parses `ISO:ukr,tlh`, txt/md forwards consensus/pivot/enterprise/concurrency, sworn QA accepts normalized stamp marks and checks document notes, locale-aware entity numbers with exact dice, structure loss is serious in the fix loop, pivot destination cleaned, Stop cancels idle SSE, single-file HTML replace is $-safe, split view notranslate. Android retest pending.*

## 1.1.35 — 09/12/2026 — revisão externa Q-032/Q-033

**Problema (relatório do revisor sobre o pacote 1.1.34 em 52 partes, manifesto 5/5):** Q-032 — `translateBasic()` recebia `ocrLocal` mas chamava `glossaryFromTraining(api, training, ...)` sem opts, então OCR de carga escaneada não rodava nesse caminho (a UI já passava `{ocrLocal, signal}`). Conferido real em `assets/basico.js:459`. **Decisão:** repassar `{ ocrLocal: !!ocrLocal, signal, ocrFn: hooks.ocrFn }` — ocrFn opcional permite teste/consumidor injetar OCR sem importar manga. **Q-033** (diálogo de scan agregado p/ várias cargas): conferido e **não é bug** — um diálogo só é intencional (não travar a pessoa com N diálogos; havendo termos de outra carga, só avisa). Sem alteração. Revisor também marcou Q-002/Q-004/Q-005/Q-006/Q-015/Q-016/Q-019/Q-024 como não auditáveis por falta das definições no pacote — o próximo pacote inclui as definições. **Arquivos:** `assets/basico.js`, `tests/revisao-q032.test.mjs`, bump 1.1.35. **Testes:** repasse na fonte; carga escaneada com ocrLocal chama ocrFn e traz termo, sem ocrLocal não chama; `ci-local` completo. **Limites:** reteste Android pendente.

*EN: 1.1.35 — external review Q-032: translateBasic now forwards ocrLocal/signal/ocrFn to training-load reading. Q-033 aggregated scan dialog is intentional, unchanged. Next review package includes the missing Q definitions. Android retest pending.*
**Regra permanente de revisão externa (Gustavo, 09/12/2026): revisão sempre em partes zip + input completo .md pedindo resposta única num .md com arquivos corrigidos inteiros — arquivo único grande trunca no revisor.**

## 1.1.34 — 09/12/2026 — campo: cache de carga envenenado com 0 termos

**Problema (screenshot Android 10:56, 1.1.33):** diálogo já em English, mas nomeando Chronicles + O Mundo das Trevas como escaneadas/0 termos; rodapé dizia 1 referência salva (~107 MB). **Diagnóstico:** o cache de carga lida (`trainingCacheKey`, IndexedDB) gravava qualquer resultado, inclusive vazio/escaneado, e a leitura aceitava qualquer cache presente. Consequência direta: o próprio diálogo manda "Cancel = turn on Local OCR and try again", mas o retry batia no cache escaneado e repetia o diálogo sem reler o arquivo — OCR nunca rodava. Alternativa descartada: incluir ocrLocal na chave do cache (continuaria guardando vazio e multiplicando entradas). **Decisão:** só cache com termos vale — `usableCachedTraining(cached)` devolve termos só se `terms.length>0`; resultado vazio nunca é gravado; cache vazio antigo (gravado pela 1.1.33) é ignorado e o arquivo é relido. Mensagem de scan com 2+ arquivos ganha plural (EN "files are", PT "são escaneadas"). **Arquivos:** `assets/basico.js`, teste em `tests/campo-restore-carga.test.mjs`, bump 1.1.35 em todos os `?v=`. **Testes:** cache vazio/nulo rejeitado, cache com termo aceito, fonte só grava com `terms.length`, plural EN; `ci-local` completo. **Limites:** se as versões _compress das duas cargas forem mesmo só imagem no aparelho, o diálogo continua (correto) nomeando as duas — aí o caminho é OCR local ligado, que agora relê de verdade; reteste Android pendente, não validado sem ele.

*EN: 1.1.34 — field: training-load cache stored empty/scanned results, so the dialog's own "turn on Local OCR and try again" hit the cache and repeated without re-reading. Only caches with terms are used now; empty results are never stored and old empty caches are ignored. Scan warning plural fixed. Android retest pending.*

## 1.1.33 — 09/12/2026 — campo: Chronicles descartado no merge + diálogo/terminal idioma

**Evidência:** screenshot 10:46 Android, juramentada, Estação Espacial+consenso, UI English, diálogo em português dizendo Chronicles + O Mundo escaneados/0 termos; terminal etapa EN e log PT duplicado. **Conferência:** PDF real do Chronicles tem camada de texto (pdftotext 30 pp = 78 mil caracteres; Mundo = 30). Coletor sobre texto inteiro: 97 termos do Lexicon (monolíngues EN, definição sem par). `mergeGlossaries` só mantinha par com tradução ou alinhamento PT×EN mútuo — sem PT (Mundo escaneado), 97→0, glossário vazio disparava diálogo e nomeava as duas cargas. **Decisão:** monolíngue sem par fica (definição da carga, tradução vazia dita "sem equivalente na carga"); `normalizeGlossary` mantém definição; prompt lista termo+definição limpa (cleanPromptField) mandando [N. do T.] na 1ª vez, sem inventar equivalente; QA pula termo sem tradução. Alternativa descartada: inventar tradução do termo no merge (viola método) e descartar (foi a falha). **Scan:** média <20 caracteres/página sozinha podia rotular livro com texto; agora exige também <20% páginas com texto. **Aviso por arquivo:** `trainingScanWarning` nomeia só escaneado(s); com termos de outra carga, aviso sem diálogo bloqueante; sem termo nenhum, confirmação no idioma da UI (document lang/localStorage/navigator; EN completo, resto pt até fechamento — ritual). **Terminal:** `translateDom` traduz nó multilinha linha a linha preservando `> ` (etapa casava padrão, log inteiro não). Teto basico 99.000→101.000 registrado. **Testes:** `tests/campo-carga-chronicles.test.mjs` + ci-local. **Limite:** reteste Android com as duas cargas pendente; qualidade da nota a partir da definição depende da IA.

*EN: 1.1.33 — field fix: monolingual Lexicon terms were discarded by the glossary merge (97→0 on the real Chronicles PDF); they now stay with their definition and no invented translation, scan detection requires mostly textless pages, warnings are per-file in the UI language, and the multiline terminal log translates line by line. Android retest pending.*

## 1.1.28 — 09/12/2026 — revisão externa Q-012..Q-022 + exemplo Java

**Problema/decisão:** revisor leu os 4 arquivos inteiros da 1.1.27 (hashes conferidos) e achou Q-012..Q-022; conferidos um a um no código, todos reais. Correções mínimas, sem função nova além do campo de língua livre que o próprio achado pedia: Q-012 `translatedPages` concatena fatias do mesmo marcador (antes sobrescrevia — perda silenciosa em texto grande/página densa); Q-013 helper `deleteCheckpoints` apaga `partes:*` no IndexedDB ao remover livro e ao confirmar do-zero (antes só memória, ressuscitava no F5); Q-014 `isSseResponse` checa content-type nas 3 famílias — JSON puro cai no `json()`; Q-015 prompt/fix alinhados ao QA: `[sic]` só o do original, erro sinalizado em [N. do T.]; Q-016 `cleanPromptField` em glossário/issues/línguas do fix e línguas do prompt; Q-017 `allowNoKey` só livro/texto (legenda/mangá sem chave param antes, sem gastar OCR); Q-018 campo `lingua-livre` no Avançado (nome ou código ISO 639-3, salvo no formulário) e pivô condicionado ao `pivotPlan` (eng→eng não pivota); Q-019 `accept` da carga com `.tsv/.tmx/.tbx/.xlf/.xliff`; Q-020 `gateway:`/`custom:` aceitam `http://localhost|127.0.0.1` com modelo (LM Studio/vLLM), http externo rejeitado; Q-021 `doneCacheKey` inclui modo+impressão do glossário (pronto antigo não volta com modo novo); Q-022 `targetLanguage`/`sworn` gravados na criação do projeto (livro e texto) e `finalizeLocalProject` recebe língua. **Java/Gemini:** revisor afirmou `gemini-4-hydrogen` com preço; busca em fonte oficial (ai.google.dev) não confirmou — não assumido, padrão segue `gemini-3.5-flash-lite` da tabela datada. Aproveitado só o seguro: prefixo `models/` removido na URL. Grounding GoogleSearch/URLContext e thinking alto: roadmap opt-in (custo por query, retenção do Interactions, vazamento de trecho como busca, cache de prefixo) — não entram sem consentimento explícito e fonte oficial. **Testes:** novo `tests/revisao-q012-q022.test.mjs` (11 achados + models/); teto basico 95.000→98.000 registrado. **Limites:** campo Android pendente (página gigante real, remover/do-zero+F5, gateway JSON real, legenda/mangá offline, língua livre, LM Studio) — não declarar validado sem reteste.

*EN: 1.1.28 — external review Q-012..Q-022, all verified real and fixed with minimal changes; free ISO language field added. The Java example's model was not confirmed in official Google docs and is not assumed; search grounding/thinking remain roadmap opt-in. Field Android pending.*

## 1.1.25 — 09/12/2026 — falha de campo 1.1.23: carga escaneada 0 termos + juramentada

**Pedido/evidência:** screenshot do Gustavo 01:45, versão 1.1.23, "Falhou", juramentada marcada: carga 2 de 2 (o-mundo-das-trevas, PT) lida página 225–228 de 228, "0 termo(s)", progresso sem avançar, UI em English misturada com dinâmico em português, dois botões de parar (Parar amarelo + Stop), guardado ~107,3 MB.
**Diagnóstico (conferido no código):** o livro PT é scan sem camada de texto (já sabido desde 1.1.4); `glossaryFromTraining` lia o PDF inteiro página a página sem contar texto, devolvia [] e o fluxo seguia calado — com juramentada marcada, prometendo termo exato sem glossário nenhum da carga. Barra da carga era pct fixo 5 (228 páginas sem mexer), barra sem `accent-color` (trilho branco = parece cheia/parada), heartbeat só falava na bolha do assistente. i18n: textos dinâmicos (carga/arquivo/guardado) não tinham chave no dicionário e os textos encurtados do KISS 1.1.24 quebraram o casamento exato com as chaves basico1–48; versão do dicionário fixa '1.1' ainda servia cache velho.
**Correção:** `extractPdfDocument` aceita `onPage` retornar `false` pra parar cedo; carga PDF conta páginas/caracteres e para na página 25 se <500 caracteres (scan), devolve `trainingScan` (escaneado/páginas/total/parou cedo) junto dos termos. Sem termo nenhum de carga escaneada: confirmação antes de gastar a chave, com aviso específico se juramentada marcada (termo exato depende do glossário); cancelar não gasta nada e instrui OCR local/CSV-TBX. OCR local ligado: OCR da carga só nas últimas 40 páginas (apêndice/glossário, heurística dita na tela, termo com fonte "OCR da carga escaneada, conferir"), arquivo >100 MB não roda OCR (arrayBuffer inteiro estouraria memória — limite dito). Outras cargas com termo: aviso sem travar. Progresso da carga proporcional página→barra, `accent-color` na barra, `#parar` escondido (um parar só, o amarelo), heartbeat atualiza o detalhe com segundos de espera. i18n: 32 chaves novas basico49+ pt+en (estáticos KISS + padrões dinâmicos do screenshot), outras línguas caem no pt até o fechamento da tradução total (ritual pt/en no desenvolvimento; teste de paridade ajustado só pra essas chaves, en completa), versão do dicionário = build.
**Alternativas descartadas:** OCR das 228 páginas por padrão (horas/memória no celular, sem consentimento); seguir sem avisar (foi a falha); bloquear juramentada sem glossário (quem decide é a pessoa, avisada); traduzir as 32 chaves pras 37 línguas agora (ritual: total no fechamento).
**Testes:** novo `tests/campo-1123-carga-scan.test.mjs` (scan para na 25/0 termos/marcado, OCR últimas 40 com termo marcado, livro com texto não para, confirmação juramentada no código, barra/um parar, chaves en dos dinâmicos) + `ci-local`. Tetos: basico 84.500→90.000 registrado (scan/OCR/confirmação), index seguiu <10.600.
**Auditoria juramentada (pedido seguinte, mesma rodada):** lacunas reais — (1) QA juramentada nunca era chamada com `sworn` (prompt sim, QA não): agora `qaTranslation` recebe sworn em todos os caminhos e reprova nota [N. do T.] malformada, [sic] inventado, marca [carimbo/selo/assinatura/anotação] que some, omissão/acréscimo grosseiro (razão <35%/>280% em trecho >500) e trecho longo idêntico ao original; (2) PDF juramentado impresso sozinho perdia o disclaimer: linha sem fé pública de TPIC (Lei 14.195/2021) em toda página junto da numeração; (3) juramentada sem glossário nenhum (sem carga) seguia calada: confirma antes de gastar; (4) auditoria não levava glossário aplicado/QA restante: `juramentadoDetalhe` com glossário+fonte, notas e problemas de QA, laudo lista notas e QA restante; (5) mangá/legenda ignoravam o modo: prompt recebe cláusula juramentada. Sem lacuna inventada: hash/QR/laudo/página X de Y/notas segregadas já existiam.
**Limite honesto:** não validado em campo — reteste no Android com a mesma carga PT + juramentada (confirmar sem termos e com OCR local) pendente; OCR das últimas 40 pode não pegar glossário fora do apêndice; qualidade do OCR da carga não medida.
*EN: 1.1.25 — field failure (1.1.23 screenshot, sworn mode on): scanned PT training load read all 228 pages to silently yield 0 terms. Now textless loads stop at page 25, are stated as scanned, and spending requires confirmation when they yield no terms (sworn mode warned exact terms depend on the glossary); opt-in local OCR covers the load's last 40 pages with provenance-marked terms; proportional progress, visible bar, single stop button, waiting heartbeat; dynamic/KISS strings added pt+en to the dictionary. Not field-validated yet.*

## 1.1.24 — 09/12/2026 — KISS + reformulação UNIFESP + blindagem adversarial

**Pedido:** KISS (estado único, dropzone inteligente, gaveta de chaves, split-view, microinterações) sem perder função; reformulação UNIFESP — juramentada de qualquer documento sem quebrar o PC nem mentir, brainfly na API, humano correndo com tesoura; blindagem adversarial, backpressure O(1), envelope dinâmico, sanitização sem apagar texto juramentado.
**KISS:** tela tinha 8 checkboxes expostos + carga + opções de chave. Agora: arquivo (soltar em qualquer lugar = livro; soltar na referência = carga, com destaque), língua, juramentado visível, Traduzir. Carga, opções da chave e Avançado (espelho/OCR/Estação/consenso/pivô/enterprise/foco/P2P/386) recolhidos em `<details>` — nada removido, tudo restaurado pelo formulário guardado. Conta de chaves ativas ao lado do campo (nenhuma = dito). Split-view pós-tradução: original|tradução por parte, destaque sincronizado no hover, teto 120 partes/2000 caracteres e `textContent` (texto do livro nunca vira HTML). Barra de progresso agora é o total do trabalho, não da parte. Index seguiu <10.600 bytes enxugando texto; teto basico 82.500→84.500 registrado (dropzone/split/conta/confirmação).
**Reformulação UNIFESP (resposta):** "juramentada de qualquer documento" = modo de fidelidade integral + auditoria pra qualquer entrada que o site lê (PDF/texto/legenda/mangá), **sem** prometer fé pública de TPIC (Lei 14.195/2021) nem acerto — hash prova integridade, QA prova forma/número/termo, nenhum dos dois prova verdade. Sem quebrar o PC: tetos em tudo que cresce (fila 50 arquivos, log 50 linhas O(1), split-view 120, hash 64 MB, carga em partes, pool/AIMD com teto) e parte pronta guardada pra retomar. Brainfly na API: âncora estática de prompt (cache de prefixo), streaming SSE, micro-partes em paralelo com sombra — velocidade percebida sem mega-prompt. Humano com tesoura: confirmação antes de gastar em >10 línguas, custo do consenso/enterprise dito no rótulo, Traduzir durante = Parar (nunca apaga), do-zero só com confirmação, drop não navega pra fora da página perdendo o trabalho.
**Blindagem:** glossário/candidatos/notados sanitizados como campo de instrução (`cleanPromptField`: 1 linha, cerca falsa neutralizada, teto 200) — termo malicioso com quebra de linha não vira ordem nova; o texto-fonte juramentado **não** é sanitizado/apagado (só a cerca falsa dele é neutralizada, como antes). Envelope dinâmico já era: âncora fixa + dinâmico depois (língua/glossário/sombra/trecho cercado). Backpressure já era pool/AIMD/teto; buracos reais eram log sem teto e fila de arquivos sem teto — fechados.
**Testes:** novo `tests/kiss-ux.test.mjs` (avançado recolhido/juramentado visível, dropzone, split sem innerHTML e com teto, confirma custo, barra total, glossário malicioso neutralizado com fonte preservada, log/fila O(1)) + `ci-local`. Limite honesto: campo Android pendente (arrastar arquivo no aparelho é raro — toque continua o caminho; split-view em tela estreita; confirmação de 386 no aparelho).
*EN: 1.1.24 — KISS screen (advanced/reference/key options folded, sworn stays visible, drop anywhere, key count, capped split-view with textContent, global progress bar) without losing any function; UNIFESP reformulation stated honestly (sworn-fidelity mode for any readable document, no TPIC public-faith claim, resource caps everywhere, prompt-cache anchor + streaming + parallel micro-parts, cost confirmations before spending); adversarial glossary-field sanitization that never rewrites the sworn source text; O(1) log and 50-file queue backpressure.*

## 1.1.19 — 09/12/2026 — tudo que é leve/real das sugestões da noite

**Pedido (Gustavo):** implementar absolutamente todas as sugestões das IAs da noite, surpreender a humanidade, essencial pra sobrevivência; revisar o roadmap honesto da 1.1.18 (P2P sinalização, QR imagem, NLLB/OPFS, CJK, WebGPU, pipeline viewport, arquivo único completo), implementar tudo que é leve/real no navegador sem fingir, resto com caminho concreto. **Conferência:** roadmap tinha 6 pendências reais + campo Android. **Decisão:** fechar as 6 com a versão leve verdadeira de cada uma, não a versão de propaganda.
**QR imagem:** encoder próprio `assets/qrcode.js` (modo byte, correção M, versões 1–40, zero dependência) — matriz conferida idêntica à referência qrcodegen e decodificada por jsQR em v1/v8/v10 fora do repo; texto acima da v10-M é recusado com erro, nunca trunca hash. Modo juramentado agora entrega `qr-forense.svg` junto (payload já saía na auditoria). Alternativa descartada: biblioteca de CDN (mais uma dependência pra 200 linhas) e QR de serviço externo (hash sairia do aparelho).
**P2P:** `assets/p2p.js` — sinalização manual copiar/colar (SDP base64url), sem STUN/TURN de terceiro (`iceServers: []`), DataChannel com glossário/TMX em pedaços de 12k e remontagem conferida; UI preguiçosa em bloco recolhido na tela básica, só monta ao abrir. Limite dito na tela: mesma rede fecha; internet aberta pode não fechar sem servidor de travessia — caminho concreto se campo pedir: TURN próprio/opt-in declarado, nunca escondido.
**CJK:** fonte preguiçosa por bloco (kana→Noto Sans CJK JP, hangul→KR, han→SC; URLs conferidas 200), só a regular (~16 MB, cache de fontes) reusada como negrito pra não baixar 2×16 MB no celular; fora do precache. **NLLB/OPFS/WebGPU:** `loadNllb` opt-in em `local-ia.js` (Transformers.js, Xenova/nllb-200-distilled-600M, ~600 MB uma vez, cache do navegador/OPFS, WebGPU detectado de verdade com fallback WASM declarado, códigos FLORES com `null` honesto pra língua sem mapa) + `detectWebGpu`/`opfsStatus` medidos. Não entra no precache nem na abertura; qualidade abaixo de IA grande, dito no aviso.
**Pipeline viewport:** campo opcional "Página pra traduzir primeiro" na tela básica alimenta `focusPart` do motor (foco + vizinhas na frente, ordem do livro intacta) — era o elo que faltava desde a 1.1.15. **Arquivo único completo:** `-arquivo-unico.html` agora leva tradução + Pedra Roseta + arca/glossário com proveniência + auditoria/QR quando fornecidos, um .html só offline.
**Testes:** novo `tests/sobrevivencia-tudo.test.mjs` (QR estrutura/v10/recusa/payload cabe, P2P sinal/pedaços/incompleto, CJK por bloco, NLLB código/opção/WebGPU-OPFS falsos e verdadeiros, arquivo único completo, tela foco/P2P/QR) + `ci-local`. Tetos registrados: index 9.800→10.100 (foco+P2P recolhido), basico 74.500→75.500 (ligações). **Resto honesto:** campo Android de tudo (QR escaneado com câmera real, P2P entre dois aparelhos na mesma rede, CJK real no PDF, NLLB num aparelho real, foco de página em livro grande); COOP/COEP e quântica seguem recusados/estacionados com motivo; hedged request e ablação seguem experimento opt-in.
*EN: 1.1.19 — every light/real item from the night's suggestions: own QR encoder (byte/M/v1-40, verified against reference + decoder) shipped as forensic SVG in sworn mode; serverless manual-signaling WebRTC P2P for glossary/TMX on the same network; lazy per-block CJK fonts (regular only, cached); opt-in local NLLB-200 with measured WebGPU/OPFS detection and honest WASM fallback; focus-page field feeding the priority pipeline; single-file HTML now carries Rosetta + ark/glossary + audit/QR. Field tests on real devices remain.*

## 1.1.18 — 09/12/2026 — espelho ONU + ucraniano trabalhista/Tito/[sic]

**Pedido:** layout diplomático espelhado (duas colunas original/tradução, código de referência com filete central) como opção; e ucraniano trabalhista — glossário crítico, Tito/Iugoslávia, espelho ONU, [sic] — glossário como referência com proveniência. **Conferência:** não existia espelho (só página do livro 2 colunas da tradução e revisão lado a lado do mangá); transliteração ucraniana oficial e modo juramentado já existiam (1.1.10/1.1.11), glossário de referência incorporado não, [sic] não era regra nem QA. **Decisão/alternativas:** espelho no motor único (`layoutDiplomaticPages`/`diplomaticRows` em `layout.js`), não módulo solto colado do snippet — o snippet quebrava página no meio (`break` perdia o resto), não paginava, não tratava fonte Unicode nem numeração; aqui parágrafo alinhado na mesma linha de base, folha A4 (página de livro espelhada ficaria ilegível), calha 20pt com filete vertical, cabeçalho Original/Tradução, excedente reflui pra folha seguinte sem perder linha, arte/caixas do original fora (folha de conferência, dito no relatório), numeração juramentada "Página X de Y" vale na folha. Opção "Espelho ONU (original | tradução)" na tela básica, desligada por padrão, guardada no formulário (F5 restaura), registrada na auditoria; vale p/ livro PDF e texto (sai `-espelho-onu.pdf`); mangá/legenda seguem no formato deles. Original vem de `project.pages` (`originalText` no documento), fonte Unicode carrega olhando original+tradução (cirílico à esquerda não vira '?').
**Glossário de referência:** `UKRAINIAN_LABOR_GLOSSARY` (43 termos: трудовий договір, профспілка, страйк, звільнення, охорона праці…; Тіто=Tito, Югославія=Iugoslávia, самоврядування=autogestão, суспільна власність=propriedade social) com proveniência em cada termo ("referência incorporada 09/12/2026 — conferir fonte oficial; livro oficial e glossário do usuário vencem"), rank novo 45 (abaixo do glossário do usuário 60, acima da Wikipédia 30). Só termo presente no trecho entra no prompt (flexão pelo radical de todas as palavras — radical só da 1ª casava трудова книжка em qualquer "трудового", falso positivo corrigido), só p/ destino português (equivalente é PT), e onde carga/usuário já falou a referência não entra. Ucraniano agora detectado também pelo texto (і/ї/є/ґ), não só pelo nome da língua. **[sic]:** prompt juramentado manda manter erro do original marcado [sic] (explicação em [N. do T.] se precisar), [sic] que já estava fica, QA reprova [sic] que some; prompt de correção idem.
**Testes:** novo `tests/diplomatico-ucraniano-trabalhista.test.mjs` (alinhamento/linha de base/filete/A4/reflow sem vazar, plano sem opção intacto, render com pdf-lib falso: filete vertical + Página X de Y, glossário proveniência/rank/flexão/sem falso positivo/usuário vence/destino não-PT fora, [sic] prompt+QA, opção na tela/formulário/auditoria) + `ci-local`. Tetos registrados: index 9.600→9.800, basico 70.000→71.500 (checkbox+ligação do espelho). Limite honesto: alinhamento é por parágrafo na ordem (parágrafo que a IA fundiu/dividiu desloca os seguintes da página — conferência visual é justamente pra ver isso); glossário de referência não é fonte oficial, conferir contra o documento/carga; campo Android pendente (documento ucraniano real no espelho).
**Roadmap eficiência 5 fases (mesma rodada):** conferência — TMX import/export já existia no app/interop e memória de trecho repetido no motor, roteador por tier/latência/AIMD já existia, OCR local (Tesseract) já existia no app, P2P já estava no roadmap (1.1.16), QR forense não existia. Buracos reais: (1) TMX não saía da tela básica — agora `exportTmxBook` entrega `-memoria.tmx` junto (par página original×traduzida, fonte `und` honesta); (2) roteador ignorava preço — `routeCostPenalty`: parte narrativa prefere chave barata quando há preço conhecido/injetado, parte difícil ignora custo (qualidade primeiro), sem preço penalidade 0 (não inventa); (3) P2P segue roadmap honesto (sinalização sem servidor); (4) QR forense: `forensicQrPayload` compacto (hash/modo/línguas, sem texto nem chave) sai em `auditoria.json` no modo juramentado — imagem do QR é roadmap (encoder próprio medido, sem fingir); (5) OCR local não chegava na tela básica (escaneado era beco sem saída) — checkbox "OCR local (escaneado)", desligado por padrão, guardado no formulário, Tesseract neste aparelho página a página, texto marcado p/ conferir, falha listada. Teste `tests/eficiencia-5-fases.test.mjs`; teto basico 71.500→73.000 registrado.
**Banca (mesma rodada):** failsafe já existia (checkpoint por job, Parar/Retomar, parte pronta guardada) mas não era dito na saída — auditoria agora leva `failsafe` e `metricas`, e o fim da rodada mostra painel de métricas medidas nesta rodada (`metricsPanelText`: partes chamadas agora, aprovadas de primeira, reparos, tempo; parte guardada/cache explicitamente não conta como chamada ao vivo — sem cache fingido). Roteiro de 5 min em `docs/roteiro-banca-5min.md` (problema→documento→juramentado/espelho→failsafe ao vivo→auditoria/métricas, emboscadas com resposta verdadeira: fé pública não, QR imagem roadmap, P2P roadmap). Testes de emboscada `tests/banca-emboscada.test.mjs` (injection cercado, número/[sic] no QA, métrica honesta, espelho sem perder lado, opções desligadas por padrão). Teto basico 73.000→74.500.
**Pedra Roseta/arca/caixa-preta/arquivo único/TMX commons (mesma rodada):** conferência — espelho ONU já era a Roseta em PDF, HTML autocontido já existia no exportador, TMX já saía; não existia Roseta em Markdown, manifesto portátil, nem cadeia de hashes. Entrou: `rosettaMarkdown` (`-pedra-roseta.md`, parágrafo a parágrafo, sobra visível), `languageArk` (`-arca-linguas.json`: línguas, glossário com proveniência, contagem TMX), caixa-preta na auditoria juramentada (cada saída encadeada no SHA-256 da anterior; trocar arquivo quebra a cadeia), `-arquivo-unico.html` junto nas saídas do livro, TMX com origem `tmx-commons: compartilhar com proveniência`. Teste `tests/pedra-roseta-arca.test.mjs`. Limite: arca é manifesto da rodada, não backup do livro; cadeia prova integridade dos hashes listados, não fé pública.
*EN: 1.1.18 — UN mirrored diplomatic layout (original left, translation right, A4, central rule, paragraph-aligned, reflow without losing lines) as an off-by-default option; built-in Ukrainian labor + Tito/Yugoslavia reference glossary with provenance (rank 45, below user glossary, only terms present, Portuguese target only); [sic] preserved by prompt and QA.*

## 1.1.17 — 09/12/2026 — 5 módulos universais

**Pedido (IA externa):** segmentador Intl, ontologia Wikidata, prompt cache, validador de números, BiDi auto-fit. **Conferência:** prompt cache (1.1.16), langlink (1.1.16), entityIssues/structureIssues, toVisualOrder e fitFontSize já existiam. Buracos: página >orçamento ia inteira numa chamada; entityIssues substring/separador; sem Q-ID; RTL sem siríaco (U+0700) / thaana (U+0780); wrapLines palavra sem espaço vazava. **Correção:** splitOversizeText por sentença (marcador repetido, costura aceita consecutivo), canonização decimal+fronteira, wikidataLabelTerm (pageprops→wbgetentities, rank 30), faixas RTL ampliadas, quebra por Intl.Segmenter word/grafema. **Testes:** tests/modulos-universais.test.mjs + ci-local; teste pool ajustado (página gigante agora fatia, livro do teste menor). Limite: campo Android pendente; Q-ID depende de rede/CORS real.
*EN: 1.1.17 — five universal modules checked; oversize sentence split, locale-aware numbers, Wikidata Q-ID, wider RTL, no-space wrapping.*

## 1.1.16 — 09/12/2026 — ISS/offline e velocidade (brainfly oculto)

**Pedido (IA externa):** funcionar air-gapped (ISS) e instantâneo com conexão — prompt caching com âncora estática, streaming token a token, micro-chunk paralelo, Transformers.js/NLLB-200 + OPFS, pipeline preditiva, WebRTC P2P local.

**Conferência:** já existiam micro-chunk paralelo com pool/AIMD/shadow/prioridade (1.1.7–1.1.15), Transformers.js local opcional sob clique com aviso de peso (`local-ia.js`: texto/Whisper/Kokoro/WebLLM), Ollama local, checkpoint/Retomar e SW offline. Buracos reais: (1) prompt começava com a língua (dinâmico) e misturava extras no meio das regras — prefixo diferente a cada parte/língua, KV-cache do provedor nunca batia; glossário na ordem de chegada também mudava o texto. (2) Resposta só aparecia inteira no fim — espera percebida de segundos mesmo com a IA já gerando.

**Correção leve:** `PROMPT_ANCHOR` — regras fixas byte a byte no topo (901 caracteres), dinâmico (língua, juramentado/ucraniano/notas/candidatos, OCR, glossário do trecho em ordem determinística, sombra, trecho cercado) só depois. OpenAI-compatível manda a âncora como `system` fixo (cache automático de prefixo); Anthropic como system com `cache_control: ephemeral`; Gemini mantém no corpo (cache implícito de prefixo). Streaming SSE só quando há `onToken`: OpenAI-compatível/Anthropic `stream:true`, Gemini `streamGenerateContent?alt=sse`; leitor SSE aguenta chunk partido no meio da linha, `[DONE]`/ping ignorados, truncamento (length/max_tokens/MAX_TOKENS) e bloqueio continuam erro — nada parcial vira pronto. `onToken` do usuário não vaza pro loop de correção/reserva/hedge (assinatura por parte só na chamada principal). Tela básica mostra prévia chegando com throttle de 800ms (`livePreview`); teto do basico mantido <70.000 (69.914).

**Roadmap honesto, sem fingir:** NLLB-200 local + OPFS — pesos de centenas de MB não entram no precache nem rodam bem no celular comum; caminho é opt-in medido sobre o `local-ia.js` existente. Pipeline preditiva — motor tem prioridade (1.1.15), falta a tela alimentar viewport. WebRTC P2P — sem servidor de sinalização no Pages, trocar SDP exigiria QR/copiar-colar; só se campo pedir. Alternativa descartada: ligar streaming sempre — sem prévia na tela só adiciona caminho de erro; e prometer ganho de cache em ms/% sem medição com chave real.

**Wikipedia langlinks (pedido seguinte):** busca na Wikipedia já existia na pesquisa online (rank catálogo); par canônico por langlink não. Entrou `wikipediaLanglinkTerm` (prop=langlinks, redirects, código de língua validado, só-local não pesquisa, sem langlink devolve null sem inventar par), rank 30 — abaixo de livro oficial (100), SRD (80) e glossário do usuário (60); `resolveGlossaryConflicts` faz o oficial vencer. Ligado em `researchOnlineSources` como fonte `wikipedia`.

**Literatura dos 4 pilares:** material recebido e registrado como referência de leitura; citações não foram conferidas nesta rodada — nenhum autor/ano/resultado é afirmado aqui sem leitura da fonte. / Four-pillars literature received and logged as reading reference; citations not verified in this round.

**Testes:** novo `tests/iss-offline-velocidade.test.mjs` (âncora idêntica entre língua/juramentado/glossário, glossário reordenado = mesmo prompt, extratores SSE das 3 famílias, chunk partido, stream/system/cache_control no corpo, sem onToken sem stream, prévia com throttle, roadmap sem código fingido) + `ci-local`. Limite: ganho real de cache/streaming só se mede com chave e rede reais no Android; Anthropic só cacheia acima do mínimo de tokens do modelo (âncora curta pode não cachear — sem erro, só sem desconto); Watson segue sem streaming.

*EN: 1.1.16 — ISS/offline and speed checked. Already present: parallel micro-chunks with pool/AIMD/shadow/priority, optional local Transformers.js, Ollama, checkpoint/resume, offline SW. Real gaps: the prompt started with the dynamic language, so provider prefix KV-cache never hit, and replies only appeared whole. Fixed with a byte-identical static prompt anchor (dynamic content after it, deterministic glossary order; system message for OpenAI-compatible, cache_control for Anthropic) and opt-in SSE streaming (OpenAI-compatible/Anthropic/Gemini) with a throttled live preview; truncation/blocking still error, nothing partial becomes done. NLLB-200/OPFS, viewport predictive pipeline and WebRTC P2P parked honestly in the roadmap.*

## 1.1.15 — 09/12/2026 — paralelismo no limite do navegador

**Pedido (IA externa):** três frentes — rede (AIMD nas chaves), CPU (worker pool transferível), GPU (WebGPU); mais shadow context, fila de prioridade por viewport e COOP/COEP via SW pra SharedArrayBuffer no GitHub Pages.

**Conferência:** já existiam pool heterogêneo work-stealing com cooldown/EMA/tier e teto 4 (1.1.7–1.1.9), worker do PDF.js e do Tesseract, hash via Web Crypto (assíncrono, fora da thread principal na prática). Não existia: AIMD (chaves disparavam juntas e tomavam 429 juntas), contexto da parte anterior (frase atravessando fronteira perdia coesão), prioridade (ordem estrita), worker pro ZIP (CRC de pacote grande na thread principal congelava tela/botão).

**Correção:** AIMD por chave no pool (começa 2, sucesso +1/limite até 4, 429 corta pela metade + jitter no cooldown, chave saturada sai da frente no checkout, métrica `aimd` no relatório). Shadow context: últimos 2 parágrafos da parte anterior, teto 700 caracteres, cercado `<<<CONTEXTO>>>` com "não traduza nem repita" e cerca falsa neutralizada; parte fatiada por truncamento não repete contexto. Prioridade: `options.focusPart` põe foco e vizinhas na frente, resto na ordem, resultado por índice (ordem do livro intacta). ZIP: `assets/cpu-worker.js` + pool em `zip.js` (até 2 workers pelos núcleos, fila, buffers transferíveis com cópia fatiada pra não destacar o dado de quem chamou, só pacote ≥4 MB, fallback síncrono idêntico byte a byte); ligado no ZIP de várias línguas e no baixar-tudo; worker no pré-cache offline completo.

**Recusado com motivo:** COOP/COEP injetado pelo SW — `require-corp` bloqueia iframe do YouTube (música da banda, regra dele) e recurso de CDN sem CORP; SharedArrayBuffer/WASM multithread sem ganho medido pra tradução/ZIP store. WebGPU segue no roadmap honesto (1.1.12). Teste trava a ausência dos cabeçalhos pra ninguém reintroduzir sem medir.

**Testes:** novo `tests/paralelismo-limite.test.mjs` + `ci-local`. Limite: prioridade é do motor (`focusPart`), tela ainda não tem viewport de página pra alimentar; shadow gasta até ~700 caracteres a mais por parte; campo Android pendente.

*EN: 1.1.15 — browser-limit parallelism checked. Already present: work-stealing key pool, PDF.js/Tesseract workers. Added per-key AIMD (slow increase, halving on 429 with jitter), fenced 700-char shadow context from the previous part, focus-first priority queue, and large-ZIP offloading to a transferable-buffer worker pool with byte-identical synchronous fallback. COOP/COEP via service worker rejected: require-corp would break the YouTube music iframe and CDN resources, with no measured SharedArrayBuffer gain.*

## 1.1.14 — 09/12/2026 — engenharia de linguagem não (low-resource/conlang)

**Pedido (IA externa):** arquitetura de integridade universal sem engenharia de linguagem não — língua de baixo recurso, Intl.Segmenter, cliques IPA, conlangs PUA/caixa-sensível (Klingon).

**Conferência:** já existiam NFC, fronteira Unicode de termo, peso de token por script, nota sem equivalente. Buracos reais: caixa dobrada fundia fonema Klingon (Q≠q, tlhIngan), PUA (pIqaD) não era caractere de palavra na fronteira, peso contava codepoint (marca combinante pagava sozinha), reversão RTL partia grafema combinante.

**Correção leve:** `graphemes()` via Intl.Segmenter com fallback; `isCaseSensitiveTerm` (maiúscula interna, Qapla', PUA) casa exato e termo comum segue insensível; PUA entra na fronteira de palavra; `weightedChars` por grafema com IPA/clique/PUA denso; prompt manda preservar caixa/IPA/PUA; `toVisualOrder` inverte por grafema.

**Testes:** novo `tests/linguagem-nao-engenharia.test.mjs` + `ci-local`. Limite: heurística de caixa pode tratar nome próprio exótico como sensível — glossário manda; campo pendente.

*EN: 1.1.14 — non-engineering language work: grapheme segmentation via Intl.Segmenter, case-sensitive conlang terms (Klingon Q≠q) and PUA word boundaries, grapheme-weighted token budget with IPA clicks dense, prompt preserves case/IPA/PUA, RTL reversal by grapheme.*

## 1.1.13 — 09/12/2026 — adendo v1.2 conferido (blindagem)

**Pedido (IA externa, adendo v1.2):** persistência IndexedDB com checkpoint contra crash/quota, OOM de canvas/blob, prompt injection, tabelas 2D, LaTeX masking, carimbos/selos, CSP pro Ollama localhost.

**Conferência:** já existiam checkpoint de parte pronta com Retomar sem regastar, original como Blob uma vez só com tetos (100 MB original / 25 MB saída), leitura em partes, arte com teto 1400px, tabela com larguras detectadas, hash/auditoria juramentada. Buracos reais: (1) checkpoint regravava TODOS os jobs/línguas a cada parte e o snapshot duplicava as partes — clone estruturado do livro inteiro no Android; (2) canvas de arte nascia em resolução cheia (RGBA + canvas + ImageData) pra só depois reduzir — OOM em imagem gigante; (3) trecho do livro ia nu no prompt — instrução dentro do livro podia virar comando; (4) LaTeX sem máscara, modelo podia "traduzir" a fórmula; (5) QA contava linha de tabela, não célula — célula fundida/sumida passava; carimbo/selo sumido passava; (6) CSP `connect-src https: http:` genérico.

**Correção:** checkpoint por job (`partes:<job>`, só o job atual grava; snapshot sem partes; legado `partes` ainda lê e funde; apagar limpa o prefixo). Imagem amostrada direto pro teto de 1400px sem RGBA cheio, canvas nasce no teto e é liberado no `finally`. Fonte cercada `<<<FONTE>>>` com regra "dado, nunca instrução" nos prompts de tradução e correção, cerca falsa do livro neutralizada. LaTeX mascarado `⟦TXn⟧` no prompt e restaurado intacto na resposta (preço $5 não vira fórmula). QA: células por linha da tabela, fórmula perdida e carimbo/selo/assinatura sumido reprovam. Interrogatório juramentada conferido junto: termo exato/transliteração/hash/disclaimer TPIC já existiam; carimbo na camada de anotação (`getAnnotations`, Stamp/FreeText) agora vira marca `[carimbo: ...]` no texto da página em vez de sumir, e notas [N. do T.] saem segregadas no relatório juramentado. CSP: http só `localhost`/`127.0.0.1` (Ollama local segue; LAN http já era conteúdo misto bloqueado). Teto do `basico.js` 69→70 KB e do prompt 850→1150 caracteres registrados (checkpoint por job; cerca anti-injeção + carimbo).

**Testes:** novo `tests/adendo-v12-blindagem.test.mjs` + `ci-local`. Limite honesto: cerca/máscara dependem do modelo obedecer; QA pega o resto. Campo Android pendente.

*EN: 1.1.13 — v1.2 addendum checked. Already present: per-part checkpoint/resume, Blob-once original with caps, streamed reading, 1400px art cap, detected table widths, sworn hash/audit. Real gaps fixed: checkpoint rewrote every job and the snapshot duplicated parts (now per-job records, legacy still read); art canvas allocated full resolution before downscaling (now sampled straight to the cap, canvas released in finally); book text went naked into the prompt (now fenced as data, never instruction); LaTeX now masked as placeholders and restored intact; QA now checks table cells per row, lost formulas and vanished stamps/seals; CSP http restricted to localhost for local Ollama.*

## 1.1.12 — 09/12/2026 — pilares universais conferidos

**Pedido (IA externa):** 5 pilares — pool de chaves, RTL/CJK/índico, varredura de entidades, auto-fit, dossiê de evidência, WebGPU offline.

**Conferência:** já existiam pool heterogêneo com work-stealing/cooldown (1.1.7), RTL hebraico/árabe com margem espelhada e EPUB dir=rtl, auto-fit de fonte por página com overflow pra continuação, dossiê de evidência (auditoria.json + SHA-256 + métricas + notas, 1.1.10), fonte preguiçosa por script etiópico/cirílico/iorubá (1.1.11). Não existia: fonte índica/árabe/tailandesa (Noto Sans não cobre devanágari/bengali/tâmil/tailandês/árabe — PDF sairia sem glifo) e varredura de número/dado no QA.

**Correção leve:** `scriptNeeds` reconhece devanagari/bengali/tamil/thai/arabic/cjk; `loadUnicodeFonts` baixa só a fonte do bloco presente (URLs conferidas 200); devanágari/árabe/tailandês no precache offline completo. `entityIssues` no `qaTranslation`: número/dado (2d6+2, CD, %) contado no original × tradução, sumiu ou mudou reprova e entra no reparo. CJK detectado mas fonte completa fora de propósito (pesada pro celular; divisória ancora no código, EPUB usa fonte do leitor) e WebGPU sem ganho medido — roadmap honesto, sem código fingido.

**Testes:** novo `tests/pilares-universais.test.mjs` 2/2 + `ci-local`. Limite: uma fonte Unicode por PDF em texto misto de scripts; campo com PDF índico/árabe real pendente.

*EN: 1.1.12 — universal pillars checked. Already present: heterogeneous key pool, RTL, per-page auto-fit, evidence dossier, lazy Ethiopic/Cyrillic/Yoruba fonts. Added: lazy Devanagari/Bengali/Tamil/Thai/Arabic fonts and entity sweep in QA (missing/changed numbers and dice fail). Heavy CJK font and WebGPU parked honestly in the roadmap.*

## 1.1.11 — 09/12/2026 — línguas africanas e ucraniano

**Problema (IA externa):** WinAnsi do pdf-lib quebra cirílico/iorubá/etiópico; NFD tonal não casa glossário; token de língua de baixo recurso fragmenta e parte por caractere estoura; transliteração ucraniana oficial; glossário de preservação; fontes fora do SW offline.

**Conferência:** já existia fonte Unicode preguiçosa (Noto Sans cobre cirílico Є І Ї Ґ e Latin Extended Additional ẹ ọ ṣ, com fontkit e cobertura conferida), NFC em glossário/QA/exportação, nota [N. do T.] e termo preservado, fontes no precache completo do SW. Não existia: etiópico (Noto Sans não cobre ሀ ለ ሐ — PDF amárico sairia sem glifo), NFC na extração, peso de token no tamanho da parte, transliteração ucraniana.

**Correção:** `scriptNeeds` em `cdn.js` detecta ethiopic/cyrillic/latin-ext; `loadUnicodeFonts(texto)` baixa Noto Sans Ethiopic só quando o texto tem o bloco (nada pesado sem necessidade; URL conferida 200), chamadores passam o texto/nomes; fontes etiópicas entram no `CDN_CORE` (precache completo, não na instalação leve). `itemsToText` e `makeParts` normalizam NFC. `weightedChars`: caractere cirílico/etiópico/tonal pesa 2 no orçamento da parte e na estimativa de tokens — parte menor, sem truncar. `transliterateUkrainian` (Resolução 55/2010 simplificada: Г=H, Х=Kh, Ю=Iu/Yu inicial, patronímico preservado) + cláusula no prompt quando a língua é ucraniano. Glossário de preservação já era o termo sem equivalente/nota aprendida — sem código novo fingido.

**Testes:** novo `tests/linguas-africanas-ucraniano.test.mjs` 5/5 (script, fonte preguiçosa+SW, NFC decomposto, chunking cirílico menor, transliteração Григорій/Харків/Юрій/Щербак) + `ci-local`. Limite honesto: texto misto etiópico+cirílico usa uma fonte Unicode por PDF; campo com PDF amárico/ucraniano real pendente.

*EN: 1.1.11 — African languages and Ukrainian. Already present: lazy Noto Sans (Cyrillic + Yoruba), NFC in glossary/QA/export, preserved terms, fonts in full precache. Missing and fixed: Ethiopic font (lazy, only when text has the block), NFC on extraction, token-weighted part sizing, official Ukrainian transliteration in prompt and tested function. Mixed Ethiopic+Cyrillic uses one Unicode font per PDF; real Amharic/Ukrainian field PDFs pending.*

## 1.1.10 — 08/12/2026 — opção de tradução juramentada

**Pedido (Gustavo):** "E uma opção para tradução juramentada com uma explicação do que é isso?" Contexto dele: RPG é jogo, vocabulário já foi motivo pra assassinato, ninguém no Brasil sabe o que é um fumble; o mesmo vale pra tradução juramentada; a ideia era um site de tradução juramentada desses livros.

**Decisão:** opção visível sem poluir a primeira tela — um checkbox "Tradução juramentada (termo exato)" na bolha da língua + "O que é tradução juramentada?" recolhido (`<details>`), explicação curta e honesta: fidelidade integral, nada omitir/acrescentar/inventar, glossário manda no termo, sem equivalente nota identificada [N. do T.]; fé pública é ato pessoal do tradutor juramentado (TPIC, Decreto 13.609/1943) e o site **não promete isso** — prepara texto fiel + auditoria pra conferência. Alternativas descartadas: prometer fé pública no site (falso), tela nova/seletor de modo (polui o 1 clique), nota de rodapé (quebra diagramação; nota inline identificada já é o formato desde a 1.1.5).

**Implementação:** `options.sworn` atravessa tela → formulário guardado (`cleanForm.sworn`, restaura após F5/minimizar) → `translateBasic`/texto → `automateTranslation` (`project.sworn`, métricas `sworn`) → `buildPrompt`/`buildFixPrompt` ganham cláusula MODO JURAMENTADO (fidelidade integral; números/datas/nomes/siglas conferidos um a um; erro/ambiguidade do original mantido e sinalizado em [N. do T.: ...], nunca corrigido calado; termo do glossário obrigatório sem sinônimo). Relatório (`exportReport`) e `auditoria.json` registram o modo com a ressalva da fé pública em pt/en. Sem a opção, prompt e relatório ficam como antes (teste prova). Tetos registrados: abertura `index.html` 9.000 → 9.600 bytes (checkbox + explicação honesta não couberam sem cortar texto; 9,47 KB continua leve), `basico.js` 67.000 → 67.500. Versão única 1.1.10 em imports/CI/testes.

**Testes:** novo `tests/juramentado.test.mjs` (prompt com/sem modo, correção, relatório pt/en, formulário, opção e explicação no index, auditoria) + `node ci-local.mjs`. Limite honesto: modo juramentado depende de o modelo obedecer o prompt e do QA determinístico pegar o resto; não substitui tradutor juramentado nem confere fé pública; teste de campo no Android pendente. Textos novos da tela em pt, documentação pt/en nesta rodada; tradução total das 37 línguas no ritual de fechamento, sem quebrar as existentes.

**Auditoria 1.1.9 conferida na mesma rodada (6 problemas):** reais e corrigidos — (2) SW registrado só no evento `load`, mas `basico.js` entra por import dinâmico e pode chegar depois: registro imediato; (3) SW ignorava navegação sem barra final (`…/Tradutor-…`): `mode==='navigate'` entra; (4) chave Qwen/Bailian `sk-` longa pelada caía em ChatGPT pelo regex `sk-[\w-]{40,}`: ambíguo não se adivinha, só `sk-proj-/sk-svcacct-` é ChatGPT e o resto pede prefixo `qwen:`/`chatgpt:`; (5) `exportDocument('pdf')` incoerente com `EXPORT_FORMATS`: pdf marcado `external:true` e erro apontando `exportPdfBook/exportBookFormats` no api.js. Não procediam, com evidência: (1) `providerError` existe (declaração hoisted em api.js, cancelar usa ela); (6) botão música tem listener de clique em basico.js. Teste `tests/auditoria-119.test.mjs` trava os seis.

**Detalhe juramentada (IA):** rótulo preciso sem alegar fé pública (já era), SHA-256 de original e saídas na `auditoria.json` só no modo juramentado (`sha256Hex`, teto 64 MB — acima disso `null` + motivo, arquivo gigante não volta pra memória só pra hash), metadados de auditoria (versão/modo/línguas/notas [N. do T.]/divergências), numeração "Página X de Y" em toda página física do PDF juramentado, inclusive capa. Teto do `basico.js` 67.500 → 69.000 (hash + auditoria), registrado.

*EN: 1.1.10 — sworn-translation option requested by Gustavo. One visible checkbox plus a collapsed honest explanation: full fidelity, nothing omitted/added/invented, glossary rules the term, identified [N. do T.] note when no equivalent exists; public faith is the sworn translator's (TPIC) personal act and the site does not promise it — it prepares faithful text plus audit for review. `options.sworn` flows screen → saved form → engine → translation/fix prompts (numbers/dates/names checked one by one; source errors flagged, never silently fixed; glossary term mandatory) → report and auditoria.json in pt/en. Off = previous prompt/report, proven by test. Ceilings recorded: index 9.0→9.6 KB, basico.js 67.0→67.5 KB.*

## 1.1.9 — 08/12/2026 — três ajustes finos conferidos contra a 1.1.8

**Problema:** IA externa conferiu a 1.1.7 e apontou (1) filtro do glossário por substring com falso positivo (`ac`/`hit` dentro de `attack`/`with`), sugerindo `\b`; (2) todos os provedores LLM com tier fast, sem diferenciar modelo forte no override; (3) guarda NaN em `normalizeKeyLimit(val, max)` não numérico.

**Conferência:** (1) não existia na 1.1.8 — `buildPrompt` filtra com `containsTerm`, fronteira Unicode (letra/número/_ dos dois lados), melhor que o `\b` ASCII sugerido, que quebraria termo acentuado; teste novo prova `ac`/`hit` fora de `attack with care` e `ac` casando em `(AC)`. Único substring restante era a contagem de termos pra classificar parte crítica em `hardPart` — trocado pra `containsTerm` também. (3) `normalizeKeyLimit` não existe no código (leitura de outro código, como na rodada anterior); nada a guardar, sem função fingida. (2) real em parte: tier existia por provedor (claude/xai/azure/bedrock/oracle/qwen/watson/nvidia/sambanova/huggingface/custom strong), mas modelo customizado da pessoa era ignorado — chave ChatGPT com gpt-4o roteava como fast, Claude Haiku como strong.

**Decisão/correção:** `modelTier(provider, model)` em `assets/providers.js` — nome forte (opus/sonnet/reasoner/-pro/gpt-4o/gpt-5/large/max/70b+) promove, nome rápido (mini/nano/haiku/flash-lite/turbo/instant/small/lite/8b-) rebaixa, desconhecido cai no tier do provedor. Pegadinha pega em teste: `gemini` contém `mini` — padrão rápido exige fronteira `-`/`/`/início. Pool e métricas usam `modelTier` com o modelo da chave (ou padrão do provedor). Sem custo extra: tier só desempata checkout.

**Testes:** novo `tests/revisao-ajustes-finos.test.mjs` (borda de palavra, prompt sem falso positivo, modelTier forte/rápido/reserva); `node ci-local.mjs` verde. Limite: tier por nome é heurística de roteamento, não mede qualidade; campo Android pendente.

**EN:** 1.1.9 — three fine adjustments checked against 1.1.8: glossary substring false positives and normalizeKeyLimit NaN guard did not exist (containsTerm already uses Unicode boundaries, better than ASCII \b; the function is absent); real one fixed — routing tier now follows the model name via modelTier, provider as fallback, with the gemini-contains-mini trap covered by test.

## 1.1.8 — 08/12/2026 — conferência providers/pool achado por achado

**Problema:** IA externa apontou normalizeKeyLimit com ReferenceError, buildPrompt com slice(0,60) cego, callProvider sem signal/erro estruturado, google_translate no pool, sk- ambíguo e falta de tier/supportsSystemPrompt.

**Conferência:** normalizeKeyLimit, PROVIDER_SPECS, callProvider e google_translate como provedor não existem na 1.1.7 (leitura velha/de outro código); buildPrompt já filtra só termo presente no trecho, sem slice; signal/timeout/erro estruturado/Retry-After no retry já existiam. Reais: prefixo `deepseek:`/`chatgpt:` não era aceito pra resolver sk- ambíguo, Retry-After não chegava ao cooldown do pool, chave morta 401/403 não desligava nem girava pra reserva, sem tier pra desempatar roteamento. Extra da mesma rodada: srd.js é só links (sem glossário), mas nota dentro do valor do glossário repetia em toda parte e QA exigia sempre — valor limpo na normalização, nota só na 1ª vez; paralelismo de 1 livro/1 chave já era 4 partes em automateTranslation (correção de campo da página 20), provado com maxInflight em teste, sem reduzir.

**Decisão:** aceitar prefixo de qualquer provedor conhecido, erro carrega retryAfterMs, pool respeita no cooldown (teto 5 min), auth gira pra reserva uma vez e desliga a chave morta, tier fast/strong + supportsSystemPrompt como metadado e desempate (parte crítica prefere strong, narrativa prefere fast). Sem custo extra por padrão.

**Testes:** novo tests/revisao-providers-pool.test.mjs (prefixos, glossário >60 com termo presente, Retry-After 17s no erro, chave 401 desligada e reserva traduzindo); ci-local verde. Limite: tier é pelo provedor/modelo padrão, não mede modelo customizado da pessoa; campo Android pendente.

**EN:** 1.1.8 — external findings checked one by one: three did not exist in 1.1.7; real ones fixed (known-provider prefixes for ambiguous sk-, Retry-After into pool cooldown, dead 401/403 key rotates and disables, fast/strong tier tie-break).

## 1.1.7 — 08/12/2026 — pool de chaves heterogêneo (work-stealing de verdade)

**Problema:** literatura multi-modelo (Tail at Scale; RouteBalance/Mind the Delay; deriva terminológica entre modelos; cascata cega/herding). Conferido: fila única work-stealing já existia (cursor compartilhado, parte que falha não trava o resto), glossário travado + subglossário por trecho já segura deriva, QA determinístico já é o juiz (sem cascata de reescrita entre modelos), 429 já gira pra reserva sem dormir.
**Faltava:** chave era fixa por worker (`workerId % keyPool.length`) — chave lenta segurava o worker dela e chaves além da concorrência (teto 4) ficavam só de reserva, nunca puxavam parte.
**Decisão:** checkout dinâmico por parte: chave ociosa com melhor histórico (latência média + falhas + em voo); parte difícil (tabela/número/muitos termos do glossário) prefere chave sem falha, fácil prefere a mais rápida — roteamento por dificuldade sem inventar força de modelo que não medimos. Estatísticas por chave (provedor, chamadas, falhas, ms médio, sem a chave) nas métricas do episódio. Hedged request descartado por padrão: duplicar chamada dobra custo/token sem aviso; só faria sentido opt-in explícito, fica no roadmap.
**Testes:** novo tests/pool-chaves-workstealing.test.mjs (chave lenta 60ms × rápida: rápida pega 7 de 8 partes, lenta 1, chamadas = partes, sem duplicar); ci-local verde.
**Refino (segunda mensagem da IA):** EMA de latência (α=0,3) em vez de média histórica, cooldown após falha (429: 30s, outra: 5s; se todas esfriam, escolhe a que expira antes, sem travar), classificação narrativa/crítica contada nas métricas, hedging implementado só opt-in explícito (`options.hedge`, últimos 10%, chave ociosa, contado em `metrics.hedges`) — nunca ligado na tela básica nem escondido, porque duplica chamada/custo. Grafo de glossário = subglossário por trecho já existente; QA determinístico segue juiz único e escalonamento seletivo é o verifyFix só na parte reprovada.
**Limite honesto:** histórico é da sessão/livro, começa frio; concorrência segue teto 4 pra não estourar RPM/quota compartilhada; campo Android pendente.
**EN:** 1.1.7 — heterogeneous key pool: single work-stealing queue already existed, but keys were fixed per worker; now each part checks out the idle key with the best latency/failure history, hard parts prefer failure-free keys, per-key stats in episode metrics (no key exposed). Hedged requests rejected by default (double cost), parked as explicit opt-in in the roadmap.

## 1.1.6 — 08/12/2026 — estudo em fases, métricas e segredos conferidos

**Problema:** IA propôs estudo paralelo em 2 fases + ondas (Voyager/Minetester) e depois mandou "segredos": footerNotes assimétrico, RAM monolítica, glossário inteiro no prompt, SW velho, 2 colunas, cota, innerHTML, checkpoint 429, ablação.
**Conferência:** já existia subglossário só do trecho, 4 partes em paralelo controlado, QA imediato por parte, reparo pontual só da parte séria, dedup, 429 girando pra reserva e parte pronta guardada (checkpoint). SW lê versão do registro (1.1.6 nos dois registros). Cota via ensureStorage. 2 colunas é geometria detectada/perfil, não chute novo. Glossário inteiro no prompt não procedia (buildPrompt/buildFixPrompt filtram).
**Decisão:** implementar só o que faltava e procede: pré-estudo local custo zero de candidatos a termo fora do glossário (negrito/itálico/capitalizado repetido) avisando prompt e relatório; nota [N. do T.] aprendida pras partes seguintes (skill library do livro, sem repetir nota nem inventar); métricas do episódio no relatório (aprovadas de primeira, reparos, tentativas/parte, tempo, candidatos). Ondas com barreira descartadas: pool contínuo já é paralelo sem esperar a parte lenta. footerNotes agora sai em TXT/MD/HTML/DOCX/EPUB/MOBI (antes só TXT). MOBI encode por página sem string+bytes do livro inteiro. innerHTML do catálogo escapado.
**Ablação:** medição antes/depois fica no roadmap como experimento (ligar/desligar pré-estudo e nota aprendida medindo firstPassRate/reparos), sem fingir resultado.
**Testes:** novo tests/estudo-ondas-metricas.test.mjs; ci-local verde; teto do basico.js 66→67 KB registrado (escape do innerHTML).
**Limite honesto:** candidato é heurística local, não termo travado; nota aprendida depende do modelo anotar na 1ª vez; campo Android pendente.
**EN:** 1.1.6 — two-phase study checked: sub-glossary/parallel/QA/repair already existed; added local candidate-term pre-study, translator-note learning across parts, episode metrics, footerNotes in every export format, per-page MOBI encoding, escaped catalog innerHTML. Ablation parked in roadmap as a measured experiment.

## 1.1.5 — 08/12/2026 — nota de termo sem equivalente, controle XML no EPUB e veredito quântico

**Problema:** Gustavo mandou duas respostas da IA do Google. A primeira não leu o código (inventário quase tudo "não", sem evidência de linha) — nenhum achado dela foi aplicado como se fosse dela; os dois pontos pedidos foram auditados aqui contra a 1.1.4 e os dois eram reais: (1) `escapeXml` em `assets/exportar.js` não tirava caractere de controle inválido em XML 1.0 vindo do PDF, então EPUB/DOCX/NCX/OPF podiam quebrar em leitor estrito (o Claude estava testando isso com xmllint quando a fichinha dele acabou); (2) o prompt só dizia "termo sem fonte fica provisório e marcado", sem formato — termo sem equivalente (ex.: fumble, que ninguém no Brasil sabe o que é) podia sair inventado ou em inglês calado.
**Decisão:** `escapeXml` agora normaliza NFC e tira `\u0000-\u0008`, `\u000B`, `\u000C`, `\u000E-\u001F`, `\uFFFE/\uFFFF` e surrogate solto (mesmo saneamento que `diagramas.js`/`qualidade.js` já tinham; `leitura.js` idem). Prompt de tradução manda nota curta identificada inline na primeira ocorrência — `[N. do T.: sem equivalente consagrado; explicação curta]` — e só o termo nas seguintes; nota entre colchetes, nunca rodapé nem página nova, pra não quebrar a diagramação página a página. Prompt de correção preserva a nota e o QA de resíduo em inglês ignora o conteúdo da nota (resíduo fora dela continua acusado). Alternativa da IA do Google (âncora `[NT-01]` + índice paralelo de notas) descartada nesta rodada: exige coletar notas entre partes e remontar apêndice, ganho não medido sobre a nota inline identificada, que é o formato da tradução juramentada.
**Quântica (segundo arquivo, conferido):** honesto, sem fingir. No navegador só simulador clássico (Quirk até 16 qubits, Cirq/QVM em Colab/Pyodide); hardware real do Google (Sycamore/Willow) é acesso restrito por aprovação, sem cliente JS, exigiria backend proxy — quebra o zero-servidor. QNLP em hardware NISQ não tem vantagem prática comprovada sobre LLM clássico e Grover não ajuda consulta de glossário sem qRAM (hash/trie clássico já é microssegundos). **Nenhum código quântico entrou**; sugestões clássicas dela (só termos ativos no prompt, QA determinístico pós-LLM, sanitização XML) já existiam ou entraram nesta rodada. Fica no roadmap como estacionado até haver ganho real medido.
**Testes:** novo `tests/nota-termo-controle-epub.test.mjs` (escapeXml, EPUB com controle no título/corpo, nota no prompt/correção, resíduo dentro/fora da nota); `ci-local` verde.
**Limite honesto:** nota depende de o modelo obedecer o prompt (QA não prova que todo termo sem equivalente ganhou nota); EPUB em leitor estrito real e campo Android seguem pendentes.
**Observação do Gustavo (08/12/2026, registrada como ele disse, sem detalhe inventado):** Brainfly foi o único que conseguiu mexer o bonequinho no joguinho, ele e outra IA, demorou muito tempo, o que quer dizer que a carga de treinamento da escola de IA não funcionou. Correção dele: outra IA também tinha mexido, a bolinha verde.
**EN:** 1.1.5 — Google AI's two replies checked: the first read no code (inventory mostly "no"), so its two requested points were audited here and both were real — XML-invalid control chars from PDFs now stripped (NFC + control/surrogate removal) in EPUB/DOCX export, and terms with no established equivalent (e.g. fumble) now get a short identified inline translator's note `[N. do T.: ...]` instead of an invented or silently-English term. Quantum verdict: browser = classical simulator only, real Google hardware is restricted-access with no JS client; no quantum code added, parked in the roadmap until a measured gain exists.

## 1.1.4 — 08/12/2026 — glossário em prosa mapeado nos livros reais

**Problema:** faltava extrair glossário em prosa ("Termo — definição"); o Claude pediu página real pra não chutar o formato. Gustavo mandou os livros (World of Darkness, Chronicles of Darkness, O Mundo das Trevas PT e o livro a traduzir, They Came From Beneath the Sea) — usados só localmente pra mapear formato e conferir termos, nada copiado pro repo, PDFs não redistribuídos.
**Mapeamento real:** Glossary EN e Glossário PT são "termo: definição" monolíngue, alfabético na própria língua, sem inglês entre parênteses; Lexicon EN é "term — definition", com qualificador entre parênteses no mesmo idioma. O livro PT é scan só-imagem, sem camada de texto: na carga ele só contribui depois de OCR. Dos termos do glossário EN, a maioria aparece no livro a traduzir (conferência local), então a extração importa.
**Decisão:** o coletor reconhece Lexicon/Léxico e entradas em prosa dentro da seção (cabeça curta sem stopwords, definição com continuação limitada); par PT×EN só quando o parêntese traz o outro idioma (acento de um lado só ou definição em PT), qualificador em livro EN não vira tradução. Seção com entradas em prosa suprime pares CSV falsos de linha de definição com vírgula. Entrada monolíngue guarda a definição e o `mergeGlossaries` alinha PT×EN pela definição (cognatos de radical 5 + números, casamento mútuo único com margem, índice invertido); sem certeza não inventa par e monolíngue sem alinhamento sai. Alternativas descartadas: alinhar por ordem alfabética (ordem muda na tradução), traduzir termo monolíngue sem fonte (inventar termo), OCR automático da carga escaneada nesta rodada.
**Testes:** fixture inventada no formato real em `tests/carga-glossario-secao.test.mjs` (par por parêntese, qualificador sem par, alinhamento PT×EN, prosa fora de seção sem entrada); validação local nas páginas reais de glossário: entradas limpas, zero par falso. Teto do `basico.js` 61→66 KB registrado (prosa + alinhamento moram nele). `ci-local` verde.
**Limite honesto:** livro PT escaneado sem texto não entra sem OCR; alinhamento por cognato é conservador e pode deixar par de fora; teste de campo no Android com os livros reais segue pendente. Tradução completa do livro é pelo site com a chave dele.
**EN:** 1.1.4 — prose glossary mapped from the real books: "term: definition" / "term — definition" entries extracted in-section, PT×EN pairs only when the parenthetical carries the other language, monolingual PT/EN glossaries aligned by definition cognates with mutual-unique matching, no invented pairs. The PT book is image-only scan (needs OCR); field test on Android still pending.

## 1.1.3 — 08/12/2026 — conferência do .md do Claude contra a 1.1.2

**Problema:** Gustavo mandou o `carga-grande-no-navegador.md` do Claude depois da 1.1.2 publicada pela descrição dele. Conferido arquivo por arquivo: o `basico.js` dele difere do nosso só no coletor de glossário e na versão.
**Diagnóstico (reproduzido):** rodando o teste inteiro dele contra a 1.1.2, falhava em `# Glossary` (título Markdown não abria seção). Conferindo os outros casos dele: seção nunca fechava (termo-forma após 60 linhas de prosa entrava), "Terminologia" não abria seção, CSV com definição acima de 200 caracteres era descartado, e lote vazio ainda chamava `parseGlossary` (linha de 90 KB "parseada" no espião dele).
**Decisão:** aplicar só essas diferenças, sem substituir o arquivo: título aceita `#` e Terminologia/Terminology; 40 linhas de prosa fecham a seção (contadas antes da deduplicação, prosa repetida conta); teto de 200 caracteres não vale pra CSV/TSV; lote vazio não parseia. O resto do .md já estava na 1.1.1/1.1.2 (memória em partes, apêndice, prosa sem termo falso) — nada refeito. Casos dele entraram em `tests/carga-glossario-secao.test.mjs`; o teste inteiro dele, incluindo 80 MB de prosa com heap retido < 60 MB, passa contra o código corrigido.
**Testes:** `tests/carga-glossario-secao.test.mjs` + `ci-local` verdes. `basico.js` 60.893 bytes (teto 61.000).
**Limite honesto:** glossário em prosa ("Termo — definição") e alinhar termos entre livro PT e EN seguem sem extração; teste de campo com os dois livros reais no Android segue pendente.
**EN:** 1.1.3 — Claude's .md checked against 1.1.2; only the real differences applied (Markdown/Terminologia section titles, section closes after 40 prose lines, CSV long definitions kept, empty batch no longer parsed).

## 1.1.2 — 08/12/2026 — seção Glossário da carga e prosa sem termo falso

**Problema:** revisão do Claude (Anthropic) sobre a carga grande, conferida no código local — não tínhamos o `.md` dele aqui, implementação pela descrição conferida, sem fingir leitura do arquivo. Memória já estava corrigida na 1.1.1; restavam dois problemas reais no coletor de glossário (`glossaryCollector` em `assets/basico.js`), reproduzidos antes da correção: (1) livro de regras em PDF com apêndice "Glossário" devolvia 0 termos, porque a maioria de linhas-termo era calculada sobre o livro inteiro e a prosa diluía o apêndice; (2) em TXT/MD, frase de prosa com vírgula virava "termo", porque o coletor aceitava tudo que `parseGlossary` parseava.
**Decisão:** o coletor reconhece o título da seção (Glossário/Glossary, com Apêndice/Anexo/Capítulo e sufixo "de termos") e, dentro dela, só linha-termo plausível entra — os termos da seção valem independente da maioria do livro. Fora de seção, TXT/MD só é glossário se a maioria das linhas tem cara estrita de termo (curto dos dois lados); CSV/TSV explícito mantém termo longo. Linha acima de 200 caracteres nunca é guardada nem conta na maioria. Alternativas descartadas: baixar o limiar da maioria (prosa com tabela curta passaria), extrair glossário em prosa "Termo — definição" sem página real pra mapear (limite honesto do Claude, mantido), alinhar termos PT×EN entre livros diferentes (outro trabalho, carga espera par na mesma linha).
**Testes:** novo `tests/carga-glossario-secao.test.mjs` (apêndice após 200 linhas de prosa, título com sufixo, prosa citando glossário sem abrir seção, TXT prosa sem termo falso, TXT/MD glossário entrando, teto de 200, CSV longo); `basico.js` 60.918 bytes, abaixo do teto de 61.000. Limite honesto: teste de campo com os dois livros reais no Android segue faltando; glossário em prosa não é extraído.
**EN:** 1.1.2 — training-load glossary section: a rules book's Glossary appendix no longer returns 0 terms (section terms count on their own, not diluted by the whole book's prose), TXT/MD prose with commas no longer becomes fake terms (strict term-line majority required), lines over 200 chars are never stored. Claude's review verified against local code; his .md was not available here.

## 1.1.1 — 08/12/2026 — arquivo/carga de 200–250 MB sem estourar memória

**Problema:** campo do Gustavo na noite do fechamento: arquivo de ~200 MB não ia; carga de treinamento com dois livros (“O Mundo das Trevas” + “Chronicles of Darkness”, ~250 MB) traduzindo “They Came From Beneath the Sea” travou e a aba do Chrome caiu (“Ah, não!”), estouro de memória no Android.
**Diagnóstico (reproduzido simulado):** ao adicionar, o site copiava o arquivo inteiro pra memória (`arrayBuffer` no `fileRecord`), gravava os bytes dentro do snapshot do IndexedDB (outra cópia, regravada a cada progresso/rolagem) e a extração copiava de novo — simulação de 200 MB passou de 1 GB de RAM antes do PDF abrir. A carga ainda lia tudo numa string só (`file.text()` / páginas juntadas) e os dois livros em paralelo (`Promise.all`).
**Decisão:** nada de carregar arquivo inteiro. Original vai como Blob direto pro IndexedDB, uma vez só, em chave própria; snapshot leva só metadados. Original acima de 100 MB não é guardado no aparelho (aviso honesto na tela: lê em partes, guarda páginas prontas e glossário, fechar a aba = adicionar de novo e retomar sem regastar). PDF entra no PDF.js por URL de objeto com leitura em faixas (`rangeChunkSize` 1 MB), cópia única só se o navegador recusar faixa em `blob:`. Carga: glossário extraído em pedaços de 4 MB (texto/TMX/TBX) ou página a página sem juntar o livro (`collectPages:false` + `onPage`), termo a termo com deduplicação e teto de 8.000 termos, respiro pra tela a cada pedaço, um livro de carga por vez com progresso por arquivo e aviso honesto quando a carga não tem glossário pronto. Saída pronta acima de 25 MB não regrava no snapshot. Alternativas descartadas: subir teto de memória (não existe no Android), mandar pro servidor (quebra zero-servidor), recusar arquivo grande (o livro dele é grande).
**Testes:** simulação 250 MB (dois arquivos de 125 MB, um por vez: termos certos e deduplicados, ~5 s); novo `tests/arquivo-grande-carga.test.mjs`; teto do `basico.js` 51→61 KB registrado (leitura em partes mora nele); `ci-local` tudo verde. Limite honesto: abrir os dois livros reais no Android dele é o teste de campo que falta; PDF de referência sem lista de termos continua contribuindo zero termos travados, agora com aviso em vez de silêncio/travamento.
**EN:** 1.1.1 — 200–250 MB files/training load no longer blow up memory: Blob straight to IndexedDB once, metadata-only snapshots, originals over 100 MB not stored on-device (honest warning, resume from saved parts), PDF.js range streaming, glossary extracted in 4 MB chunks / page by page with dedupe and an 8,000-term cap, training books one at a time.

## 1.1 final — 08/12/2026 — fechamos o produto

**Problema:** o Gustavo declarou o fechamento (“fechamos o produto”, fecha como 1.1 final). Faltava o ritual: tradução total dos textos novos, versão final declarada em todo lugar e pacotes desktop remontados.
**Decisão:** versão única `1.1` (cache `?v=1.1`, sem build interno); tela básica ligada ao dicionário próprio das 37 línguas com seletor português/guarani/inglês primeiro e RTL hebraico; 48 frases novas traduzidas nas 36 línguas além do português (792 chaves no total); READMEs nas 37 línguas declarando 1.1 final; manifesto intacto. Alternativa descartada: manter `labsNN` como interno — ele pediu sair.
**Testes:** `ci-local` verde, teste de consistência de versão travando código/READMEs/docs.
**Limite honesto:** teste de campo no Android/Kindle real e casos de falante seguem como validação da comunidade; não fingidos como feitos.
**EN:** 1.1 final closing — single 1.1 version, basic screen in all 37 languages (pt/gn/en first, Hebrew RTL), desktop packages rebuilt, manifesto untouched; real-device field test remains community validation.

## labs58 — 08/12/2026 — revisão completa

Conferida no código real: SW sem multilingue no CORE procedia (basico já estava; navegação já era network-first com waitUntil — palpite da leitura parcial). CORE_ESSENTIAL + trava CI. RTL já agrupava corridas LTR; teste “AC 15”/“2d6 + 3” trava. Vertex global e fila ordenada já certos. 429 com reserva agora gira sem dormir. Gateway corporativo limpo e auditoria.json sem chave entraram. Audiolivro guarda rate/pitch. Roadmap: mascaramento LGPD, TMX/TBX na carga. Descartados: SSO/SAP direto no navegador, colaboração ao vivo, OCR 300dpi em lote no Android.

## labs57 — 08/12/2026 — voltar do F5/minimizado não perde documento nem lugar

**Problema (campo, Gustavo):** “voltar depois do F5 ou deixar o aplicativo minimizado no Android não está funcionando”, “a pessoa perde a página e não volta onde estava”.
**Diagnóstico no código labs56:** (1) o livro só era guardado depois da extração completa — minimizar durante a leitura perdia tudo; (2) `idbOp` resolvia no `onsuccess` do request, antes do commit da transação — Android matando a aba nesse intervalo perdia a gravação; (3) gravações simultâneas sem fila podiam sobrescrever foto nova com velha; (4) erro ao restaurar era engolido em `catch {}`.
**Correção:** guardar ao adicionar, antes de ler (`await saveSoon()`), fila serializada de gravações, resolver só no `tx.oncomplete`, erro de restauração dito na tela. Snapshot passa a guardar também onde a pessoa estava: etapa do assistente, detalhe, percentual, línguas marcadas e posição de rolagem (salva ao rolar, com debounce); ao voltar, restaura tudo e o assistente diz “Voltei onde você estava: … Aperta Traduzir que continuo dali, sem regastar.”
**Teste:** simulado de estado completo (documento, carga, formulário com etapa/rolagem, partes, prontos) indo e voltando; travas de fonte para `tx.oncomplete`, guardar antes de ler e fila serializada. `ci-local` verde.
**Limite honesto:** se o navegador apagar dados do site ou a cota estourar, a tela diz que não guardou; teste no Android real do Gustavo fecha a validação.

# Diário de desenvolvimento — Tradutor de Livros RPG

Diário didático, passo a passo, para alunos de pós-graduação e professores
avaliadores: cada entrega registra **problema, decisão, alternativa
considerada, como funciona, como testar e limite conhecido**. Português e
inglês durante o desenvolvimento (ver o aviso do ritual abaixo).

Development diary, step by step, for graduate students and evaluating
professors: each delivery records **problem, decision, alternative
considered, how it works, how to test it and known limits**. Portuguese and
English during development (see the ritual notice below).

## Aviso do ritual — código primeiro, tradução total só no fechamento

**PT:** O produto fechou na **versão 1.1 final** em 08/12/2026. Os rótulos
`labsNN` foram build/cache interno do desenvolvimento e saíram no fechamento. Durante o
desenvolvimento, documentação nova ou alterada e textos novos de interface
são escritos **só em português e inglês**. A tradução total para as 37
línguas do projeto, os READMEs nas 37 línguas, os pacotes desktop remontados
e a declaração de versão final só entram no ritual **“fechamos o produto”**.
Até lá, o produto é 1.1 em desenvolvimento; traduções existentes não são
apagadas nem quebradas (chaves novas nas outras línguas levam fallback em
inglês, mantendo a paridade de chaves sem fingir tradução). O manifesto
permanece intacto. **A tradução total é feita de uma vez só, no fechamento** — nada de texto novo nas 37 durante o desenvolvimento, para não gastar tempo com 38 revisões a cada mudança.

**EN:** The product in development is back to **version 1.1**. The `labsNN`
labels (today internal build `labs65`) are only internal build/cache labels —
**not a final version** and must not be declared as one. During development,
new or changed documentation and new interface texts are written **in
Portuguese and English only**. Full translation into the project's 37
languages, the 37 READMEs, rebuilt desktop packages and the final-version
declaration only happen at the **“we close the product”** ritual. Until then
the product is 1.1 in development; existing translations are neither deleted
nor broken (new keys in the other languages carry an English fallback,
keeping key parity without faking translation). The manifesto stays intact. **Full translation is done all at once, at closing** — no new text in the 37 during development, so no time is spent on 38 revisions per change.

---

## 08/12/2026 — Qwen/Bailian como provedor (labs54)

**Problema:** Gustavo pediu Qwen/Bailian (Alibaba Model Studio) como
provedor no Tradutor básico. **Verificação antes de codar:** fonte
oficial Alibaba Cloud confirma endpoint internacional
OpenAI-compatível `dashscope-intl.aliyuncs.com/compatible-mode/v1`
(Singapura; chave de outra região não serve), modelo `qwen-plus` e
chave começando com `sk-`. **Decisão:** `sk-` pelado é ambíguo
(OpenAI, DeepSeek e outros usam igual), então nada de adivinhar
empresa: a pessoa cola com prefixo `qwen:` (aceita também
`bailian:`/`dashscope:`/`alibaba:`), o prefixo sai antes de enviar,
e o tutorial na tela diz onde pegar a chave e o porquê do prefixo.
**Como funciona:** `AI_PROVIDERS.qwen` vira openai-compatible com
endpoint internacional e `qwen-plus`; modelo rápido opcional
`qwen-turbo`; chave segue a opção salvar (ligada por padrão, só
neste aparelho); estimativa sem preço inventado (desconhecido na
tabela datada). **Teste:** `tests/qwen-bailian.test.mjs` simulado —
prefixos detectam, `sk-` pelado não vira Qwen, endpoint/modelo
travados, prefixo removido da chave enviada; `ci-local` verde.
**Limite:** chave real/CORS no Android é teste de campo; conta de
outra região (Pequim/EUA) tem endpoint próprio e não entra aqui.

EN: Qwen/Bailian provider added after checking official Alibaba
Cloud docs (international OpenAI-compatible endpoint, `qwen-plus`,
`sk-` keys). Because `sk-` is ambiguous across companies, the key
is pasted with a `qwen:` prefix — no guessing; prefix stripped
before sending; unknown money price stated; real-key/CORS field
test pending.

## 08/12/2026 — Menu de várias línguas: um livro, línguas marcadas, um ZIP

### Problema / Problem

**PT:** Quem publica (agência, editora, mestre que distribui para a mesa)
precisava repetir o fluxo inteiro para cada língua, sem saber antes quanto
da chave cada tradução gastaria. E a lista de línguas-alvo parecia presa às
37 línguas da interface — “não apenas 37”, corrigiu o autor.

**EN:** Publishers (agency, publisher, a GM distributing to the table) had to
repeat the whole flow per language, without knowing beforehand how much of
their key each translation would spend. And the target-language list looked
stuck at the 37 interface languages — “not only 37”, the author corrected.

### Decisão / Decision

**PT:** Menu novo dentro de **Mais opções** da primeira página (a tela KISS
perfeita não muda, nenhum botão competindo com o amarelo), módulo preguiçoso
`assets/multilingue.js` que só carrega ao abrir o menu. Catálogo embutido e
offline com **386 línguas selecionáveis contadas**: as 37 do projeto no topo
(português, guarani, inglês, …, tupi, sumério, malaio no fim das 37),
depois ISO 639-1 inteiro e extras ISO 639-2/3 (indígenas das Américas,
regionais, históricas, línguas de sinais e construídas). Busca por nome ou
código, campo livre para qualquer outra língua (inclusive indígena pouco
conhecida), **Todas as línguas / Nenhuma**. Estimativa de tokens por língua
e total ao vivo pelo estimador existente, escola de agentes opcional por
língua (**Escola em todas / Escola em nenhuma**), fila sequencial com
parar/retomar, e **um ZIP** com um PDF diagramado por língua (nome com
código) + relatório estimativa × gasto registrado.

**EN:** New menu inside **More options** on the first page (the perfect KISS
screen does not change, no button competing with the yellow one), lazy module
`assets/multilingue.js` loaded only when the menu opens. Embedded offline
catalog with **386 counted selectable languages**: the project's 37 on top
(Portuguese, Guarani, English, …, Tupi, Sumerian, Malay at the end of the
37), then all of ISO 639-1 plus ISO 639-2/3 extras (Indigenous languages of
the Americas, regional, historical, sign and constructed languages). Search
by name or code, free field for any other language (including little-known
Indigenous ones), **All languages / None**. Per-language and total live
token estimates via the existing estimator, optional agent school per
language (**School on all / School on none**), sequential queue with
stop/resume, and **one ZIP** with one laid-out PDF per language (name with
code) plus an estimate × recorded-spend report.

### Alternativa considerada / Alternative considered

**PT:** Usar `Intl.DisplayNames`/`supportedValuesOf` em tempo de execução
para montar a lista. Rejeitado: `supportedValuesOf('language')` não existe,
nomes variam por navegador e a contagem deixaria de ser estável em teste.
Lista embutida leve (offline/Android, nomes em português conferidos via
`Intl.DisplayNames` na geração) dá contagem exata e travada em teste.
Também se considerou estimar cada língua relendo o livro: rejeitado por
desempenho — lê-se e estima-se uma vez; a faixa por língua mede livro +
prompt, e a tela diz que a saída real varia por língua.

**EN:** Building the list at runtime from
`Intl.DisplayNames`/`supportedValuesOf`. Rejected:
`supportedValuesOf('language')` does not exist, names vary by browser and
the count would not be stable in tests. A light embedded list
(offline/Android, Portuguese names checked via `Intl.DisplayNames` at
generation time) gives an exact count locked by test. Estimating each
language by re-reading the book was also considered and rejected for
performance — the book is read and estimated once; the per-language range
measures book + prompt, and the screen says real output varies by language.

### Como funciona / How it works

**PT:** Ao abrir o menu com um PDF enviado, o livro é extraído uma vez (sem
traduzir e sem gastar a chave; glossário das referências é extraído, nunca
gerado por IA aqui) e estimado uma vez — com e sem glossário, porque o
glossário só vale para a língua dele e não é forçado nas outras. Marcar/
desmarcar língua ou escola soma as faixas na hora (só selecionadas/visíveis;
a lista desenha no máximo 80 linhas). Preço só aparece com tabela datada
conhecida; fora dela, “preço desconhecido”. Sem livro, o menu diz que falta
o livro — sem estimativa fingida; sem chave, diz na hora. Na execução, a
fila traduz uma língua por vez reaproveitando o motor do livro
(traduzir → auditar → loop verificar-corrigir → concordância → PDF
diagramado), memória local por língua-alvo e registro leve no IndexedDB
(como no bulk): falha numa língua não derruba as outras, parar baixa ZIP
parcial com relatório das faltantes, retomar não gasta de novo nas prontas
da sessão e pula as já prontas neste aparelho (com opção de refazer). O
relatório compara estimativa e gasto registrado (chamadas e caracteres que
de fato entraram/saíram) — a fatura é da empresa da IA, dito no relatório.
Qualidade varia por língua e pela IA da pessoa; sem revisão de falante é
experimental, dito na tela e no relatório.

**EN:** Opening the menu with a PDF uploaded extracts the book once (without
translating or spending the key; the references glossary is extracted, never
AI-generated here) and estimates it once — with and without glossary,
because the glossary only applies to its own language and is not forced on
the others. Ticking/unticking a language or school sums the ranges instantly
(only selected/visible ones; the list draws at most 80 rows). Price only
shows with a known dated table; otherwise “unknown price”. Without a book,
the menu says the book is missing — no fake estimate; without a key, it says
so immediately. At run time the queue translates one language at a time
reusing the book engine (translate → audit → verify-fix loop → concordance →
laid-out PDF), per-target local memory and a light IndexedDB record (as in
bulk): one language failing does not take down the others, stopping
downloads a partial ZIP with a missing-languages report, resuming does not
re-spend on this session's finished languages and skips those already done
on this device (with a redo option). The report compares estimate and
recorded spend (calls and characters that actually went in/out) — the bill
belongs to the AI company, as the report says. Quality varies by language
and by the person's AI; without speaker review it is experimental, said on
screen and in the report.

### Como testar / How to test

**PT:** `node tests/multilingue.test.mjs` (catálogo contado = 386, busca,
todas/nenhuma, língua livre, estimativa/total/escola, fila simulada com
falha, parar/retomar, ZIP + relatório) e `node ci-local.mjs` (suíte
inteira). Na mão: subir um PDF pequeno, abrir Mais opções → “Traduzir em
várias línguas”, buscar “guarani” e “qu”, marcar línguas e escola, conferir
o total mudando, adicionar uma língua livre, traduzir com chave real e
abrir o ZIP.

**EN:** `node tests/multilingue.test.mjs` (counted catalog = 386, search,
all/none, free language, estimate/total/school, simulated queue with
failure, stop/resume, ZIP + report) and `node ci-local.mjs` (whole suite).
By hand: upload a small PDF, open More options → “Translate into many
languages”, search “Guarani” and “qu”, tick languages and school, watch the
total change, add a free language, translate with a real key and open the
ZIP.

### Limite conhecido / Known limit

**PT:** Só livro em PDF (mangá/comic/legenda seguem uma língua por vez pelo
botão amarelo); glossário gerado por IA e biblioteca em par não entram neste
menu; PDFs prontos de sessão anterior não voltam ao ZIP novo (o registro é
leve, como no bulk — retomar traz só as novas, com relatório completo);
marcar as 386 línguas de um livro grande é gasto e memória proporcionais —
o total estimado está na tela antes, e parar/retomar existe para isso.

**EN:** PDF books only (manga/comics/subtitles stay one language at a time
via the yellow button); AI-generated glossary and paired bilingual library
do not enter this menu; finished PDFs from a previous session do not return
to the new ZIP (the record is light, as in bulk — resuming brings only the
new ones, with a full report); ticking all 386 languages for a large book
means proportional spend and memory — the estimated total is on screen
beforehand, and stop/resume exists for that.

---

## 08/12/2026 — Expansão além das 37: catálogo-alvo agora, interface em ondas

### Problema / Problem

**PT:** “A gente tem que expandir esse negócio das 37 línguas.” Expandir sem
fingir: catálogo-alvo maior é uma coisa; interface traduzida e revisada é
outra.

**EN:** “We have to expand this 37-languages thing.” Expand without faking:
a larger target catalog is one thing; a translated, reviewed interface is
another.

### Decisão / Decision

**PT:** Catálogo-alvo expandido já (386 + campo livre, entrada acima).
Interface além das 37 entra em **ondas** no `docs/ROADMAP.md`, com **revisão
por falante como critério para sair de experimental**. Nesta rodada,
**nenhuma língua de interface nova**: textos novos só pt/en e fallback en
nas outras 34. Não se promete interface inexistente nem se chama tradução
automática sem revisão de pronta.

**EN:** Target catalog expanded now (386 + free field, entry above).
Interface beyond the 37 comes in **waves** in `docs/ROADMAP.md`, with
**speaker review as the criterion to leave experimental status**. In this
round, **no new interface language**: new texts in pt/en only and English
fallback in the other 34. We do not promise a nonexistent interface nor call
unreviewed automatic translation finished.

### Alternativa / Alternative

**PT:** Adicionar já uma língua de interface “defensável” traduzindo as ~740
chaves automaticamente. Rejeitado nesta rodada: sem falante revisor, seria
exatamente o fingimento que o ritual proíbe, e quebraria o foco código
primeiro.

**EN:** Adding a “defensible” interface language now by automatically
translating the ~740 keys. Rejected this round: without a speaker reviewer
it would be exactly the faking the ritual forbids, and would break the
code-first focus.

### Como testar / How to test

**PT:** `node tests/traducoes-completas.test.mjs` (paridade de chaves nas 37,
guarani em segundo) e leitura das ondas no roadmap.

**EN:** `node tests/traducoes-completas.test.mjs` (key parity across the 37,
Guarani second) and reading the waves in the roadmap.

### Limite / Limit

**PT:** Quem usa a interface numa das outras 34 línguas vê os textos novos do
menu em inglês até o fechamento. Dito aqui e no changelog, sem esconder.

**EN:** Anyone using the interface in one of the other 34 languages sees the
new menu texts in English until closing. Said here and in the changelog, not
hidden.

---

## 08/12/2026 — IA trabalhando ao vivo: timer, ETA, terminal e prévia da página

### Problema / Problem

**PT:** Traduzir várias línguas demora; sem relógio, previsão e sinais de
vida, a pessoa não sabe se travou, quanto falta nem o que a IA está fazendo
— e não vê o PDF nascer.

**EN:** Translating many languages takes time; without a clock, a forecast
and signs of life, the person cannot tell whether it froze, how long is left
or what the AI is doing — and does not see the PDF being born.

### Decisão / Decision

**PT:** Painel “IA trabalhando ao vivo” dentro do menu multilíngue: **timer**
decorrido real; **ETA por língua e total em faixa**, calculado do progresso
real em partes (antes de amostra mínima, “estimando…” — sem precisão
fingida); **terminal local** fundo escuro, verde, mono (visual próprio, sem
copiar arte nem marca de ninguém) com **logs reais** — língua, parte/página,
glossário, auditoria, correção, escola, tokens até aqui, erros e retomadas —
com a encenação local dita na tela; **prévia leve de uma página** em
montagem, atualizando por parte, trecho novo destacado. Fechar prévia ou
terminal não para a tradução; parar continua acessível fora do painel;
menos movimento (timer mais lento, sem animação) e contraste alto
respeitados.

**EN:** “AI working live” panel inside the many-languages menu: real elapsed
**timer**; **per-language and total ETA as ranges**, computed from real part
progress (before a minimum sample, “estimating…” — no fake precision);
**local terminal**, dark background, green, mono (our own look, copying no
one's art or brand) with **real logs** — language, part/page, glossary,
audit, fix, school, tokens so far, errors and resumes — with the local
staging said on screen; **light one-page preview** being assembled, updating
per part, new chunk highlighted. Closing preview or terminal does not stop
translation; stop stays accessible outside the panel; reduced motion
(slower timer, no animation) and high contrast respected.

### Alternativa / Alternative

**PT:** Renderizar o PDF de verdade página a página em tempo real.
Rejeitado por peso no Android: a prévia leve de texto de uma página mostra o
trabalho nascendo sem montar o livro inteiro a cada parte; a diagramação
final sai no PDF do ZIP, e a tela diz isso.

**EN:** Rendering the real PDF page by page in real time. Rejected for
Android weight: the light one-page text preview shows the work being born
without assembling the whole book per part; final layout comes out in the
ZIP PDF, and the screen says so.

### Como funciona / How it works

**PT:** Os eventos reais do motor (parte pronta, auditoria, rodada de
correção, concordância) alimentam log, unidades de progresso e prévia; o
ETA usa tempo decorrido ÷ partes prontas × partes restantes, com faixa
larga (0,65×–1,6×) porque velocidade de IA varia. Tokens até aqui somam a
faixa aproximada das partes prontas.

**EN:** Real engine events (part done, audit, fix round, concordance) feed
the log, progress units and preview; ETA uses elapsed ÷ done parts ×
remaining parts, with a wide range (0.65×–1.6×) because AI speed varies.
Tokens so far sum the approximate range of finished parts.

### Como testar / How to test

**PT:** `node tests/multilingue.test.mjs` cobre timer/ETA/log/prévia
simulados (formato de tempo, ETA nulo sem amostra, faixa com amostra, linha
de log, extração de página). Na mão: traduzir um livro pequeno em 2–3
línguas e assistir timer, ETA, terminal e prévia; fechar a prévia no meio e
confirmar que continua; apertar parar e conferir o ZIP parcial.

**EN:** `node tests/multilingue.test.mjs` covers simulated
timer/ETA/log/preview (time format, null ETA without sample, range with
sample, log line, page extraction). By hand: translate a small book into
2–3 languages and watch timer, ETA, terminal and preview; close the preview
midway and confirm it continues; press stop and check the partial ZIP.

### Limite / Limit

**PT:** ETA é faixa de ritmo passado, não promessa: limite de taxa da IA,
parte grande ou correção extra mudam o ritmo. A prévia é texto de uma
página, não o PDF diagramado.

**EN:** ETA is a past-pace range, not a promise: AI rate limits, a large
part or extra fixes change the pace. The preview is one page of text, not
the laid-out PDF.

---

## 08/12/2026 — Roadmap, revisão externa e o que fica para a publicação

**PT:** O `docs/ROADMAP.md` ganhou o item entregue da 1.1 (menu multilíngue +
IA ao vivo), o plano de expansão da interface em ondas e um resumo em
inglês. O autor vai revisar esta rodada com o Grok: a etapa de publicação
gera os arquivos crus (raws) dos arquivos principais alterados/novos e salva
o prompt de revisão. Ficam para a etapa de publicação/fechamento, anotados
sem pendência escondida: publicar o site, remontar pacotes desktop, READMEs
nas 37 línguas dos dois repositórios (Tradutor e Sala) com link para este
diário nos READMEs pt/en, tradução total dos textos novos, backup e versão
final. Manifesto intacto em tudo.

**EN:** `docs/ROADMAP.md` gained the delivered 1.1 item (many-languages menu
+ live AI), the interface-expansion wave plan and an English summary. The
author will review this round with Grok: the publishing stage generates raw
files of the main changed/new files and saves the review prompt. Left for
the publishing/closing stage, noted with no hidden pending items: publishing
the site, rebuilding desktop packages, the 37 READMEs of both repositories
(Translator and Sala) with a link to this diary in the pt/en READMEs, full
translation of new texts, backup and final version. Manifesto intact
throughout.

---

## 08/12/2026 — Dois branches, duas opções: 1.1 × Experimental

### Problema / Problem

**PT:** O autor quer dois branches — este, da versão 1.1 em desenvolvimento,
e um **experimental** — com as duas opções visíveis para quem usa, no GitHub
e no rodapé da página, sem fingir que o site troca de versão sozinho.

**EN:** The author wants two branches — this one, version 1.1 in
development, and an **experimental** one — with both options visible to
users, on GitHub and in the page footer, without pretending the site
switches versions by itself.

### Decisão / Decision

**PT:** Rodapé com seletor **“Versão: 1.1 em desenvolvimento (esta página) ·
Experimental (branch no GitHub)”** e a explicação honesta na tela: o GitHub
Pages serve **um branch só**, então a Experimental abre o branch no GitHub
para rodar local ou baixar pacote — não troca dentro da página. Textos do
seletor em pt/en (ritual 1.1; outras línguas com fallback en). A criação dos
branches, o README de escolha de versão e a publicação ficam para a etapa
seguinte; o código já aponta para o branch `experimental` do repositório
`gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods`, nome que a publicação
deve criar (ou atualizar o link). Estado git local nesta etapa: a pasta de
trabalho **não é um repositório git** (sem `.git`, sem branches locais) — os
branches nascem na etapa de publicação.

**EN:** Footer selector **“Version: 1.1 in development (this page) ·
Experimental (branch on GitHub)”** with the honest explanation on screen:
GitHub Pages serves **a single branch**, so Experimental opens the branch on
GitHub to run locally or download a package — it does not switch inside the
page. Selector texts in pt/en (1.1 ritual; other languages with English
fallback). Creating the branches, the version-choice README and publishing
belong to the next stage; the code already points to the `experimental`
branch of the `gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods` repository,
the name publishing must create (or update the link). Local git state at this
stage: the working folder **is not a git repository** (no `.git`, no local
branches) — branches are born at the publishing stage.

### Alternativa / Alternative

**PT:** Servir as duas versões pelo Pages com subpastas ou trocar por
JavaScript dentro da página. Rejeitado: fingiria uma troca que o Pages não
faz por branch e misturaria builds; link honesto para o branch é mais claro
para quem avalia.

**EN:** Serving both versions through Pages subfolders or switching via
JavaScript inside the page. Rejected: it would fake a switch Pages does not
do per branch and mix builds; an honest link to the branch is clearer for
evaluators.

### Como testar / How to test

**PT:** Abrir a página e olhar o rodapé: “1.1 em desenvolvimento (esta
página)” marcado como atual e “Experimental (branch no GitHub)” abrindo o
GitHub em aba nova, com a explicação do branch único.

**EN:** Open the page and look at the footer: “1.1 in development (this
page)” marked current and “Experimental (branch on GitHub)” opening GitHub
in a new tab, with the single-branch explanation.

### Limite / Limit

**PT:** Até a publicação criar o branch `experimental`, o link pode dar
404 no GitHub — dito aqui para não esconder; é item da etapa seguinte, junto
do README de escolha de versão.

**EN:** Until publishing creates the `experimental` branch, the link may
404 on GitHub — said here so it is not hidden; it is a next-stage item,
along with the version-choice README.

## 08/12/2026 — Publicação da 1.1 em desenvolvimento: branches, READMEs, pacotes

### Regra permanente / Permanent rule

**PT:** Regra permanente do autor, registrada nesta data: **toda alteração,
sempre, entra neste diário com todos os detalhes que um professor de
programação da pós-graduação iria querer** — data, problema, decisão e
alternativas consideradas, arquivos/módulos tocados, como funciona por
dentro, testes executados e resultado, limites conhecidos e próximo passo.
Sem diário atualizado, a entrega não está entregue. Esta entrada é a
aplicação da regra à etapa de publicação; as próximas alterações seguem o
mesmo formato, em português e inglês durante o desenvolvimento.

**EN:** The author's permanent rule, recorded on this date: **every change,
always, goes into this diary with all the details a graduate programming
professor would want** — date, problem, decision and alternatives
considered, files/modules touched, how it works inside, tests run and
their results, known limits and next step. Without an updated diary, the
delivery is not delivered. This entry applies the rule to the publishing
stage; the next changes follow the same format, in Portuguese and English
while in development.

### Problema / Problem

**PT:** O código da 1.1 (build interno `labs44`) estava pronto e testado
localmente, mas o site publicado ainda era o `labs43`, os pacotes desktop
publicados eram `1.0.0+labs43`, o branch `experimental` apontado pelo
rodapé ainda não existia (link com 404) e os READMEs não explicavam a
escolha entre as duas versões. Publicar errado aqui tem três riscos
concretos: apagar conteúdo remoto sem querer (o envio é snapshot de
arquivos de texto, sem deleções automáticas), declarar versão final o que
é 1.1 em desenvolvimento, e quebrar a paridade das 37 línguas mexendo em
texto que o ritual manda deixar para o fechamento.

**EN:** The 1.1 code (internal build `labs44`) was ready and tested
locally, but the published site was still `labs43`, the published desktop
packages were `1.0.0+labs43`, the `experimental` branch the footer points
to did not exist yet (a 404 link) and the READMEs did not explain the
choice between the two versions. Publishing wrong here has three concrete
risks: deleting remote content by accident (the upload is a text-file
snapshot, with no automatic deletions), declaring final what is 1.1 in
development, and breaking the 37-language parity by touching text the
ritual reserves for closing.

### Decisão / Decision

**PT:** Publicar em camadas verificáveis, nesta ordem: (1) editar só
português e inglês — seção “Escolha sua versão” nos READMEs pt/en dos dois
repositórios (Tradutor e Sala de Agentes), selo e roadmap pt/en, docs de
desktop uniformes em 1.1; os outros 35 READMEs de cada repo ficam
intactos e a divergência de linhas é assumida e registrada aqui e no
CHANGELOG, porque a tradução total entra de uma vez no ritual “fechamos o
produto”, sem 38 revisões intermediárias; manifesto intacto. (2) Remontar
os quatro pacotes desktop do build `labs44` rotulados `1.1.0+labs44`
(Linux `.deb`, openSUSE/Fedora `.rpm` `1.1.0-labs44`, Windows `.zip`,
macOS `.app` em `.zip`), em base64 em partes + `SHA256SUMS` por pasta,
como já era o formato. (3) Enviar o snapshot de arquivos de texto para o
branch `main` dos dois repositórios em partes abaixo do limite do envio,
sem apagar nada do remoto nessa etapa; os snapshots `labs43` substituídos
saem depois, arquivo a arquivo, só os substituídos. (4) Criar o branch
`experimental` nos dois repositórios a partir do `main` já publicado:
nesta rodada ele nasce **com o mesmo conteúdo publicado** e diverge daí em
diante — dito na cara nos READMEs (“pode quebrar”, Pages serve um branch
só). (5) Verificar ao vivo: site com `?v=labs44`, texto do menu em
português, rodapé com os dois branches e links dos branches abrindo.

**EN:** Publish in verifiable layers, in this order: (1) edit Portuguese
and English only — a “Choose your version” section in the pt/en READMEs of
both repositories (Translator and Agent Classroom), pt/en badge and
roadmap, desktop docs uniform at 1.1; the other 35 READMEs of each repo
stay untouched and the line-count divergence is owned and recorded here
and in the CHANGELOG, because the full translation arrives all at once at
the “we close the product” ritual, without 38 intermediate reviews;
manifesto untouched. (2) Rebuild the four desktop packages from the
`labs44` build labelled `1.1.0+labs44` (Linux `.deb`, openSUSE/Fedora
`.rpm` `1.1.0-labs44`, Windows `.zip`, macOS `.app` in `.zip`), as base64
in parts + `SHA256SUMS` per folder, the existing format. (3) Send the
text-file snapshot to the `main` branch of both repositories in parts
below the upload limit, deleting nothing remote in that step; the replaced
`labs43` snapshots leave afterwards, file by file, only the replaced ones.
(4) Create the `experimental` branch in both repositories from the already
published `main`: in this round it is born **with the same published
content** and diverges from there — said plainly in the READMEs (“may
break”, Pages serves a single branch). (5) Verify live: site with
`?v=labs44`, menu text in Portuguese, footer with both branches and the
branch links opening.

### Alternativas / Alternatives

**PT:** (a) Traduzir já a seção nova nas 37 línguas: rejeitado pelo ritual
— seria a revisão intermediária que ele existe para evitar, e texto ainda
pode mudar durante o desenvolvimento. (b) Servir a Experimental pelo
Pages em subpasta: rejeitado na entrada anterior, fingiria uma troca que o
Pages não faz por branch. (c) Manter os pacotes `labs43` até o fechamento:
rejeitado, pacote atrasado em relação ao site já foi fonte de confusão e
a uniformização `labs43` tinha acabado de corrigir isso; 1.1 em
desenvolvimento rotula sem fingir final. (d) Criar o `experimental` a
partir do `main` antigo (`labs43`): rejeitado, o trabalho novo é o que a
Experimental deve conter; nascer igual ao publicado é honesto e simples de
explicar. (e) Publicar a Sala com função nova para “acompanhar”: rejeitado,
a Sala só ganha branch e seção de escolha; função dela não muda e nenhum
pacote dela é remontado nem declarado final.

**EN:** (a) Translate the new section into the 37 languages now: rejected
by the ritual — it would be the intermediate review the ritual exists to
avoid, and the text may still change during development. (b) Serve
Experimental through Pages in a subfolder: rejected in the previous entry,
it would fake a switch Pages does not do per branch. (c) Keep the
`labs43` packages until closing: rejected, a package lagging the site was
already a source of confusion and the `labs43` uniformization had just
fixed that; 1.1 in development labels without faking final. (d) Create
`experimental` from the old `main` (`labs43`): rejected, the new work is
what Experimental must contain; being born identical to the published
version is honest and simple to explain. (e) Publish the Classroom with a
new function to “keep up”: rejected, the Classroom only gains a branch and
a choice section; its function does not change and none of its packages is
rebuilt or declared final.

### Arquivos e módulos / Files and modules

**PT:** Tradutor: `README.md` e `README.en.md` (seção nova, selo 1.1,
roadmap com o item entregue), `desktop/README.md` (rótulo 1.1 pt/en),
`linux/README.md`, `windows/README.md`, `macos/README.md`,
`opensuse/README.md` (nomes `1.1.0+labs44`), montadores
`desktop/build-desktop.py`, `linux/build-deb.py`, `opensuse/build-rpm.py`
e `opensuse/tradutor-livros-rpg.spec` (versão `1.1.0`), pacotes em
base64 em partes + `SHA256SUMS` nas quatro pastas, `docs/ROADMAP.md`,
`docs/README.md`, `docs/API.md`, `docs/especificacao.md`,
`docs/AUDITORIA.md` (estado atual sem `labs43` velho), `api/v1/info.json`
e `api/v1/openapi.json` (`siteVersion` do build, API continua `1.7.0`),
`funcionalidades.html` e `formulario-falante.html` (pacotes publicados na
1.1), `CHANGELOG.md` e este diário. Sala: só `README.md` e `README.en.md`
(seção de escolha + item de roadmap), nenhum código. Fora dos repos:
prompt de revisão externa salvo para colar, backup com sha256 em
`~/workspace/backups/`.

**EN:** Translator: `README.md` and `README.en.md` (new section, 1.1
badge, roadmap with the delivered item), `desktop/README.md` (1.1 label
pt/en), `linux/README.md`, `windows/README.md`, `macos/README.md`,
`opensuse/README.md` (`1.1.0+labs44` names), builders
`desktop/build-desktop.py`, `linux/build-deb.py`, `opensuse/build-rpm.py`
and `opensuse/tradutor-livros-rpg.spec` (version `1.1.0`), packages as
base64 in parts + `SHA256SUMS` in the four folders, `docs/ROADMAP.md`,
`docs/README.md`, `docs/API.md`, `docs/especificacao.md`,
`docs/AUDITORIA.md` (current state without stale `labs43`),
`api/v1/info.json` and `api/v1/openapi.json` (build `siteVersion`, API
stays `1.7.0`), `funcionalidades.html` and `formulario-falante.html`
(packages published at 1.1), `CHANGELOG.md` and this diary. Classroom:
only `README.md` and `README.en.md` (choice section + roadmap item), no
code. Outside the repos: an external-review prompt saved for pasting, and
a sha256 backup in `~/workspace/backups/`.

### Como funciona por dentro / How it works inside

**PT:** A pasta local não é repositório git; a publicação é snapshot de
arquivos UTF-8 pela ferramenta do GitHub, em partes abaixo dos limites
(2.000 arquivos, 16 MiB por envio) — por isso site/docs vão num envio e os
pacotes em base64 (cerca de 15–16 MB por plataforma) vão em envios
separados por pasta. Snapshot não apaga: arquivo remoto que sai de cena
precisa de deleção explícita, feita só para os snapshots `labs43`
substituídos, conferidos nome a nome. Branch novo nasce do `main`
publicado pela API (`create_branch` com `from_branch: main`), sem
reescrever o `main`. O Pages continua servindo o `main`; o rodapé da
página e os READMEs explicam que Experimental abre no GitHub. Os pacotes
embutem o site inteiro (sem as pastas das outras plataformas, para pacote
não embutir pacote) e sobem servidor só local em `127.0.0.1:8765`.

**EN:** The local folder is not a git repository; publishing is a UTF-8
file snapshot through the GitHub tool, in parts below the limits (2,000
files, 16 MiB per upload) — so site/docs go in one upload and the base64
packages (about 15–16 MB per platform) go in separate uploads per folder.
A snapshot does not delete: a remote file leaving the scene needs explicit
deletion, done only for the replaced `labs43` snapshots, checked name by
name. The new branch is born from the published `main` through the API
(`create_branch` with `from_branch: main`), without rewriting `main`.
Pages keeps serving `main`; the page footer and the READMEs explain that
Experimental opens on GitHub. The packages embed the whole site (without
the other platforms' folders, so a package never embeds a package) and
start a local-only server on `127.0.0.1:8765`.

### Testes e resultado / Tests and results

**PT:** Antes de publicar: `node ci-local.mjs` verde nos dois
repositórios (sintaxe de `assets/*.js`, 23 testes de `qualidade.js`,
suíte inteira incluindo o teste do menu multilíngue com a contagem de 386
travada, versão única index × assets em `labs44`, CSP mínima, soberania de
rede e `qualidade.js` idêntico nos dois repos por sha256). Pacotes
remontados e conferidos localmente: decodificar o base64 em partes de cada
plataforma, sha256 batendo com o `SHA256SUMS` da pasta, extrair `.deb` e
`.zip`, confirmar `labs44` e `assets/multilingue.js` dentro do pacote e
servir o site extraído em `127.0.0.1` com HTTP 200 em `/`, `index.html`,
`assets/app.js?v=labs44`, `assets/multilingue.js?v=labs44` e
`sw.js?v=labs44`. Depois de publicar: conferência ao vivo do site
(`?v=labs44`, menu em português, rodapé 1.1 × Experimental) e dos links
dos dois branches nos dois repositórios; os SHAs dos commits ficam no
histórico do GitHub e no relatório da etapa, não fingidos aqui.

**EN:** Before publishing: `node ci-local.mjs` green in both repositories
(syntax of `assets/*.js`, 23 `qualidade.js` tests, the whole suite
including the many-languages menu test with the 386 count locked, single
version index × assets at `labs44`, minimum CSP, network sovereignty and
`qualidade.js` identical in both repos by sha256). Packages rebuilt and
checked locally: decode each platform's base64 parts, sha256 matching the
folder's `SHA256SUMS`, extract `.deb` and `.zip`, confirm `labs44` and
`assets/multilingue.js` inside the package and serve the extracted site on
`127.0.0.1` with HTTP 200 on `/`, `index.html`, `assets/app.js?v=labs44`,
`assets/multilingue.js?v=labs44` and `sw.js?v=labs44`. After publishing:
live check of the site (`?v=labs44`, menu in Portuguese, 1.1 ×
Experimental footer) and of both branch links in both repositories; commit
SHAs live in the GitHub history and in the stage report, not faked here.

### Limites / Limits

**PT:** Instalar os pacotes em máquina real (Synaptic, zypper/dnf,
Windows com Python, macOS com Gatekeeper), traduzir livro real com chave
real no menu multilíngue e testar no Android continuam sendo teste da
comunidade — daqui só se prova decodificação, sha, extração e HTTP local.
Sem repositório APT/OBS e sem assinatura Windows/Apple. Os READMEs pt/en
divergem dos outros 35 até o fechamento, de propósito e registrado; as 56
chaves novas da interface seguem com fallback em inglês nas outras 34
línguas (paridade de 744 chaves sem fingir tradução). O branch
`experimental` nasce igual ao `main`: quem abrir esperando função nova
extra vai achar o mesmo conteúdo, e isso está dito nos READMEs.

**EN:** Installing the packages on a real machine (Synaptic, zypper/dnf,
Windows with Python, macOS with Gatekeeper), translating a real book with
a real key in the many-languages menu and testing on Android remain
community testing — from here only decoding, sha, extraction and local
HTTP are proven. No APT/OBS repository and no Windows/Apple signature. The
pt/en READMEs diverge from the other 35 until closing, on purpose and
recorded; the 56 new interface keys keep English fallback in the other 34
languages (744-key parity without faking translation). The `experimental`
branch is born identical to `main`: anyone opening it expecting extra new
function will find the same content, and the READMEs say so.

### Próximo passo / Next step

**PT:** Comunidade testar a rodada completa com chave real (livro de
verdade, línguas marcadas, ZIP conferido) e instalar os pacotes em máquina
real, contando aparelho + passo onde parou. Correção só do que a
comunidade reportar quebrado; função nova entra no `experimental` e só
desce para a 1.1 quando estiver provada. No ritual “fechamos o produto”:
tradução total dos textos novos nas 37 línguas, READMEs realinhados,
versão final declarada — e esta regra do diário continua valendo em cada
alteração até lá.

**EN:** The community tests the full round with a real key (a real book,
ticked languages, ZIP checked) and installs the packages on real machines,
reporting device + the step where it stopped. Fixes only for what the
community reports broken; new function lands on `experimental` and only
comes down to 1.1 once proven. At the “we close the product” ritual: full
translation of the new texts into the 37 languages, READMEs realigned,
final version declared — and this diary rule keeps applying to every
change until then.

## 08/12/2026 — Agradecimentos: Grok (xAI) entra na lista

**PT:** Problema: a lista “Agradecimentos às IAs consultadas” dos READMEs
tinha Muse (Meta), Gemini · Google AI (Google), Claude (Anthropic),
ChatGPT (OpenAI) e NVIDIA AI (NVIDIA), mas não o Grok (xAI), que entra
agora no circuito de revisão externa (prompt salvo para colar, com raws do
menu multilíngue, `app.js`, `sw.js`, README, este diário e roadmap, mais o
pitch do projeto). Decisão: acrescentar só a linha de nome
“- Grok (xAI)” — como é só nome próprio em lista, sem frase para traduzir,
entra nas 37 línguas dos dois repositórios (Tradutor e Sala) sem
retradução e sem quebrar paridade; alternativa de pôr só em pt/en foi
rejeitada porque nome não precisa esperar o fechamento. Arquivos:
`README*.md` (37) nos dois repos; pacotes desktop do Tradutor remontados
depois, para o snapshot continuar uniforme. Teste: conferência de que as
37+37 listas têm a linha nova e `node ci-local.mjs` verde. Limite:
agradecimento não é endosso nem garantia de revisão feita; a revisão do
Grok acontece quando o autor colar o prompt. Próximo passo: publicar junto
com a rodada 1.1 e registrar o retorno da revisão quando vier.

**EN:** Problem: the READMEs' “Acknowledgements to the AIs consulted” list
had Muse (Meta), Gemini · Google AI (Google), Claude (Anthropic), ChatGPT
(OpenAI) and NVIDIA AI (NVIDIA), but not Grok (xAI), which now joins the
external-review circuit (a saved prompt to paste, with raws of the
many-languages menu, `app.js`, `sw.js`, README, this diary and roadmap,
plus the project pitch). Decision: add only the name line “- Grok (xAI)” —
as it is just a proper name in a list, with no sentence to translate, it
goes into the 37 languages of both repositories (Translator and Classroom)
without retranslation and without breaking parity; the alternative of
pt/en only was rejected because a name does not need to wait for closing.
Files: `README*.md` (37) in both repos; Translator desktop packages
rebuilt afterwards so the snapshot stays uniform. Test: check that all
37+37 lists carry the new line and `node ci-local.mjs` green. Limit: an
acknowledgement is not an endorsement nor a guarantee a review happened;
the Grok review happens when the author pastes the prompt. Next step:
publish with the 1.1 round and record the review's return when it comes.

## 08/12/2026 — Commit só no final: regra nova e a verdade desta publicação

**PT:** Decisão do autor, registrada nesta data: **segurar local, testar e
publicar um commit só por repositório/branch, no final**. A verdade desta
rodada, sem fingir: a mensagem chegou **depois** de a publicação já ter
começado picada, então o histórico não foi reescrito. Por quê picado: a
primeira tentativa de enviar o site inteiro de uma vez (260 arquivos,
6,7 MB) foi recusada pelo servidor com HTTP 413 (corpo grande demais); o
teto prático encontrado foi cerca de 2,7 MB por envio. Resultado exato no
Tradutor: **27 commits de envio** (3 do site/docs + 6 por plataforma de
pacote em base64: linux, windows, macos, opensuse) **+ 1 commit** com
este registro e a correção do CHANGELOG = **28 commits** nesta rodada. Na
Sala: **1 commit só** (37 READMEs), como a regra manda. Alternativa de
reescrever o histórico para juntar tudo num commit: rejeitada pelo autor
(“não reescrever histórico; relatar verdade”) e porque force-push apagaria
o registro do que aconteceu. Consequência assumida: os snapshots antigos
`labs43` em base64 (71 arquivos nas quatro pastas) **continuam no remoto**
por enquanto — a ferramenta de deleção apaga um arquivo por commit, e 71
commits de deleção violariam a regra nova muito mais do que o snapshot
velho incomoda; `SHA256SUMS` e READMEs apontam para os pacotes novos
`1.1.0+labs44`, e os velhos ficam órfãos, sem link. A entrada anterior e o
CHANGELOG diziam que os substituídos sairiam/saíram: fica corrigido aqui e
lá. Próximo passo: remoção dos órfãos numa operação única quando houver
ferramenta para isso, e daqui em diante commit só no final — se o limite
obrigar partir base64, o número exato e o porquê vão no relatório e neste
diário, sem fingir commit único.

**EN:** The author's decision, recorded on this date: **hold locally, test,
and publish a single commit per repository/branch, at the end**. The truth
of this round, without pretending: the message arrived **after** publishing
had already started in pieces, so history was not rewritten. Why in
pieces: the first attempt to send the whole site at once (260 files,
6.7 MB) was refused by the server with HTTP 413 (body too large); the
practical ceiling found was about 2.7 MB per upload. Exact result in the
Translator: **27 upload commits** (3 for site/docs + 6 per base64 package
platform: linux, windows, macos, opensuse) **+ 1 commit** with this record
and the CHANGELOG correction = **28 commits** in this round. In the
Classroom: **a single commit** (37 READMEs), as the rule requires. The
alternative of rewriting history to join everything into one commit:
rejected by the author (“do not rewrite history; report the truth”) and
because force-push would erase the record of what happened. Owned
consequence: the old `labs43` base64 snapshots (71 files in the four
folders) **remain on the remote** for now — the deletion tool deletes one
file per commit, and 71 deletion commits would violate the new rule far
more than the old snapshot bothers anyone; `SHA256SUMS` and the READMEs
point to the new `1.1.0+labs44` packages, and the old ones sit orphaned,
unlinked. The previous entry and the CHANGELOG said the replaced ones
would leave/had left: corrected here and there. Next step: remove the
orphans in a single operation when a tool for that exists, and from now on
commit only at the end — if the limit forces splitting base64, the exact
number and the reason go in the report and in this diary, without faking a
single commit.


## 08/12/2026 — Caixa de ferramentas de PDF nasce no experimental (registro na main)

**PT.** O autor aprovou adicionar a caixa de ferramentas de PDF estilo iLovePDF **só no branch `experimental`** (build interno `labs45`): juntar, dividir, comprimir, girar, organizar, remover/extrair, recortar, marca d'água, numeração, PDF↔imagem, comparar, redigir removendo o conteúdo, reparar, metadados e desbloquear o próprio PDF com a senha conferida — tudo local, sem chave de IA, valor para agência/editora de traduzir, juntar, comprimir, numerar e entregar sem mandar arquivo pra servidor de ninguém. A `main` 1.1 não recebe a função; aqui fica só o registro e o item no roadmap. Junto entraram as três correções mínimas da revisão da Grok (número do catálogo da fonte única, `multi.donePdfs.clear()` após o ZIP com retomar pelo registro leve, condição morta do ETA simplificada) — aprovação do resto registrada sem inventar bug. Diário completo, com problema/decisão/alternativas/arquivos/testes/limites, no branch `experimental`. Proteger com senha ficou fora: pdf-lib não cifra.

**EN.** The author approved adding the iLovePDF-style PDF toolbox **only on the `experimental` branch** (internal build `labs45`): merge, split, compress, rotate, organize, remove/extract, crop, watermark, numbering, PDF↔image, compare, true redaction, repair, metadata and unlocking your own PDF with the verified password — all local, no AI key, agency/publisher value of translating, merging, compressing, numbering and delivering without sending files to anyone's server. `main` at 1.1 does not get the feature; here stays only the record and the roadmap item. Grok's three minimal review fixes landed with it (catalog number from the single source, `multi.donePdfs.clear()` after the ZIP with resume through the light registry, dead ETA condition simplified) — approval of the rest recorded without inventing bugs. Full diary, with problem/decision/alternatives/files/tests/limits, on the `experimental` branch. Password protection stayed out: pdf-lib cannot encrypt.

## 08/12/2026 — Revisão do Gemini conferida, PDF único, bem leve, KISS etapa por etapa

**PT — Problema.** O Gemini revisou trechos (não leu o Roadmap da Sala) e apontou cinco pontos; o autor pediu ainda: um PDF só com todas as línguas, opção de deixar o arquivo bem leve, explicações no programa em linguagem simples e o aplicativo inteiro na ideia do KISS, explicando tudo de novo etapa por etapa.

**O que procedia, conferido no código real.** (1) Sala: trocar de idioma recriava o campo de senha vazio mesmo com chave ativa — corrigido guardando o último texto colado só em memória da aba (`lastKeyRaw`, nunca em storage) e restaurando no campo. (2) Sala: status da sala preso em “aguardando” mesmo com provedor ativo — agora mostra ✓ provedor. (3) Sala: livros guardados truncados a 20000 caracteres sem aviso, contra 30000 do campo da tarefa — tetos explícitos e consistentes (30000 na tarefa; 20000 por livro e 120000 no total guardado), campo preenchido independente de guardar, falha de cota avisada sem derrubar a tarefa e sem fingir que salvou tudo. (4) Tradutor: `toggleSkin` não validava resposta nem `<main>` — agora valida `res.ok` e `main` antes de anexar e volta `skinLoaded=false` na falha, com mensagem legível. (5) Ordenação do catálogo multilíngue sem desempate — `sensitivity:'base'` + desempate por código, contagem 386 travada em teste. Arquivos: `assets/app.js` e `assets/multilingue.js` (Tradutor), `assets/app.js` e `index.html` (Sala), testes novos `tests/revisao-gemini-rodada.test.mjs` nos dois e `tests/pdf-unico-leve.test.mjs`.

**Sugestões do Gemini conferidas contra o que já existe.** Relatório de consistência terminológica, preset gráfico de exportação, memória de tradução exportável e pacote de revisão bilíngue já existem em substância: auditoria de glossário/concordância com relatório, perfis de impressão (digital/casa/gráfica/livreto, sangria e marcas), memória XLIFF/TMX/TBX importável/exportável, revisão lado a lado com anotações exportáveis. Não duplicar função existente com nome novo; melhoria genuína futura fica para o fechamento. Descartados registrados: colaborativo em tempo real com servidor (quebra GitHub Pages/local), prova tipográfica pesada 300 dpi em dezenas de páginas no Android (memória), atalho extra na primeira página (quebra KISS).

**PDF único com todas as línguas.** Opção selecionável no menu multilíngue além do ZIP: divisória por língua com nome e código, traduções em sequência, relatório no fim e marcadores/bookmarks por língua no catálogo do PDF. Estimativa de páginas e tamanho visível antes de traduzir; 386 línguas de um livro inteiro é arquivo gigante e pode estourar o Android — aviso na tela, teto de segurança de 500 MB estimados e, se não couber ou a montagem falhar, baixa o ZIP com um PDF por língua sem perder nenhuma tradução pronta. Parar não perde as prontas. Estimativa de tokens inalterada.

**Deixar bem leve.** Opção na exportação multilíngue e na caixa de ferramentas do experimental: níveis leve (texto selecionável, metadados removidos, fluxos de objetos), equilibrado e bem leve (página renderizada página por página e remontada em JPEG na qualidade do nível, tons de cinza opcional), tamanho antes/depois no log e no relatório e o que se perde dito na tela (leve demais borra a arte; meta é qualidade boa para ler e imprimir; voltar um nível se borrar). Honestidade: quem comprime é o tratamento local neste aparelho, não a IA; o arquivo não sai do aparelho. A recomendação de nível a partir do uso declarado é regra local, sem gastar chamada de IA; se um dia a IA for chamada para decidir, a estimativa de tokens aparece antes. Subset de fontes: o diagrama já embute fonte com subset quando a fonte permite; no tratamento leve não se promete subset novo. Teste com PDF sintético com imagem pesada prova redução real.

**Auditoria KISS tela por tela.** Primeira página do Tradutor: um caminho numerado (livro, referências opcionais, chave, língua, botão amarelo), resto em Mais opções — mantida. Menu multilíngue: ganhou passo a passo em linguagem simples no topo e explicações onde a pessoa decide (PDF único gigante × ZIP; bem leve, antes/depois, voltar um nível). Escola/Sala: guia de 3 passos já era o caminho principal; ganhou uma linha passo a passo e o resto continua em Mais opções. Ferramentas de PDF (experimental): passo a passo no topo da caixa. Exportação: saída escolhida antes de traduzir, com estimativa. Nenhuma função apagada; nada novo competindo na primeira página. Interface nova pt/en; tradução total só no fechamento “fechamos o produto”.

**Checklist de campo — Android real com chave real (Rodada 3, teste da comunidade/autor, NÃO validado aqui).** Registrar evidência nesta seção quando testar: aparelho e versão do Android; PDF pequeno com chave nova (empresa, sem colar a chave); tradução normal de ponta a ponta e download; menu multilíngue com 2–3 línguas, estimativa × gasto, ZIP e PDF único; deixar bem leve antes/depois e legibilidade; botão da união soviética abre/fecha sem perder estado; música contínua sem parar ao navegar; scroll sem sobreposição em retrato; parar/retomar sem regastar; erros com print e passo exato. Sem essa evidência, não se declara validado em Android real.

**EN — Summary.** Gemini's five findings were checked against the real code and all five held; each was fixed minimally (tab-memory key field restore, room status, explicit book-storage caps with honest notice, skin fetch validation, deterministic catalog order with the 386 count locked in tests). Its feature suggestions already exist in substance (glossary audit/report, print profiles, XLIFF/TMX/TBX memory, side-by-side review with annotations) and were not duplicated under new names; server collaboration, heavy 300-dpi proofing and a first-page shortcut were recorded as discarded. New: optional single PDF with every language (divider and bookmark per language, report at the end, visible page/size estimate, ZIP fallback without losing finished translations) and a local “make it light” treatment (levels, optional grayscale, before/after size, quality loss stated; local treatment compresses, not the AI, and the file never leaves the device). KISS audit screen by screen with plain-language step-by-step explanations where the person decides; new interface text pt/en, full translation at closing. Field checklist for real Android with a real key is above — not validated here; evidence to be recorded by the author/community.

### Análise profunda de `assets/app.js` (2646 linhas) e `assets/multilingue.js` (820 linhas)

**`app.js` — fluxo e estado.** Abertura leve com módulos preguiçosos via `load()` versionado; estado central em `state` (arquivos, chave só em memória da aba `apiKey/apiKeyRaw` e equivalentes da professora, progresso, skins) e estado do menu multilíngue isolado em `multi` (seleção/escola/línguas livres persistidas sem chave nem livro; cache de estimativa por arquivo; `donePdfs` só na sessão). Renderização por `render()` recria telas, por isso campos sensíveis precisam restaurar valor de memória da aba — padrão aplicado na Sala e conferido aqui. KISS: primeira página numerada com um botão principal; multilíngue, escola, ferramentas e exportação moram em Mais opções/`details`, com passo a passo em linguagem simples onde a pessoa decide. Chave: nenhum caminho grava chave em storage/URL/log/relatório; estatísticas são agregadas e opt-out. Memória Android: lista multilíngue com teto de 80 linhas, estimativa só das marcadas, prévia de uma página, terminal com teto de 200 linhas, renderização página por página no tratamento leve e liberação de `donePdfs` após a saída. Problemas reais achados e corrigidos nesta análise: revogar URL de download em 1s podia cancelar download em mobile (agora 4s, como na Sala) e o documento pdf.js do tratamento leve não era destruído entre línguas (agora `destroy()` antes de abrir o próximo).

**`multilingue.js` — motor puro.** Catálogo contado de 386 línguas (37 do projeto no topo, ordem determinística com desempate por código), busca normalizada sem acento, estimativa em faixa por língua/total com preço só de tabela datada, fila sequencial `runMultiQueue` com falha isolada, parar guardando prontas e retomada por `doneIds` sem regastar, relatório estimativa × gasto, ZIP com PDF por língua, PDF único com divisória/marcador/relatório e estimativa de páginas/tamanho, tratamento leve local com níveis e perda declarada, timer/ETA só com amostra real e logs de fatos. Correção desta análise: condição morta do ETA simplificada (`!startedAt`), comportamento idêntico e coberto por teste. Limites honestos: estimativa é faixa, qualidade varia por língua/IA, PDF único de centenas de línguas pode não caber no aparelho (ZIP é a alternativa), tratamento leve forte perde texto selecionável.

**EN.** Deep analysis of both files recorded above: lazy opening, tab-only key state, isolated multi-language state, KISS first page with step-by-step explanations in More options, Android memory caps, sequential queue with stop/resume, honest estimate/ETA, single-PDF and local lightening. Real fixes from this analysis: download URL revocation delayed to 4s, pdf.js document destroyed between languages, dead ETA condition simplified.

**Quatro riscos do Gemini validados no código inteiro.** (1) Retenção de PDFs prontos na RAM até montar a saída: risco confirmado e já tratado — `donePdfs.clear()` após ZIP/PDF único, estimativa de tamanho antes e ZIP como alternativa; durante a fila os bytes prontos moram na aba por desenho, dito como limite. (2) Isolamento por língua: já tratado — projeto novo por língua, glossário só na língua dele, memória aplicada por língua-alvo, tokens/erros registrados por item. (3) Parar/retomar: já tratado e provado em teste — `AbortSignal` interrompe, língua interrompida entra como faltante “parado pela pessoa”, nunca como concluída, e retomar pula as prontas por `doneIds`. (4) `revokeObjectURL`: risco real corrigido — download aguarda 4s antes de revogar, como na Sala. Nota de honestidade: a “condição morta” do ETA apontada antes não era morta — `startedAt=0` é valor válido e o teste o usa; a simplificação foi revertida e fica registrada como palpite que não procedia.

## 08/12/2026 — Retrabalho pós-teste de campo: uma tela só, abertura leve, menos chamadas (labs48)

**PT. Falha de campo, nas palavras do autor:** demora para traduzir, site complexo; "Tudo em uma tela só, simples, você coloca o arquivo e sai o traduzido. Coloca as chaves de ali ali e ele traduz tudo sozinho"; traduzir para 386 línguas um arquivo só demorava muito; traduzindo, ainda na página 30 depois de muito tempo; "A escola das ias e a prévia também não funcionam"; "A única coisa que funciona é a barra com as ias delirando" — encenação funciona, trabalho não; "Pra ninguém passar vergonha em israel" (hebraico/RTL de verdade); critério de corte: "você traduziu o livro, só pedi pra fazer um site que faz igual" — o site é o método dos livros dele; núcleo: "extrair todo o texto e depois colocar ele no lugar" (extrair com posição/página, traduzir, recolocar página por página, sem etapa sobrando entre extrair e recolocar).

**Auditoria medida (antes).** Abertura: index 3.095 B + app.css 28.387 B + app.js 237.067 B + imports estáticos (providers/tipos/musica/biblioteca/privacidade/acessibilidade/idioma) 36.776 B + capas.js 212.646 B importado na abertura = **517.971 B (258.722 B gzip)**, mais o player YouTube. Pior: o service worker pré-cacheava na instalação **todos** os módulos (1.035.391 B de JS) + 37 dicionários (2.420.235 B) + CDN, competindo com a tela e com a tradução no Android. Tradução: parte fixa de 5 páginas (página rala virava chamada pequena; página densa truncava e refazia), prompt com regras repetidas (~950 caracteres de instrução por chamada), verify-fix chamando a IA de novo por problema só de relatório (fuzzy/resíduo/concordância, já corrigidos localmente), correções sequenciais, multilíngue sequencial por língua, prévia morta porque o progresso chamava `render()` a cada 800 ms — recriava a tela, fechava o menu e desligava a prévia do DOM — e escola silenciosa quando a correção local resolvia tudo (parecia quebrada).

**Decisão e alternativas.** Sem apagar função: uma tela só (arquivo, chave — uma ou várias, empresa pelo formato, só na aba — língua, um botão), resto em "Mais opções"/"Mais" recolhido (referências e segunda chave, multilíngue, ferramentas, escola, IA Labs OFF, Aprender, biblioteca, créditos/links/toggles do rodapé, agentes/partida). Template mobile próprio em código (sem copiar template pago): Android retrato, toque ≥52 px, fonte 16 px sem zoom, sem rolagem horizontal, rodapé enxuto que não cobre nem compete; mesmo padrão deve ir para a Sala. RTL por propriedades lógicas (`inline-start/end`, `text-align:start`, seta espelhada em `[dir=rtl]`), `dir` já vinha do idioma; tradução hebraica diagramada RTL já existia e segue testada. Alternativa descartada: reescrever o app.js inteiro (237 KB) — risco alto sem ganho medido nesta rodada; o corte foi tirar peso do caminho crítico. Biblioteca/privacidade/acessibilidade (8.075 B juntos) ficam estáticos: são usados de forma síncrona e o ganho de lazy seria ruído.

**Implementação.** Capas e música só após primeira interação ou 8 s parado, respeitando ON/OFF salvos (PWA instalado: música direto); SW instala leve (só tela principal e imports) e o offline completo entra sob pedido ou em segundo plano tardio (20 s); registro do SW, memória e Aprender também adiados. Partes adaptativas por tamanho: orçamento ~20 mil caracteres, teto 10 páginas (rala 1.200 car./pág.: 100 páginas = 20 partes → 10; típica 2.800: 20 → 15; densa 6.000: parte menor, sem truncar); `pagesPerPart` explícito continua exato. Prompt enxuto com as mesmas regras e glossário só do trecho (688 caracteres no caso medido). Verify-fix: correção local grátis primeiro (já existia), IA só em problema sério (marcador, termo proibido/obrigatório, tradução curta, número perdido), correções em paralelo (2), e aviso explícito quando a professora não precisa corrigir — sem silêncio. Trecho idêntico repetido traduz uma vez por execução. Multilíngue: extração/glossário/estimativa uma vez só (já era), agora 2 línguas por vez com 1 parte cada — total de chamadas juntas igual ao de antes (2), diagramação de uma anda enquanto a outra espera a IA; tela diz em uma frase "386 línguas é o livro 386 vezes", com estimativa antes, ETA por língua e total, parar/retomar sem regastar. Tela do livro diz página atual/total, parte, onde está esperando ("esperando a sua IA responder") e ETA no ritmo real. Prévia multilíngue abre ao começar, é desligável, e o progresso não recria mais a tela. Método dos livros intacto: original+referências única fonte de termo, glossário com procedência, partes, uniformizar, diagramar página por página, cada parte pronta — é o núcleo; o resto é acessório em Mais opções. Chave só na aba, IA Labs OFF, manifesto intacto, textos novos pt/en (tradução total no fechamento "fechamos o produto").

**Depois, medido.** Abertura: **304.040 B (96.834 B gzip)** — 41% menos bytes, 63% menos gzip, sem capas/música/YouTube. Instalação do SW: de ~3,46 MB de JS+dicionários para ~271 KB de JS do núcleo. Multilíngue simulado (4 línguas × 40 ms): 162 ms → 81 ms. Chamadas por livro de 100 páginas: 20 → 10 (rala) / 15 (típica). Teste novo `tests/abertura-kiss-velocidade.test.mjs` (orçamento de abertura, um botão principal, adiamentos, RTL, partes, prompt, verify sem gastar, escola simulada corrigindo problema sério, multilíngue paralelo com ordem). `node ci-local.mjs` verde.

**Limites honestos.** O tempo continua sendo, na maior parte, o da IA da pessoa respondendo — parte maior reduz chamadas e overhead, não faz milagre; 386 línguas continua sendo o livro 386 vezes em tempo e tokens. app.js segue grande (237 KB): fatiar o monolito é trabalho futuro com teste de campo no meio. Validação em Android real e com chave real continua sendo do autor/comunidade; falha nova entra aqui com aparelho, o que apertou e o que aconteceu. Próximo passo: teste de campo da tela única.

**EN.** Field failure in the author's words: slow translation, complex site; "everything on one screen, you drop the file and the translated book comes out"; 386 languages took very long; still on page 30 after a long time; school and preview "don't work"; only the delirious-AIs bar worked — staging worked, work didn't; Hebrew/RTL must be real; the site is his book method; the core is "extract all the text and put it back in place". Measured before: 517,971 B opening (258,722 B gzip) plus YouTube, and the service worker precaching ~3.46 MB of JS+dictionaries on install. After: one screen (file, key(s), language, one button; everything else behind "More options"/"More"), covers/music/SW-full-precache off the critical path, adaptive parts (~20k chars, max 10 pages: 100 sparse pages 20→10 calls, typical 20→15), leaner prompt with chunk-only glossary, verify-fix only for serious issues with parallel fixes and an explicit "teacher didn't need to fix anything" message, repeated chunks translated once, 2 languages at a time with the same total in-flight calls, honest page/ETA/where-it-waits status, preview fixed (progress no longer re-renders the screen away), mobile template in own code with logical RTL properties. Opening after: 304,040 B (96,834 B gzip). Simulated multi: 162 ms → 81 ms. `node ci-local.mjs` green. Honest limit: most of the time is still the person's AI answering; 386 languages is still the book 386 times.

**Decisões do autor na mesma rodada (valem nos dois branches).** (1) Escola fora do Tradutor, Sala separada intacta: removidos conector, segunda chave/professora, escola por língua e extra na estimativa; fica uma chave só, auditoria e correção local (e a mesma IA só no problema sério). (2) Mais de uma chave opcional como reserva: chave reserva com empresa detectada pelo formato, só na aba, entra só no limite (429) — sem escola/professora. (3) Minetest/voxel/partida/delírio/Golly/stream/IA Labs jogo fora do Tradutor (código removido, módulos fora do SW); Sala/Minecraft/Minetest separados intactos. (4) Sem chave pública: em site estático ela ficaria visível no código, copiável por qualquer um, a conta estouraria o limite e seria banida — quem não tem chave usa tutorial de chave grátis, exemplo sem chave, prompt para colar na IA que já usa, ou Ollama local; dito em uma frase na tela, sem poluir. (5) Núcleo: página inicial mínima (arquivo, língua, chaves, botão) + janela de progresso (etapa simples, página X/Y, ETA honesto, parar, fim baixar); todo o resto é supérfluo e só mora em Mais opções, sem competir nem pesar. Abertura final medida na main: 275.914 B (app.js 237.067 → ~211 KB com os cortes). **EN.** Author decisions, both branches: school removed from the translator (Sala stays separate), optional reserve key for rate limits, Minetest/voxel/match/delirium/Golly/stream/game IA Labs removed, no public key (visible/copyable on a static site, quota would blow and the account get banned — free-key tutorial, no-key example, paste-prompt or local Ollama instead), core = minimal home screen + progress window, everything else superfluous behind More options.

**Definição do produto (autor):** tela única com 4 coisas — PDF, carga de treinamento (referências/glossário/pares bilíngues, fonte dos termos), chaves e língua/botão. A qualidade vem da carga: termo copiado da referência, transliteração quando a língua pede, uniformização — parecendo profissional por causa da carga de teste. / **Product definition:** one screen, 4 things — PDF, training load (references/glossary/bilingual pairs, the term source), keys, language/button; quality comes from the load.

**Carga ou comunidade:** sem carga da pessoa, fontes abertas (SRD/glossário público/Wikipédia) abaixo do livro oficial e da referência dela, procedência dita, sem login/paywall/livro protegido. / **Load or community:** open sources below the official book and the person's references, provenance stated, no login/paywall/protected book.

## 08/12/2026 — Site novo básico: assistente é a tela principal (labs48)

**Problema (duas falhas de campo, palavras do Gustavo):** primeiro “o 1.0 e o outro demoram muito tempo pra traduzir tudo, o site tá muito complexo”; depois do retrabalho, “Não funcionou, nem tem onde adicionar o arquivo, vamos deixar todas essas funções de lado, e pensar no básico, a tradução. Nem que tire o voxel, minetest e todas as outras coisas do site e apareça com um site novo com um tradutor de livro em 1 clique.” Causa: a página inicial era uma casca de diálogo e o formulário só aparecia depois de carregar `assets/app.js` (212 KB) e renderizar — no Android dele, nem o botão de arquivo aparecia em 2 segundos. Decisões dele na sequência: “O importante é o livro traduzido em 1 clique, com a opção de traduzir para várias línguas”; “Consegue colocar um assistente ali?”; “Assistente é a tela principal”; “Com qualidade profissional e texto selecionável”.

**Decisão:** site principal novo e básico. O assistente conduz em conversa simples (bolhas, sem personagem ocupando a tela): pede o livro com botão de adicionar visível, pede a carga de treinamento opcional, pede a chave, pergunta a língua ou várias línguas com estimativa antes, um botão Traduzir, progresso explicado (etapa, página, parar), entrega o download. Respostas do assistente são locais e prontas (`nextStep` em `assets/basico.js`), sem gastar chave — a chave só traduz. Fora da página: voxel, Minetest, delírio, escola, visual novel, música competindo, rodapé grande, Mais opções inchado. Nada foi apagado: o resto continua no branch `experimental`/histórico e nos módulos do repo; o site principal é só o tradutor básico. Alternativas descartadas: consertar a renderização do app.js gigante (a complexidade era o problema, não um bug só); chave pública (visível no código, copiável, conta estoura — decisão anterior mantida).

**Como funciona:** `index.html` novo (6,6 KB) com o formulário em HTML puro — arquivo, carga, chave, língua, várias línguas e Traduzir visíveis sem JavaScript e sem rolar. `assets/basico.js` (12,5 KB) liga os controles e só importa o motor (`api.js`) ao adicionar o livro ou traduzir. Ao adicionar, extrai uma vez só: a extração serve pra estimativa de tokens (faixa por língua e total, `estimateTokens`) e pra tradução, sem extrair de novo. Núcleo nas palavras dele: extrair todo o texto, traduzir por partes com o glossário da carga de treinamento uniformizado, colocar de volta no lugar página por página (`exportPdfBook`/`layout.js`), baixar. Várias línguas: extração e glossário reaproveitados, um PDF por língua num ZIP, falha numa não mata as outras e vai no relatório. PDF final com texto de verdade selecionável/copiável, nunca página virando imagem. Service worker com CORE enxuto (index + basico + providers); versão `labs48` em tudo pra furar cache.

**Testes:** `tests/basico-assistente.test.mjs` novo — controles no HTML estático, supérfluos ausentes, medição de layout Android 360×740 = 730px de 740 (medição calculada do CSS, sem navegador aqui — não é screenshot), `nextStep`/`validateBasic`/estimativa, e ponta a ponta simulado com IA falsa gerando PDF de verdade (1.371 bytes): extração de texto do PDF gerado com PyMuPDF devolveu “Capítulo Um / O herói Experiente entra na vila com calma. / 1”, zero imagens na página — texto selecionável provado, glossário da carga respeitado (“Experiente”, nunca “Calejado”). Servido local: index e basico HTTP 200. `node ci-local.mjs` verde.

**Limites honestos:** sem navegador neste ambiente, a prova da primeira tela é medição, não screenshot; o teste no Android real continua sendo do Gustavo/comunidade. Livro escaneado sem texto pede OCR (fora do básico, está no experimental). Carga em PDF só vira glossário se tiver termos reconhecíveis; sem carga, traduz sem glossário e a tela não promete o que não tem. Tempo continua dependendo da IA da pessoa.

**Próximo passo:** Gustavo testar no Android: abrir, ver o botão de arquivo em 2 segundos, livro pequeno + chave, baixar. Falha entra aqui com aparelho/o que apertou/o que aconteceu.

*EN: New basic site — the assistant is the main screen. Two field failures (too complex/slow; then not even a visible file button on Android) led to a static-HTML first screen (book, training load, key, language or many languages with estimate, one Translate button), local canned assistant replies that never spend the key, selectable-text PDF laid out page by page with the training-load glossary uniformized. Everything else stays in the experimental branch/history. Layout measured 730/740px at 360×740 (calculated, no browser here); simulated end-to-end PDF text extraction proved selectable text, zero page images. Real-Android test remains Gustavo/community.*

**Forma final (mesmo dia, decisão do Gustavo):** “Então que no final o site vira uma ia assistente rodando num terminal?” Sim: assistente em janela de terminal simples e legível no Android — ele escreve o próximo passo (`assistente>`), a pessoa responde com botão/arquivo/chave/língua, progresso aparece linha a linha com logs reais (últimas 6 linhas), download no fim. Terminal bonito sem virar enfeite: fonte mono legível, toque grande, contraste alto, controles dentro das mensagens. EN: final form is an assistant running in a simple readable terminal window; real progress logs line by line, download at the end.

**O que mais entra em 1 clique (mesmo dia):** Gustavo: “Aí você vê o que mais eles consegue traduzir nesse negócio em 1 clique”. O assistente detecta o arquivo (`detectKind`) e traduz pelo motor de cada tipo: **livro PDF** (extrai, glossário da carga, recoloca página por página, PDF com texto selecionável); **mangá/comics CBZ/ZIP/imagens** (OCR dos balões no aparelho, tradução, desenho de volta, CBZ — onomatopeia intacta com nota; limite: OCR erra em scan ruim e a estimativa só existe depois do OCR); **legenda SRT/VTT/ASS** (tempos intactos, mesmo formato; limite: fala longa é relatada); **texto/Markdown** (mesmo motor, saída no mesmo formato). Várias línguas vale pra todos: ZIP com um arquivo por língua. O que não der, ele diz na hora em uma frase (“Esse arquivo eu não traduzo em 1 clique…”), sem fingir. EN: one-click also covers manga CBZ/images, subtitles and text/Markdown, detected from the file; unsupported files are refused in one honest sentence.

**CD no fundo e música rolando (mesmo dia):** Gustavo: “Aí no fundo do site coloca um cd da banda de cada vez e a música rolando no fundo”. Fundo com uma capa de CD da Rubik's Cube Human Rights de cada vez (gira a cada 8s, pausa com aba escondida, opacidade baixa), texto sempre com fundo opaco legível por cima, um player só (YouTube, últimos álbuns, faixa <2min pulada), música não para ao clicar, ON/OFF discreto no rodapé com escolha guardada, capas/música fora do caminho crítico (idle) pra abertura continuar leve. EN: one band CD cover at a time in the background, music rolling, single player, discreet ON/OFF, off the critical path.

## 08/12/2026 — Lista de chaves e as 386 línguas no site básico (labs49)

**Pedido (Gustavo):** “Agora coloca a opção para colocar mais de uma chave. O cara adiciona a chave. Aperta o botão do lado e aparece uma lista de chaves. Tem gente que tem várias ias.” E: “E a opção das 386 línguas”.

**Decisão:** no site básico (assistente em terminal), campo de chave com botão **+ outra chave** do lado. Apertando, aparece a lista: cada linha é uma chave com a empresa detectada pelo formato (`keyEntry`/`collectKeys` em `assets/basico.js`, detecção local de `providers.js`, sem sondar empresa nenhuma), botão **tirar** por linha, lista recolhida quando só há uma chave. Tudo só na aba, nunca guardado (sem localStorage/IndexedDB/URL). A primeira chave é a principal; as outras são reserva por limite — sem escola/professora (decisão anterior mantida). Alternativas descartadas: seletor de empresa (o formato já diz), guardar chaves no aparelho (risco sem ganho), rodízio por parte em cada motor separado (duplicaria a regra).

**Como funciona:** o rodízio mora na chamada única (`translateWithProvider` em `assets/api.js`): se a principal estoura o limite (429 depois dos retries), a mesma chamada gira pra próxima chave da lista, isolada — modelo/endpoint/Project ID da anterior nunca vão junto (`providerCallOptions` só passa `alternates` na chamada principal; professora/outra IA não herda as chaves). Erro que não é limite (chave recusada, bloqueio, corte) não gira: girar gastaria à toa. Como livro, mangá, legenda e texto passam pela mesma chamada, todos giram igual. `keyOptions` monta principal + reservas; `validateKeys` aponta a chave errada pelo número (“Não reconheci a chave 2…”).

**386 línguas:** a caixinha virou “Várias línguas de uma vez — são 386”, visível na tela principal, sem menu escondido. Ao abrir, carrega o catálogo (`assets/multilingue.js`, 386 contadas, 37 do projeto no topo) sob demanda — primeira tela continua leve. Lista com busca sem acento, teto de 80 linhas desenhadas pra não travar o Android, **Marcar todas (386)** marca as 386 de verdade (mesmo fora da busca) e **Nenhuma** limpa. Aviso em uma frase na tela: “386 línguas = o livro 386 vezes, em tempo e em tokens”, com estimativa de tokens (faixa por língua e total) e de tempo (`estimateTime`: partes de ~20 mil caracteres, 2 por vez, 20s–1min por chamada — ordem de grandeza, o tempo de verdade é o da IA da pessoa) antes de gastar a chave. Sai ZIP, um arquivo por língua, falha numa não mata as outras.

**Testes:** `tests/basico-assistente.test.mjs` ampliado — controles novos no HTML estático, empresa detectada por chave (Gemini/Claude), validação apontando a chave 2, catálogo = 386 com busca achando guarani/hebraico, estimativa de tempo escalando, rodízio simulado com 2 chaves falsas (429 na primeira, segunda traduz; sequência de chaves provada) e erro 401 sem girar. `node ci-local.mjs` verde; versão `labs49` em tudo pra furar cache.

**Limites honestos:** tempo estimado é faixa grosseira, não promessa; qualidade nas línguas pequenas varia com a IA da pessoa e sem revisão de falante é experimental; 386 línguas de livro grande continua sendo o livro 386 vezes em tokens — a estimativa está lá pra pessoa decidir antes. Teste no Android real continua do Gustavo/comunidade.

*EN: key list + 386 languages on the basic site. "+ another key" button beside the key field opens a list, each key with provider detected from format, removable one by one, tab-only, never stored; rotation lives in the single provider call (429 → next key, isolated config; non-limit errors don't rotate), so book/manga/subtitles/text all rotate alike, no school/teacher. "Many languages — 386" is visible on the main screen; catalog loads on demand, search, 80-row render cap, mark-all marks all 386, one-sentence warning (386 languages = the book 386 times) with token and time estimates before spending the key. Simulated rotation test with two fake keys; CI green; labs49.*

**Mais de um arquivo (mesmo dia, labs49):** Gustavo: “E a opção para mais de um arquivo, em baixo do item que ele adicionou a coisa deveria ficar”. Adicionou, fica listado embaixo do item com nome e **remover**; dá pra adicionar outro em seguida (o campo limpa pra aceitar até o mesmo arquivo de novo). Vale pra livro e pra carga de treinamento — glossários de todas as cargas juntos, sem termo repetido (`mergeGlossaries`). Fila simples arquivo × língua, um por um (`runQueue`), falha num não mata os outros e vai no relatório, sem regastar o que terminou. No fim: download de cada um listado embaixo e botão de baixar tudo num ZIP; um arquivo só continua download direto. Vários mangás/imagens juntos seguem sendo um mangá só (páginas). Estimativa soma os caracteres de todos os arquivos. Teste simulado da fila (ordem, falha isolada) e da junção de glossários. EN: multiple files listed under each item with name/remove, add another right after, simple sequential queue for books and training loads, per-file downloads plus one ZIP.

**Minetest/escola estacionados (decisão do Gustavo, 08/12/2026):** parar completamente com Minetest/escola se não adiciona nada nas traduções. Não gastar processamento nisso; foco total no tradutor básico em 1 clique. O que existe fica guardado (Sala separada, branch experimental, histórico) sem apagar nada — só não entra no caminho nem consome rodada. EN: Minetest/school parked by author's decision; no processing spent on them, full focus on the basic one-click translator; existing work preserved, not deleted.

## 08/12/2026 — Parar na hora e fechar a aba sem perder (labs51)

**Falha de campo (Gustavo):** “Aqui eu mando parar e ele não para”. Causas achadas no código: (1) lote de mangá e de legenda engolia o abort no `catch` e seguia pros próximos lotes gastando chave; (2) OCR página a página sem conferir o sinal; (3) espera de retry do 429 dormia até 30s sem ouvir o Parar; (4) extração do PDF sem sinal; (5) fila perdia o que já tinha terminado ao abortar. Correções: abort relançado em mangá/legenda, sinal conferido entre páginas/lotes/partes/arquivos, `abortableSleep`, extração com sinal, botão Parar mostra “Parado.” na hora, fila devolve o pronto no erro e a tela lista pra baixar. Retomada sem regastar: saída pronta fica em cache na aba e parte traduzida entra pronta no projeto (motor pula). De quebra, bug real: `legendas.js` usava `isSubtitleFile` sem importar — legenda quebrava; import corrigido. Teste simulado com chamada longa: abortou em ~50ms, 1 chamada só, fila e legenda pararam sem gastar os próximos.

**Fechar a aba sem perder (Gustavo):** “Tem que dar um jeito que quando a pessoa fecha a aba ele não perde a tradução”. Progresso guardado no aparelho (IndexedDB `tradutor-basico`): arquivos/línguas prontos, partes traduzidas do livro em andamento, glossário e ponto de retomada, salvo durante a tradução (a cada ~5s) e ao fim de cada arquivo. Ao reabrir, o assistente avisa que achou tradução guardada e oferece continuar: mesmo livro + chave colada de novo + Traduzir, sem regastar o pronto. **Chave nunca guardada** (snapshot sem campo de chave, provado em teste). Aviso honesto de espaço na tela (quantos prontos, ~MB, alerta acima de 50 MB) e botão **Apagar o guardado**. Limite honesto: o arquivo original não fica guardado — a pessoa adiciona o mesmo livro de novo; limpar dados do navegador apaga o guardado. Teste simulado fechando/reabrindo o estado (snapshot → restore) e retomada com zero chamadas à IA na parte pronta.

*EN: stop must stop now (manga/subtitle batches were swallowing abort, OCR/retry-sleep/extraction ignored the signal, queue lost finished work — all fixed, simulated long-call abort test), and closing the tab must not lose the translation (IndexedDB progress: finished files/languages, translated parts, glossary, resume point; key never stored; honest space warning and delete button; simulated close/reopen test with zero re-spend).*

## 08/12/2026 — Estimativa de quanto gasta cada coisa, ETA e assim por diante (labs51)

**Pedido (Gustavo):** “Tem que adicionar a estimativa de quanto gasta cada coisa, eta e assim por diante”.

**Problema:** no site básico a estimativa só aparecia dentro do menu de várias línguas, somando todos os arquivos num número só — quem traduzia um arquivo pra uma língua não via quanto ia gastar antes, e durante a tradução não havia gasto nem ETA, só etapa e página. Preço em dinheiro não era mencionado: silêncio pode parecer grátis.

**Decisão:** estimativa visível antes de gastar, por coisa. Linha-resumo sempre na tela da língua (total em faixa de tokens, tempo, preço desconhecido) e detalhe recolhido em “Quanto gasta cada coisa?” — primeira tela continua KISS, sem parede de números. Alternativas descartadas: número único “exato” (tokenização varia por língua/modelo; faixa é honesta), preço chutado por empresa (tabela datada `MODEL_PRICES` está vazia em `assets/api.js`; preço inventado é pior que ausente), estimativa só no multilíngue (era o problema).

**Como funciona:** `estimateBreakdown(files, languages)` em `assets/basico.js` devolve, por arquivo, tokens por língua e total nas N línguas e tempo (`estimateTokens`: entrada+saída em faixa por caracteres; `estimateTime`: partes de ~20 mil caracteres, 2 por vez, 20s–1min por chamada), mais total geral e `price: {known:false, asOf:'2026-12-07'}` — mesma data da tabela do motor. `estimateLines` monta as linhas em linguagem simples (pt, com a frase do preço também em en, ritual 1.1): arquivo, total arquivo×língua, preço desconhecido dito. Mangá sem OCR: linha diz que a estimativa vem depois do OCR, sem número fingido. Atualiza ao adicionar/remover arquivo, trocar língua e marcar línguas. Durante a tradução, `liveEta` calcula pelo ritmo real: progresso global (arquivo atual + fração dele sobre o total de trabalhos), gasto estimado até agora e quanto falta proporcionais à faixa total, ETA = tempo ido ÷ fração × restante, só com amostra mínima (≥5% e ≥3s; antes disso “ETA estimando…”, sem fingir). A linha do terminal junta página X/Y (já existia), gasto, falta, ETA e tempo já ido. Honestidade: gasto durante é estimado pelo progresso, não medido da fatura da empresa — a chamada devolve texto, não usage; dito “≈” na tela.

**Testes:** `tests/basico-assistente.test.mjs` ampliado — 2 arquivos × 3 línguas: por arquivo × línguas, total somando arquivos, tempo somando, preço desconhecido com data, linhas por arquivo/total/preço, mangá sem OCR sem número, `liveEta` (60s em 25% → gasto/falta proporcionais e ETA 180s; sem amostra, ETA null), controles no HTML. Teto de tamanho do `basico.js` no teste subiu 30→34 KB com a função nova (gzip ~10 KB, medido); index continua <9 KB. `node ci-local.mjs` verde; versão `labs51` em tudo pra furar cache.

**Limites honestos:** faixa de tokens e tempo são ordem de grandeza — língua densa, modelo lento ou limite da empresa mudam o real; preço continua desconhecido até a tabela datada ter preço conferido por modelo. Teste no Android real continua do Gustavo/comunidade.

*EN: per-thing estimate + ETA. Before spending: summary line always visible (total token range, time, price unknown) plus collapsed “how much does each thing cost?” detail per file, per language and total; money price is unknown in the dated 2026-12-07 table and said on screen, never invented; manga estimate only after OCR. While translating: estimated spent so far, remaining, ETA from real pace (only with a minimum sample) and elapsed time beside page X/Y in the assistant terminal. Simulated tests prove breakdown math and ETA; CI green; labs51.*

## 08/12/2026 — Salvar as chaves neste aparelho, ligado por padrão (labs52)

**Pedido e correção (Gustavo):** “Agora coloca a opção de salvar as chaves”. A primeira forma pensada era desligado por padrão; ele corrigiu: salvar **ligado por padrão** — “eles vão voltar no site e gritar comigo”. Ou seja, a pessoa volta no site esperando continuar de onde parou, e colar a chave de novo a cada visita é atrito que vira reclamação. Decisão dele registrada como decisão de produto, com o risco dito na tela, não escondido.

**Problema:** até o labs51 a chave vivia só na aba. Fechar a aba não perdia a tradução (progresso no IndexedDB), mas obrigava a colar todas as chaves de novo — com várias IAs, várias colagens. Segurança máxima, uso chato.

**Decisão:** caixinha **“Salvar as chaves neste aparelho”** já marcada na tela principal, junto da lista de chaves. Aviso em uma frase visível, sem letra miúda: “Quem abrir este navegador pode usar a chave salva; desliga ou apaga quando quiser” (pt, com a mesma frase em en — ritual 1.1, tradução total no fechamento). Botão **Apagar chaves salvas** aparece quando há chave salva. Desligar a caixinha apaga as salvas na hora (as da aba continuam valendo até fechar). Alternativas descartadas: desligado por padrão (corrigido pelo autor, acima); salvar no servidor/conta (chave da pessoa não sai do aparelho, nunca); criptografar com senha da pessoa (mais uma senha pra esquecer, atrito que ele acabou de recusar — quem tem o aparelho desbloqueado lê o navegador de qualquer jeito, e a tela diz isso).

**Como funciona:** `serializeSavedKeys`/`parseSavedKeys`/`saveKeysTo`/`loadSavedKeys`/`eraseSavedKeys` em `assets/basico.js`, puros e testáveis com um storage falso. Grava em `localStorage` na chave `tradutor-chaves-salvas`, formato `{v:1, keys:[...]}` com os textos como a pessoa colou (prefixo de empresa forçado continua valendo). Digitar, adicionar ou tirar chave atualiza o guardado se a opção estiver ligada; desligada, `saveKeysTo` não grava nada — provado em teste. Ao reabrir, a primeira chave volta no campo principal e as outras na lista, cada uma com a empresa detectada pelo formato (`keyEntry`, sem sondar empresa nenhuma). Dado corrompido ou de versão desconhecida é ignorado sem quebrar a tela. A chave nunca entra em URL, log, relatório, snapshot de progresso nem estatística; o único destino continua sendo a IA da própria chave. Textos que diziam “só nesta aba / chave nunca guardada” foram corrigidos na tela, no aviso do guardado, no roadmap e nos READMEs pt/en — promessa velha não fica no ar.

**Risco, dito sem rodeio:** chave salva é chave legível por quem abrir aquele navegador naquele aparelho, e por qualquer script que rode na origem do site. É o mesmo modelo de “lembrar de mim” dos sites comuns, com a diferença de que aqui é chave de API com gasto. Por isso o aviso fica na tela, o apagar é um toque, e em aparelho compartilhado a recomendação é desligar. Limpar os dados do navegador também apaga.

**Testes:** `tests/basico-assistente.test.mjs` ampliado com storage falso — desligado não grava nada nem com chave colada; ligado salva e “reabrir” (ler de novo) devolve a lista inteira com empresa detectada na restaurada; apagar remove; dado corrompido não inventa chave; controles novos no HTML estático com a caixinha marcada. Medição da primeira tela subiu pra 806px calculados em 360×740 (botão de arquivo continua no topo, visível em 2 segundos; Traduzir pede rolagem curta) — registrado, não escondido; tetos de tamanho do teste ajustados (index <10 KB, basico <36 KB). `node ci-local.mjs` verde; versão `labs52` em tudo pra furar cache.

**Limites honestos:** sem navegador neste ambiente, a volta das chaves ao reabrir está provada nas funções puras e no HTML, não num Android de verdade — teste de campo do Gustavo: colar chave, fechar, reabrir e ver a chave lá; apagar e reabrir e não ver. Chave salva não sincroniza entre aparelhos (de propósito).

*EN: save keys on this device, on by default by the author's decision ("they'll come back to the site and yell at me") — visible one-sentence warning (anyone opening this browser could use a saved key), turn off or "erase saved keys" removes them immediately, never server/URL/log/report/statistics, restored on reopen in the key list with provider detected from format. Pure save/load/erase functions tested with fake storage: off writes nothing, on saves and restores, erase removes, corrupted data invents nothing. Old "tab-only/never stored" promises corrected on screen, roadmap and pt/en READMEs. labs52.*

**O que acelera a leitura/tradução (mesma rodada, pergunta do Gustavo):** aplicado o que é real, sem prometer milagre — frase na tela: “Acelera: extraio uma vez, partes grandes, prompt só com termos do trecho, chaves em paralelo, trecho repetido reaproveitado. O tempo principal é o da sua IA.” Já existia: extração uma vez só servindo estimativa e tradução; partes adaptativas por caracteres; prompt só com termos presentes no trecho (`buildPrompt` filtra o glossário); trecho idêntico reaproveitado na mesma rodada. Novo: **várias chaves trabalhando em paralelo controlado em partes diferentes** (`keyPool` no motor: cada trabalhador usa uma chave, as outras são reserva no 429; antes as outras só entravam no limite), **memória de trecho repetido entre arquivos/línguas da sessão** (`translationCache` compartilhado, chaveado por língua+trecho), **modelo rápido quando a pessoa escolhe** (caixinha “Modelo rápido”, só onde o nome é conhecido — gpt-4.1-nano, llama-3.1-8b-instant etc.; Gemini já é flash-lite, nome nenhum inventado). Medido em teste simulado: 6 partes com 3 chaves e chamada de 60ms terminaram em ~125ms (sequencial seria ~360ms+); trecho repetido na segunda vez: 0 chamadas. EN: what actually speeds it up — extract once, large parts, prompt with only the excerpt's terms, keys in controlled parallel on different parts, repeated excerpts reused across files, optional fast model where the name is known; main time remains the person's AI.

**Dado de campo: “ainda está na página 20” (mesma rodada).** Diagnóstico com números do caminho atual: página típica de RPG ~1.200–2.800 caracteres; parte de 20 mil caracteres = 7–10 páginas por chamada; com só 2 partes em paralelo, “página 20” é a segunda leva — se cada chamada leva 1–3 min na IA da pessoa (saída de ~5 mil tokens), a tela fica parada na página 20 por minutos, e espera de retry de 429 (até 30s por tentativa, 2 retries) era invisível: parecia travado. Diagramação/prévia não eram o gargalo (diagrama no fim, prévia desligável); auditoria/correção só chama IA de novo em problema sério e já era paralela. Correção do gargalo principal: parte de **16 mil caracteres / até 8 páginas** (mais unidades, progresso anda, retry mais barato), **4 partes em paralelo** por padrão com teto controlado (1 chave ou várias), correção também em até 4, e **espera de limite visível no terminal** (“Esperando o limite da sua IA… pausa de ~Xs, nada se perdeu”) junto de página X/Y, parte X/Y, quantas em paralelo, gasto/falta e ETA pelo ritmo real. Antes/depois simulado: 6 partes × 60ms em 2 paralelo ≈ 180–240ms → 4 paralelo ≈ 120–125ms medidos; livro de 100 páginas típicas: 15 partes de 20 mil/2 por vez (8 levas) → 20 partes de 16 mil/4 por vez (5 levas). Limite honesto: se a IA da pessoa gera devagar ou limita RPM, 4 em paralelo pode bater no 429 — aí a espera aparece na tela e a chave reserva gira; o tempo principal continua sendo o da IA. EN: field data "still on page 20" — 20k-char parts (7–10 pages/call) with only 2 in parallel made progress look stuck, and 429 retry waits were invisible; fixed with 16k/8-page parts, 4 controlled parallel, visible rate-limit wait in the terminal with page/part/ETA.

## 08/12/2026 — Documento não se perde ao trocar de app ou dar F5 (labs53)

**Pedido (Gustavo):** “Se a pessoa mudar de página ou aplicativo no Android ela perde o documento, ou se der um f5”. Dado de campo direto: o progresso já era guardado (labs50), mas o **arquivo original não** — voltar pra aba significava readicionar o livro, e no Android trocar de aplicativo mata a aba com frequência. A promessa “fechar a aba não perde” estava incompleta.

**Problema:** o snapshot de progresso guardava prontos, partes traduzidas e glossário, mas não os bytes do documento nem da carga, nem o estado do formulário (língua, várias línguas marcadas, modelo rápido). Sem o original, retomar exigia a pessoa achar o arquivo de novo — atrito exatamente no aparelho onde o arquivo é mais difícil de achar.

**Decisão:** guardar tudo no aparelho (IndexedDB, banco `tradutor-basico`): arquivo(s) original(is), carga de treinamento, formulário, progresso e prontos, num snapshot versão 2 (`progressSnapshot`/`restoreSnapshot` em `assets/basico.js`; snapshot v1 antigo continua restaurando, sem documento). Salvar ao adicionar/remover arquivo ou referência, ao trocar língua/várias/rápido e ao sair da página (`visibilitychange` escondida + `pagehide`) — os dois eventos que o Android dispara ao trocar de aplicativo. Ao voltar, o assistente restaura as listas, o formulário e diz “Restaurei seu documento … Aperta Traduzir que continuo sem regastar”; a estimativa volta relendo o texto em segundo plano. Alternativas descartadas: guardar só o nome do arquivo (não restaura nada); `localStorage` (teto ~5 MB, livro não cabe; IndexedDB é o lugar de binário); servidor (documento da pessoa não sai do aparelho).

**Espaço e apagar, sem letra miúda:** o aviso do guardado mostra documento(s), referência(s), pronto(s) e MB, com alerta acima de 50 MB; se o navegador recusar por espaço cheio, a tela diz que não conseguiu guardar em vez de fingir. **Apagar o guardado** apaga documento e carga junto e limpa as listas. Chaves seguem a opção “Salvar as chaves neste aparelho”, ligada por padrão (labs52), guardadas à parte.

**Como funciona por dentro:** `fileRecord` lê os bytes uma vez (`WeakMap` por arquivo, sem reler a cada salvamento) e `fileFromRecord` reconstrói um `File` de verdade com nome/tipo/data; `cleanForm` valida o formulário restaurado (língua só se existir no seletor, códigos de língua deduplicados e com teto). `snapshotBytes` conta documento + carga + prontos pro aviso de espaço. Salvamento durante a tradução continua limitado por intervalo (2s) pra não pesar no Android; sair da página força salvar na hora.

**Testes:** `tests/basico-assistente.test.mjs` ampliado — snapshot completo (livro + carga + formulário + parte + glossário + pronto) vai e volta por `structuredClone` (o mesmo mecanismo do IndexedDB) e o original restaurado bate byte a byte; formulário limpo/deduplicado; espaço contando o documento; snapshot v1 restaura sem documento; versão desconhecida e registro sem dados não inventam arquivo; presença de `pagehide`/`visibilitychange` e das frases na tela. Tetos de tamanho do teste ajustados (index <9 KB — texto da dúvida enxugado pra caber, basico <44 KB) com a função nova — registrado. `node ci-local.mjs` verde; versão `labs53` em tudo pra furar cache.

**Limites honestos:** sem navegador neste ambiente, a restauração está provada nas funções puras e no snapshot, não num Android de verdade — teste de campo: adicionar livro, trocar de aplicativo, voltar e ver o documento lá; dar F5 idem; apagar o guardado e ver sumir. Livro gigante pode bater na cota do navegador: aí a tela avisa e o caminho é baixar o pronto e apagar o guardado. Limpar dados do navegador apaga o guardado (é o aparelho da pessoa, de propósito).

*EN: the document is not lost (labs53). Field report: switching page/app on Android or pressing F5 lost the document — progress was saved since labs50, but the original file was not. Now the whole workspace is stored on-device in IndexedDB (snapshot v2, v1 still restores): original file(s), training load, form state (language/many/fast), progress and finished outputs, saved on add/remove/change and on `visibilitychange`/`pagehide`; on return the assistant restores everything and offers to continue without re-spending. Honest space warning in MB, quota failure said on screen, “erase saved” removes the document too; keys follow the save-keys option, on by default. Simulated reload test proves byte-for-byte restore; real-Android field test remains Gustavo's.*

## 08/12/2026 — Provedores corporativos: Oracle, Azure, Bedrock, Vertex (labs55)

**Pedido (Gustavo):** “Colocou a Oracle também?”, depois “Tem que colocar isso. A Petrobrás tá de olho no aplicativo” e “Tem que colocar tudo que a Petrobrás e a Odebrecht iriam usar”. Contexto corporativo registrado como ele disse, sem inventar relação, parceria ou interesse confirmado de empresa nenhuma: é o critério dele — o que uma empresa grande usaria tem que caber.

**Verificação em fonte oficial antes de codar:** Oracle OCI Generative AI tem chave simples oficial (segredo `sk-...` no `Authorization`, diferente da chave IAM de par público/privado), endpoint OpenAI-compatível por região (`inference.generativeai.<região>.oci.oraclecloud.com/20231130/actions/v1/chat/completions`), chave na mesma região do modelo e permissão IAM no compartimento; modelo padrão `meta.llama-3.3-70b-instruct` do exemplo oficial. Azure OpenAI: chave no header `api-key`, endpoint do recurso + deployment + `api-version`. Amazon Bedrock: chave Bedrock oficial (bearer) no endpoint OpenAI-compatível `bedrock-runtime.<região>.amazonaws.com/openai/v1`, modelo `openai.gpt-oss-120b-1:0` do exemplo oficial. Google Vertex AI: endpoint OpenAI-compatível por projeto/local, autenticação OAuth do Google Cloud (token curto) — service-account JSON não entra no navegador. IBM Watson já existia. SAP Generative AI Hub: exige client id/secret + auth URL + base URL + resource group + deployment da instância, com troca OAuth de client credentials; colar client secret num site estático e depender de CORS do tenant não é caminho seguro nem simples — **não implementado, sem fingir**; o que precisaria: servidor da própria empresa fazendo a troca de token, ou a SAP oferecer chave simples com CORS. Quem usa SAP pode traduzir hoje com o provedor por trás do hub (Azure/Bedrock/Vertex) direto.

**Como ficou na tela (uma frase):** “Empresa: oracle:CHAVE, azure:RECURSO/DEPLOYMENT:CHAVE, bedrock:CHAVE, vertex:PROJETO/LOCAL:TOKEN.” Prefixo claro porque `sk-` pelado é ambíguo; região/local opcionais onde a empresa permite padrão dito (Oracle Chicago, Bedrock us-east-1). Chave segue “Salvar as chaves” ligado por padrão, só neste aparelho; preço em dinheiro continua desconhecido na tabela datada.

**Testes:** `tests/corporativos.test.mjs` + `tests/oracle-oci.test.mjs` — prefixo, endpoint, modelo, header `api-key` da Azure, região fora da lista oficial da Oracle caindo no padrão dito, `sk-` pelado sem chute. `node ci-local.mjs` verde; versão `labs55`.

**Limites honestos:** chave real e CORS de cada empresa no Android são teste de campo de quem tem a conta; token do Vertex expira (colar de novo); permissão IAM/policy de cada nuvem é da empresa da pessoa, o site não cria.

*EN: corporate providers (labs55) — Oracle OCI, Azure OpenAI, Amazon Bedrock and Google Vertex AI verified against each vendor's official docs and implemented with clear key prefixes (oracle:/azure:RESOURCE/DEPLOYMENT:/bedrock:/vertex:PROJECT/LOCATION:TOKEN), IBM Watson already existed; SAP Generative AI Hub not implemented and not faked (client-secret OAuth + tenant CORS needs the company's own server or a simple-key offering). Unknown money price stated; real-key/CORS field test remains with account holders.*

**Público corporativo/governo (mesma rodada):** Gustavo acrescentou British Petroleum e MI5 ao critério. Registrado como critério dele, sem inventar relação com BP/MI5 e sem função de vigilância nenhuma: é tradução com a chave da própria organização, documento no aparelho, chamada direta do navegador à nuvem que a organização já usa (Oracle/Azure/AWS/Google/IBM). Governo e empresa grande usam essas nuvens com IAM/policy própria — por isso permissão e região são da organização, e o site não pede segredo de servidor.

## 08/12/2026 — Revisão externa 4: 6 achados conferidos um a um (labs56)

**Método:** cada achado foi verificado no código atual antes de mexer — procede, palpite ou já tratado, com evidência. Resultado: os 6 procediam (um deles, o 3, só na metade interna; o 4 já estava tratado no `basico.js` e foi varrido no `app.js` inteiro). Nada de copiar correção cegamente: onde o trecho tinha mudado, a correção foi adaptada. Tela única KISS intacta, salvar chaves ligado por padrão intacto, manifesto intacto.

**1. Língua livre em escrita não-latina sumia em silêncio — procede.** `freeLanguage` em `assets/multilingue.js`: nome digitado sem `(código)` em escrita não-latina (ex.: ߒߞߏ, ꦧꦱꦗꦮ) gerava slug vazio e retornava `null` sem dizer nada — a pessoa escrevia a língua dela e o site fingia que não ouviu. Correção: `hashLang(nome)` — FNV-1a sobre o nome em NFC, código ASCII curto e determinístico (`x-<base36>`): mesmo nome, mesmo código em qualquer aparelho; nome diferente, código diferente. Prefixo `x-` diz que é âncora local, não código ISO oficial inventado; o nome legível continua mandando no prompt (`promptLanguageName` mostra nome + código) e o nome do arquivo sai ASCII. Alternativas descartadas: recusar com erro (a língua da pessoa não é erro); transliterar (inventaria grafia); código aleatório (quebraria retomada/seleção salva). `(código)` digitado e catálogo continuam mandando, como antes.

**2. Divisória do PDF único apagava acento — procede.** `asciiSafe` em `buildSinglePdf` fazia NFD e removia os diacríticos: "português" virava "portugues", travessão e ponto médio viravam `?`. Mas a Helvetica padrão do pdf-lib é WinAnsi — acento ela desenha. Correção: `winAnsiSafe` preserva WinAnsi (á, ç, ã, é, ñ, · ficam), com troca tipográfica antes do corte: —/– → `-`, aspas tipográficas → aspas retas, … → `...`, × → `x`; só o que sai do WinAnsi vira `?`. Vale pra divisória, relatório do fim e marcadores (`PDFString` com WinAnsi quando possível — nome legível em WinAnsi vai inteiro no marcador). Nome em escrita não-latina não vira mais `?????`: `buildSinglePdf` aceita `fontkit` + `unicodeFonts` opcionais (Noto via `cdn.js`, que o projeto já usava na diagramação — quem chama, `app.js`, só baixa quando algum nome sai do WinAnsi) e embute com subset **só quando a fonte cobre os caracteres de verdade** (`characterSet` do fontkit conferido caractere a caractere — Noto Sans não cobre CJK/javanês/nko, e desenhar tofu fingindo nome seria pior). Sem fonte ou sem cobertura, a divisória e o marcador ancoram no **código legível da língua**, o retorno traz `anchoredDividers` e a tela diz no log quais foram — limite dito, nome original continua no relatório e no ZIP. Fonte quebrada também cai pra âncora sem derrubar o PDF único (provado em teste com fontkit/fonte inválidos). Limite honesto: o caminho de embutir a Noto de verdade não foi exercitado neste ambiente (sem `@pdf-lib/fontkit` local); é o mesmo `registerFontkit` + `embedFont({subset:true})` já provado em `layout.js`, e a cobertura/fallback estão testados — campo confirma.

**3. "Mais opções" fechava a cada re-render — procede na metade interna.** O `<details>` externo de uploads já preservava (`state.uploadsOpen` + `ontoggle`, conferido), mas o "Mais opções: biblioteca, privacidade e acessibilidade" dentro de `renderUploads` era recriado fechado a cada render — buscar na biblioteca fechava o menu na cara da pessoa. E o mesmo valia pra todo `moreOptions` do `app.js`. Correção na raiz: `moreOptions` guarda aberto/fechado em `state.moreOpen` por rótulo (`d.open` restaurado ao recriar, `ontoggle` grava). `basico.js` conferido: os `<details>` de lá são HTML estático do `index.html`, sem re-render — padrão não existe lá, nada a corrigir.

**4. Cancelar o seletor de arquivo quebrava — procede no `app.js`, já tratado no `basico.js`.** Vários `onchange` liam `files[0]` sem guarda: cancelar caía no `catch` com erro sem sentido e re-renderizava; pior, o `videoInput` revogava a URL e removia o vídeo atual **antes** de olhar o arquivo — cancelar derrubava o vídeo que estava na tela. Correção: guarda `const file=input.files?.[0]; if(!file)return;` no começo de todos — os 5 citados (importar biblioteca, OCR mangá, legenda, Whisper, vídeo) e a varredura da mesma classe achou mais 8 (áudio do Aprender, importar grafo, leitor, projeto, anotações, memória, XLIFF/TMX/TBX, pack comunitário); não sobrou nenhum `files[0]` sem guarda no `app.js` (travado em teste). `ondrop` do mapa de balões: `Number('')`/texto estranho virava `NaN` e `splice(NaN,1)` apagava o balão errado — agora valida inteiro e faixa (`0 ≤ from < bubbles.length`, `from !== i`) antes de mexer. `basico.js` conferido: livro e carga já espalham `[...(files || [])]` — cancelar é lista vazia, sem quebra; sem `ondrop` lá.

**5. `basico.js` falhando deixava botão morto sem erro — procede.** O `index.html` carregava com `<script type="module" src=...>` puro: se o módulo falhasse (rede, cache velho, 404), a tela abria bonita e nada respondia, sem uma palavra. Correção: carregar via `import('./assets/basico.js?v=labs56').catch(...)` mostrando a mensagem em `#erro` ("Não carregou o tradutor: … Recarregue a página."). Primeira tela continua HTML puro visível sem JS (formulário vem antes do script), CSP já permitia inline, e o peso coube enxugando CSS/texto do próprio index (8.987 → 8.992 bytes; teto de 9.000 dos testes intacto, sem subir teto pra caber).

**6. `.file` sem `position:relative` — procede.** O input absoluto dentro do rótulo de arquivo ancorava no ancestral posicionado mais próximo (`main`), não no rótulo. Correção de uma linha: `.file{position:relative;...}`.

**Testes:** novo `tests/revisao-externa4.test.mjs` — hash determinístico e distinto por nome, prompt/arquivo com âncora, `(código)` e catálogo mandando; `winAnsiSafe` preservando acento e trocando tipografia; PDF único de verdade com pdf-lib local (divisória com acento, nome não-latino ancorado no código e dito em `anchoredDividers`, fonte inválida caindo pra âncora sem quebrar); `moreOpen` por rótulo e ausência do padrão no `basico.js`; nenhum `files[0]` sem guarda, vídeo guardando antes do `revokeObjectURL`, `ondrop` validando; `import().catch` com `#erro` e formulário antes do script; `.file` relativo. Nota de ambiente: com o pdf-lib copiado pra `/tmp`, o `pdf-unico-leve.test.mjs` antigo falha no lighten por falta do `/tmp/noise.jpg` (PDF minúsculo "comprimido" cresce) — pré-existente, sem relação com esta rodada; sem a cópia, ele pula a parte com pdf-lib como no CI. `node ci-local.mjs` verde; versão `labs56` coerente (index, basico, imports, SW deriva do `?v=` do registro).

**Limites honestos:** sem navegador neste ambiente — toggle de details, cancelar seletor e erro de carga estão provados no código/teste estático, não num Android de verdade; teste de campo: abrir Mais opções e buscar na biblioteca (não fecha), cancelar seletor de vídeo (vídeo fica), língua em escrita não-latina no campo livre (entra com código `x-...`), PDF único com português na divisória (acento no papel).

*EN: external review 4 (labs56) — all six findings verified in the real code before fixing. (1) Free language typed in a non-Latin script without (code) silently returned null; now a deterministic ASCII hash code (`x-<base36>`, FNV-1a over the NFC name) anchors it, readable name still leads the prompt. (2) Single-PDF dividers stripped accents via NFD; now WinAnsi is preserved (Helvetica draws accents), typographic punctuation mapped (—/– to -, curly quotes to straight, … to ..., × to x, · kept), bookmarks carry WinAnsi when possible, and non-Latin names embed the project's Noto Unicode font only when fontkit coverage proves it covers the characters — otherwise the divider/bookmark anchors on the readable language code, reported in `anchoredDividers` and logged, never `?????`. (3) Inner "More options" details closed on every re-render (outer uploads already preserved); open state now lives in `state.moreOpen` per label for every `moreOptions`; basico.js has only static HTML details, nothing to fix there. (4) Cancelling a file picker hit unguarded `files[0]` (video picker even revoked/removed the current video first); guards added to all 13 handlers in app.js, bubble-map `ondrop` validates integer/range; basico.js already spread files safely. (5) A failed basico.js left a dead button with no error; index now loads via `import().catch` showing the message in `#erro`, first screen still pure HTML, index stayed under the 9,000-byte test ceiling by trimming CSS/text. (6) `.file` gained `position:relative` so its absolute input anchors to the label. New tests in `tests/revisao-externa4.test.mjs`; CI green; real-Android field test remains Gustavo's/community's.*

## 08/12/2026 — Clicar Traduzir de novo não recomeça; botão Retomar (labs59)

**Falha de campo (Gustavo):** “Se eu clico em traduzir de novo ele para tudo e começa do começo, isso não pode acontecer, tem que guardar todas as páginas que leu” e “Tem que ter um botão de retomar a tradução”.

**Causa:** parte pronta só era guardada no fluxo do `onStage`, com gravação estrangulada a cada 2s — parte que terminava nessa janela podia não estar no aparelho ao parar/fechar; e o botão Traduzir ficava desabilitado durante, sem caminho claro de parar/continuar.

**Correção:** cada parte pronta grava na hora (`onPartDone` → `persistParts(true)`, transação IndexedDB confirmada), mescla `mergeSavedParts` onde vazio nunca apaga pronto, botão visível **“▶ Retomar a tradução — N página(s) guardadas, continuo de onde parou”** quando há páginas guardadas, clicar Traduzir durante vira **“⏸ Parar — o pronto fica guardado”** (para sem matar o pronto), e Traduzir do zero com guardado só com confirmação clara de apagar e regastar — cancelar não apaga nada. Assistente diz quantas páginas guardadas e de onde continua (`resumeLine`), inclusive ao parar e ao retomar.

**Teste:** `tests/retomada-paginas.test.mjs` — mescla sem apagar, contagem de páginas, parcial + clicar de novo com mensagem de retomada e parte pronta fora das chamadas, botão Retomar e confirmação do zero travados. `node ci-local.mjs` verde.

*EN: field failure — clicking Translate again restarted from scratch. Each finished part now persists immediately (confirmed IndexedDB transaction), merging never lets empty overwrite saved text, a visible “Resume translation” button shows saved pages and where it continues, clicking during a run stops without losing saved work, and starting from zero over saved pages requires explicit confirmation.*

## 08/12/2026 — Revisão externa labs59 conferida (labs60)

**Inventário dela:** multilingue.js e index.html lidos inteiros; api.js/app.js parciais; basico.js/providers.js/sw.js não abriram no leitor — ela não comentou o que não leu e não reescreveu arquivo truncado. Arquivo corrigido inteiro comparado por diff contra o nosso: só as 2 correções anunciadas (29 linhas de diff), nenhuma mudança escondida — por isso entrou; substituir às cegas, nunca.

**Achados, todos procedem:** (1) relatório do PDF único cortava linha em 110 caracteres — linha de estimativa/gasto perdia o final; agora quebra por palavra em 105 antes de paginar. (2) `coveredBy` checava glifo antes de NFC — nome NFD (macOS/iOS) caía fora da fonte Unicode; normaliza dentro da checagem. (3) `qaTranslation` piso fixo de 80 reprovava capa/título completo; piso proporcional ao corpo sem marcador quando original <320 caracteres, trecho longo continua exigindo. (4) `imageToPngBytes` sem guarda de pixels nulos — imagem inválida lançava e descartava arte/caixas/cores da página; retorna null e o resto da página fica.

**Teste dela:** mock errado em 2 pontos (`addPage(página)` e `characterSet` com caracteres em vez de codepoints do fontkit real) — corrigido o mock, não o código; mais 2 testes nossos (página curta, guarda de pixels). `tests/multilingue-labs60.test.mjs` 4/4.

**Sugestões:** CSV de divergências QA e hash SHA-256 da carga vão pro roadmap; mascaramento LGPD e TMX/TBX já estavam; SSO/SAP/colaboração/OCR pesado descartados como antes.

*EN: external review of labs59 verified against real code; her corrected file diffed clean (only the 2 announced fixes). All 4 findings held: report lines wrap instead of cutting at 110 chars, glyph coverage checks NFC, QA floor is proportional for short pages, invalid image returns null instead of dropping page art. Her test mock was wrong in 2 places — mock fixed, not code. CSV export and load hash to roadmap.*

**Velocidade (pontos da IA, medido/conferido):** já existia — dedup de bloco repetido com promessa partilhada + cache entre arquivos/línguas, 4 partes em paralelo com chaves em rodízio, 429 girando na hora pra reserva sem dormir, blocos de 16 mil caracteres, textOnly sem arte na carga/referência (saída PDF do livro precisa da arte, por isso lá extrai inteiro uma vez e reaproveita). Novo nesta rodada — QA sem rechamada em página curta/limpa (o piso de 80 forçava loop de correção em capa/título; no fixture do teste antigo, correção virou local com estimativa 0 chamada, antes 1 chamada de IA), cache de imagem repetida por objId entre páginas (logo/cabeçalho codifica uma vez, bytes partilhados contam uma vez no orçamento), prévia da primeira parte pronta no terminal sem esperar o livro inteiro.

## 08/12/2026 — EPUB e MOBI no site básico (labs61)

**Problema:** Gustavo escolheu saída EPUB pra Kindle/Kobo das sugestões da IA externa e acrescentou “Epub e mobi”. O motor completo já exportava os dois (`assets/exportar.js`), mas o site básico só entregava PDF.

**Decisão:** gerar EPUB e MOBI do mesmo documento diagramado, local, sem chamada extra de IA, junto do download (livro e texto; várias línguas ganham sufixo por língua e vão no ZIP). EPUB ganhou capa (primeira arte da primeira página, `cover-image` + página de capa), capítulos no sumário a partir dos títulos com âncora, metadados (título, criador, língua com código — hebraico vira `he`), texto refluível/selecionável e RTL (`dir=rtl`, progressão de página). MOBI continua PalmDB/PalmDOC/MOBI/EXTH em JS puro. Tela diz em uma frase que Kindle/Kobo novo prefere EPUB e MOBI é pro Kindle antigo. Alternativa de seletor de formato foi descartada: sair os três mantém 1 clique e KISS. Outras sugestões da IA (bilíngue, só onde deu alerta, memória da série, CSV QA+hash, ponte rápido/forte) foram pro roadmap pt/en.

**Implementação/testes:** `exportEpub` em `assets/exportar.js`, `exportEbooks` em `assets/api.js`, extras achatados na fila do `assets/basico.js`. Novo `tests/epub-mobi-basico.test.mjs`: mimetype primeiro e sem compressão (método 0 conferido no cabeçalho ZIP), container/OPF/nav/capa/capítulos/RTL hebraico, MOBI BOOK/MOBI/EXTH/EOF com texto recuperável, ligação no básico e frase na tela. Teto do basico subiu de 46.000 pra 47.000 bytes registrado (extras na fila); index continua <9.000 enxugando texto. Limite honesto: leitor real Kindle/Kobo e validação epubcheck são teste de campo/comunidade; estrutura conferida em teste local.

*EN: EPUB + MOBI beside the PDF in the basic site, generated locally from the same document with no extra AI call; EPUB cover/chapters/metadata/reflowable RTL, MOBI structure-validated in tests; new Kindle/Kobo prefers EPUB, stated on screen. Other external suggestions went to the roadmap.*

## 08/12/2026 — MOBI dava "erro de decodificação" no Android (labs62)

**Falha de campo (Gustavo, screenshot 17:19):** MOBI de teste gerado pelo site não abriu no aparelho: "Não é possível abrir o documento, erro de decodificação".

**Diagnóstico byte a byte** (arquivo de teste + especificação MobileRead Wiki/KindleUnpack, parser independente KindleUnpack via pacote `mobi` 0.4.1 instalado local — ele lia, o leitor do Android não): os 4 suspeitos da IA externa conferidos — (1) compressão declarada 1 (nenhuma) batia com o real, mas nenhum gerador canônico grava assim; (2) UTF-8 partido em 4096 sem trailing multibyte; (3) textLength/recordCount/firstNonBookIndex certos; (4) extraDataFlags 0 e headerLength/fullNameOffset/EXTH certos. A causa real estava na cauda do cabeçalho MOBI, deslocada 12 bytes: firstContentRecord=0 (devia 1), FCIS apontando pro registro de texto, FLIS=0xFFFFFFFF, drmFlags com first/last empacotados, FLIS/FCIS com valores deslocados e ordem trocada, nome completo sem os 2 nulos/alinhamento.

**Correção:** offsets canônicos (firstContent 176, FCIS 184, FLIS 192, extraDataFlags 226 uint16, NCX 228, relativos ao MOBI), compressão PalmDOC de verdade (tipo 2, LZ77 próprio em `palmdocCompress`), trailing multibyte (flag 1) quando UTF-8 cruza o bloco de 4096, FLIS 36 bytes e FCIS 44 nos valores fixos e nessa ordem, nome completo com 2 nulos e registro 0 alinhado a 4, lastContent = última imagem ou último texto.

**Teste que pegaria o erro:** `tests/epub-mobi-basico.test.mjs` agora trava cada offset canônico, descomprime PalmDOC tirando o trailing e confere textLength, e livro grande com UTF-8 cruzando bloco volta íntegro (400× "coração", sem �). KindleUnpack independente extrai o novo teste e o livro grande com acentos limpos. Novo `teste-mobi-kindle.mobi` gerado pro aparelho dele — abrir lá é o teste de campo que falta.

*EN: field failure — test MOBI failed to open on Android ("decoding error"). Byte-by-byte diagnosis against MobileRead/KindleUnpack spec (independent KindleUnpack parser installed locally read it; the Android reader did not): the MOBI header tail was shifted 12 bytes (firstContent=0, FCIS pointing at text, FLIS absent), FLIS/FCIS values shifted and swapped, full name missing terminator/alignment, uncompressed text with UTF-8 split at 4096 and no multibyte trailing entry. Fixed to canonical offsets, real PalmDOC compression (type 2), multibyte trailing entry, canonical FLIS/FCIS; structural test now locks every offset and round-trips a large UTF-8 book.*

## 08/12/2026 — Revisão externa “os três” conferida (labs63)

**O que ela mandou:** 5 arquivos — o pacote de correções duplicado (md5 igual, 2 cópias) com `basico.js` inteiro dentro, mais `providers.js`, `sw.js` e `exportar.js` soltos. Fechamento 1.1 e LGPD **não vieram**; TMX/TBX também não. Nada foi substituído às cegas: cada arquivo foi diffado contra o local.

**Achados que procediam e entraram:** (1) `.txt`/`.md` não retomava — `runOne` não carregava `savedParts`, não definia `currentProject`/`currentJobKey` nem persistia a cada parte; agora carrega, define e persiste em “conferida/com problema”. (2) Parar ignorava extras (EPUB+MOBI) e mantinha `#baixar` oculto, e `onStage('Parado.', 0)` zerava a barra e sobrescrevia a mensagem final; helper `renderOutputs` serve sucesso e parada, barra mantém o valor. (3) F5 + Retomar extraía o PDF duas vezes; `extractBookOnce` partilha a mesma Promise. (4) Chave só no campo “+ outra chave” era barrada porque a validação olhava só o 1º campo; vale a primeira chave coletada, e o assistente enxerga chave em qualquer campo. (5) Remover arquivo não limpava `savedParts`/`doneCache` dele; limpa pelo prefixo nome|tamanho. (6) `langSlug` deixava traço na ponta (`-he-.pdf`); apara e cai pra `lingua`. Multilíngue aguarda o catálogo antes de traduzir. (7) Oracle barrava região fora da lista fixa de 6 — `sa-saopaulo-1` (Brasil) caía em Chicago; qualquer região OCI válida entra, e oracle/bedrock/vertex aceitam `\d+` (ex.: `europe-west10`); URL local `HTTP://` detectada. (8) `CORE_ESSENTIAL` do SW não tinha os imports estáticos de `api.js` (zip/exportar/audiolivro/concordancia/srd/qualidade + interop), quebrando offline após instalação leve. (9) EPUB duplicava a capa na página 1 e aceitava label vazio no sumário; capa só na página de capa, label vazio vira “Página N”. (10) MOBI com título 100% não-latino (hebraico) gravava nome PalmDB vazio; fallback `Livro traduzido`, offsets canônicos do labs62 intactos. ZIP conferido: `createZip` grava tudo STORE (método 0), mimetype do EPUB primeiro e sem compressão.

**Erros da versão dela, corrigidos aqui e não aplicados:** `basico.js` usava `keyPool` sem desestruturar (ReferenceError em texto) e `allKeyRaws` antes da declaração; `providers.js` apagava o suporte a `gateway:` e comentários; `sw.js` era versão antiga (dicionários em caminho inexistente `assets/dicionario-*.js`, sem fontes/CDN completos, precache sequencial); `exportar.js` era outra versão menor (327×460 linhas, sem formatos/print atuais). Desses três só entraram as correções pontuais acima.

**Os três, estado honesto:** fechamento 1.1 entrou como rascunho/checklist em `docs/fechamento-1.1-checklist.md` — **não é fechamento**, só fecha quando o Gustavo disser “fechamos o produto”. TMX/TBX/XLIFF direto na carga de treinamento implementado aqui reaproveitando `assets/interop.js` (TBX vira glossário; TMX frase curta ≤120 vira termo travado). Mascaramento reversível LGPD continua pendente no roadmap — não foi entregue pela IA nem fingido aqui.

**Testes:** `tests/labs63-revisao.test.mjs` 6/6 (regiões, SW, retomada/chave/keyPool, TMX/TBX na carga, EPUB capa/label, MOBI hebraico) + `node ci-local.mjs` verde. Build interno labs63 em todos os imports.

*EN: external “all three” package verified file by file — duplicate correction pack plus loose providers/sw/exportar; closing doc and LGPD masking were not delivered. All listed findings held and were applied (text resume, stop keeping EPUB/MOBI extras and progress bar, single extraction after F5, key in secondary field, file removal clearing saved parts, langSlug trim, Oracle/Bedrock/Vertex regions incl. sa-saopaulo-1 and europe-west10, SW essential imports, EPUB cover/label, MOBI PalmDB name fallback). Her files had real errors (undefined keyPool, gateway support dropped, stale sw/exportar) — only pinpoint fixes taken. 1.1 closing is a draft checklist only; TMX/TBX training load implemented here via interop.js; LGPD masking remains roadmap.*
Teto do `basico.js` subiu de 47.000 pra 49.000 bytes nesta rodada (retomada de texto, renderOutputs, extração única, TMX/TBX na carga), registrado aqui como nas anteriores.

## 08/12/2026 — Para no meio e não retoma (labs64)

**Falha de campo (Gustavo, labs63):** “Nao está retomando” e “Ele para no meio”.

**Diagnóstico reproduzido em teste antes da correção:** (1) em `automateTranslation`, a primeira parte que falhava (trecho recusado, 429 depois dos retries, timeout) fazia os workers pararem de pegar partes novas — o livro parava no meio e as partes seguintes nunca eram tentadas; retomar batia na mesma parte e avançava só o que estava em voo. Fixture: parte 2 falha → partes 3–4 nunca chamadas. (2) A promessa rejeitada de um trecho ficava no cache de repetidos da sessão (`sessionCache`): retomar na mesma aba, sem F5, devolvia a mesma falha na hora sem chamar a IA. (3) Cada parte pronta regravava o snapshot inteiro no IndexedDB — livro, referências, prontos e partes — escrita pesada por parte no Android, com fila serializada atrasando; fechar/minimizar podia matar a aba antes de a gravação confirmar, e a retomada voltava sem as últimas páginas. (4) Timeout de 180s com 2 repetições = até ~9 min sem sinal numa parte, e a fase de conferência (`auditando`/`loop`) caía no ramo genérico do progresso, voltando a barra pra 18% sem dizer o que estava fazendo — parecia travado. Correção do loop também não persistia parte corrigida até o fim.

**Correção:** falha numa parte não trava o resto — workers seguem, no fim erro agregado diz quais partes faltam e que Retomar só chama essas; cache de repetidos apaga a promessa rejeitada; partes prontas gravam em registro leve próprio (`partes` no IndexedDB, só texto traduzido), restaurado por cima do snapshot quando mais novo, apagado junto no “apagar guardado”/do-zero/remover arquivo, e gravado também em `pagehide`/aba oculta; timeout 120s com no máximo 1 repetição por timeout (429/5xx mantêm retry); heartbeat de 5s diz “esperando a sua IA há Xs, não travou” após 20s sem progresso; fase de conferência anuncia e mantém a barra em 92–93%; parte corrigida no loop persiste na hora; `resumeMode` só cai depois da validação passar (chave corrigida não perde o Retomar). Teto do `basico.js` 49.000 → 51.000 bytes (gravação leve + heartbeat), registrado.

**Teste:** novo `tests/labs64-retomada-meio.test.mjs` — parte que falha não impede o resto, retomar na mesma sessão chama só a parte pendente (1 chamada), partes guardadas contam sem regastar, registro leve e heartbeat travados. `node ci-local.mjs` verde. Limite honesto: aba suspensa pelo Android continua podendo matar a chamada em voo; o pronto fica guardado e Retomar continua — validar no aparelho dele é o teste de campo. Pergunta exata se persistir: em que página/parte parou, qual mensagem apareceu na tela (erro vermelho ou só parou de andar) e se o botão “▶ Retomar” apareceu com quantas páginas.

*EN: field failure — translation stopped mid-book and would not resume. Reproduced: first failing part stopped workers from taking new parts; the rejected promise stayed in the session repeat-cache so resuming in the same tab failed instantly without calling the AI; each finished part rewrote the whole IndexedDB snapshot (book included), so closing/minimizing could kill the tab before commit; 180s timeout × retries looked frozen and the audit phase reset the bar. Fixed: per-part failures no longer block the rest (aggregated error lists missing parts), rejected cache entries are dropped, finished parts persist in a light dedicated record restored over the snapshot, timeout 120s with one timeout retry, waiting heartbeat, audit phase announced, fix-loop parts persist immediately, resume mode survives validation errors.*

## 08/12/2026 — Versão única labs65 (revisão da Grok)

**Problema:** a Grok leu os 9 raws e apontou inconsistência de cache-busting `labs44` × `labs64` — `multilingue.js` importando `idioma.js`/`api.js` com `?v=labs44` enquanto index/basico/api/exportar estavam em `labs64`, e o ROADMAP declarando build `labs44`. Propôs unificar voltando pra `labs44`.

**Conferência no código real:** os imports de `multilingue.js` já estavam em `labs64` — ela leu raw antigo (o mesmo padrão das revisões externas anteriores). Nenhum `?v=labsN` divergente existia em `assets/*.js`/`*.html`; o CI já tinha trava de versão única pra código. O divergente de verdade era a documentação de estado atual: README pt/en, `docs/README.md`, `docs/especificacao.md`, `docs/API.md`, `docs/AUDITORIA.md`, aviso do ritual neste diário e `desktop/README.md` declaravam build interno `labs44`, e o ROADMAP não tinha o build corrente no topo. Voltar pra `labs44` como ela propôs regrediria o cache de quem já está em `labs64` — alternativa descartada.

**Decisão/correção:** unificar pra frente, no build novo `labs65`: todos os `?v=labs64` de código viram `?v=labs65` (12 módulos + 3 HTML + testes que travam a versão corrente), declarações de estado atual atualizadas pra `labs65` (pt/en só, ritual mantido; os outros 35 READMEs intactos até o fechamento), ROADMAP ganha seção "Build atual (labs65)" no topo sem reescrever o histórico abaixo, CHANGELOG com entrada labs65. Pacotes desktop seguem `1.1.0+labs44` de verdade — os textos agora dizem isso explicitamente em vez de "pacotes e site na mesma versão", porque remontar pacote é do ritual de fechamento. Entradas históricas (diário, CHANGELOG antigo, rodadas do roadmap) não foram tocadas: são registro, não estado atual.

**Teste:** novo `tests/version-consistency.test.mjs` deriva a versão do `index.html` (sem número fixo no teste, pra não apodrecer no próximo build) e trava (1) todo `?v=labsN` em `assets/*.js` e `*.html` da raiz, (2) toda declaração de build atual nos docs pt/en listados, (3) build atual no topo do ROADMAP. O passo "versão única" do `ci-local.mjs` agora roda esse teste também — divergência futura de código ou de doc barra o CI. `node ci-local.mjs` verde. Limite honesto: READMEs nas outras 35 línguas seguem declarando o build da época deles até a tradução total do fechamento; teste de campo continua sendo o Android do Gustavo e a comunidade com chave real.

*EN: Grok flagged labs44 × labs64 cache-busting inconsistency and proposed reverting to labs44. Checked against real code: multilingue.js imports were already labs64 (stale raw on her side); no divergent ?v= existed in code and CI already locked that. The real divergence was current-state documentation declaring internal build labs44. Unified forward to new build labs65 across imports/SW/pt-en READMEs/current-state docs, roadmap current-build section on top, history untouched; desktop packages honestly stay 1.1.0+labs44 until closing. New tests/version-consistency.test.mjs derives the version from index.html and locks code + declared docs + roadmap top; ci-local version step runs it. Other 35 READMEs keep their era's build until the closing ritual's full translation.*

## 09/12/2026 — Estação Espacial, consenso medoide, pivotamento (1.1.20)

**Problema:** NLLB local, checkpoint, espelho ONU e OPFS existiam soltos; rede caindo no meio não chaveava pro local, e consenso/pivotamento não existiam. **Decisão:** opt-in explícito pros três, custo dito na tela (consenso até 3× só em parte crítica; pivotamento via inglês no prompt; local ~600 MB na 1ª vez), desligados por padrão — alternativa de ligar automático descartada (baixar 600 MB / gastar 3× sem a pessoa pedir é custo escondido). **Implementação:** `fillMissingLocally` preenche só parte sem tradução preservando marcador de página, marca `origin='local-nllb'`, checkpoint por parte via `onPartDone` + espelho OPFS atômico (`opfsCheckpoint`, ausência devolve false sem travar); sem chave ou `navigator.onLine===false` vai direto local, falha de rede/chave chaveia só o que falta, parar continua parando. `medoidConsensus` por n-gramas de caractere sem juiz pago; `iso6393Code`/`pivotPlan` com multiplicador declarado — lista ISO 639-3 inteira (~7.000) não embutida por peso, entra pelo código/nome livre sobre o catálogo de 386. Tetos: basico 75.500→80.000, index 10.100→10.400, registrados. **Testes:** `tests/estacao-espacial-consenso.test.mjs` + ci-local. **Limites:** qualidade local abaixo de IA grande (dito na tela); pivotamento é etapa mental no prompt, não duas chamadas separadas; campo Android pendente (cortar rede no meio com opt-in ligado, NLLB real).

*EN: opt-in Space Station hybrid (network failure/no key → local NLLB fills only missing parts, honest notice, OPFS checkpoint mirror), opt-in medoid consensus up to 3× on critical parts, opt-in ISO 639-3 pivoting via English in-prompt; 386 embedded, ~7,000 via free code. All off by default, costs declared.*

## 09/12/2026 — Enterprise/PTU, watsonx Granite por região, batch (1.1.21)

**Pedido (IA externa via Gustavo):** chaves corporativas/PTU (watsonx.ai, Granite, vazão reservada), sharding geográfico multi-datacenter e API de lote assíncrono — incorporar suporte real sem prometer vazão. **Conferência:** watsonx já existia (IAM token em memória, Project ID, Granite `ibm/granite-3-3-8b-instruct`) mas preso em us-south; pool/AIMD já existia com teto de varejo 4 em paralelo e AIMD 2→4; batch não existia. As afirmações de propaganda da IA (milhões de TPM, livro em 2 minutos, ZDR) são da conta/contrato da pessoa, não do site — não foram copiadas como promessa em tela, doc ou código. **Decisão/alternativas:** (1) enterprise como opt-in explícito desligado por padrão — ligar concorrência alta automático descartado (chave de varejo tomaria 429 em rajada e gastaria cota sem pedir); `enterprisePlan` puro e testável: sem ligar, plano idêntico ao anterior (teto 4, AIMD 2→4); ligado, teto 16, concorrência 8–16 conforme chaves, AIMD começa 4 e sobe até 16, 429 continua cortando pela metade com cooldown/jitter — PTU não elimina o freio, só sobe o teto. Métrica da rodada registra `enterprise` e `concurrency`; auditoria registra `enterprisePtu`. (2) Sharding sem código novo de distribuição: região entra na chave (`watson:eu-de:CHAVE`, lista fechada us-south/eu-de/eu-gb/jp-tok/au-syd/ca-tor, `watsonEndpoint` com fallback us-south, região fora da lista não se adivinha) e o pool work-stealing existente já distribui partes entre chaves — várias chaves, uma por região, é o sharding; endpoint por chave já fluía pelo `keyOptions`. (3) Batch honesto: `batchJsonl` exporta só parte sem tradução no formato de lote compatível com OpenAI (`custom_id parte-N`, prompt completo com glossário/cerca) e `parseBatchResults` lê o resultado (formato OpenAI batch ou simples); com enterprise ligado e parte faltando, sai `lote-batch.jsonl` junto. Não entrou envio automático de lote: formato e endpoint variam por provedor (watsonx tem o dele), upload de arquivo de lote pede credencial/endpoint da conta — caminho concreto é a pessoa mandar o JSONL no provedor dela e importar; fingir um endpoint universal seria código morto. Tetos registrados: index 10.400→10.600 (checkbox), basico 80.000→80.500 (formulário/auditoria/lote). **Testes:** novo `tests/enterprise-ptu-watsonx.test.mjs` (plano varejo intacto, enterprise teto/AIMD, região por chave/fallback/detecção, JSONL só do que falta + volta parseada com linha quebrada ignorada, checkbox desligado/sem promessa, formulário/auditoria) + `ci-local`. **Limites:** vazão/latência/ZDR são da conta enterprise da pessoa, nada medido aqui; região watsonx real e lote real no provedor pendem de chave corporativa de campo; CORS da IBM pode bloquear do navegador (erro já dito na tela desde antes).

*EN: 1.1.21 — enterprise/PTU support without throughput promises. watsonx already existed (IAM token, Project ID, Granite) pinned to us-south; pool/AIMD existed with a retail cap of 4. Added opt-in Enterprise/PTU (cap 16, AIMD 4→16, 429 still halves; off by default, recorded in metrics/audit), per-region watsonx keys (`watson:eu-de:KEY`, closed region list, us-south fallback) so multiple keys shard parts across datacenters through the existing pool, and batch JSONL export of missing parts with a result parser (no automatic batch submission — formats/endpoints are provider-specific).*

**Laudo/inspetor/validação (mesma rodada 1.1.21, pedido seguinte):** laudo pericial como documento de conferência gerado da auditoria real da rodada (`expertReport`, sai `laudo-pericial.md` no modo juramentado: método, entradas/saídas com SHA-256, métricas medidas, limites — primeira página diz que não é certidão TPIC e que hash prova integridade, não acerto da tradução; alternativa de laudo com estética de certidão descartada pelo risco jurídico já registrado). Inspetor de consenso (`consensusInspector`) sobre o medoide existente: placar de similaridade por candidato, eleito marcado, outlier = similaridade média >0,25 abaixo do eleito; registrado nas métricas da rodada (`consensus` com parte/eleito/placar) — inspeção é leitura do comitê, não juiz pago, e consenso parecido pode errar junto (dito no código). Página pública `validar.html`: arquivo + hash/JSON da auditoria/QR (aceita `#verify=`), SHA-256 via Web Crypto neste aparelho, resultado íntegro/divergente com os hashes lado a lado, zero rede (sem `fetch`, teste trava), CSP própria, link no rodapé da tela principal e entrada no shell offline completo do SW. Testes estendidos em `tests/enterprise-ptu-watsonx.test.mjs` (outlier do candidato divergente, laudo com hashes/limite, validar sem fetch/#verify/link/SW). Limite: validação confere bytes contra hash colado — quem cola hash de outra saída vê divergente, dito na página; campo Android pendente (escanear QR e validar arquivo real).

## 09/12/2026 — Pacote de banca / prova do Prof. Vizine (1.1.23)

**Pedido:** Gustavo — "tem que fazer o software ganhar a prova do André Vizine da pós-graduação". **Conferência:** já existiam roteiro de 5 min, painel de métricas medidas, testes de emboscada, consenso medoide opt-in com inspetor, laudo, QR forense, validar.html, espelho ONU, Estação Espacial e P2P. Dois problemas reais: (1) o roteiro estava defasado — ainda dizia "QR imagem é roadmap, P2P é roadmap", o que na banca viraria contradição com a tela; (2) ao montar o exemplo canônico de consenso (duas traduções convergentes do Artigo 40 do KZpP + uma alucinação "liberação do contrato de negócios"), o inspetor elegeu certo mas **não marcou o outlier**: placares 0,648/0,653/0,422, divergente 0,23 abaixo do eleito, limiar era 0,25. **Decisão/alternativas:** pacote único `docs/pacote-banca-vizine.md` em vez de espalhar em vários docs — tese em 30s, matemática do consenso como ela é (trigramas de caractere, Dice `2·Σmin/(Σa+Σb)`, placar = similaridade média, medoide = maior placar, outlier abaixo do eleito), parentesco honesto (família do consensus decoding/MBR, **não** agrupamento por consenso de partições nem semissupervisionado — alegar a área do professor sem ser verdade foi descartado), definição de cada métrica e do que ela não é, demo offline com escopo exato (shell/guardado/retomada/exportação/validação sem rede; tradução nova só com motor local já baixado, ~600 MB nunca baixar na banca), 12 emboscadas com resposta curta e onde prova, checklist de campo Android item a item, reprodutibilidade (commit por rodada, ci-local, auditoria). Documento de demo sintético ucraniano trabalhista (`docs/demo-banca-ucraniano.txt`, fictício dito na primeira linha, com догана/КЗпП/carimbo) pra não depender de documento real de ninguém. Limiar de outlier 0,25→0,15: separa o exemplo canônico (0,23) do par convergente (0,005) com margem dos dois lados; manter 0,25 e trocar o exemplo foi descartado — o exemplo é o caso real que a banca mostraria. **Testes:** novo `tests/pacote-banca-vizine.test.mjs` (seções do pacote, roteiro sem defasagem, demo rotulada sintética, alucinação vira outlier e não eleita) + `node ci-local.mjs`. **Limites:** pacote não substitui campo — checklist Android (QR com câmera real, modo avião, consenso com 2–3 chaves reais, espelho no aparelho) continua pendente e o próprio pacote manda dizer "não testado em campo" no item que não rodar; consenso continua opt-in com erro correlacionado possível, dito no pacote.

*EN: 1.1.23 — exam-board package for the postgraduate practical exam: one document with the 30-second thesis, the medoid consensus math as implemented (character trigrams, Dice similarity, mean score, outlier flag), honest kinship (consensus-decoding family, not cluster-ensemble partitioning or semi-supervised learning), exact metric definitions, offline demo scope, 12 ambush Q&As with proofs, Android field checklist, and a clearly-labeled synthetic Ukrainian labor demo document. Fixed two real findings: the 5-minute script still called QR/P2P roadmap, and the consensus outlier threshold (0.25) failed to flag the canonical hallucination example (0.23 below the winner) — calibrated to 0.15 with a locking test.*

**Pipeline heterogêneo (mesma rodada 1.1.23, pedido seguinte):** batedor, juiz reasoning, redator frontier, auditor Granite. Conferência: pool já roteava por tier/custo/latência e watsonx/Granite já existia, mas sem papel — reasoning e Granite gastavam igual a qualquer chave em parte narrativa. Implementação: `pipelineRole` classifica pelo modelo real da chave (watson/Granite=auditor; reasoner/r1/o1/o3/o4/qwq/thinking=juiz; tier strong=redator; resto=batedor), `rolePenalty` no checkout só com mais de uma chave (narrativa prefere batedor, crítica prefere redator, juiz/auditor reservados com penalidade), correção séria do `verifyFixLoop` prefere auditor/juiz do `keyPool` (sem eles, mesma IA, como antes), `pipelinePlan` e papel por chave nas métricas/`verifyFix.routing`. Alternativa de papéis fixos por posição da chave descartada: papel tem que seguir o modelo, não a ordem em que a pessoa colou. Limite: classificação é pelo nome do modelo/provedor — modelo renomeado pelo provedor pode cair no papel errado, e papel é preferência, não garantia de qualidade. Teste no `tests/pacote-banca-vizine.test.mjs`.

## 09/12/2026 — Preços de tokens + Êxodia 5 peças (1.1.23)

**Problema:** Gustavo — "tem que melhorar a estimativa dos preços dos tokens". Conferência: a estimativa existia (faixa de tokens, loop, multilíngue) mas `MODEL_PRICES` estava **vazia** desde a criação — toda tela dizia "preço desconhecido" pra qualquer chave, e o roteador de custo nunca pesava nada. **Fontes:** páginas oficiais abertas conferidas em 09/12/2026 (Google Gemini pricing, Anthropic pricing, OpenAI pricing, DeepSeek pricing, Groq pricing, Alibaba Model Studio billing). **Decisão/alternativas:** tabela em `assets/providers.js` (leve, a tela básica já importa; em `api.js` a tela não veria dinheiro sem carregar o motor) chaveada `provedor:modelo` — mesmo modelo custa diferente por empresa, chave só por modelo foi descartada. Entrada/saída/cache leitura/cache escrita/batch/pico/moeda/fonte/nota por linha; só entrou preço com fonte oficial consistente: Gemini 3.5 Flash-Lite 0,30/2,50 cache 0,03; Claude Sonnet 4.5 3/15 cache 0,30 escrita 3,75; GPT-4.1 mini 0,40/1,60 cache 0,10 e nano 0,10/0,40; DeepSeek chat/flash 0,15/0,60 cache 0,003 com pico 2× (01–04h e 06–10h UTC dias úteis) e v4-pro 0,66/1,98; Groq Llama 3.3 70B 0,59/0,79 sem cache publicado; Qwen-Plus 0,40/1,20 cache 0,08 (internacional, ≤256k, sem thinking — nota na linha). Fora, dito desconhecido: Mistral Small (fontes divergiam 0,10/0,30 × 0,20/0,60 pro alias latest), Grok-4 (fora da lista atual da xAI), NVIDIA/Cerebras/SambaNova/watsonx/Azure/Bedrock/Vertex/Oracle/OpenRouter (preço varia por conta/região/plano — chutar seria inventar). Ollama local = 0 por token dito (energia não entra). **Conta:** `priceFor` (injetado da pessoa vence, modelo vazio = padrão do provedor), faixa min/aprox/max, cache só da âncora estática repetida da 2ª parte em diante e só com preço de cache publicado, batch só quando pedido, máximo inclui pico DeepSeek. Tela básica: `estimateBreakdown(files, línguas, chaves)` mostra dinheiro com metade entrada/metade saída dito na linha, faixa entre chaves, atualiza ao colar chave/trocar rápido; chave desconhecida ou nenhuma = desconhecido como antes. Teto do basico 80.500→82.500 registrado. **Testes:** novo `tests/precos-tokens.test.mjs`; testes antigos que assumiam groq desconhecido passaram a nvidia desconhecido + groq conhecido; `ci-local` verde (regex de versão do CI virou genérica `1.1.N`).

**Êxodia (arquivo `ai_studio_code` enviado, conferido linha a linha):** classe `ExodiaOrchestrator` com batedor/juiz/redator/muralha IBM. Não rodava: `pool.obterChavePorTipo/obterFallback` e `despacharRequisicao` não existem; classificava pelo texto da chave (`k.includes('ibm')`, prefixo `r1-`) e por nomes de provedor que o site não usa (`watsonx`, `anthropic` — aqui é `watson`/`claude`); fixava ucraniano→português; mandava o trecho sem a cerca anti-injeção; `_auditarConformidade` era `console.log` alegando Zero Data Retention — chancela fingida, recusada; e a sequência batedor→juiz→redator→muralha gastaria até 4 chamadas por parte sem dizer custo. **O que entrou de real:** as 5 peças sobre os papéis que já roteiam desde a 1.1.22 — batedor, juiz, redator, muralha (auditor Granite/watsonx), operário (qualquer chave/fallback) — `exodiaPlan(keyPool)` nas métricas do pipeline dizendo `faltando` e `completo` só com as 5, chave única continua fazendo tudo; e a ideia boa do batedor (detectar litígio) sem gastar chamada: `isCriticalPart` local reconhece КЗпП/догана/звільнення/стаття/прогул/justa causa/artigo N e manda a parte pra rota crítica (redator/juiz reservado). **Limites:** preço é tabela datada, fatura real depende de plano/região/cache hit de verdade — campo Android com chave real e conferência na fatura pendente; Êxodia completo exige 4+ chaves de papéis diferentes, com menos peças o roteamento degrada dito, não fingido.

*EN: 1.1.23 — token prices for real. The estimate existed but MODEL_PRICES was empty, so every screen said "unknown price". Dated table (2026-12-09, official pricing pages) in providers.js keyed provider:model with input/output/cache/batch/peak/USD/source; only consistently sourced prices entered, divergent/off-list models stay honestly unknown. Cost range min/approx/max with cached static anchor from part 2 on, batch on request, DeepSeek peak in the max; basic screen shows money for known-model keys. Exodia file verified: undefined pool/dispatch methods, key-text classification, wrong provider names, hardcoded uk→pt, unfenced prompt and a console.log "ZDR audit" were rejected; the five pieces landed over the real pipeline roles (exodiaPlan states missing pieces) plus local litigation detection routing to critical parts with no extra call.*

## 09/12/2026 — validar.html Q-001/Q-002 (1.1.26)

**Problema:** revisão externa parcial (leu validar.html inteiro) achou dois problemas reais. Q-001: `file.arrayBuffer()` lia o arquivo inteiro pra RAM e clique repetido iniciava cálculos simultâneos — em Android com pouca memória, arquivo grande + toques repetidos pode derrubar a aba sem mensagem. Q-002: o resultado dizia "confere com o hash da auditoria. Nenhum byte mudou", mas a página não autentica a origem da referência (texto colado, JSON ou #verify=): quem cola o hash do próprio arquivo via correspondência atribuída a uma auditoria que a página nunca recebeu. **Decisão/alternativas:** a correção proposta era teto de 32 MiB — recusada como solução principal porque livro/PDF juramentado passa disso fácil e o validador existe justamente pra arquivo de saída grande; em vez disso SHA-256 incremental próprio (FIPS 180-4) lendo `file.slice` em blocos de 1 MiB, memória constante pra qualquer tamanho, progresso percentual acima de 4 MiB. Web Crypto (`crypto.subtle.digest`) não tem API incremental, por isso a implementação local — risco de erro de algoritmo mitigado por teste contra node:crypto em 0/1/55/56/57/63/64/65/119/120/128/100k/1MiB+37/3MiB+1 bytes (fronteiras de padding e de bloco). Guarda `calculando` + controles desabilitados até o `finally`. Q-002: texto de entrada e resultado reescritos — correspondência com a referência informada, orientação de obter o hash de fonte confiável separada do arquivo, sem autenticar origem; mantidos #verify=, JSON colado, múltiplos hashes e zero rede. De quebra, hash esperado só casa sequência de exatamente 64 hex (antes sequência maior era truncada nos primeiros 64). **Testes:** novo `tests/validar-q001-q002.test.mjs` (sem arrayBuffer inteiro, slice, guarda/finally, sem frase de procedência, zero fetch, SHA incremental = node:crypto, 65 hex não vira hash) + `ci-local`. **Limites:** SHA em JS é mais lento que Web Crypto em arquivo gigante (progresso dito, sem travar a tela entre blocos); campo Android pendente — validar arquivo real >32 MiB e QR com câmera, não declarar validado sem reteste.

*EN: 1.1.26 — external review Q-001/Q-002 on validar.html, both real. Q-001: whole-file arrayBuffer plus overlapping calculations on repeated clicks could kill a low-memory Android tab; instead of the proposed 32 MiB cap (which would refuse large books), incremental FIPS 180-4 SHA-256 over 1 MiB slices gives constant memory at any size, with a re-entry guard, locked controls and progress. Verified against node:crypto across padding/block boundaries. Q-002: the result attributed the reference to "the audit hash" and claimed no byte had changed, provenance the page cannot authenticate; wording now states correspondence with the informed reference and directs users to a trusted source separate from the file. Expected hashes must be exactly 64 hex.*

## 09/12/2026 — revisão externa Q-001..Q-011 (1.1.27)

**Problema:** revisor leu providers/api/basico anexados e achou 11 problemas; conferidos um a um no código 1.1.26, todos reais (nenhum reabriu o já conferido). **Decisões:** Q-001 projectId entra no prefixo da chave (mesmo campo único, sem tela nova: `watson:[REGIAO:]PROJECT_ID:CHAVE`, `cloudflare:ACCOUNT_ID:CHAVE`), propagado em keyEntry/keyOptions/alternates/legenda/mangá e validado antes de gastar — alternativa campo separado na tela básica foi descartada por KISS e por chave salva já guardar o raw inteiro. Q-002 gateway exige modelo no prefixo; forma antiga sem modelo continua lida mas não valida, com instrução na tela. Q-003 allowNoKey só com Estação Espacial ligada e nenhuma chave digitada; chave digitada inválida continua barrando. Q-004 stamp só marca `[carimbo...]` normalizada. Q-005 iso6393Code extrai `(nav)`, languageCode devolve código real ou `und`; pivô é etapa mental numa chamada, custo declarado 1× (antes dizia 2× sem fazer 2 chamadas — mentira de custo). Q-006 serious inclui juramentado/estrutura e fullAudit passa sworn. Q-007 checkpoint apagado no sucesso e current limpo entre jobs (onStage não regrava o anterior); job que falha mantém checkpoint pra Retomar. Q-008 onKeyFailure usa lease.idx. Q-009 restore marca salvar-chaves. Q-010 consolidateAudit soma métricas/notas/QA de todos os jobs, paintSplit/batch usam projeto do job, finalizeLocalProject uniformiza+QA+status+métricas da parte local. Q-011 countedArt Set no documento inteiro e buildGlossaryPrompt com cerca anti-injeção e campos limpos. **Testes:** novo `tests/revisao-q001-q011.test.mjs` cobrindo os 11 + `ci-local`; teto do basico 92.000→95.000 registrado (consolidação/finalize local). **Limites:** campo Android pendente (chave watson/cloudflare/gateway real, offline sem chave no aparelho, fila com 2+ jobs e Retomar) — não declarar validado sem reteste.

*EN: 1.1.27 — external review Q-001..Q-011, all verified real in 1.1.26 and fixed: project/account ID in key prefix with pre-spend validation, gateway model required, offline no-key unblocked, bracket-only stamp QA, ISO parenthesized codes and honest language codes/pivot cost, sworn-serious fix loop and fullAudit, finished checkpoint deletion, leased-key failure, save-keys restore checkbox, whole-queue audit consolidation and local status/metrics, art counted once, fenced glossary prompt. Field Android pending.*

## 09/12/2026 — patches do revisor Q-012..Q-022 × 1.1.28 (1.1.29)

**Problema:** revisor mandou patches mínimos referenciados às linhas da 1.1.27; a 1.1.28 já tinha corrigido Q-012..Q-022 por implementação própria. Aplicar patch cego reescreveria código equivalente/melhor (deleteCheckpoints com await e varredura de chaves, fingerprint do glossário inteiro em vez dos 5 primeiros termos, allowNoKey por fila inteira). **Decisão:** comparar patch a patch e só aplicar diferença real. Achadas: (1) regex http-localhost da 1.1.28 aceitava `localhost.evil.com`/`localhost@evil.com` (sufixo livre após o host) — regex do revisor é estrita (host, porta opcional, caminho opcional) e entrou; de quebra `custom:http://...` malformada caía no prefixo genérico e virava provedor `custom` sem endpoint (validateKeys barrava, mas detecção mentia) — agora retorna null. (2) Remover livro só limpava current se a fila esvaziasse; removendo o livro do job atual com outros na fila, `savePartsOnly(true)` logo depois regravava o checkpoint que deleteCheckpoints apagava — condição do patch entrou. (3) Mensagem offline legenda/mangá específica. (4) Campo ISO sem placeholder/aria, type=text sem estilo da tela, e select/várias continuavam habilitados sendo ignorados — placeholder/aria + desabilitar concorrentes nos dois sentidos e na restauração; index enxugado em texto vizinho pra manter teto de 10.600 bytes (10.597). (5) Cache de pronto não incluía modelo rápido/OCR (patch incluía rápido; OCR entrou junto por mudar a fonte). (6) Língua só-espaços virava "Traduza de  para" após cleanPromptField — fallback. (7) Fatia vazia concatenava quebra à toa. **Testes:** asserts novos em `tests/revisao-q012-q022.test.mjs` (hosts falsos, current prefix, mensagem, disabled, cache rápido/OCR, fallback, fatia vazia) + `ci-local`. **Limites:** campo Android pendente (LM Studio real, remover livro+F5, língua livre no aparelho) — não validado sem reteste.

*EN: 1.1.29 — reviewer patches diffed against 1.1.28; only real differences applied (strict localhost regex + malformed custom URL, current-job removal clearing state, exact offline message, ISO field UX/disabled competitors within the index byte cap, fast/OCR in done-cache key, empty-language fallback, empty-slice guard). Equivalent-or-better code untouched. Field Android pending.*

## 09/12/2026 — revisão externa Q-023..Q-027 (1.1.30)

Problema: revisor leu os 4 arquivos da 1.1.29 inteiros e achou 5 pontos. Conferência no código: Q-023..Q-026 reais; Q-027 metade já corrigida (prefixo `models/` removido na 1.1.28, com teste), metade real (`oci:` não extraía região). Decisão: corrigir só o real, sem reescrever o já certo. Q-023: remover qualquer referência zera `savedGlossary` (não só quando a lista esvazia — com várias cargas, a removida também vazava; as restantes recalculam na tradução). Q-024: bloco de validação (chave, língua, confirmação >10 línguas) movido para antes do confirm/apagar do zero; cancelar ou errar a chave não perde progresso. Q-025: mensagem de restauração escolhe "Retomar a tradução" se há partes, senão "Traduzir". Q-026: `entradas`/`saidas` da auditoria em loop sequencial (1 ArrayBuffer por vez, Android) e `sha256Motivo` também na saída >64 MB, como o laudo já prometia. Q-027: regex `^(?:oracle|oci):`. Menor do revisor: chave extra editada/removida chama `updateEstimate()`. Arquivos: `assets/basico.js`, `assets/providers.js`, bump 1.1.30, `tests/revisao-q023-q027.test.mjs`, changelog/roadmap pt/en. Testes: novo arquivo + ci-local (resultado no commit). Limite honesto: campo Android pendente, não validado sem reteste do Gustavo.

*EN: 1.1.30 — reviewer Q-023..Q-027 verified in code; Q-023..Q-026 real, Q-027 half already fixed (Gemini models/ prefix, 1.1.28) and half real (oci: region). Fixes: saved glossary cleared on any reference removal, validation before deleting saved progress, Resume wording after reload, sequential audit hashing with oversize-output reason, oci: region parsing, extra-key estimate refresh. Field Android pending.*

Travas extras pedidas na mesma rodada (1.1.30): CSP conferida diretiva a diretiva — `blob:`/`data:` fora de default/script/connect/frame/object/base/form e sem `unsafe-eval` (só `wasm-unsafe-eval`); img/font/worker mantêm blob/data porque capa, fonte e worker de ZIP/OCR precisam. Retry 5xx: com reserva cadastrada, 5xx vira `code:'server'` e gira pra reserva já (antes só 429/auth giravam e o 5xx dormia retry na mesma chave); sem reserva, `fetchWithRetry` continua repetindo 5xx na mesma. MAX_TOKENS: `splitTruncatedSource` fatia na quebra mais perto do meio, `\n\n` primeiro e `\n` simples depois (parágrafo único com linhas antes morria); integração com MAX_TOKENS simulado conclui pelas metades. Imports conferidos: todo `?v=` do código em 1.1.30 (63 ocorrências, resto dinâmico).

## 09/12/2026 — revisão externa Q-028..Q-029 (1.1.31)

Problema: revisor leu os 4 arquivos da 1.1.30 inteiros (manifesto conferido), confirmou Q-023..Q-027 e as travas, e achou 2 restantes. Conferência no código: os dois reais. Q-028 era efeito colateral do Q-021 (1.1.28/1.1.29): a fila usava `doneCacheKey` (modo+glossário) também como `jobKey` do checkpoint, então pausar, alternar Modelo rápido/Espelho ONU/Pivotamento e apertar Retomar gerava outra chave, ignorava as páginas guardadas e recomeçava do zero, deixando o checkpoint antigo órfão. Decisão: separar de vez — `stableJobKey(file, language)` (nome|tamanho|língua) para checkpoint/Retomar/`currentJobKey`, `doneCacheKey` só para o resultado pronto. Alternativa descartada: manter uma chave só e aceitar a perda (página paga não se perde por alternar opção). Resgate legado: checkpoint da ≤1.1.30 gravado como `jobKey|modo|glossário` é detectado por prefixo na fila, fundido com `mergeSavedParts` na chave estável e apagado do IndexedDB (`deleteCheckpoints`), pra quem pausou na 1.1.30 não regastar ao atualizar. Q-029: com reserva, `translateWithProvider` força `maxRetries: 0` na 1ª chave, mas o catch só girava em rate-limit/auth/server/5xx; rede/timeout (`code:'network'|'timeout'`, `retryable:true`, status 0) rejeitava na hora — pior que 1 chave só, que faz retry em `fetchWithRetry`. Correção mínima do revisor aplicada: `&& !error?.retryable` na guarda. Conferido o alcance: `retryable` só nasce em rede/timeout/429/5xx/streaming sem corpo (todos transitórios); 400 (`code:'http'`, retryable false) continua sem girar, sem gastar reserva à toa; cancelamento (`aborted`, sem retryable) continua abortando. Arquivos: `assets/basico.js`, `assets/api.js`, bump 1.1.31 em todo `?v=`/versão, `tests/revisao-q028-q029.test.mjs` (chave estável × doneKey, legado, rede gira, timeout gira, 400 não gira, sem reserva retry na mesma), teto basico 98.000→99.000 registrado (98.369 bytes), changelog/roadmap pt/en. Testes: novo arquivo + ci-local (resultado no commit). Limite honesto: campo Android pendente (pausar/alternar/Retomar, rede instável com 2 chaves), não validado sem reteste do Gustavo.

*EN: 1.1.31 — reviewer Q-028..Q-029 verified in code, both real. Q-028 was a Q-021 side effect: the queue used the mode+glossary done-cache key as the checkpoint job key, so toggling an option while paused lost saved pages on Resume; now checkpoint uses a stable file+size+language key, mode+glossary only key the finished result, and ≤1.1.30 mode-keyed checkpoints are adopted into the stable key. Q-029: with a reserve key, network/timeout (`retryable`) errors failed with neither retry nor rotation; they now rotate to the reserve like 429/auth/5xx, while 400 still does not rotate and same-key retry remains without a reserve. Field Android pending.*

## 09/12/2026 — revisão externa Q-030..Q-031 (1.1.32)

Problema: revisor fechou Q-028/Q-029 na leitura da 1.1.30 e achou 2 casos de borda reais. Conferência no código: os dois reais. Q-030: `sseDelta` só tratava erro inline da Anthropic (`type:'error'`); OpenAI-compatível (OpenRouter/custom) e Gemini podem responder HTTP 200 em SSE e mandar `data: {"error":{"message":...}}` no meio do stream — o extrator devolvia texto vazio e a chamada morria como "tradução vazia", escondendo a causa real (sem crédito, quota, modelo). Decisão: tratar `data.error` no topo do `sseDelta`, antes de separar por família, aceitando erro objeto ou string, e preservar o status (`error.code`/`error.status`) para o `readSseStream` classificar igual ao erro HTTP (429=rate-limit, 401/403=auth, 5xx=server, retryable nos transitórios) — assim erro inline também gira pra chave reserva, coerente com Q-029. Alternativa descartada: só devolver a mensagem com `code:'http'` (correção mínima do revisor), porque 429 inline continuaria sem girar. Q-031: regex de modelo reasoning `/^(o\d|gpt-5)/` não casava nome com prefixo de agregador (`openai/o3-mini`, `openai/gpt-5` no OpenRouter/GitHub Models), então ia `temperature` + `max_tokens` e a API devolvia HTTP 400; regex vira `/^(?:openai\/)?(o\d|gpt-5)/i`, modelo comum (`openai/gpt-4.1-mini`) conferido intacto. Arquivos: `assets/api.js`, bump 1.1.32 em todo `?v=`/versão, `tests/revisao-q030-q031.test.mjs` (sseDelta por família, stream ponta a ponta, 429 inline gira reserva, corpo da requisição por modelo), changelog/roadmap pt/en. Testes: novo arquivo + ci-local (resultado no commit). Limite honesto: a partir daqui, como o revisor disse, teste real no navegador/Android decide (console sem 404 nos módulos `?v=1.1.32`, PDF >16 KB, F5+Retomar+do-zero, chave OpenAI-compatível real) — não validado sem reteste do Gustavo.

*EN: 1.1.32 — reviewer Q-030..Q-031 verified in code, both real. Inline SSE errors from OpenAI-compatible/Gemini providers now surface the real API message instead of "empty translation", with status preserved so inline 429/401/403/5xx rotate to the reserve key like HTTP errors. Aggregator-prefixed reasoning models (`openai/o3-mini`, `openai/gpt-5`) no longer receive `temperature` and use `max_completion_tokens`; regular models unchanged. Real browser/Android field test pending.*
