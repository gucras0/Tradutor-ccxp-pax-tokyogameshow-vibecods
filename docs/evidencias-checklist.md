# Evidencias do checklist — v1.2.63/v1.2.66

Pagina de evidencias do fechamento. Tique so com evidencia; virtual nao e campo; amostra real nunca publicada nem enviada a IA externa; nenhum ticket fechado pela IA.

## Medido no ambiente virtual/local (25/12/2026)
- [x] G00-G30 local/instrumento: `docs/gates-g00-g30.md`, teste `gates-g00-g30-1303`.
- [x] CI local completa verde no conteudo v1.2.63 (npm test exit 0).
- [x] Qwen real GGUF executado no ambiente virtual: arquivo `Qwen3-0.6B-Q4_K_M.gguf`, 396705472 bytes, sha256 `ac2d97712095a558e31573f62f466a3f9d93990898b0ec79d7c974c1780d524a` (igual ao candidato registrado; hash no codigo do site segue nao-fixado-nomeado ate decisao de fixar). Runtime de medicao: node-llama-cpp CPU 1 thread ctx512, loadMs=2223, inferMs=1984, prompt real `montarPromptRevisaoQwen`, saida `1. Olá, como você está?`, `validarRevisao` ok. Limite nomeado: wllama de navegador nao subiu no Node (`No supported storage backend found`, falta OPFS/cache do navegador); o mesmo GGUF rodou via llama.cpp. Nao prova Moto G15 nem GPU util.
- [x] Golden sintetica completa local: 5 fala + 5 onomatopeia posicao conhecida, metricas provada, classes-ok, teste `golden-sintetica-1304`. Nao e fixture de pagina real.
- [x] Pages conferido v1.2.63: versao.txt publico 1.2.63, remoto main `fbe84212a90a5877eac10e56ed83d64fe6e66fa0`.
- [x] Canvas preserveRegion, PDF roundtrip, grade seis volta ao normal: testes 1297/1301/1302.

## Nao provado / nao medido
- [ ] Actions do commit final v1.2.63: run nao lida nas ferramentas disponiveis (conector GitHub sem ferramenta de Actions; pagina do commit sem checks no texto lido), nenhuma falha vista. CI local verde nao substitui Actions. Se falhar, corrigir CI.
- [ ] Fixture dourada completa de pagina real: nao provada (golden sintetica acima nao substitui).
- [ ] Pagina limpa no campo: nao provada.
- [ ] Campo novo Moto G15: nao provado, temperatura nao medida. So Gustavo bem e celular frio.
- [ ] GPU util/PSS/ganho de ms: nao medidos.

## Links
- Tradutor: https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/?v=1.2.66
- Jogo: https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/tux-math.html
- Swarm: https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/swarm.html
- Forja: https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/forja.html
- Diario: https://github.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/blob/main/docs/diario-de-desenvolvimento.md

## Tutorial externo OCR/GPU/diagramação/página (25/12/2026, autoria externa nao nomeada)
- [x] OCR leve no comeco: cache conferido antes de confirmar download (`ocrIaLeveCacheEstado`), preload antes da pagina 1, PP-OCR primario em toda pagina nao guardada, Tesseract reserva nomeada, trace `ocrLevePreparado/ocrLeveCache/ocrLevePrepMs/rotaOcr`. Teste `tutorial-externo-ocr-gpu-pagina-1309` vermelho depois verde, junto de 1306/1307/1308.
- [x] GPU real nomeada: `backendReal`, `camadasConfiguradas`, `camadasEfetivas`, `camadasExecutadasNaGpu=nao-exposto`, `ganhoGpu=null` com estado nao-medido; adapter/device nao provam uso. Licencas auditadas: PP-OCRv5/pesos Apache-2.0, ONNX Runtime MIT, wllama MIT; bubble-pop/Koharu citados pela externa nao foram copiados nem baixados.
- [x] Diagramação local: classes fala/onomatopeia/legenda/titulo/editorial separadas, contorno diff esperado 0, SFX intacto com legenda numerada, overflow medido barra Pronto, golden sintetica 1304.
- [ ] Pagina limpa real, fixture real, campo Moto G15, Actions final, GPU util/ganho, temperatura: NAO PROVADOS/NAO MEDIDOS. Nenhum ticket fechado nesta rodada/pela IA.
