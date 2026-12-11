import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { androidWorkerCap, createWorkerPool } from '../assets/worker-pool.js';
import { createLiveGlossary } from '../assets/live-glossary.js';

const t0 = performance.now();
const __dirname = dirname(fileURLToPath(import.meta.url));

assert.equal(androidWorkerCap('Mozilla/5.0 (Linux; Android 14)', 8), 2);
assert.equal(androidWorkerCap('Mozilla/5.0 (X11; Linux x86_64)', 16), 4);

let peak = 0, active = 0;
const pool = createWorkerPool({
  maxWorkers: 2,
  makeWorker: () => {
    const w = {
      onmessage: null, onerror: null, terminated: false,
      postMessage(msg) {
        active++; peak = Math.max(peak, active);
        setTimeout(() => {
          active--;
          w.onmessage?.({ data: { id: msg.id, ok: true,
            buffer: new Uint8Array([9, 8]).buffer } });
        }, 15);
      },
      terminate() { w.terminated = true; }
    };
    return w;
  }
});
const resList = await Promise.all([1, 2, 3, 4, 5].map(n => pool.run('zip', { n })));
assert.equal(peak, 2, 'nunca passa de 2 workers simultâneos');
assert.equal(resList.length, 5);

const noPool = createWorkerPool({ makeWorker: null });
if (typeof Worker === 'undefined')
  await assert.rejects(() => noPool.run('render-pdf', {}),
    err => err.fallback === true);

const errPool = createWorkerPool({
  maxWorkers: 1,
  makeWorker: () => ({
    onmessage: null, terminate() {},
    postMessage(msg) {
      this.onmessage?.({ data: { id: msg.id, ok: false, fallback: true,
        inBuffer: msg.pdfBuffer, error: 'sem OffscreenCanvas' } });
    }
  })
});
const bufIn = new Uint8Array([1, 2, 3, 4]).buffer;
await assert.rejects(() => errPool.run('pixel-eye', { pdfBuffer: bufIn }),
  err => err.fallback === true && err.inBuffer?.byteLength === 4);

// AbortSignal cancela na fila
const ac = new AbortController();
const slow = createWorkerPool({ maxWorkers: 1, makeWorker: () => ({
  onmessage: null, terminate() {}, postMessage() {} }) });
const p1 = slow.run('zip', {}, { timeoutMs: 50 });
const p2 = slow.run('zip', {}, { signal: ac.signal });
ac.abort();
await assert.rejects(p2, err => err.code === 'aborted');
p1.catch(() => {});

const lg = createLiveGlossary(
  [{ original: 'Wild Card', translation: 'Carta Selvagem', forbidden: [] }],
  { mission: true });
assert.equal(lg.persistAllowed, false, 'Missão nunca grava em disco');
assert.equal(lg.observe('Wild Card', 'Coringa', 1), false, 'oficial não é sobrescrito');
assert.equal(lg.observe('Benny', 'Bene', 10), true);
assert.equal(lg.observe('Benny', 'Ficha', 2), true, 'página menor vence');
assert.equal(lg.mergedGlossary().find(x => x.original === 'Benny').translation, 'Ficha');
assert.equal(lg.snapshot().conflicts.length, 1);
assert.equal(lg.observePart('Source Threat.',
  'Ameaça [N. do T.: Threat = Ameaça].', 3, []), 1);
assert.equal(lg.mergedGlossary().find(x => x.original === 'Threat').translation, 'Ameaça');
lg.clear();
assert.equal(lg.snapshot().count, 0);

const swSrc = readFileSync(resolve(__dirname, '../sw.js'), 'utf8');
const coreBlock = swSrc.slice(swSrc.indexOf('const CORE_ESSENTIAL'),
  swSrc.indexOf('const CORE ='));
assert.ok(!coreBlock.includes('worker-pool')
  && !coreBlock.includes('live-glossary'), 'fora da abertura KISS');
assert.ok(swSrc.includes("'worker-pool'") && swSrc.includes("'live-glossary'"),
  'no offline completo');

const apiSrc = readFileSync(resolve(__dirname, '../assets/api.js'), 'utf8');
assert.ok(apiSrc.includes("import('./live-glossary.js?v="), 'glossário preguiçoso');
assert.ok(apiSrc.includes("import('./worker-pool.js?v="), 'pool preguiçoso');
assert.ok(apiSrc.includes('activeGlossary()'), 'prompt usa glossário vivo');

console.log(`workers-glossario-vivo-11144 ok (${Math.round(performance.now() - t0)}ms local, não Android)`);
