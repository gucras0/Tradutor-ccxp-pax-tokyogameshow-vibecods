// 1.1.46 — SLIW-LPT (festa do input) + SRI nos CDNs.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createPartScheduler, partWeight, buildGlossaryIndex, countGlossaryTerms, pickKeyIndex } from '../assets/api.js';
import { verifySri, fetchVerified, CDN_INTEGRITY } from '../assets/cdn.js';

// Janela interativa 0,1,foco em ordem de leitura; resto LPT; envelhecimento.
const parts = [
  { source: 'capa' }, { source: 'página um' }, { source: 'leve' },
  { source: 'x'.repeat(9000) }, { source: 'y'.repeat(5000) },
  { source: 'z'.repeat(3000) }, { source: 'a'.repeat(100) }, { source: 'b'.repeat(200) }
];
const sched = createPartScheduler([0,1,2,3,4,5,6,7], parts, { focusPart: 6 });
assert.deepEqual(sched.previewOrder(), [0,1,5,3,4,7,2,6], 'janela+LPT+envelhecimento');
assert.deepEqual(sched.previewOrder(), sched.previewOrder(), 'determinístico');
assert.equal(typeof sched.schedulerMs, 'number');
// Sem foco: 0,1 primeiro mesmo sendo leves; pesada antes das médias.
assert.deepEqual(createPartScheduler([0,1,2,3,4], parts).previewOrder().slice(0,4), [0,1,3,4]);
// Retomada parcial: só pendentes entram, foco pendente respeitado.
assert.deepEqual(createPartScheduler([2,3,4], parts, { focusPart: 3 }).previewOrder(), [2,3,4]);
// Envelhecimento: parte leve antiga não vai pro fim de livro longo.
const many = Array.from({ length: 30 }, (_, i) => ({ source: i < 2 ? 'capa' : 'w'.repeat(1000 + i * 100) }));
many[2] = { source: 'leve' };
const order = createPartScheduler(many.map((_, i) => i), many).previewOrder();
assert.ok(order.indexOf(2) <= 8, `leve antiga despachada cedo, posição ${order.indexOf(2)}`);
assert.equal(new Set(order).size, 30, 'nenhuma parte some/duplica');

// Peso zero-call: pipes/números/termos.
assert.ok(partWeight({ source: '| a | 123 |' }) > partWeight({ source: 'a' }));
// Fronteira de palavra: arma não casa dentro de armadura; casa sozinha.
const idx = buildGlossaryIndex([{ original: 'arma' }]);
assert.equal(countGlossaryTerms('a armadura pesa', idx), 0);
assert.equal(countGlossaryTerms('a arma pesa, outra arma', idx), 1);
assert.equal(countGlossaryTerms('a arma pesa', idx), 1, 'sem lastIndex global: repete igual');
// CJK contínuo: substring sem espaço.
const cjk = buildGlossaryIndex([{ original: '翻訳' }]);
assert.equal(countGlossaryTerms('翻訳の本と翻訳', cjk), 1);
assert.equal(countGlossaryTerms('本だけ', cjk), 0);

// Pesada prefere strong mesmo com fast de EMA menor; leve prefere fast.
const pool = [
  { provider: 'groq', model: 'llama-3.1-8b-instant' },
  { provider: 'anthropic', model: 'claude-sonnet-4-5' }
];
const stats = [
  { emaMs: 1000, inflight: 0, failures: 0, cooldownUntil: 0, disabled: false, aimd: 4 },
  { emaMs: 3000, inflight: 0, failures: 0, cooldownUntil: 0, disabled: false, aimd: 4 }
];
assert.equal(pickKeyIndex(pool, stats, { weight: 9000 }), 1, 'pesada -> strong');
assert.equal(pickKeyIndex(pool, stats, { weight: 100 }), 0, 'leve -> fast');
// Morta/saturada sai da frente mesmo sendo strong.
stats[1].disabled = true;
assert.equal(pickKeyIndex(pool, stats, { weight: 9000 }), 0);

// SRI: hash certo passa, errado fecha a porta, fetchVerified nomeia.
const bytes = new TextEncoder().encode('biblioteca de verdade');
const good = 'sha384-' + createHash('sha384').update(bytes).digest('base64');
assert.equal(await verifySri(bytes, good), true);
assert.equal(await verifySri(bytes, 'sha384-' + 'A'.repeat(64)), false);
assert.equal(await verifySri(bytes, null), false); // 1.1.70 fail-closed: sem hash não executa
const okFetch = async () => ({ ok: true, status: 200, arrayBuffer: async () => bytes.buffer });
await assert.rejects(fetchVerified('pdfjs', { fetchFn: okFetch }), /SRI não conferiu para pdfjs/);
const badFetch = async () => ({ ok: false, status: 503, arrayBuffer: async () => new ArrayBuffer(0) });
await assert.rejects(fetchVerified('pdfLib', { fetchFn: badFetch }), /HTTP 503/);
// Todo código executável do cdn.js tem SRI fixado; nada de +esm dinâmico.
for (const k of ['pdfjs','pdfWorker','pdfLib','jsZip','tesseract','tesseractWorker','fontkit','pako'])
  assert.match(CDN_INTEGRITY[k], /^sha384-[A-Za-z0-9+/=]+$/, k);
import { readFileSync } from 'node:fs';
const cdn = readFileSync(new URL('../assets/cdn.js', import.meta.url), 'utf8');
assert.ok(!cdn.includes('/+esm'), 'sem bundle +esm dinâmico (jsDelivr veda SRI neles)');
assert.ok(!cdn.includes('@main'), 'fontes fixadas por commit, não @main móvel');
console.log('sliw-lpt-sri OK');
