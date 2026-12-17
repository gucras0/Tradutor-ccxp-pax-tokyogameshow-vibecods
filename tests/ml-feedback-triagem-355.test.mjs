import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  parseDiag, importTrainingSet, registerTriageFeedback,
  removeTriageFeedback, evaluateTriageLoop, suggestWithFeedback,
  TRIAGE_FEEDBACK_SCHEMA,
} from '../assets/triagem-ml.js';

const diagWait = 'DIAG: v=1.1.354|name=Pessoa|apiKey=segredo|p=12|pts=2/6|cch=0|hyd=0|mis=0|tries=8|r429=3|r5xx=0|quota=1|code=ERR_PARTIAL_SESSION';
const diagDeath = 'DIAG: p=12|pts=2/6|cch=0|hyd=0|mis=0|tries=1|r429=0|r5xx=0|quota=0|code=ERR_SUDDEN_DEATH';

// Sem consentimento explícito e sem revisão humana, nada entra.
assert.throws(() => registerTriageFeedback(null, {
  diag: diagWait, label: 'waiting-capacity', reviewed: true,
  source: 'human', version: '1.1.355', groupId: 'doc-a',
}), /consentimento/);
assert.throws(() => registerTriageFeedback(null, {
  diag: diagWait, label: 'waiting-capacity', reviewed: false,
  source: 'human', version: '1.1.355', groupId: 'doc-a', consent: true,
}), /revisado/);
// LLM/mock não se autovalida como verdade de treino.
assert.throws(() => registerTriageFeedback(null, {
  diag: diagWait, label: 'waiting-capacity', reviewed: true,
  source: 'llm', version: '1.1.355', groupId: 'doc-a', consent: true,
}), /humana|humano/);

let dataset = null;
for (let i = 0; i < 4; i++) {
  dataset = registerTriageFeedback(dataset, {
    diag: diagWait, label: 'waiting-capacity', reviewed: true,
    source: 'human', version: '1.1.355', groupId: `doc-wait-${i}`,
    consent: true,
  }).dataset;
  dataset = registerTriageFeedback(dataset, {
    diag: diagDeath, label: 'sudden-death', reviewed: true,
    source: 'field', version: '1.1.355', groupId: `doc-death-${i}`,
    consent: true,
  }).dataset;
}
assert.equal(dataset.schema, TRIAGE_FEEDBACK_SCHEMA);
assert.equal(dataset.examples.length, 8);
// Só DIAG canônico saneado é guardado: nome/chave/versão colados somem.
const serialized = JSON.stringify(dataset);
assert.ok(!serialized.includes('Pessoa'));
assert.ok(!serialized.includes('segredo'));
assert.ok(!serialized.includes('apiKey'));
assert.ok(dataset.examples.every((ex) => ex.id && ex.source && ex.version
  && ex.groupId && ex.reviewed === true && ex.diag.startsWith('DIAG:')));

// Duplicata exata não infla o treino.
const dup = registerTriageFeedback(dataset, {
  diag: diagWait, label: 'waiting-capacity', reviewed: true,
  source: 'human', version: '1.1.355', groupId: 'doc-wait-0', consent: true,
});
assert.equal(dup.added, false);
assert.equal(dup.dataset.examples.length, 8);

// Importação schema novo preserva procedência e grupo.
const imported = importTrainingSet(dataset);
assert.equal(imported[0].groupId, 'doc-wait-0');
assert.equal(imported[0].source, 'human');

// Loop fechado seguro: validação por grupo passa, ML sugere e o
// fallback determinístico continua nomeado; ML não fecha ticket.
const evaluation = evaluateTriageLoop(dataset);
assert.equal(evaluation.enabled, true);
assert.equal(evaluation.reviewed, 8);
assert.equal(evaluation.groups, 8);
assert.equal(evaluation.leaveOneGroupOut.accuracy, 1);
assert.ok(evaluation.baselineAccuracy <= 1);
const suggestion = suggestWithFeedback(parseDiag(diagWait).features, dataset);
assert.equal(suggestion.label, 'waiting-capacity');
assert.equal(suggestion.fallback, 'waiting-capacity');
assert.equal(suggestion.closesTicket, false);
assert.equal(suggestion.spendsCalls, 0);

// Pouco dado: ML desliga (null) e volta ao padrão determinístico.
const little = { schema: TRIAGE_FEEDBACK_SCHEMA, examples: dataset.examples.slice(0, 2) };
assert.equal(evaluateTriageLoop(little).enabled, false);
const off = suggestWithFeedback(parseDiag(diagWait).features, little);
assert.equal(off.label, null);
assert.equal(off.fallback, 'waiting-capacity');
assert.match(off.reason, /insuficiente|desligado/i);

// Revogação/apagamento: exemplo sai do dataset local.
const removed = removeTriageFeedback(dataset, dataset.examples[0].id);
assert.equal(removed.examples.length, 7);
assert.ok(!removed.examples.some((ex) => ex.id === dataset.examples[0].id));

// Página: consentimento explícito, armazenamento só local, sem rede,
// apagar feedback e exportar treino; nada automático/escondido.
const page = readFileSync(new URL('../triagem-ml.html', import.meta.url), 'utf8');
assert.match(page, /connect-src 'none'/);
assert.match(page, /id="feedback-consentimento"/);
assert.match(page, /id="registrar-feedback"/);
assert.match(page, /id="apagar-feedback"/);
assert.match(page, /só neste aparelho/i);
const boot = readFileSync(new URL('../assets/boot-triagem-ml.js', import.meta.url), 'utf8');
assert.match(boot, /localStorage/);
assert.match(boot, /registerTriageFeedback/);
assert.match(boot, /suggestWithFeedback/);
assert.ok(!/fetch\s*\(/.test(boot), 'feedback de triagem não usa rede');
console.log('ml-feedback-triagem-355 ok');
