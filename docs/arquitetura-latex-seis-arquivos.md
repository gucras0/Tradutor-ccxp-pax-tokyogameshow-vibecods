# Arquitetura LaTeX — seis arquivos

1. assets/upscale-ia.js — chegada, sem downscale, tiles sem fenda.
2. assets/manga.js — aplicarUpscaleChegada antes de visao/OCR.
3. assets/latex-pr1-pr2.js — coordenadas bp, plano, mascara RGBA, tex deterministico, ordem camadas.
4. assets/latex-export.js — documento/manga JBC e reexporta PR1/PR2.
5. assets/latex-gates.js — guardiao compilador, log PT, QC, grafica, ETA.
6. assets/exportar.js — LaTeX ZIP no fluxo real.

Compilador WASM, PDF compilado e campo Moto G15 NAO PROVADOS.
