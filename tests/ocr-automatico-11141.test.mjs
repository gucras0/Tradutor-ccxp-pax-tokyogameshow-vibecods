// Campo D6 1.1.137: erro mandava ligar OCR/IA Labs em Mais opções.
// 1.1.146: rota automática — ninguém escolhe.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { automaticOcrRoute, translateBasic } from '../assets/basico.js';

assert.equal(automaticOcrRoute({}), 'none', 'digital com texto: sem OCR');
assert.equal(automaticOcrRoute({ scannedMajority: true, candidates: 80, hasGeminiKey: true }), 'ia-labs');
assert.equal(automaticOcrRoute({ scannedMajority: true, candidates: 80, hasGeminiKey: true, restricted: true }), 'local', 'restrito nunca sai');
assert.equal(automaticOcrRoute({ scannedMajority: true, candidates: 80, hasGeminiKey: true, mission: true }), 'local');
assert.equal(automaticOcrRoute({ scannedMajority: true, candidates: 80, hasGeminiKey: true, localOnly: true }), 'local');
assert.equal(automaticOcrRoute({ scannedMajority: true, candidates: 80 }), 'local', 'sem Gemini: local');
assert.equal(automaticOcrRoute({ candidates: 2, hasGeminiKey: true }), 'local', 'parcial: local, sem regastar IA Labs');

// translateBasic lê escaneado sozinho (mock OCR) e segue traduzindo.
const pages = Array.from({ length: 10 }, (_, i) => i >= 8 ? 'License text '.repeat(40) : '');
let ocrCalled = null;
const stages = [];
const api = {
  extractPdfDocument: async () => ({ pages: [...pages], layoutPages: [], pageSizes: [] }),
  scannedPageNumbers: p => p.map((t, i) => t.trim().length < 20 ? i + 1 : 0).filter(Boolean),
  wholePageOcrPageNumbers: p => p.map((t, i) => t.trim().length < 20 ? i + 1 : 0).filter(Boolean),
  mergeOcrPages: (pagesIn, ocr) => ({ pages: pagesIn.map((t, i) => ocr.texts[i + 1] || t),
    ocrPages: Object.keys(ocr.texts).map(Number), failed: [] }),
  createProject: ({ pages: ps }) => ({ pages: ps, parts: [{ start: 1, end: 10,
    source: ps.join('\n'), translation: '' }] }),
  automateTranslation: async project => { project.parts[0].translation = 'Tradução pronta.'; },
  exportPdfBook: async () => new Uint8Array([37, 80, 68, 70]),
};
const out = await translateBasic(api,
  { book: { name: 'D6.pdf' }, key: '', language: 'português brasileiro', glossary: [] },
  { onStage: (s, pct, detail) => stages.push(s + ' ' + (detail || '')),
    ocrPagesFn: async (book, opts) => { ocrCalled = opts.pageNumbers;
      return { texts: Object.fromEntries(opts.pageNumbers.map(n =>
        [n, 'Texto reconhecido da página ' + n + '. '.repeat(20)])), failed: [] }; } });
assert.deepEqual(ocrCalled, [1,2,3,4,5,6,7,8], 'OCR automático nas escaneadas, sem checkbox');
assert.ok(stages.some(s => s.includes('detectado — lendo as páginas automaticamente')));
assert.ok(out.project.parts[0].translation.includes('Tradução pronta'));

const src = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.ok(!src.includes('Liga “OCR local” em Mais opções'), 'erro antigo sumiu');
assert.match(src, /runAutoOcrRoute\(\{/); // 1.1.150 rota extraída, sem DOM
console.log('ocr-automatico-11141 ok');
