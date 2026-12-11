import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  selectHardVlmPages, planVlmLayout, validateVlmRegions,
  matchVlmRegionsToBlocks, detectPageBoxesWithVlm, vlmProviderSupport
} from '../assets/vlm-layout.js';
import { layoutBookPage } from '../assets/layout.js';

const t0 = performance.now();
const __dirname = dirname(fileURLToPath(import.meta.url));
const basicoSrc = readFileSync(resolve(__dirname, '../assets/basico.js'), 'utf8');
const swSrc = readFileSync(resolve(__dirname, '../sw.js'), 'utf8');
assert.ok(basicoSrc.includes('mountVlmCheckbox'));
assert.ok(basicoSrc.includes('vlm-layout'));
assert.ok(swSrc.includes("'vlm-layout'"));
assert.ok(!swSrc.slice(swSrc.indexOf('CORE_ESSENTIAL'), swSrc.indexOf('const CORE =')).includes('vlm-layout'));

let fetchCount = 0;
const mockFetch = async () => { fetchCount++; throw new Error('nao deveria chamar rede'); };
await assert.rejects(() => detectPageBoxesWithVlm(
  { pageNumber: 1, base64: 'AAAA' },
  { provider: 'gemini', apiKey: 'AIzaTestFake123456' },
  { restricted: true, fetchImpl: mockFetch }
), /bloqueado/);
await assert.rejects(() => detectPageBoxesWithVlm(
  { pageNumber: 1, base64: 'AAAA' },
  { provider: 'gemini', apiKey: 'AIzaTestFake123456' },
  { mission: true, fetchImpl: mockFetch }
), /bloqueado/);
assert.equal(fetchCount, 0);

const hard = selectHardVlmPages({
  pages: ['p1', 'p2', 'p3'],
  scannedPages: [2],
  layoutPages: [{ columns: 1 }, { columns: 1 }, { columns: 2, boxes: [{ x: 10 }] }]
});
assert.deepEqual(hard, [2, 3]);
assert.equal(planVlmLayout({ pages: hard, keyEntry: { provider: 'deepseek', model: 'deepseek-chat' } }).allowed, false);
assert.equal(vlmProviderSupport({ provider: 'groq', model: 'llama-3.3-70b-versatile' }).ok, false);
assert.equal(vlmProviderSupport({ provider: 'cloudflare', model: '@cf/meta/llama-3.2-11b-vision-instruct' }).ok, false);
assert.ok(vlmProviderSupport({ provider: 'cloudflare', model: '@cf/meta/llama-3.2-11b-vision-instruct', projectId: 'acc123' }).endpoint.includes('acc123'));
const planOk = planVlmLayout({ pages: hard, keyEntry: { provider: 'gemini' } });
assert.equal(planOk.allowed, true);
assert.equal(planOk.calls, 2);

const parsed = validateVlmRegions(JSON.stringify({
  regions: [
    { type: 'heading', x: 50, y: 40, w: 900, h: 60, order: 1, confidence: 0.95, anchor: 'Chapter One' },
    { type: 'box', x: 520, y: 150, w: 400, h: 120, order: 2, confidence: 0.9, anchor: 'Rule 2d6 check' },
    { type: 'box', x: 525, y: 155, w: 395, h: 115, order: 3, confidence: 0.85, anchor: 'overlap' },
    { type: 'paragraph', x: 1200, y: 100, w: 200, h: 50, order: 4, confidence: 0.9, anchor: 'out' },
    { type: 'paragraph', x: 50, y: 300, w: 400, h: 200, order: 5, confidence: 0.3, anchor: 'low' },
    { type: 'figure', x: 50, y: 550, w: 300, h: 250, order: 6, confidence: 0.9, anchor: '' }
  ]
}), 600, 800);
assert.equal(parsed.valid.length, 3);
assert.equal(parsed.rejected, 3);
assert.equal(Math.round(parsed.valid[1].x), 312);

const matched = matchVlmRegionsToBlocks([
  { type: 'heading', text: 'Capítulo Um' },
  { type: 'box', text: 'Regra importante: role 2d6 para testar.' },
  { type: 'paragraph', text: 'Texto corrido da página sem caixa específica.' }
], parsed.valid);
assert.equal(matched.stats.matched, 2);
const lay = layoutBookPage({ width: 600, height: 800, columns: 2, blocks: matched.blocks }, (t, s) => String(t).length * s * 0.5, {});
assert.equal(lay.boxStats.boxed, 2);
assert.equal(lay.boxStats.fitted, 2);

let cachedVal = null, seenUrl = '', seenHeaders = null;
const mockOkFetch = async (url, opts) => { seenUrl = url; seenHeaders = opts.headers; return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify({ regions: [{ type: 'box', x: 50, y: 100, w: 400, h: 150, order: 1, confidence: 0.9 }] }) }] } }] }) }; };
const vlmRes = await detectPageBoxesWithVlm(
  { pageNumber: 2, base64: 'AAAA', width: 600, height: 800 },
  { provider: 'gemini', apiKey: 'AIzaTestFake123456' },
  { fetchImpl: mockOkFetch, cacheKey: 'vlm:x:p2', cacheSet: async (_k, v) => { cachedVal = v; } }
);
assert.equal(vlmRes.regions.length, 1);
assert.equal(JSON.stringify(cachedVal).includes('AAAA'), false);
assert.ok(!seenUrl.includes('AIzaTestFake'), 'chave fora da URL');
assert.equal(seenHeaders['x-goog-api-key'], 'AIzaTestFake123456');

console.log(`vlm-layout-optin-11139 ok (${Math.round(performance.now() - t0)}ms local, nao Android)`);
