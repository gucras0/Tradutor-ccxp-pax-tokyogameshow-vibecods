// LIC-269: Google11 — contrações modais, prefixo pt fechado,
// kept solto, verifyFixOk booleano e nome próprio sem cruzar parágrafo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { semanticContrastCheck } from '../assets/qualidade.js';
import { gateParts } from '../assets/gate.js';
import { magicGate } from '../assets/magic-gate.js';
import { properNameIssues } from '../assets/api.js';

const c = (source, translation) =>
  semanticContrastCheck({ source, translation, sourceLanguage: 'en', targetLanguage: 'pt' });
const NEG = 'negação pode ter invertido — conferir sentido';

test('contrações modais/perfeitas dos dois lados', () => {
  for (const s of ["She couldn't open the blue door", "She wouldn't open it",
    "She shouldn't open it", "She hasn't opened it", "They haven't opened it",
    "She hadn't opened it", "She mustn't open it", "She needn't open it"]) {
    assert.deepEqual(c(s, 'Ela não abriu a porta azul'), [], s);
    assert.ok(c(s, 'Ela abriu a porta azul').includes(NEG), s);
  }
});

test('prefixo pt genérico não esconde inversão; negativo real não acusa', () => {
  assert.ok(c("They didn't start the game", 'Eles iniciaram o jogo').includes(NEG));
  assert.ok(c('She did not discover it', 'Ela descobriu').includes(NEG));
  assert.ok(c('Do not enter', 'Entre imediatamente').includes(NEG));
  assert.deepEqual(c('She is not happy', 'Ela está infeliz'), []);
  assert.deepEqual(c('It is not possible', 'É impossível'), []);
});

test('kept solto não isenta; keep out continua certo', () => {
  assert.ok(c('She kept the blue key', 'Ela não guardou a chave azul').includes(NEG));
  assert.deepEqual(c('Keep out', 'Não entre'), []);
  assert.deepEqual(c('She stayed inside', 'Ela não saiu'), []);
});

test('consumidor: detector → gate → magicGate; verifyFixOk 0/1/false/true', () => {
  const inv = [{ source: "She couldn't open the blue door", translation: 'Ela abriu a porta azul' }];
  const qa = inv.map(p => c(p.source, p.translation));
  assert.equal(gateParts(inv, { sourceLanguage: 'en', targetLanguage: 'pt', qaIssuesByIndex: qa })[0].verdict, 'SUSPEITA');
  const p = [{ source: 'Hello', translation: 'Olá' }];
  const recs = gateParts(p, { sourceLanguage: 'en', targetLanguage: 'pt' });
  for (const v of [0, false]) {
    const r = magicGate({ targetLanguage: 'pt', parts: p, gateRecords: recs, verifyFixOk: v });
    assert.equal(r.status, 'BLOCK'); assert.equal(r.decision.code, 'VERIFY_FIX');
  }
  for (const v of [1, true])
    assert.equal(magicGate({ targetLanguage: 'pt', parts: p, gateRecords: recs, verifyFixOk: v }).status, 'PASS');
});

test('nome próprio não cruza parágrafo, mas nome real continua barrado', () => {
  assert.deepEqual(properNameIssues('# Knight\n\nText.', '# Cavaleiro\n\nTexto.'), []);
  assert.ok(properNameIssues('John Smith arrived.', 'Ele chegou.').length > 0);
  assert.deepEqual(properNameIssues('John Smith arrived.', 'John Smith chegou.'), []);
});
