import assert from 'node:assert/strict';
import { verifyFixLoop } from '../assets/api.js';

// LIC-223 (roadmap F5): memória negativa barra regasto em produção.
// Mesma falha exata, mesma versão: reparo não despacha de novo,
// parte fica pendente nomeada; versão nova = retry legítimo.
const src = 'The brave knight crossed the dark forest and found the ancient dragon sleeping near the river.';
const bad = 'O cavaleiro corajoso atravessou a floresta escura.';
const project = { parts: [{ source: `<!-- página 1 -->\n${src}`,
  translation: bad, start: 1, end: 1, status: 'com problema',
  translationEngine: 'gemini' }],
  pages: [src], glossary: [], targetLanguage: 'português brasileiro' };
let calls = 0; const progress = [];
const fetchImpl = async () => { calls++;
  return { ok: true, status: 200, json: async () => ({
    candidates: [{ content: { parts: [{ text: bad }] } }],
    usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 10 } }) }; };
const opts = v => ({ provider: 'gemini', apiKey: 'x', appVersion: v,
  targetLanguage: 'português brasileiro', fetchImpl,
  onProgress: p => progress.push(p) });

const out1 = await verifyFixLoop(project, opts('1.1.276'));
assert.equal(calls, 1, 'primeira vez despacha');
assert.equal(out1.aiCalls, 1);
assert.ok(project.negativeMemory?.length >= 1, 'falha registrada no anel');
assert.equal(project.negativeMemory[0].version, '1.1.276',
  'versão do app entra no registro (não vazio)');

const out2 = await verifyFixLoop(project, opts('1.1.276'));
assert.equal(calls, 1, 'mesma falha+versão não regasta fichinha');
assert.equal(out2.aiCalls, 0);
assert.deepEqual(project.pendingRepair, [1], 'pendente não some');
assert.ok(progress.some(p => p.phase === 'reparo-tentativa' &&
  p.motivo === 'memoria_negativa' && p.despachada === 0),
  'motivo nomeado no log, sem despacho');

const out3 = await verifyFixLoop(project, opts('1.1.277'));
assert.equal(calls, 2, 'versão nova é retry legítimo, não barrado');
assert.equal(out3.aiCalls, 1);
console.log('roadmap-223 ok');
