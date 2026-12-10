# Roadmap decidido + reescrita (1.1.128)

## Decisão curta

Não reescrever tudo de uma vez. Reescrever por módulos, um por vez,
comportamento provado e testes ficando. Reescrita inteira arrisca
guardado, chave, Retomar e PDF no celular sem prova de ganho.
Acabou remendo significa: módulo trocado inteiro, com teste que
falha antes e passa depois, nunca conserto empilhado sem prova.

## PDF recompilado, sem mistério

O site não recompila o PDF original. Ele constrói um PDF novo:
1. lê texto/camada ou reconhece a página inteira (OCR/IA Labs);
2. traduz em partes guardadas, na ordem do livro;
3. monta blocos (parágrafo, tabela, nota) por página;
4. desenha texto selecionável em folha limpa, sem imagem do scan;
5. confere o desenhado visível (CropBox/trim, fora-da-caixa);
6. se branco/fora, remonta A4 puro ou para com erro honesto.
É difícil porque scan sem camada, tabela, coluna, fonte cirílica
e guardado antigo se encontram no mesmo ponto. Por isso o módulo
do PDF é o primeiro candidato a troca limpa, atrás dos testes
11120–11127, sem mudar a tela nem o guardado.

## Módulos: fica, troca, ordem

| Módulo | Papel | Decisão |
|---|---|---|
| tela/KISS (`index.html`, `basico.js` tela) | arquivo+chave+língua+Traduzir | fica; só tirar duplicação |
| leitura/reconhecimento | camada, OCR, IA Labs | fica; prova de campo decide |
| tradução/partes/guardado | ordem, checkpoint, Retomar | fica; nunca quebrar guardado |
| PDF (`api.js` export + `layout.js` + `diagrama.js`) | montar folha visível/selecionável | primeiro a reorganizar por dentro, testes na frente |
| ticket/DIAG | números sem livro/chave | fica; classificador sem falso limpo (1.1.128) |
| privacidade Malta×LGPD | o que sai do aparelho | fica; doc lado a lado, sem telemetria nova |

## Checklist único de campo (supersede retestes velhos)

Histórico fica no ROADMAP; tarefa é uma só, na versão atual:
abrir `?v=1.1.128`, rodapé 1.1.128, mesmo livro sem retraduzir o
pronto, confirmar estimativa IA Labs ou OCR local, gerar PDF com
v1.1.128+hora no nome, página 1 igual ao original, licença onde o
original manda, texto visível e selecionável, 83 páginas, sem
marca/marcador/inglês copiável, Espelho ONU juramentado conferindo,
tabela ucraniana com ₴ sem ????, ticket com DIAG no topo.
Se falhar: colar só `DIAG:` e `🧭 order-proof:`.

## Todos os itens abertos classificados (79)

Contagem: estacionado=16, humano=1, humano/campo=2, resolve depois=11, só campo Android=47

| # | Item aberto no ROADMAP | Classe | O que faz |
|---|---|---|---|
| 1 | Campo Android: reteste v1.1.127 — documento/tabela ucraniano com ₴ legível e selecionável, arquivo com v1.1.127 no nome. Não validado sem reteste. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 2 | Campo Android: reteste v1.1.126 — ticket novo traz DIAG no topo com code/pDist; PDF do livro escaneado visível/selecionável. Não validado sem reteste. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 3 | Triagem automática no GitHub (labels por `code=`): workflow não sobe pela integração; subir pela interface ou adiar — busca `is:issue "ERR_SCAN_NO_OCR"` já minera sem Action. | estacionado | workflow não sobe pela integração; busca por code= minera; subir manual só se Gustavo pedir |
| 4 | Campo Android: reteste v1.1.125 — Juramentada + Espelho ONU marcados, PDF `-espelho-onu.pdf` original\|tradução com numeração, arquivo com v1.1.125 no nome. Não validado sem reteste. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 5 | Campo Android: reteste v1.1.124 — confirmar estimativa IA Labs (42 chamadas/83 págs.) ou OCR local; corpo das páginas escaneadas na tradução, arquivo com v1.1.124 no nome. Não validado sem reteste. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 6 | Campo Android: reteste v1.1.124 — gerar PDF sem retraduzir, texto visível/selecionável, arquivo com v1.1.124 no nome; se branco, ticket traz pdfOffBox/pdfCached/pdfMissing. Não validado sem reteste. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 7 | Campo Android: reteste v1.1.122 — gerar PDF sem retraduzir, texto visível/selecionável, arquivo com v1.1.121 no nome; se branco, ticket traz pdfRendered. Não validado sem reteste. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 8 | Campo Android: reteste v1.1.120 — gerar PDF sem retraduzir, página 1 igual ao original (capa vazia se for do livro), texto visível/selecionável, arquivo com v1.1.120 no nome. Não validado sem reteste. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 9 | Campo Android: reteste v1.1.119 — gerar PDF sem retraduzir, ler prova (selfMatch/ownScore/frontMatter/pdfPath), arquivo com v1.1.119 no nome. Não validado sem reteste. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 10 | Campo Android: reteste v1.1.118 — gerar PDF nela sem retraduzir, ler a prova da ordem (firstPage/frontMatter/pdfPath), abrir arquivo com v1.1.118 no nome. Não validado sem reteste. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 11 | Campo Android: reteste v1.1.116 — rodapé com OpenAI, PDF sem crédito nas páginas. Não validado sem reteste. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 12 | Campo Android: reteste v1.1.115 — gerar PDF nela, ler a prova da ordem na tela (front-matter ou página casada), abrir arquivo com v1.1.115 no nome. Não validado sem reteste. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 13 | Campo Android: reteste v1.1.114 — gerar PDF nela, ler a prova da ordem (front-matter ou página casada), abrir arquivo com v1.1.114 no nome. Não validado sem reteste. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 14 | Campo Android: reteste v1.1.112, conferir prova da ordem e abrir arquivo com v1.1.112 no nome — não validado sem reteste. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 15 | **Book-to-skill como carga de treinamento:** exportar do livro traduzido/de referência um pacote `SKILL.md` (conceitos + índice), arquivo por capítulo, glossário com origem de cada termo e documento de técnicas/padrões/regras — e importar esse pacote de vol… | resolve depois | exportar glossário+índice sem IA primeiro; importar com proveniência; campo Android |
| 16 | **Universal Brain Model da Meta — só pesquisa opcional, fora do Tradutor:** codificador de gravações cerebrais EEG/MEG/iEEG/fMRI/fNIRS da Meta (113 mil horas, Python/PyTorch, pesos no Hugging Face) — **não é API de tradução/chat, não traduz livro e não roda… | estacionado | pesquisa fora do produto; pesos CC BY-NC nunca no repo/site |
| 17 | Campo Android: reteste v1.1.111, abrir arquivo com v1.1.111 no nome — não validado sem reteste. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 18 | Campo Android: reteste v1.1.110, abrir arquivo com v1.1.110 no nome — não validado sem reteste. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 19 | Campo Android: reteste v1.1.109, abrir arquivo com v1.1.109 no nome — não validado sem reteste. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 20 | Campo Android: reteste v1.1.105, abrir arquivo com v1.1.105 no nome — não validado sem reteste. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 21 | Campo Android: reteste v1.1.104, abrir arquivo com v1.1.104 no nome — não validado sem reteste. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 22 | Fé pública/TPIC: ato humano do Tradutor Público e Intérprete Comercial — site entrega minuta+conformidade; caso completo com TPIC real pendente. Matriz: `docs/roadmap-matriz.md`. | humano | TPIC real confere/assina; software nunca promete fé pública |
| 23 | Campo Android: reteste no moto g15 (Retomar ticket #24, overlay/worker, tela KISS) — não validado sem reteste. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 24 | Campo Android: executar `docs/medicao-android.md` no moto g15 com chave real — tabela nasce não testado. / Field pending. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 25 | Campo Android + conta Google real: IA Labs com estimativa/lotes/Parar no aparelho — não validado sem reteste. / Field pending. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 26 | Campo Android: despacho visível no aparelho — não validado sem reteste. / Field pending. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 27 | Campo Android: despacho visível no aparelho — não validado sem reteste. / Field pending. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 28 | Campo Android: chamada travada girando no aparelho — não validado sem reteste. / Field pending. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 29 | Campo Android: ticket/log/diálogo/Avançado no aparelho — não validado sem reteste. / Field pending. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 30 | Folgado resto: descoberta segura de API desconhecida, código de barras local, glossário Mar Morto com proveniência — desenho próprio, não fingir. / Lazy-AI remainder needs its own safety design. | resolve depois | código possível sem celular, um por vez com teste; não bloqueia PDF/campo |
| 31 | Campo Android: ETA/log/Parar/folgado no aparelho — não validado sem reteste. / Field pending. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 32 | Campo Android/navegador: PDF >16 KB, F5+Retomar+do-zero, chave OpenAI-compatível/OpenRouter real — não validado sem reteste. / Field pending. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 33 | Campo Android: pausar, alternar opção, Retomar; rede instável com 2 chaves — não validado sem reteste. / Field pending. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 34 | Campo Android: remover referência, do-zero com chave errada, fila grande juramentada — não validado sem reteste. / Field pending. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 35 | Campo Android: LM Studio, remover+F5, língua livre — não validado sem reteste. / Field pending. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 36 | Campo Android: página gigante, remover/do-zero+F5, gateway JSON, legenda/mangá offline, língua livre, LM Studio local — não validado sem reteste. / Field pending. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 37 | Gemini grounding (GoogleSearch/URLContext) + thinking alto: só opt-in futuro, com fonte oficial do modelo/preço, consentimento de custo e nunca com livro restrito/local; `gemini-4-hydrogen` não confirmado em fonte oficial em 09/12/2026. / Roadmap only. | estacionado | só com ganho/campo medido ou fonte oficial; sem fingir |
| 38 | Campo Android: watson/cloudflare/gateway reais, offline sem chave, fila 2+ jobs — não validado sem reteste. / Field pending. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 39 | Campo Android: validar arquivo grande real (>32 MiB) e QR — não validado sem reteste. / Field: large file + QR validation. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 40 | Campo Android: reteste com a mesma carga PT escaneada + juramentada (confirmar/OCR) — não validado sem reteste. / Field retest with the same scanned PT load + sworn mode. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 41 | Campo Android: conferir estimativa em dinheiro com chave real e fatura depois. / Field: money estimate vs real invoice. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 42 | Campo Android: executar o checklist do pacote no aparelho antes da banca (QR com câmera, modo avião, consenso com chaves reais). / Run the package field checklist on the device before the exam. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 43 | Campo Android: QR com câmera real, P2P dois aparelhos mesma rede, CJK real no PDF, NLLB em aparelho real, foco em livro grande. / Field: real camera QR, two-device P2P, real CJK PDF, real-device NLLB, focus on a large book. | estacionado | só com ganho/campo medido ou fonte oficial; sem fingir |
| 44 | P2P internet aberta: só com TURN opt-in declarado se campo pedir (hoje mesma rede, dito na tela). / Open-internet P2P only with declared opt-in TURN if field asks. | estacionado | só com ganho/campo medido ou fonte oficial; sem fingir |
| 45 | Campo Android: documento ucraniano real no espelho ONU (alinhamento por parágrafo, cirílico à esquerda). / Field: real Ukrainian document in the mirror. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 46 | QR forense imagem: encoder próprio medido (payload já sai na auditoria). / QR image encoder; payload already shipped. | resolve depois | código possível sem celular, um por vez com teste; não bloqueia PDF/campo |
| 47 | P2P local: sinalização sem servidor segue o gargalo (ver 1.1.16). / P2P signaling still the blocker. | estacionado | só com ganho/campo medido ou fonte oficial; sem fingir |
| 48 | NLLB-200 local (Transformers.js/WebGPU) + OPFS pros pesos: modelo de ~600 MB–1,5 GB não cabe no precache nem no celular comum; só opt-in com aviso de peso, medido em aparelho real, reaproveitando o local-ia opcional que já existe. / Local NLLB + OPFS only a… | estacionado | só com ganho/campo medido ou fonte oficial; sem fingir |
| 49 | Pipeline preditiva por viewport: motor já tem prioridade foco/vizinhas (1.1.15); falta a tela alimentar a página visível. / Predictive pipeline needs the screen to feed the visible page. | resolve depois | código possível sem celular, um por vez com teste; não bloqueia PDF/campo |
| 50 | WebRTC P2P local: sinalização sem servidor no Pages é o gargalo (precisa trocar SDP na mão/QR); só se campo pedir grupo sem internet. / Local WebRTC P2P only if field asks; signaling is the blocker. | estacionado | só com ganho/campo medido ou fonte oficial; sem fingir |
| 51 | Campo Android: conferir prévia chegando e tempo até a 1ª palavra com chave real. / Field: live preview and time-to-first-word with a real key. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 52 | COOP/COEP/SharedArrayBuffer: só se um dia não quebrar YouTube/CDN e houver ganho medido. / Only if it stops breaking YouTube/CDN with measured gain. | estacionado | só com ganho/campo medido ou fonte oficial; sem fingir |
| 53 | Campo Android: livro com muitas chaves, conferir 429 sem estouro de manada e ZIP grande sem congelar. / Field: many keys, no 429 stampede, large ZIP without freezing. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 54 | Campo: livro conlang/low-resource real. / Field: real conlang/low-resource book. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 55 | Campo Android: livro grande com tabela/fórmula/carimbo, fechar no meio e retomar. / Field: large book with tables/formulas/stamps, close mid-way and resume. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 56 | CJK no PDF: fonte completa pesada demais pro celular; hoje divisória ancora no código e EPUB usa fonte do leitor. Só com fonte subset leve comprovada. / CJK PDF font only with proven light subset. | estacionado | só com ganho/campo medido ou fonte oficial; sem fingir |
| 57 | WebGPU offline: sem ganho medido pra tradução/glossário; só retomar com medição. / WebGPU only with measured gain. | estacionado | só com ganho/campo medido ou fonte oficial; sem fingir |
| 58 | Campo: PDF amárico e ucraniano reais no Android, conferir glifo no PDF gerado. / Field: real Amharic and Ukrainian PDFs on Android. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 59 | Campo Android: traduzir com o modo ligado e conferir nota/auditoria no aparelho. / Android field check with sworn mode on. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 60 | Hedged request opt-in explícito (duplica chamada/custo): só com aviso e teto, se campo mostrar cauda de latência. / Explicit opt-in hedged requests only if field shows tail latency. | estacionado | só com ganho/campo medido ou fonte oficial; sem fingir |
| 61 | Ablação antes/depois: ligar/desligar pré-estudo e nota aprendida medindo aprovadas de primeira e reparos em livro real. / Ablation experiment on a real book. | estacionado | só com ganho/campo medido ou fonte oficial; sem fingir |
| 62 | RAM exportHtml: streaming de verdade só se campo mostrar queda (hoje string única por desenho do formato). / True HTML streaming only if field shows a crash. | estacionado | só com ganho/campo medido ou fonte oficial; sem fingir |
| 63 | Computação quântica: estacionada. No navegador é simulador clássico (Quirk/Cirq/QVM); hardware real do Google é acesso restrito, sem cliente JS, exigiria backend. Só retomar com ganho real medido pra tradução/glossário. / Quantum parked until a measured gai… | estacionado | só com ganho/campo medido ou fonte oficial; sem fingir |
| 64 | Índice paralelo de notas `[NT-01]` + apêndice (sugestão da IA do Google): só se a nota inline se mostrar insuficiente em campo. / Parallel notes index only if inline notes prove insufficient. | estacionado | só com ganho/campo medido ou fonte oficial; sem fingir |
| 65 | Carga escaneada sem texto (livro PT só-imagem): OCR da carga ou aviso específico. / Scanned training load needs OCR or a specific warning. | resolve depois | código possível sem celular, um por vez com teste; não bloqueia PDF/campo |
| 66 | Teste de campo Android com os livros reais na carga. / Real-device field test with the real training books. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 67 | Glossário em prosa ("Termo — definição"): mapear com página real antes de extrair. / Prose glossary extraction needs a real page sample first. | resolve depois | código possível sem celular, um por vez com teste; não bloqueia PDF/campo |
| 68 | Teste de campo Android com os dois livros reais na carga. / Real-device field test with both training books. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 69 | Comunidade testar a rodada completa com chave real, do PDF ao livro impresso, e instalar os pacotes desktop em máquina real | humano/campo | comunidade/autor em aparelho real; navegador segue caminho |
| 70 | Android/iOS seguem pelo navegador, sem instalar; função nova só se a comunidade pedir | humano/campo | comunidade/autor em aparelho real; navegador segue caminho |
| 71 | **Rodada 3 — campo:** validar fluxo completo em Android real com chave real e registrar evidência no diário (checklist em `docs/diario-de-desenvolvimento.md`). Teste da comunidade/autor; não declarado validado sem evidência. | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho/chave/documento real |
| 72 | Edição bilíngue original+tradução sem chamada extra. / Bilingual edition, no extra AI call. | resolve depois | código possível sem celular, um por vez com teste; não bloqueia PDF/campo |
| 73 | Tela “só onde deu alerta” antes do PDF final, editar na mão e regerar sem IA. / “Only where it flagged” review screen. | resolve depois | código possível sem celular, um por vez com teste; não bloqueia PDF/campo |
| 74 | Memória da série/campanha exportável (glossário + trechos aprovados) pro próximo volume. / Exportable series memory. | resolve depois | código possível sem celular, um por vez com teste; não bloqueia PDF/campo |
| 75 | CSV de QA + hash SHA-256 da carga na auditoria. / QA CSV + training-load hash. | resolve depois | código possível sem celular, um por vez com teste; não bloqueia PDF/campo |
| 76 | Ponte modelo rápido/forte: página simples no rápido, escala só a que falhar na checagem local. / Fast/strong model bridge. | resolve depois | código possível sem celular, um por vez com teste; não bloqueia PDF/campo |
| 77 | Campo Android: checklist único v1.1.128 | só campo Android | checklist único 1.1.128; não marcar feito sem aparelho |
| 78 | Dono: ligar segredo GITHUB_TICKET_TOKEN no Worker e conferir health configured:true | humano | token fine-grained só Issues; sem isso relay 503 honesto (1.1.130) |
| 79 | Campo Android: checklist único na v1.1.130, um toque no ticket vendo número da issue | só campo Android | não marcar feito sem aparelho |

Nenhum item foi marcado feito sem aparelho. Item estacionado tem
motivo; item humano não vira promessa do software.
