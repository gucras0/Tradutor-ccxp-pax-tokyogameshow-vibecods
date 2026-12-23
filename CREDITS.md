# Créditos — pessoas e IAs que entraram na dança

Gustavo é o autor do código dele: o copia-e-cola dele é o que faz funcionar e o que se entrega. Código de terceiro só entra com licença compatível e crédito; ideia sem licença compatível se reimplementa.

Gustavo decide o sentido, o alcance e as escolhas do produto. As
pessoas e IAs abaixo auditaram, sugeriram, revisaram ou ajudaram a
implementar em rodadas registradas no diário; citar não transfere
decisão, autoria do produto nem responsabilidade de campo a elas.

- Muse (Meta), implementação, auditoria no código e documentação.
- Qwen / Qwen4-Max, auditoria adversária, leitura raw e mecanismos.
- Google/Gemini, auditorias Swarm e trilhas paralelas.
- Perplexity, pesquisa e auditorias em rodadas anteriores.
- GitHub Copilot, sugestões e revisão no fluxo GitHub.
- ChatGPT/Madame GPT, auditorias e desenho do Maestro/Swarm.
- DeepSeek/Madame Dixie, auditorias e scaffold.
- NVIDIA Nemotron, auditorias e método de inputs.
- Claude Code, revisão e experimento quântico/clássico.
- Sonnet, entrou na dança por ordem do Gustavo em 17/12/2026.
- Grok e Hayaku, auditorias pontuais registradas.
- ruvnet/ruflo (MIT): projeto lido para comparação de topologia,
  checkpoint anti-deriva, memória e roteamento; ideia geral
  reimplementada com código próprio, nenhum código copiado.
- OpenBookTranslation, bilingual_book_maker e Dusk Translate:
  projetos lidos para comparação; licenças e limites em
  `docs/comparacao-tradutores-livro-20261216.md`.
- CopilotKit/aimock (MIT): documentação oficial lida em 18/12/2026
  para a ideia de mock determinístico de API em teste (fixture,
  journal, chaos, drift de schema); reimplementada com código
  próprio em `tests/api-mock-local.mjs`, nenhum código copiado e
  nenhuma dependência nova no site.
- mirzemehdi/mangit-web (Apache-2.0) e Unheat/Kites (GPL-3.0):
  ideias gerais de detector/roteamento e fatiamento webtoon
  reimplementadas com código próprio; nenhum código/prompt copiado.
- manga-image-translator, BallonsTranslator, comic-translate, Koharu,
  MangaTranslator, manga-ocr e mokuro: projetos de mangá lidos para
  comparação de pipeline e licenças; nenhum código/modelo deles foi
  copiado nesta rodada. Detalhe em
  `docs/comparacao-tradutores-manga-20261216.md`.

Quem faltar nesta lista entra com registro no diário, sem apagar
quem já participou. Campo frio, falante de guarani e pessoa de
fora continuam sendo provas humanas, não crédito de IA.
- Paperless-ngx (GPL-3.0): ideias de arquivo buscável, OCR, etiquetas, tipo/correspondente e busca ranqueada reimplementadas com código próprio AGPL na v1.1.404; nenhum código copiado.
- vukidrock/manga-translator (MIT): modulo JS vanilla/ONNX Runtime Web (RT-DETR v2 deteccao de balao, Tesseract.js OCR, LaMa manga inpainting, Transformers.js) registrado como opcao opt-in da cascata na v1.1.417, modelos ~11MB+~60MB so por escolha da pessoa; nenhum codigo/modelo copiado ou baixado nesta rodada.
- vas3k/TaxHacker (MIT): ideias de campos de recibo/nota reimplementadas localmente na v1.1.404; nenhum código copiado.
- KazKozDev/Tolmach (AGPL-3.0), hydropix/TranslateBooksWithLLMs (AGPL-3.0), oomol/epub-translator (MIT), deusyu/translate-book (MIT): ideias auditadas e mapeadas na v1.1.404; nenhum código copiado.
- Tencent Hy-MT3: leitor/tradutor japones primeiro nas opcoes da cascata desde a v1.1.418 por escolha da pessoa; licenca Apache-2.0 conferida na fonte oficial (Tencent-Hunyuan/Hy-MT3 LICENSE.txt, sem restricoes adicionais); nenhum codigo/modelo copiado ou baixado nesta rodada.
- Tencent WeVisOne-VL e Youtu-Parsing: registrados primeiro nas opcoes da cascata na v1.1.418 por escolha da pessoa; licenca conferir antes de copiar qualquer codigo/modelo, nenhum codigo/modelo copiado ou baixado nesta rodada.

- Qwen3.5 0.8B GGUF Q4_K_M (unsloth/Qwen3.5-0.8B-GGUF) e reserva Qwen3 0.6B GGUF Q4_K_M (unsloth/Qwen3-0.6B-GGUF) — Apache-2.0, pesos baixados do Hugging Face direto pro OPFS do aparelho por escolha da pessoa, nenhum peso no repositorio; SHA ainda nao fixado, nomeado.
- wllama 4.1.0 (ngxson/wllama) — MIT License, Copyright (c) 2024 Xuan Son NGUYEN, WebAssembly binding for llama.cpp; pinos Hy-MT3 revision/hash/bytes e download por escolha da pessoa na v1.1.422, import pinado 4.1.0 so por escolha, nenhum codigo wllama copiado nesta rodada.

- Baberu OCR (Apache-2.0 declarado no cartao), PaddleOCR.js/PP-OCRv6
  (Apache-2.0), Libre Manga Translator (AGPL-3.0-or-later codigo,
  pesos licenca propria) e pxpipe (MIT): pagina de decisao OCR
  22/12/2026 auditada/sanitizada na v463; nenhum codigo/modelo
  copiado ou baixado, candidatos atras de chave/decisao/campo frio.
  Proveniencia Manga109-s registrar antes de ligar Baberu/RT-DETR.

- Fontes livres do manga v473: Comic Neue Bold (55716 bytes,
  sha256 3e7e5fcc...), Patrick Hand Regular (214772 bytes,
  sha256 0f173b3e...) e Bangers Regular (93148 bytes,
  sha256 4160a731...), todas SIL OFL-1.1 via google/fonts,
  servidas pelo CDN com prova loaded/fallback; fonte oficial
  Shonen/JBC proprietaria nao usada, Anime Ace nao embutida.
- Patch reconstrucao de arte v1 externo auditado: chamava com
  mascara null (nunca aplicava); corrigido ligando a mascara real
  da limpeza e medindo fora dela, sem segunda passagem.
