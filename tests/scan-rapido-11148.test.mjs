// Campo D6 21:13: página 3/81 no OCR local em série, nenhuma IA.
// Causas no código: checkbox OCR local velho vetava IA Labs; IA Labs
// usava 1 chave só; OCR local sem paralelo/checkpoint/ETA.
import assert from 'node:assert/strict';
import { automaticOcrRoute, ocrRouteReason } from '../assets/basico.js';
import { ocrPagesWith, parseOcrCacheValue } from '../assets/manga.js';
import { clampIaLabsParallel, extractPdfIaLabs } from '../assets/ia-labs-documentos.js';

assert.equal(automaticOcrRoute({ scannedMajority: true, candidates: 81,
  hasGeminiKey: true, ocrLocal: true }), 'ia-labs', 'checkbox velho não veta IA Labs');
assert.equal(automaticOcrRoute({ scannedMajority: true, candidates: 81,
  hasGeminiKey: true, ocrLocal: true, restricted: true }), 'local', 'restrito fica no aparelho');
assert.match(ocrRouteReason({ route: 'local', hasGeminiKey: false }), /sem chave Gemini/);
assert.equal(clampIaLabsParallel(9), 6);

// OCR local: 2 vias, ordem preservada, checkpoint por página, cache pula.
let active = 0, maxActive = 0; const saved = new Map([[2, 'cache p2']]);
const progress = [];
const results = await ocrPagesWith([1, 2, 3, 4], {
  lanes: 2, onProgress: p => progress.push(p),
  ocrCache: { get: async pg => saved.get(pg) || null,
    set: async (pg, tx) => saved.set(pg, tx) },
  renderPage: async page => ({ width: 10, height: 10, page }),
  recognize: async canvas => { active++; maxActive = Math.max(maxActive, active);
    await new Promise(r => setTimeout(r, 5)); active--;
    return { text: 'texto p' + canvas.page, confidence: 90 }; },
});
assert.equal(maxActive, 2, 'duas vias');
assert.deepEqual(results.map(r => r.text), ['texto p1', 'cache p2', 'texto p3', 'texto p4']);
assert.equal(parseOcrCacheValue(saved.get(3)).text, 'texto p3', 'checkpoint texto+linhas gravado por página (LIC-292)');
assert.ok(progress.some(p => p.done === 4 && p.etaMs === 0), 'ETA fecha em zero');

// IA Labs: gira chave no 429 e usa as chaves da pessoa em paralelo.
const seenKeys = [];
const pdfLib = { PDFDocument: {
  load: async () => ({ getPageCount: () => 4 }),
  create: async () => ({ copyPages: async (src, idx) => idx.map(i => ({ i })),
    addPage() {}, save: async () => new Uint8Array([37, 80, 68, 70]) }),
} };
const doc = await extractPdfIaLabs(new Uint8Array([1, 2, 3]), {
  mode: 'gemini', geminiKeys: ['AIza-chave-um-123456', 'AIza-chave-dois-123456'],
  parallel: 6, pdfLib, confirm: async () => true, sleepImpl: async () => {},
  fetchImpl: async (url, opts) => { const k = opts.headers['x-goog-api-key'];
    seenKeys.push(k);
    if (k.includes('um') && seenKeys.filter(x => x === k).length === 1)
      return { ok: false, status: 429, headers: { get: () => null },
        json: async () => ({}) };
    return { ok: true, status: 200, headers: { get: () => null },
      json: async () => ({ candidates: [{ content: { parts: [{ text:
        '=== PÁGINA 1 ===\nTexto um\n=== PÁGINA 2 ===\nTexto dois\n=== PÁGINA 3 ===\nTexto três\n=== PÁGINA 4 ===\nTexto quatro' }] } }],
        usageMetadata: { totalTokenCount: 100 } }) }; },
});
assert.ok(doc.pages.some(t => t.includes('Texto')), 'IA Labs leu');
assert.ok(new Set(seenKeys).size >= 2, 'usou mais de uma chave: ' + seenKeys.join(','));
console.log('scan-rapido-11148 ok');
