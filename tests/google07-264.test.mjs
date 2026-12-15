// LIC-264: SWARM-GOOGLE-07 auditada — fronteira do log no formato
// real do terminal, NEUTRA velha não esconde suspeita nova, cache
// isolado não fabrica total 0, detector semântico leve en→pt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sinaisDoLog } from '../assets/sensores-ticket.js';
import { reconcileGateRecords } from '../assets/gate.js';
import { normalizeUsage } from '../assets/token-base.js';
import { semanticContrastCheck } from '../assets/qualidade.js';
import { magicGate } from '../assets/magic-gate.js';

test('fronteira aceita HH:MM:SS sem colchetes e jobTag não vaza rodada seguinte', () => {
  const log = [
    '09:00:01 ▶ rodada v1.1.289 job=job-aaaa1111',
    '09:00:02 ⇢ despacho p1 gemini',
    '09:05:00 ▶ rodada v1.1.289 job=job-bbbb2222',
    '09:05:01 ⇢ despacho p1 nvidia',
    '09:05:02 ✗ fetch p1 HTTP 429',
  ].join('\n');
  const semJob = sinaisDoLog(log);
  assert.equal(semJob.tentativasTotais, 1);
  assert.equal(semJob.erros429, 1);
  const soA = sinaisDoLog(log, { jobTag: 'job-aaaa1111' });
  assert.equal(soA.tentativasTotais, 1);
  assert.equal(soA.erros429, 0);
});

test('NEUTRA antiga não vence evidência suspeita nova', () => {
  const parts = [{ source: 'Hello', translation: 'Olá', targetLanguage: 'pt',
    evidence: { status: 'suspect', qa: { ok: false, issues: [] } } }];
  const old = [{ index: 1, verdict: 'NEUTRA', reasons: ['manual'],
    textHash: reconcileGateRecords(parts)[0].textHash }];
  assert.equal(reconcileGateRecords(parts, old,
    { targetLanguage: 'pt' })[0].verdict, 'SUSPEITA');
});

test('cache isolado não fabrica totalTokens 0', () => {
  assert.equal(normalizeUsage({ cachedContentTokenCount: 500 }).totalTokens, null);
});

test('detector semântico barra cor/antônimo trocados sem falso positivo em metáfora', () => {
  const bad = semanticContrastCheck({ source: 'The blue door is open',
    translation: 'porta preta fechada', sourceLanguage: 'en', targetLanguage: 'pt' });
  assert.ok(bad.some(i => /cor trocada/.test(i)));
  assert.ok(bad.some(i => /antônimo/.test(i)));
  assert.deepEqual(semanticContrastCheck({ source: 'The blue door is open',
    translation: 'A porta azul está aberta', sourceLanguage: 'en', targetLanguage: 'pt' }), []);
  assert.deepEqual(semanticContrastCheck({ source: 'He felt blue all day',
    translation: 'Ele se sentiu triste o dia todo', sourceLanguage: 'en', targetLanguage: 'pt' }), []);
  assert.deepEqual(semanticContrastCheck({ source: 'They bought it on the black market',
    translation: 'Eles compraram no mercado paralelo', sourceLanguage: 'en', targetLanguage: 'pt' }), []);
});

test('Magic Gate lê verifyFixOk=0 como reprovado, não ausente', () => {
  const v = magicGate({ targetLanguage: 'pt', verifyFixOk: 0,
    parts: [{ source: 'Hello world.', translation: 'Olá mundo.' }] });
  assert.equal(v.status, 'BLOCK');
  assert.equal(v.decision.verifyFixOk, false);
});
