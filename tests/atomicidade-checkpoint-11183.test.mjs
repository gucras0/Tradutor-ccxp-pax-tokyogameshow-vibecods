// Auditoria banco/IA 11/12/2026: parte pronta dentro da janela de
// throttle (2s) não pode sumir se o Android matar a aba sem pagehide
// (LMK) — Retomar regastaria parte já cobrada. Throttle precisa de
// trailing edge: o último pedido sempre grava, com dado fresco.
// Duas abas traduzindo o mesmo livro = gasto dobrado: Web Lock
// ifAvailable recusa a segunda rodada; sem locks, degrada honesto.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTrailingSaver, acquireRunLock } from '../assets/basico.js';

// relógio/timer falsos determinísticos
function fakeClock() {
  let t = 0, id = 0; const timers = new Map();
  return {
    now: () => t,
    schedule: (fn, ms) => { const k = ++id; timers.set(k, { fn, at: t + ms }); return k; },
    cancel: k => timers.delete(k),
    advance: ms => { t += ms;
      for (const [k, v] of [...timers]) if (v.at <= t) { timers.delete(k); v.fn(); } },
  };
}

{
  const clock = fakeClock(); const saved = [];
  let state = 'parte1';
  const saver = createTrailingSaver(() => { saved.push(state); return Promise.resolve(); },
    { intervalMs: 2000, ...clock });
  await saver.request();            // grava já (primeira)
  state = 'parte2';
  clock.advance(500);
  saver.request();                  // dentro da janela: agenda trailing
  state = 'parte3';
  clock.advance(500);
  saver.request();                  // idem, sem duplicar timer
  assert.deepEqual(saved, ['parte1'], 'ainda na janela, sem gravar dobrado');
  clock.advance(1000);              // fecha a janela de 2s
  await Promise.resolve();
  assert.deepEqual(saved, ['parte1', 'parte3'],
    'trailing grava o estado fresco (parte3), não perde a última');
  // force grava na hora e cancela trailing pendente
  state = 'parte4'; saver.request();
  state = 'parte5'; await saver.request(true);
  clock.advance(5000); await Promise.resolve();
  assert.deepEqual(saved, ['parte1', 'parte3', 'parte5'], 'force cancela trailing');
}

// Web Lock: segunda aba recusada; liberar permite de novo; sem locks degrada
{
  let held = false;
  const locks = { request: async (name, opts, cb) => {
    if (held && opts.ifAvailable) return cb(null);
    held = true;
    try { return await cb({ name }); } finally { held = false; }
  } };
  const release1 = await acquireRunLock(locks);
  assert.equal(typeof release1, 'function', 'primeira aba pega o lock');
  assert.equal(await acquireRunLock(locks), null, 'segunda aba recusada');
  release1(); await new Promise(r => setTimeout(r, 0));
  const release2 = await acquireRunLock(locks);
  assert.equal(typeof release2, 'function', 'depois de liberar, pega de novo');
  release2();
  const semLocks = await acquireRunLock(undefined);
  assert.equal(typeof semLocks, 'function', 'sem Web Locks degrada sem travar');
  semLocks();
}

// Fiação no basico.js: checkpoint usa trailing saver; snapshot+checkpoint
// na MESMA transação (mesmo store tradutor-basico/progresso); rodada
// pega o lock antes de running=true e libera no finally.
{
  const src = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
  assert.match(src, /createTrailingSaver\(/, 'saver com trailing ligado');
  assert.match(src, /writeCheckpointRecords\(currentJobKey\?\[currentJobKey\]:\[\],snap\)/, 'snapshot e checkpoint fundido na mesma tx');
  assert.match(src, /store\.put\(snap,'atual'\)[\s\S]{0,900}mergeCheckpointRecords/, 'tx funde checkpoint com IDB');
  assert.match(src, /acquireRunLock\(navigator\.locks\)/, 'rodada pede Web Lock');
  assert.match(src, /releaseRunLock\?\.\(\)/, 'finally libera o lock');
}
console.log('atomicidade-checkpoint-11183 ok');
