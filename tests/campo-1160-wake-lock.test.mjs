// 1.1.60 hipótese IA convidada: tela apagada congela timers e
// derruba fetch. Wake lock na rodada, fallback dito, volta confere.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createWakeLockGuard, logEvent } from '../assets/terminal.js';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
let t = 1000; const logs = [];
const log = (k, d) => logs.push([k, d]);
let releases = 0, requests = 0;
const fake = { request: async type => { requests++; assert.equal(type, 'screen');
  return { addEventListener() {}, release: async () => { releases++; } }; } };
const g = createWakeLockGuard({ wakeLock: fake, log, now: () => t });
assert.equal(await g.start(), 'active'); assert.equal(requests, 1);
g.hidden(); t += 90000;
const back = await g.visible(2);
assert.equal(back.seconds, 90); assert.equal(back.code, 'inflight');
assert.equal(requests, 1, 'sentinel vivo não readquire à toa');
await g.stop(); assert.equal(releases, 1); assert.equal(g.state, 'released');
// sem suporte: fallback honesto, sem travar
const logs2 = [];
const g2 = createWakeLockGuard({ wakeLock: null, log: (k, d) => logs2.push([k, d]) });
assert.equal(await g2.start(), 'unsupported');
assert.deepEqual(logs2[0], ['wake-lock', { code: 'unsupported' }]);
// recusa do navegador: denied dito, rodada segue
const g3 = createWakeLockGuard({ wakeLock: { request: async () => { throw new Error('no'); } }, log });
assert.equal(await g3.start(), 'denied');
// log pt/en sem vazamento
assert.match(logEvent('pt', 'wake-lock', { code: 'active' }, 0), /tela acesa/);
assert.match(logEvent('en', 'resume-check', { seconds: 90, parts: 2, code: 'inflight' }, 0),
  /back to the tab: 90s hidden · 2 call\(s\) in flight/);
// fiação: start na rodada, stop no parar/final, volta confere
const basico = read('assets/basico.js');
assert.match(basico, /createWakeLockGuard/);
assert.match(basico, /wakeGuard\.start\(\)/);
assert.ok((basico.match(/wakeGuard\.stop\(\)/g) || []).length >= 2);
assert.match(basico, /wakeGuard\.visible\(inflightApi\.size\)/);
assert.match(basico, /wakeGuard\.hidden\(\)/);
console.log('campo-1160 wake-lock + volta ok');
