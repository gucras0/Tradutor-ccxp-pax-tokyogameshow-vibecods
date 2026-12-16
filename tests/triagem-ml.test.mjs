import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseDiag, suggestLabel, importTrainingSet, TRIAGE_LABELS,
  TRIAGE_MAX_INPUT_CHARS } from '../assets/triagem-ml.js';

const diag = (code, pts) =>
  `DIAG: v=1.1.318|dev=linux|p=12|pts=${pts}|cch=0|hyd=0|mis=0|code=${code}`;

const partial = parseDiag(diag('ERR_PARTIAL_SESSION', '2/6'));
assert.deepEqual(partial.features, {
  code: 'ERR_PARTIAL_SESSION', progress: 'partial', pages: 'medium', saved: 'reported', provider: 'unknown',
});
assert.deepEqual(partial.counts, {
  pages: 12, ready: 2, total: 6, cached: 0, hydrated: 0, missing: 0,
  attempts: 0, errors429: 0, errors5xx: 0, quota: 0,
});
assert.equal(parseDiag(' [10:00] chave=segredo'), null);
assert.equal(parseDiag('DIAG: code=ERR_BAD|pts=lots'), null);
assert.equal(parseDiag('DIAG: code=ERR_HYDRATION_GAP|pts=0/2|cch=2|hyd=0|mis=1').features.saved, 'hydration-gap');
assert.equal(parseDiag('DIAG: code=NO_PROOF|pts=0/0|p=0|cch=0|hyd=0|mis=0').features.progress, 'unreported');
const providerWait = parseDiag('DIAG: code=ERR_PARTIAL_SESSION|pts=2/6|tries=8|r429=3|r5xx=0|quota=1');
assert.equal(providerWait.features.provider, 'rate-limited');
assert.deepEqual(
  { attempts: providerWait.counts.attempts, errors429: providerWait.counts.errors429, quota: providerWait.counts.quota },
  { attempts: 8, errors429: 3, quota: 1 },
);
assert.equal(suggestLabel(providerWait), 'waiting-capacity');
// 5xx não é espera; 429+5xx é misto, nunca só espera.
assert.equal(parseDiag('DIAG: code=ERR_PARTIAL_SESSION|pts=2/6|r429=0|r5xx=2').features.provider, 'server-error');
assert.equal(parseDiag('DIAG: code=ERR_PARTIAL_SESSION|pts=2/6|r429=1|r5xx=1').features.provider, 'mixed');
// Lista branca: nome/chave colados não entram na saída.
assert.equal(parseDiag('DIAG: code=NO_PROOF|name=Pessoa|apiKey=secret').counts.pages, 0);
assert.ok(!JSON.stringify(partial).includes('1.1.318'));
assert.ok(!JSON.stringify(partial).includes('linux'));
// Limite de entrada: maior que o teto recusa inteiro.
assert.equal(parseDiag('x'.repeat(TRIAGE_MAX_INPUT_CHARS + 1)), null);
assert.equal(parseDiag(null), null);

assert.throws(() => importTrainingSet({ schema: 2, examples: [] }), /inválido/);
assert.equal(TRIAGE_LABELS.includes('waiting-capacity'), true);
assert.equal(importTrainingSet({ schema: 1, examples: [
  { label: 'waiting-capacity', diag: 'DIAG: code=ERR_PARTIAL_SESSION|pts=2/6|r429=3' },
] })[0].features.provider, 'rate-limited');

const { diagLine, buildTicket } = await import('../assets/basico.js');
const diagnostic = diagLine({
  version: '1.1.318',
  signals: { tentativasTotais: 8, erros429: 3, erros5xx: 0, quotaExcedida: 1 },
});
assert.match(diagnostic, /\|tries=8\|r429=3\|r5xx=0\|quota=1\|code=NO_PROOF$/);
assert.ok(!diagnostic.includes('apiKey'));
assert.ok(!diagnostic.includes('=?'), 'sem ? como valor no DIAG');
assert.match(diagLine({}), /DIAG: v=sem-versao\|/);
const ticket = buildTicket({
  version: '1.1.318',
  sensores: { sinais: { tentativasTotais: 8, erros429: 3, erros5xx: 0, quotaExcedida: 1 } },
});
assert.match(ticket.body, /\|tries=8\|r429=3\|r5xx=0\|quota=1\|code=NO_PROOF/);

const page = readFileSync(new URL('../triagem-ml.html', import.meta.url), 'utf8');
assert.match(page, /connect-src 'none'/);
assert.match(page, /sem chamadas de rede/);
// coletarSensores: sinais só contadores da lista branca, com teto,
// sem chave/nome; e o caminho real chega ao DIAG do ticket.
const { coletarSensores } = await import('../assets/sensores-ticket.js');
const sensores = await coletarSensores({ versao: '1.1.318',
  sinais: { tentativasTotais: 8, erros429: 3, erros5xx: 0, quotaExcedida: 1,
    apiKey: 'secret', name: 'Pessoa', ultimoSinal: 'provedor' },
  nav: {}, win: {}, doc: {} });
assert.equal(sensores.sinais.tentativasTotais, 8);
assert.equal(sensores.sinais.erros429, 3);
assert.ok(!JSON.stringify(sensores).includes('secret'));
assert.ok(!JSON.stringify(sensores).includes('Pessoa'));
const ticketReal = buildTicket({ version: '1.1.318', sensores });
assert.match(ticketReal.body, /\|tries=8\|r429=3\|r5xx=0\|quota=1\|code=/);
console.log('triagem-ml ok');
