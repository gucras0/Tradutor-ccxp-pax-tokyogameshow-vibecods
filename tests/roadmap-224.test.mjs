import assert from 'node:assert/strict';
import { verifyFixLoop } from '../assets/api.js';
import { checkpointMetaFor, collectCheckpointMeta, mergeCheckpointRecords }
  from '../assets/ocr-rota.js';

// LIC-224: F5 sobrevive ao Retomar — assinatura casa em projeto
// novo (gate reconciliado local) e anel viaja no checkpoint.
const src = 'The brave knight crossed the dark forest and found the ancient dragon sleeping near the river.';
const bad = 'O cavaleiro corajoso atravessou a floresta escura.';
const mk = ring => ({ parts: [{ source: `<!-- página 1 -->\n${src}`,
  translation: bad, start: 1, end: 1, status: 'com problema',
  translationEngine: 'gemini' }], pages: [src], glossary: [],
  targetLanguage: 'português brasileiro', negativeMemory: ring || [] });
let calls = 0; const progress = [];
const fetchImpl = async () => { calls++;
  return { ok: true, status: 200, json: async () => ({
    candidates: [{ content: { parts: [{ text: bad }] } }],
    usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 10 } }) }; };
const opts = v => ({ provider: 'gemini', apiKey: 'x', appVersion: v,
  targetLanguage: 'português brasileiro', fetchImpl,
  onProgress: p => progress.push(p) });

const p1 = mk();
await verifyFixLoop(p1, opts('1.1.277'));
assert.equal(calls, 1);
const ring = p1.negativeMemory;
assert.ok(ring.length >= 1 && ring[0].version === '1.1.277');

// Checkpoint: meta grava, coleta e funde sem perder o anel.
const meta = checkpointMetaFor({ parts: [bad], info: { parts: 1, pages: 1 },
  project: p1, pendingRepair: [1], suspectParts: [], old: {} });
assert.deepEqual(meta.negativeMemory, ring, 'meta do checkpoint leva anel');
const collected = collectCheckpointMeta(
  [['partes:job1', { parts: [bad], totalParts: 1, totalPages: 1,
    pendingRepair: [1], negativeMemory: ring }]],
  () => ({ parts: 1, pages: 1 }));
assert.deepEqual(collected.get('job1').negativeMemory, ring,
  'coleta do checkpoint recoloca anel');
const merged = mergeCheckpointRecords(
  { parts: [bad], readyParts: 1, negativeMemory: ring, savedAt: 1 },
  { parts: [bad], readyParts: 1, negativeMemory: [], savedAt: 2 });
assert.deepEqual(merged.negativeMemory, ring,
  'fusão não apaga anel com registro sem anel');

// Retomar: projeto NOVO (sem gateRecords) com anel restaurado barra.
const p2 = mk(collected.get('job1').negativeMemory);
const out2 = await verifyFixLoop(p2, opts('1.1.277'));
assert.equal(calls, 1, 'Retomar não regasta mesma falha+versão');
assert.equal(out2.aiCalls, 0);
assert.deepEqual(p2.pendingRepair, [1]);
assert.ok(progress.some(p => p.motivo === 'memoria_negativa'));

// Controle: versão nova despacha (retry legítimo).
const p3 = mk(ring);
await verifyFixLoop(p3, opts('1.1.278'));
assert.equal(calls, 2, 'versão nova tenta de novo');
console.log('roadmap-224 ok');
