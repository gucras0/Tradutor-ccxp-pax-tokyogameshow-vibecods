# Circuito e rotas de entrega — v1.1.394

Processamento ≠ prova. QA PASS ≠ tradução correta. Cada formato tem prova própria. Pronto é máquina de estados, não comando da interface.

```
fonte → classificação TEXT/SCANNED/MIXED/EMPTY/UNKNOWN
      → extração/OCR/vision → tradução (proveniência/incerteza)
      → QA determinístico PASS/FAIL/NÃO MEDIDO/NÃO PROVADO
      → reconstrução → artefato por formato
      → reabertura/inspeção → fingerprint → Export Gate → Pronto
Retomar ──► volta ao estado confirmado (zero retrabalho medido)
```

| Rota | Chamador | Gate | Artefato/prova |
|---|---|---|---|
| PDF livro | basico/app → api.exportPdfBook | assertProjectExportAllowed + assertExportedPdfGate + exportedPdfReady | PDF reaberto, páginas, fingerprint |
| Formatos | app → api.exportBookFormats | assertDeliveredExportFiles + deliveredExportReady (carimbo) | cada formato carimbado |
| Multilíngue | app → buildSinglePdf/buildMultiZip | assertDelivered + finalReadyDecision | parcial nunca Pronto |
| Mangá/CBZ | app → makeManga/Bulk | assertDelivered + finalReadyDecision + audit | CBZ/PDF carimbados |
| Legenda | app | finalReadyDecision | outs carimbados |
| Utilidade/diagnóstico | Cópia progresso, minuta TPIC, relatório visual, prévia | fora do Pronto, nomeado | sem carimbo falso |

verifyFix null barra (VERIFY_NOT_RUN). Hidratação reavalia texto atual local, zero IA/fetch no re-gate. Fingerprint trocado barra. PDF sem reabertura barra.
Árvore: assets/{gate,layout,api,basico,app,multilingue,manga,patch-394,translation-quality-gate,ocr-rota}.js, tests/patch-integrado-394.test.mjs, docs/circuito-rotas-entrega-394.md.
