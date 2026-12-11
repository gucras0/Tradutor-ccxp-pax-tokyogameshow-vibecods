import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runAutoOcrRoute, wrapOcrCacheWithStats, automaticOcrRoute } from '../assets/ocr-rota.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const scannedMaj = pgs => pgs.filter(t => t.trim().length < 20).length > pgs.length * 0.5;

// rota: checkbox velho não veta; restrito/Missão local
assert.equal(automaticOcrRoute({ scannedMajority: true, candidates: 81, hasGeminiKey: true, ocrLocal: true }), 'ia-labs');
assert.equal(automaticOcrRoute({ scannedMajority: true, candidates: 81, hasGeminiKey: true, restricted: true }), 'local');
assert.equal(automaticOcrRoute({ scannedMajority: true, candidates: 81, hasGeminiKey: true, mission: true }), 'local');

// 1) Sem DOM, dispara IA Labs e marca ocrRoute quando leu texto.
const emptyDoc = { pages: Array(10).fill('') };
let iaCalled = 0;
const okRes = await runAutoOcrRoute({
  doc: emptyDoc, book: { name: 'D6.pdf' },
  hasGeminiKey: true, scannedMajorityFn: scannedMaj,
  extractIaLabs: async () => { iaCalled++; return { pages: Array(10).fill('Texto lido pela IA Labs '.repeat(5)), warnings: [] }; }
});
assert.equal(iaCalled, 1);
assert.equal(okRes.route, 'ia-labs');
assert.equal(okRes.doc.ocrRoute, 'ia-labs');

// 2) Erro da IA Labs NÃO é engolido calado.
const logs = [], says = [], stages = [];
const errRes = await runAutoOcrRoute({
  doc: emptyDoc, book: { name: 'D6.pdf' },
  hasGeminiKey: true, scannedMajorityFn: scannedMaj,
  logUnified: (_k, d) => logs.push(d.what),
  say: s => says.push(s),
  onStage: (s, _pct, det) => stages.push(s + ' ' + (det || '')),
  extractIaLabs: async () => { throw new Error('HTTP 429 cota esgotada'); }
});
assert.equal(errRes.route, 'local');
assert.ok(errRes.fallbackError.includes('429'));
assert.ok(says.some(s => s.includes('429')));
assert.ok(stages.some(s => s.includes('429')));
assert.ok(logs.some(l => l.includes('429')));

// 3) Cancelamento propaga, não cai pro local.
await assert.rejects(() => runAutoOcrRoute({
  doc: emptyDoc, book: { name: 'D6.pdf' },
  hasGeminiKey: true, scannedMajorityFn: scannedMaj,
  extractIaLabs: async () => { throw Object.assign(new Error('Parado'), { code: 'aborted' }); }
}), err => err.code === 'aborted');

// 4) Cache stats
const store = new Map([[1, 'texto p1']]);
let hitSeen = 0;
const wrapped = wrapOcrCacheWithStats({
  get: async p => store.get(p) || null,
  set: async (p, t) => store.set(p, t)
}, { onHit: (_p, h) => { hitSeen = h; } });
assert.equal(await wrapped.get(1), 'texto p1');
await wrapped.set(2, 'texto p2');
assert.equal(hitSeen, 1);
assert.deepEqual(wrapped.stats(), { hits: 1, saves: 1 });
assert.equal(wrapOcrCacheWithStats(null), null);

// 5) basico usa runAutoOcrRoute/iaModeOverride, sem mutar DOM nem catch calado
const basicoSrc = readFileSync(resolve(__dirname, '../assets/basico.js'), 'utf8');
assert.ok(basicoSrc.includes('runAutoOcrRoute'));
assert.ok(basicoSrc.includes("iaModeOverride: 'gemini'"));
assert.ok(basicoSrc.includes('wrapOcrCacheWithStats'));
assert.ok(!basicoSrc.includes("sel.value = 'gemini'"), 'não muta #ia-labs-doc no DOM');
const sw = readFileSync(resolve(__dirname, '../sw.js'), 'utf8');
assert.ok(sw.includes("v('assets/ocr-rota.js')"), 'ocr-rota no CORE_ESSENTIAL');
assert.ok(sw.includes("'ocr-rota'"), 'ocr-rota em MODULES');
console.log('ocr-rota-sem-dom-11150 ok');
