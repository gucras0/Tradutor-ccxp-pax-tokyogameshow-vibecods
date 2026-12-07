// Economia de KV: lote grande no cliente, dia do evento preservado,
// cache de leitura maior — sem maquiar número, só atrasar o envio.
import assert from 'node:assert'; import fs from 'node:fs';
import { sanitizeStatEvent, statCounterKeys, recordStatEvents, COUNTERS_KEY } from '../assets/estatisticas.js';
const app = fs.readFileSync('assets/app.js', 'utf8');
const worker = fs.readFileSync('worker/worker.mjs', 'utf8');
// Cliente: fila guardada no aparelho, um POST a cada 5 min / 25 eventos / sair.
assert.ok(app.includes('tradutor-stats-fila-v1'), 'fila persiste no aparelho');
assert.ok(app.includes('now-statsLastSent<300000'), 'no máximo um POST a cada 5 min');
assert.ok(app.includes('statsQueue.length<25'), 'lote de 25 sai na hora');
assert.ok(!app.includes("visibilitychange',()=>{if(document.hidden)flushStats()}"), 'esconder a aba não manda POST');
assert.ok(app.includes("addEventListener('pagehide'"), 'ao sair, descarrega');
assert.ok(app.includes('statsQueue.unshift(...events)'), 'falha de rede volta pra fila');
assert.ok(app.includes('saveStatsQueue()}render()'), 'desligar estatística joga a fila fora');
// Worker: lote de até 200, leitura das estatísticas em cache de 5 min.
assert.ok(worker.includes('body.events.slice(0, 200)'));
assert.ok(worker.includes('pendingStats.length >= 200'));
assert.ok(!/max-age=30(?![0-9])/.test(worker), 'sem cache de 30s nas estatísticas');
// Dia do evento: lote atrasado conta no dia certo, não no dia do envio.
const agora = new Date('2026-12-07T12:00:00Z');
assert.equal(sanitizeStatEvent({ event: 'visita', dia: '2026-12-06' }, 'BR', agora).dia, '2026-12-06');
assert.equal(sanitizeStatEvent({ event: 'visita', dia: '2999-01-01' }, 'BR', agora).dia, undefined, 'futuro não entra');
assert.equal(sanitizeStatEvent({ event: 'visita', dia: 'lixo' }, 'BR', agora).dia, undefined);
assert.ok(statCounterKeys({ event: 'visita', dia: '2026-12-06' }, agora).includes('dia:2026-12-06:visita'));
// Lote de 200 eventos = 1 get + 1 put.
{
  let gets = 0, puts = 0; const store = new Map();
  const kv = { async get(k) { gets++; return store.get(k) ?? null; }, async put(k, v) { puts++; store.set(k, v); }, async list() { return { keys: [], list_complete: true }; } };
  const eventos = Array.from({ length: 200 }, () => sanitizeStatEvent({ event: 'visita', aparelho: 'celular', dia: '2026-12-07' }, 'BR', agora));
  await recordStatEvents(kv, eventos, agora);
  assert.equal(puts, 1); assert.equal(gets, 1);
  assert.equal(JSON.parse(store.get(COUNTERS_KEY))['ev:visita'], 200, 'nenhum evento some no lote');
}
console.log('kv-economia.test.mjs OK');
