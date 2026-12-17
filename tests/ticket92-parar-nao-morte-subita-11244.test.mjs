// Ticket #92 (13/12/2026): a pessoa apertou Parar durante OCR,
// mas o ticket saiu ERR_SUDDEN_DEATH porque o último suspiro da
// sessão anterior continuava em memória. Parada atual e morte
// anterior são fatos diferentes: code=STATE_USER_STOPPED e
// prev=ERR_SUDDEN_DEATH, sem apagar a evidência histórica.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildTicket, diagLine, symptomCode } from '../assets/basico.js';

const lastBreath = { v: '1.1.244', step: 'extract', idx: '10/14',
  ts: Date.now() - 60000, heapMB: 17, vis: 'visible' };
const stopped = 'Você parou. O que ficou guardado continua aqui; Traduzir retoma sem regastar.';

assert.equal(symptomCode({}, { version: '1.1.244', lastBreath, error: stopped }),
  'STATE_USER_STOPPED', 'Parar intencional não é morte súbita atual');
assert.equal(symptomCode({}, { version: '1.1.244', lastBreath,
  error: 'O site pausou para o aparelho descansar.' }),
  'STATE_AUTO_PAUSED', 'auto-pausa limpa também não é morte súbita');
assert.equal(symptomCode({}, { version: '1.1.244', lastBreath }),
  'ERR_SUDDEN_DEATH', 'sem parada atual, suspiro anterior continua classificando');

const diag = diagLine({ version: '1.1.244', lastBreath, error: stopped,
  proof: { ocrPages: 10, ocrMsAvg: 18, ocrMsMax: 37, ocrCached: 10,
    ocrFailures: 6, ocrHist: '9/1/0/0', ocrSuspect: 10, ocrRoutes: 'local:10' } });
assert.match(diag, /\|prev=ERR_SUDDEN_DEATH\|code=STATE_USER_STOPPED$/,
  'DIAG separa parada atual da morte anterior');

const ticket = buildTicket({ version: '1.1.244', stage: 'Parado.',
  error: stopped, lastBreath,
  unifiedLog: '[14:19:06] parado — pronto guardado, Retomar continua' });
assert.match(ticket.body, /code=STATE_USER_STOPPED/);
assert.match(ticket.body, /prev=ERR_SUDDEN_DEATH/);
assert.doesNotMatch(ticket.body, /\|code=ERR_SUDDEN_DEATH/);

const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /error\.outs\?\.\length[\s\S]{0,180}O que já está guardado pode ser baixado/,
  'só promete download quando há saída pronta');
assert.match(basico, /Você parou\. O que ficou guardado continua aqui/,
  'sem saída pronta, mensagem não inventa download');
assert.match(basico, /totalPages: currentProject\?\.pages\?\.length\|\|extracted\?\.pages\?\.length/,
  'ticket durante OCR ainda sabe o total de páginas extraído');

console.log('ticket92: Parar atual separado da morte anterior ok');
