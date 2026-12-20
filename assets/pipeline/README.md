# Pipeline manga — arvore alvo (roadmap, v1.1.437)

Estado provado: `assets/manga.js` (6023 linhas, 168 exports) concentra
detector/ocr/vision/translator/jbc/verticalMargin/qc/inpainting/renderer/
logger/orchestrator. Quebrar agora sem prova de campo quebraria a v432;
modularizacao entra fatia a fatia, cada fatia com teste vermelho-verde e
re-export compativel em manga.js, sem mudar comportamento.

```
assets/pipeline/
  detector.js       detectMangaBubbleCandidates, compareDetectorCoverage
  ocr.js            Tesseract jpn vertical, segunda leitura recortes 4GB
  vision.js         visao Gemini da pessoa, normalizeVisionBubbles
  translator.js     lotes, Hy-MT3 Worker, Smol local, quemTrabalhou
  jbc.js            classifyMangaBubbleType, onomatopeia asterisco+rodape
  verticalMargin.js mangaVerticalMarginLayout, coluna estreita
  qc.js             qcResiduoJapones, qcJbc, qcPixels, leitura-incompleta CJK
  inpainting.js     mascara tinta, cleaner, arte preservada
  renderer.js       planMangaRedraw, fit ancora exata, drawBubble
  logger.js         log nominal quem-trabalhou, auditoria.json
  orchestrator.js   makeManga, cascata, Parar, guardado/Retomar
```

Ordem segura: qc -> jbc -> verticalMargin -> detector (funcoes puras,
testes existentes) antes de ocr/vision/renderer/orchestrator (efeito
colateral canvas/rede). Nenhuma fatia declara campo provado sem ZIP frio.
