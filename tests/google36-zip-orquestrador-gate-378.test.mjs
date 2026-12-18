// SWARM-GOOGLE-36: orquestrador não declara Pronto; gate barra
// parte faltando; orçamento ausente não vira teto inventado; ZIP
// grande tem progresso/abort e fila não fica pendurada se worker quebra.
import assert from 'node:assert/strict';
const PK_REAL = createZip([{name:'mimetype',data:'application/epub+zip'},{name:'META-INF/container.xml',data:'<container/>'},{name:'content.opf',data:'<package/>'},{name:'p001.jpg',data:new Uint8Array([0xff,0xd8,0xff,0xd9])}]);
import { apiOrchestratorSnapshot } from '../assets/api-orquestrador.js';
import { assertProjectExportAllowed, deliveredExportReady, gateParts,
  stampDeliveredArtifacts }
  from '../assets/gate.js';
import { createZip, createZipAsync } from '../assets/zip.js';

const snap = apiOrchestratorSnapshot({
  parts: [{ source: 'Hello', translation: 'Olá' },
    { source: 'World', translation: null }],
  fetchBudget: null,
});
assert.equal(snap.declaresReady, false);
assert.deepEqual(snap.missingParts, [2]);
assert.deepEqual(snap.budget, { declared: false,
  state: 'sem-teto-declarado', used: null, remaining: null });

const missing = {
  parts: [{ source: 'Hello world.', translation: 'Olá mundo.' },
    { source: 'Missing part.', translation: '' }],
  targetLanguage: 'português brasileiro', sourceLanguage: 'english',
  verifyFix: { ok: true }, completion: { complete: false },
};
missing.gateRecords = gateParts(missing.parts,
  { targetLanguage: missing.targetLanguage,
    sourceLanguage: missing.sourceLanguage });
assert.throws(() => assertProjectExportAllowed(missing,
  { enforceExportGate: true }), /faltando sem tradução: 2/);
assert.equal(deliveredExportReady(missing,
  [{ name: 'livro.epub', data: PK_REAL }],
  ['epub']), false, 'parte faltando nunca vira Pronto');

// Orçamento ausente, sozinho, não bloqueia livro completo: a regra
// do projeto é não inventar teto. Quem barra é falta/suspeita/gate.
const complete = {
  parts: [{ source: 'Hello world.', translation: 'Olá mundo.' }],
  targetLanguage: 'português brasileiro', sourceLanguage: 'english',
  verifyFix: { ok: true }, completion: { complete: true },
  apiOrchestrator: snap,
};
complete.gateRecords = gateParts(complete.parts,
  { targetLanguage: complete.targetLanguage,
    sourceLanguage: complete.sourceLanguage });
stampDeliveredArtifacts(complete,
  [{ name: 'livro.epub', data: PK_REAL }]);
assert.equal(deliveredExportReady(complete,
  [{ name: 'livro.epub', data: PK_REAL }],
  ['epub']), true, 'sem orçamento declarado não nasce teto novo');

// Progresso honesto também no caminho síncrono pequeno.
{
  const events = [];
  const files = [{ name: 'a.txt', data: 'olá' }];
  const zip = await createZipAsync(files,
    { onProgress: e => events.push(e.phase) });
  assert.deepEqual(zip, createZip(files));
  assert.deepEqual(events, ['inicio', 'pronto']);
}

// Abort antes de começar não cai no síncrono nem entrega ZIP.
{
  const controller = new AbortController();
  controller.abort();
  const events = [];
  await assert.rejects(createZipAsync(
    [{ name: 'a.txt', data: 'olá' }],
    { signal: controller.signal, onProgress: e => events.push(e.phase) }),
  e => e?.code === 'aborted');
  assert.deepEqual(events, ['cancelado']);
}

// Worker quebrado com fila: o trabalho atual e o enfileirado caem
// no síncrono, byte a byte, em vez de o segundo ficar pendurado.
{
  const workers = [];
  class FakeWorker {
    constructor() { this.messages = []; this.terminated = false; workers.push(this); }
    postMessage(message) { this.messages.push(message); }
    terminate() { this.terminated = true; }
  }
  const oldWorker = globalThis.Worker;
  const oldNavigator = globalThis.navigator;
  globalThis.Worker = FakeWorker;
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true, value: { hardwareConcurrency: 1 },
  });
  try {
    const big = n => [{ name: `p${n}.bin`,
      data: new Uint8Array(4 * 1024 * 1024 + n).fill(n) }];
    const events1 = [], events2 = [];
    const p1 = createZipAsync(big(1),
      { onProgress: e => events1.push(e.phase) });
    const p2 = createZipAsync(big(2),
      { onProgress: e => events2.push(e.phase) });
    assert.equal(workers.length, 1);
    assert.equal(workers[0].messages.length, 1, 'segundo ZIP espera na fila');
    workers[0].onerror(new Error('quebrou'));
    const [zip1, zip2] = await Promise.race([
      Promise.all([p1, p2]),
      new Promise((_, reject) => setTimeout(
        () => reject(new Error('fila do ZIP ficou pendurada')), 2000)),
    ]);
    assert.deepEqual(zip1, createZip(big(1)));
    assert.deepEqual(zip2, createZip(big(2)));
    assert.ok(events1.includes('fallback-sincrono'));
    assert.ok(events2.includes('fallback-sincrono'));
    assert.equal(workers[0].terminated, true);
  } finally {
    if (oldWorker === undefined) delete globalThis.Worker;
    else globalThis.Worker = oldWorker;
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true, value: oldNavigator,
    });
  }
}

console.log('google36-zip-orquestrador-gate-378 OK');
