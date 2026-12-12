import assert from 'node:assert/strict';
import { verifyFixLoop } from '../assets/api.js';

const src = 'The brave knight crossed the dark forest and found the ancient dragon sleeping near the river.';
const bad = 'O cavaleiro corajoso atravessou a floresta escura.';
const good = 'O cavaleiro corajoso atravessou a floresta escura e encontrou o dragão antigo dormindo perto do rio.';
const mkProject = () => ({ parts: [{ source: `<!-- página 1 -->\n${src}`,
  translation: bad, start: 1, end: 1, status: 'com problema' }],
  pages: [src], glossary: [], targetLanguage: 'português brasileiro' });
// glosa: marcador faltando = crítico reparável
let calls = 0; const progress = [];
const fetchImpl = async () => { calls++;
  if (calls === 1) return { ok: false, status: 503,
    json: async () => ({ error: { message: 'high demand' } }) };
  return { ok: true, status: 200, json: async () => ({
    candidates: [{ content: { parts: [{ text: `<!-- página 1 -->\n${good}` }] } }],
    usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 10 } }) }; };
const project = mkProject();
const out = await verifyFixLoop(project, { provider: 'gemini', apiKey: 'x',
  targetLanguage: 'português brasileiro', fetchImpl, repairWaitMs: 1,
  onProgress: p => progress.push(p) });
assert.equal(calls, 2, '503 espera e retoma sozinho');
assert.match(project.parts[0].translation, /dragão antigo/);
assert.ok(progress.some(p => p.phase === 'reparo-esperando' && p.fixIndex === 1),
  'contagem não pula na espera');
assert.equal(out.aiCalls, 2);

// 503 sempre: não lança, marca pendente, teto respeitado.
calls = 0;
const p2 = mkProject();
const out2 = await verifyFixLoop(p2, { provider: 'gemini', apiKey: 'x',
  targetLanguage: 'português brasileiro', repairWaitMs: 1,
  fetchImpl: async () => { calls++; return { ok: false, status: 503,
    json: async () => ({ error: { message: 'high demand' } }) }; } });
assert.ok(calls <= 3, 'teto tentativas reparo: ' + calls);
assert.deepEqual(p2.pendingRepair, [1]);
assert.equal(out2.pendingRepair.length, 1);
console.log('campo-reparo-503-11212 ok');
