import test from 'node:test';
import assert from 'node:assert/strict';
import { semanticContrastCheck } from '../assets/qualidade.js';
import { gateParts } from '../assets/gate.js';
import { magicGate } from '../assets/magic-gate.js';

const check = (source, translation) => semanticContrastCheck({
  source, translation, sourceLanguage: 'en', targetLanguage: 'pt' });

test('LIC-268 qualidade: contração inglesa não gera falso positivo nem negativo', () => {
  assert.deepEqual(check("He didn't open the door", 'Ele não abriu a porta'), []);
  assert.ok(check("He didn't open the door", 'Ele abriu a porta')
    .some(i => /negação/.test(i)));
  assert.deepEqual(check('He didn’t open the door', 'Ele não abriu a porta'), []);
  assert.deepEqual(check("He can't help it", 'Ele não consegue evitar'), []);
  assert.deepEqual(check("She won't come", 'Ela não virá'), []);
  assert.ok(check("She won't come", 'Ela virá').some(i => /negação/.test(i)));
});

test('LIC-268 qualidade: stay solto não isenta, stayed inside continua certo', () => {
  assert.ok(check('She stayed in the room', 'Ela não ficou no quarto')
    .some(i => /negação/.test(i)));
  assert.deepEqual(check('He stayed inside', 'Ele não saiu'), []);
  assert.deepEqual(check('Keep out', 'Não entre'), []);
});

test('LIC-268 magic-gate: qaIssuesByIndex do chamador barra, sem ele passa', () => {
  const parts = [{ source: 'She stayed in the room', translation: 'Ela não ficou no quarto' }];
  const qaIssuesByIndex = parts.map(p => check(p.source, p.translation));
  assert.ok(qaIssuesByIndex[0].length > 0);
  assert.equal(gateParts(parts, { sourceLanguage: 'en', targetLanguage: 'pt', qaIssuesByIndex })[0].verdict, 'SUSPEITA');
  const verdict = magicGate(
    { targetLanguage: 'pt', verifyFix: { ok: true }, parts },
    { sourceLanguage: 'en', qaIssuesByIndex });
  assert.equal(verdict.status, 'BLOCK');
  assert.equal(verdict.allowed, false);
});
