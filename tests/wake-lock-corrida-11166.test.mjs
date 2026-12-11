// 1.1.174: Wake Lock — Parar durante pedido pendente não vaza tela
// acesa; pedido não duplica; sistema derrubando loga e readquire 1x
// (sem loop); stop não loga released duas vezes.
import assert from 'node:assert/strict';
import { createWakeLockGuard } from '../assets/terminal.js';
const tick = () => new Promise(r => setTimeout(r, 0));

// 1) stop durante request pendente: sentinel nasce e é solto na hora
{
  const logs = []; let releases = 0, resolveReq;
  const fake = { request: () => new Promise(res => { resolveReq = () =>
    res({ addEventListener() {}, release: async () => { releases++; } }); }) };
  const g = createWakeLockGuard({ wakeLock: fake, log: (k, d) => logs.push(d.code) });
  const started = g.start();
  await g.stop();
  resolveReq(); await started; await tick();
  assert.equal(releases, 1, 'sentinel tardio liberado');
  assert.notEqual(g.state, 'active');
  assert.ok(!logs.includes('active'), 'não loga active depois do Parar');
}
// 2) start+visible concorrentes: um pedido só
{
  let requests = 0;
  const fake = { request: async () => { requests++; await tick();
    return { addEventListener() {}, release: async () => {} }; } };
  const g = createWakeLockGuard({ wakeLock: fake, log: () => {} });
  await Promise.all([g.start(), g.visible(1), g.start()]);
  assert.equal(requests, 1, 'pedido duplicado vazava sentinel');
  await g.stop();
}
// 3) sistema derruba com aba visível após >5s: loga e readquire
{
  const logs = []; let t = 0, requests = 0, releaseCb = null;
  const fake = { request: async () => { requests++;
    return { addEventListener: (ev, cb) => { releaseCb = cb; },
      release: async () => {} }; } };
  const g = createWakeLockGuard({ wakeLock: fake, now: () => t,
    visibleNow: () => true, log: (k, d) => logs.push(d.code) });
  await g.start(); t += 6000; releaseCb(); await tick(); await tick();
  assert.equal(requests, 2, 'readquiriu após queda do sistema');
  assert.deepEqual(logs, ['active', 'released', 'active']);
  // queda imediata (<5s): não entra em loop contra o sistema
  t += 1000; releaseCb(); await tick(); await tick();
  assert.equal(requests, 2, 'sem loop de readquisição');
  await g.stop();
}
// 4) stop normal: released logado uma vez só (listener não duplica)
{
  const logs = []; let releaseCb = null;
  const fake = { request: async () => ({
    addEventListener: (ev, cb) => { releaseCb = cb; },
    release: async () => { releaseCb?.(); } }) };
  const g = createWakeLockGuard({ wakeLock: fake, log: (k, d) => logs.push(d.code) });
  await g.start(); await g.stop(); await tick();
  assert.deepEqual(logs, ['active', 'released']);
}
console.log('wake-lock corrida 1.1.174 ok');
