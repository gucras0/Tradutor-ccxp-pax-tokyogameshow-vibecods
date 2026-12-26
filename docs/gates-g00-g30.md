# Gates G00-G30 — relatorio de evidencia executavel

Cada gate aponta evidencia no repositorio; estado honesto: ESCRITO/TESTADO LOCAL/PUBLICADO/PROVADO NO CAMPO separados. Gate sem campo nao vira pronto.

- G00 escopo/versao: evidencia `versao.txt`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G01 licenca AGPL: evidencia `LICENSE`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G02 sanitizacao: evidencia `tests/ticket-contract.mjs`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G03 CI local: evidencia `ci-local.mjs`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G04 qualidade intocada: evidencia `assets/qualidade.js`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G05 balao x onomatopeia: evidencia `assets/vlm-layout.js`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G06 seis paginas normal: evidencia `tests/grade-seis-paginas-1297.test.mjs`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G07 box_2d: evidencia `assets/vlm-layout.js`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G08 mascara so letra: evidencia `assets/manga.js`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G09 preserveRegion: evidencia `tests/preserve-region-sampler-1301.test.mjs`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G10 ordem leitura RTL: evidencia `assets/manga.js`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G11 fonte retangulo: evidencia `tests/texto-tamanho-retangulo-1298.test.mjs`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G12 SFX legenda: evidencia `assets/manga.js`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G13 QC grade: evidencia `tests/grade-defeitos-sfx-mascara-1295.test.mjs`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G14 residuo barra Pronto: evidencia `assets/manga-page-pipeline.js`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G15 Qwen grupo3: evidencia `assets/nllb-qwen-cascata.js`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G16 Qwen timeout campo: evidencia `tests/campo-1908-qwen-contabilidade-1300.test.mjs`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G17 GPU medicao: evidencia `tests/gpu-medicao-1299.test.mjs`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G18 hash GGUF nomeado: evidencia `assets/qwen-gguf-worker.js`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G19 checkpoint retomar: evidencia `assets/basico.js`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G20 429/503 nomeado: evidencia `assets/api.js`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G21 OCR reserva honesto: evidencia `assets/manga-hibrido.js`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G22 PDF roundtrip: evidencia `tests/pdf-roundtrip-qc-1302.test.mjs`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G23 PDF gate: evidencia `assets/gate.js`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G24 formatos finais: evidencia `assets/exportar.js`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G25 ticket sem fechar: evidencia `docs/diario-de-desenvolvimento.md`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G26 diario autoria: evidencia `docs/diario-de-desenvolvimento.md`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G27 heatmap cliques: evidencia `assets/basico.js`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G28 campo frio: evidencia `campo/STATUS.md`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G29 Actions/Pages: evidencia `campo/STATUS.md`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G30 publicacao snapshot: evidencia `campo/STATUS.md`; criterio arquivo/teste existe e CI completa verde; campo/Pages/Actions so provados quando conferidos.
- G31 tex deterministico escape: evidencia `assets/latex-gates.js`; criterio teste 1318 e CI completa verde; compilacao/campo nao provados.
- G32 diagramacao sozinha LaTeX ordem camadas: evidencia `assets/latex-export.js`; criterio teste 1317/1318 e CI completa verde; pagina real nao provada.
- G33 PDF compilado raster QC: evidencia `assets/latex-gates.js`; criterio teste 1318 e CI completa verde; PDF real reaberto/campo nao provados.
