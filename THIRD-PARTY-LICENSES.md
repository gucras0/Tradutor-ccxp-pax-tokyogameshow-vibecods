# Licenças de terceiros / Third-party licenses

O Tradutor de Livros RPG é software livre sob **GNU AGPL-3.0-only** (veja
[LICENSE](LICENSE)). Este arquivo lista tudo que ele carrega de fora,
com licença e fonte. Nada de terceiro vem embutido no repositório como
código executável: bibliotecas e fontes livres baixam preguiçosamente
(só quando o fluxo precisa) do CDN, sob as licenças delas, que mandam
sobre aqueles arquivos. Modelos e serviços não livres são **opcionais,
opt-in e nunca exigidos** — estão marcados como tal.

## Bibliotecas livres (CDN, lazy)

| Componente | Uso | Licença | Fonte |
|---|---|---|---|
| PDF.js (`pdfjs-dist` 4.2.67) | ler/renderizar PDF | Apache-2.0 | https://github.com/mozilla/pdf.js |
| pdf-lib 1.17.1 | gerar PDF | MIT | https://github.com/Hopding/pdf-lib |
| @pdf-lib/fontkit 1.1.1 | embutir fonte no PDF | MIT | https://github.com/Hopding/fontkit |
| JSZip 3.10.1 | ZIP/EPUB/CBZ | MIT **ou** GPL-3.0 (dual, à escolha) | https://github.com/Stuk/jszip |
| archive-wasm 2.1.0 (libarchive em WebAssembly) | abrir RAR/CBR, 7z/CB7, TAR/CBT no aparelho, só quando entra um desses | GPL-3.0-or-later (libarchive dentro: BSD) | https://github.com/spacedriveapp/archive-wasm |
| pako 1.0.11 | compressão usada pelo fontkit | MIT e Zlib | https://github.com/nodeca/pako |
| Tesseract.js 5.1.1 + tesseract.js-core 5.1.0 | OCR local | Apache-2.0 | https://github.com/naptha/tesseract.js |
| tessdata 4.0.0 (dados de língua do OCR) | OCR local | Apache-2.0 | https://github.com/tesseract-ocr/tessdata |
| foliate-js 1.0.1 | leitor EPUB/MOBI/CBZ opcional | MIT | https://github.com/johnfactotum/foliate-js |
| Transformers.js (`@huggingface/transformers` 3.5.2) | motor de modelo local opt-in | Apache-2.0 | https://github.com/huggingface/transformers.js |
| kokoro-js 1.2.1 + modelo Kokoro | voz local do audiolivro opt-in | Apache-2.0 | https://github.com/hexgrad/kokoro |
| WebLLM (`@mlc-ai/web-llm` 0.2.79) | motor local pesado opt-in | Apache-2.0 | https://github.com/mlc-ai/web-llm |
| WebLLM (`@mlc-ai/web-llm` 0.2.89) | motor local opt-in (`assets/modelo-local.js`, runtime conferido por SHA-256 fixado; pesos do Hugging Face ainda sem hash fixado) | Apache-2.0 | https://github.com/mlc-ai/web-llm |
| ONNX Runtime Web 1.25.1 | runtime ONNX do upscale IA e do OCR leve (`assets/upscale-ia.js`, `assets/ocr-ia-leve.js`) | MIT | https://github.com/microsoft/onnxruntime |
| Real-ESRGAN animevideov3 ONNX (pesos, conversão Tbs4y/Real-ESRGAN conferida por SHA-256 em `assets/upscale-ia.js`) | upscale IA de baixa definição opt-in, pesos não embutidos | BSD-3-Clause (Copyright 2021 Xintao Wang) | https://github.com/xinntao/Real-ESRGAN |
| Whisper (modelo, via Transformers.js) | transcrição local opt-in | MIT | https://github.com/openai/whisper |
| wllama 4.1.0 | runtime GGUF local opt-in | MIT | https://github.com/ngxson/wllama |
| Modelo Qwen3 0.6B GGUF Q4_K_M | revisão local opt-in, pesos não embutidos; 396705472 bytes, revisão 50968a4468ef4233ed78cd7c3de230dd1d61a56b, SHA-256 ac2d97712095a558e31573f62f466a3f9d93990898b0ec79d7c974c1780d524a conferido antes de executar | Apache-2.0 | https://huggingface.co/unsloth/Qwen3-0.6B-GGUF |
| Modelo Qwen2.5 0.5B Instruct GGUF Q4_K_M | reserva local opt-in, pesos não embutidos; 491400032 bytes, revisão 9217f5db79a29953eb74d5343926648285ec7e67, SHA-256 74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db conferido antes de executar | Apache-2.0 | https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF |
| Modelo Qwen3.5 0.8B GGUF Q4_K_M | avançado local opt-in, pesos não embutidos; 532517120 bytes, revisão 6ab461498e2023f6e3c1baea90a8f0fe38ab64d0, SHA-256 bd258782e35f7f458f8aced1adc053e6e92e89bc735ba3be89d38a06121dc517 conferido antes de executar | Apache-2.0 | https://huggingface.co/unsloth/Qwen3.5-0.8B-GGUF |

## Fontes livres (CDN, lazy, só o bloco presente)

| Fonte | Licença | Fonte |
|---|---|---|
| Noto Sans / Hebrew / Ethiopic / Devanagari / Bengali / Tamil / Thai / Arabic | SIL OFL-1.1 | https://github.com/googlefonts/noto-fonts |
| Noto Sans CJK (SC/JP/KR) | SIL OFL-1.1 | https://github.com/googlefonts/noto-cjk |
| OpenDyslexic (só se já instalada no aparelho; o site não baixa fonte externa — CSP) | SIL OFL-1.1 | https://opendyslexic.org |

## Projetos lidos para comparação (sem código copiado)

Ideias gerais observadas e reimplementadas com código próprio em
16/12/2026; nenhum código, texto ou prompt destes projetos entrou
no repositório. Detalhe e prova em
`docs/comparacao-tradutores-livro-20261216.md`.

| Projeto | Licença dele | O que foi aproveitado (ideia geral) |
|---|---|---|
| OpenBookTranslation | Apache-2.0 | pré-análise de glossário sem sobrescrever o da pessoa; validação de placeholder |
| bilingual_book_maker | MIT (Copyright 2023 yihong) | marcador sem colisão; aviso de bloco idêntico em escrita incompatível |
| Dusk Translate | nenhuma selecionada (reuso não concedido) | só a ideia geral de revisão em estágios com diff e stream com fim confirmado |
| mirzemehdi/mangit-web | Apache-2.0 | detector de balão sem modelo, roteamento por dificuldade e segunda opinião com teto — ideia geral reimplementada em `assets/manga-hibrido.js`, nenhum código/prompt copiado; fontes dele (OFL-1.1) não usadas; leitor EPUB de imagens na ordem do spine — ideia geral, parser original em `assets/arquivos.js` |
| Unheat/Kites | GPL-3.0 | fatiamento 1D de tira webtoon longa — ideia geral reimplementada do zero em `planWebtoonTiles` (`assets/manga-hibrido.js`), nenhum código copiado; modelos ONNX/WebLLM dele não usados |

## Dados e créditos de referência

| Fonte | Licença/termos | Uso |
|---|---|---|
| ISO 639-3 (SIL) | termos de uso das tabelas, com crédito | catálogo de línguas |
| Glottolog 5.4 | CC BY 4.0 | referência genealógica complementar |

## Arte e mídia do próprio projeto

Ícones, capas, SVGs, vídeos da Moema e tutorial em quadrinhos são do
projeto (Rubik's Cube Human Rights) e seguem a AGPL-3.0-only do repositório,
salvo aviso contrário no arquivo. A música de fundo é da banda e toca
via YouTube (serviço externo, ver abaixo) — a gravação não é
relicenciada por este arquivo.

## Não livre — opcional, opt-in, nunca exigido

Estes itens **não são software livre** pelos critérios da Free Software
Foundation. Eles não vêm embutidos, não carregam sem a pessoa pedir e o
núcleo traduz sem eles (modelo local livre, Ollama na própria máquina
ou Estação Espacial):

| Item | Licença/termos | Como entra |
|---|---|---|
| Modelo NLLB-200 (Meta) | CC-BY-NC 4.0 (não comercial) | opt-in pesado (~600 MB), aviso na tela |
| Modelo Llama 3.2 (Meta, via WebLLM) | Llama Community License | opt-in pesado, aviso na tela |
| Provedores de IA (Gemini, Claude, ChatGPT, Tencent, Huawei, NEC etc.) | termos de cada empresa | chave da própria pessoa; texto vai só pra empresa escolhida |
| YouTube (player da música da banda) | termos do Google | música de fundo desligável; desligada guardada, nenhum script do YouTube carrega; embed `youtube-nocookie.com` |
| Google Tradutor (widget) | termos do Google | só pra língua de interface fora das 37 próprias |
| RANDOM.ORG (aleatoriedade verdadeira) | termos do RANDOM.ORG | lote de inteiros sem chave/dado pessoal p/ sorteios (música/capas/jitter); offline/quota cai p/ crypto local nomeado; nunca ID de segurança |
| Spotify / Patreon | termos deles | só links nos créditos, nenhum player/script |
| Estatísticas/vídeos no Cloudflare Workers | infraestrutura do autor | contagem agregada anônima; site funciona sem |

## English summary

The translator itself is free software under GNU AGPL-3.0-only. Third-party
libraries and fonts above are free software (Apache-2.0/MIT/OFL-1.1,
JSZip dual MIT/GPL-3.0), loaded lazily from CDN under their own
licenses. Non-free items (NLLB CC-BY-NC model, Llama community-license
model, AI providers with the user's own key, YouTube music player,
Google Translate fallback outside the 37 built-in languages) are
optional, opt-in, clearly labeled, and never required: the core
translates with a local free model, Ollama on the user's machine, or
the offline Space Station mode.

| TeXlyre BusyTeX / SwiftLaTeX / BusyTeX | AGPL-3.0 / AGPL-3.0 / MIT+TeX Live | candidatos a compilador LaTeX WASM auditados em docs/latex-pr3-sandbox-compilador.md; nenhum codigo/binario copiado ou baixado; guardiao proprio AGPL em assets/latex-engine-guard.js e adaptador proprio AGPL em assets/latex-texlyre.js (motor real nao baixado) |

- Gravewright `hand.js` — copiado verbatim para `assets/gravewright-hand.js`
  (commit e6bc40247a50d1ed90f0ec130bf04ade54ee12e1,
  https://github.com/Gravewright/gravewright), GPL-3.0-only com a permissão
  de módulo independente do projeto. Crédito no cabeçalho do arquivo.

- Gravewright `drawing.js` — copiado verbatim para
  `assets/gravewright-drawing.js` (commit
  e6bc40247a50d1ed90f0ec130bf04ade54ee12e1,
  https://github.com/Gravewright/gravewright), GPL-3.0-only com a
  permissão de módulo independente do projeto. Crédito no cabeçalho.
- twistymaze/swade-initiative-tracker `src/utils/cardIds.ts`,
  `cardScoring.ts` e `shuffle.ts` — copiados para
  `assets/swade-initiative-tracker-cartas.js` (commit
  4f16f51387fd10d8c103e2f3c9383e220a84ae16,
  https://github.com/twistymaze/swade-initiative-tracker), GPL-3.0.
  Copyright (C) 2023 Owlbear Rodeo; Copyright (C) 2024 ervwalter.
  Adaptacao: tipos TypeScript removidos, tres arquivos juntos.
- lipefl/Macros-Swade-Foundry `macros/AmpliacaoCalc.js` — conta de
  Ampliacoes copiada para `assets/lipefl-ampliacao-calc.js` (commit
  e451558be65cece43a251419e265a321f60dd8bc,
  https://github.com/lipefl/Macros-Swade-Foundry), MIT.
- Maeter/savage-dashboard e lipefl/swade-tools: sem licenca visivel
  no repositorio em 26/12/2026 — nenhum codigo copiado.
  jdgwf/savaged-us-client: endereco antigo respondeu 404 — nada copiado.

- Trystero (dmotz/trystero, https://github.com/dmotz/trystero), MIT:
  nenhum codigo copiado; `assets/mesa-trystero.js` e adaptador
  proprio que carrega a biblioteca da rede (versao fixada 0.27.0,
  https://esm.run/trystero@0.27.0) so por acao explicita
  da pessoa na Mesa Livre multi-jogador.

- Togetherness Table (sjbrown/togetherness,
  https://github.com/sjbrown/togetherness), AGPL-3.0: fork inteiro,
  com imagens e fontes, na conta do Gustavo em
  https://github.com/gucras0/togetherness (confirmado 27/12/2026,
  HEAD 234c8d4dd293294722ae98a132363d049009a349, mesmo do autor).
  Nenhum arquivo dele copiado para este repositorio;
  `togetherness.html` aponta para a mesa hospedada da copia dele
  (https://gucras0.github.io/togetherness/index.html) e, se o Pages
  da copia ainda nao abrir, cai nomeado para a versao hospedada pelo
  autor (https://sjbrown.github.io/togetherness/index.html).
