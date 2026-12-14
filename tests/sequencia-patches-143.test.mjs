// LIC-143: sequência bus→scheduler→parallel→swarm→evidence→
// magic/export, tudo mock/local, zero fichinha, nenhum modelo.
import assert from 'node:assert/strict';
import { createTranslationBus } from '../assets/translation-bus.js';
import { chooseConcurrency, chooseStrategy } from '../assets/scheduler.js';
import { runSwarm, SWARM_ROLES } from '../assets/swarm.js';
import { buildEvidence } from '../assets/evidence.js';
import { magicGate, assertMagicGate } from '../assets/magic-gate.js';

// Bus: contrato único, motor desconhecido e destino ausente barram
// antes de gastar; usage/confiança ausentes são null, nunca zero.
let calls = 0;
const bus = createTranslationBus({
  neural: async part => { calls++; return { text: 'Mba’éichapa', model: 'mock-nllb' }; },
});
const out = await bus.translate('neural',
  { source: 'Hello', sourceLanguage: 'inglês' },
  { targetLanguage: 'guarani' });
assert.equal(out.text, 'Mba’éichapa');
assert.equal(out.engine, 'neural');
assert.equal(out.usage, null);
assert.equal(out.confidence, null);
await assert.rejects(() => bus.translate('google', {}, { targetLanguage: 'guarani' }),
  /ainda não ligado/);
await assert.rejects(() => bus.translate('neural', {}, {}), /targetLanguage ausente/);
assert.equal(calls, 1);

// Scheduler: confirmado é reuse zero chamada; concorrência
// conservadora sem medição, 1 sob pressão, sobe só com folga.
assert.equal(chooseStrategy({ translation: 'pronto' }).calls, 0);
assert.equal(chooseConcurrency({}), 1);
assert.equal(chooseConcurrency({ memoryPressure: 'high' }), 1);
assert.equal(chooseConcurrency({ memoryPressure: 'low', deviceMemoryGB: 16 }), 3);
assert.equal(chooseStrategy({ source: 'x', suspect: true }).strategy,
  'local-then-review');
assert.equal(chooseStrategy({ source: 'x' }).temperature, null);

// Swarm: sete funções, cópia vira divergência sem votação e
// nunca ready; parte limpa passa nas funções, gate ainda decide.
const bad = await runSwarm({ source: 'The blue door is open.',
  translation: 'The blue door is open.', targetLanguage: 'guarani',
  translationEngine: 'neural' });
assert.equal(bad.roles.length, SWARM_ROLES.length);
assert.equal(bad.divergent, true);
assert.equal(bad.ready, false);
const goodPart = { source: 'The blue door is open.',
  translation: 'Pe oga rokẽ hovy ojepe’a.', sourceLanguage: 'inglês',
  targetLanguage: 'guarani', translationEngine: 'neural',
  translationModel: 'mock-nllb' };
const good = await runSwarm(goodPart);
assert.equal(good.verdict, 'ok');
assert.equal(good.ready, false);

// Evidence: diz por que bloqueou, sem carregar texto nem chave.
const evBad = buildEvidence({ source: 'x', translation: 'x' }, { swarm: bad });
assert.equal(evBad.status, 'suspect');
assert.ok(evBad.reasons.some(r => /adversary/.test(r)));
const evGood = buildEvidence(goodPart, { swarm: good });
assert.equal(evGood.status, 'ok');
assert.equal(evGood.engine, 'neural');

// Magic Gate: PASS só com veredito + verifyFix; inglês como
// guarani e verify ausente são BLOCK, nunca "Pronto!".
const project = { parts: [goodPart], targetLanguage: 'guarani',
  sourceLanguage: 'inglês', verifyFix: { ok: true } };
assert.equal(magicGate(project).status, 'PASS');
assert.equal(assertMagicGate(project).allowed, true);
const english = { parts: [{ ...goodPart,
  translation: 'The blue door is open.' }],
  targetLanguage: 'guarani', sourceLanguage: 'inglês',
  verifyFix: { ok: true } };
assert.equal(magicGate(english).status, 'BLOCK');
assert.throws(() => assertMagicGate(english), /Magic Gate BLOCK/);
assert.equal(magicGate({ ...project, verifyFix: null }).status, 'BLOCK');
console.log('sequencia-patches-143 ok');
