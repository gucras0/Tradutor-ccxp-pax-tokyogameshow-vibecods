import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sinaisDoLog, mergeSinaisContadores } from '../assets/sensores-ticket.js';
import { logEvent, unifiedLogText, createUnifiedLog } from '../assets/terminal.js';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

// #76 campo v1.1.215: 5/88 guardadas, erros429=8, erros5xx=8,
// longTasks=200, tentativasTotais=0. Log do ticket é cauda truncada
// (2600 chars): despacho sai, linha genérica lotada (429/503) fica.
{
  const buf = createUnifiedLog();
  for (let i = 1; i <= 12; i++) {
    buf.push('dispatch', { part: i, total: 88, provider: 'gemini', model: 'gemini-3.5-flash-lite' });
    buf.push('api-dispatch', { part: i, total: 88, provider: 'gemini', chars: 12000, attempt: 1 });
    buf.push('api-error', { part: i, total: 88, status: i % 2 ? 429 : 503, code: 'server', ms: 10 });
  }
  for (let i = 0; i < 40; i++) {
    buf.push('stage', { what: 'A IA está lotada — retomando sozinho… todas as chaves lotadas (429/503); retomando sozinho em 5s sem despachar — o pronto está guardado' });
    buf.push('progress', { what: '7% · A IA está lotada — retomando sozinho…' });
    buf.push('wait-limit', { waitMs: 5000, attempt: 1, statusCode: 429 });
  }
  buf.push('longtask', { pages: 200, ms: 30000, maxMs: 2000 });
  const tail = unifiedLogText(buf, 'pt'); // teto padrão 2600 chars
  const s = sinaisDoLog(tail);
  // Genérico (429/503) não é HTTP medido: não infla os dois iguais.
  assert.ok(s.erros429 < 40, '429 genérico inflado: ' + s.erros429);
  assert.ok(s.erros5xx < 40, '5xx genérico inflado: ' + s.erros5xx);
  assert.equal(s.longTasks, 200);
  // Contador de sessão (fora do log truncado) salva tentativas/erros.
  const merged = mergeSinaisContadores(s, { tentativasTotais: 12, erros429: 6, erros5xx: 6 });
  assert.equal(merged.tentativasTotais, 12, 'tentativas zeradas com contador vivo');
  assert.equal(merged.erros429, 6); assert.equal(merged.erros5xx, 6);
  assert.equal(merged.ultimoSinal, 'provedor');
}
// HTTP real continua contando.
{
  const log = [logEvent('pt', 'wait-limit', { waitMs: 5000, attempt: 1, statusCode: 429 }),
    logEvent('pt', 'api-error', { part: 3, total: 88, status: 503, code: 'server', ms: 10 })].join('\n');
  const s = sinaisDoLog(log);
  assert.equal(s.erros429, 1); assert.equal(s.erros5xx, 1);
}
// basico alimenta contador no caminho real e usa no ticket.
const basico = read('assets/basico.js');
assert.match(basico, /contadoresSessao/, 'sem contador de sessão fora do log truncado');
assert.match(basico, /mergeSinaisContadores\(sinaisDoLog/, 'ticket não funde contador com log');
// Contador 0 (sessão nova/log antigo) não apaga positivo do log.
{
  const m = mergeSinaisContadores({ tentativasTotais: 3, erros429: 2, erros5xx: 1, ultimoSinal: 'provedor' },
    { tentativasTotais: 0, erros429: 0, erros5xx: 0 });
  assert.equal(m.tentativasTotais, 3); assert.equal(m.erros429, 2); assert.equal(m.erros5xx, 1);
}
assert.match(read('assets/idb-checkpoint.js'), /req\.onblocked/, 'open progresso sem onblocked: trava calado');
console.log('ticket76-sensor-tentativas-11216 ok');
