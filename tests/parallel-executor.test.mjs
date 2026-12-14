// Parallel executor próprio (LIC-142): sem NeMo/deprecated.
// Mock mede economia; campo segue NÃO MEDIDO.
import assert from 'node:assert/strict';
import { runParallel, economyReport } from '../assets/parallel-executor.js';

let calls = 0, active = 0, peak = 0;
const worker = async (task) => {
  calls++; active++; peak = Math.max(peak, active);
  await new Promise(r => setTimeout(r, 2));
  active--;
  return { text: 'T:' + task.source, usage: 10 };
};
// Livrinho: 100 partes, 60 confirmadas em cache, 40 faltando,
// 10 duplicadas entre as faltantes => 30 chamadas, não 500/100.
const cache = new Map();
for (let i = 0; i < 60; i++) cache.set('src-' + i, { text: 'pronto-' + i });
const tasks = [];
for (let i = 0; i < 100; i++) tasks.push({ id: i, source: 'src-' + (i < 90 ? i : i - 10) });
const out = await runParallel(tasks, worker, { concurrency: 4, cache, maxCalls: 30 });
assert.equal(calls, 30);
assert.ok(peak <= 4 && peak > 1, 'paralelo com teto: pico ' + peak);
assert.equal(out.results.length, 100);
assert.equal(out.stats.fromCache, 60);
assert.equal(out.stats.deduped, 10);
assert.equal(out.stats.calls, 30);
assert.equal(out.stats.usage, 300);
assert.equal(out.results[95].text, out.results[85].text);

// Teto duro: orçamento menor que o necessário para antes de gastar.
calls = 0;
await assert.rejects(
  runParallel(tasks.slice(60), worker, { concurrency: 2, maxCalls: 5 }),
  /teto de chamadas/);
assert.equal(calls, 0, 'reserva conferida antes de qualquer despacho');

// Usage ausente nunca vira zero.
const semUsage = await runParallel([{ id: 1, source: 'x' }],
  async () => ({ text: 'y' }), {});
assert.equal(semUsage.stats.usage, null);

// Economia medida no mock, com equação visível.
const eco = economyReport({ baselineCalls: 100, calls: 30, accepted: 100 });
assert.equal(eco.savedCalls, 70);
assert.equal(eco.callsPerAccepted, 0.3);
assert.match(eco.equation, /100 - 30 = 70/);

console.log('parallel-executor: ok');
