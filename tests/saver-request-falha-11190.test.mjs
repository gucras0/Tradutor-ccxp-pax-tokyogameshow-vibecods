import assert from 'node:assert/strict';
import { createTrailingSaver } from '../assets/basico.js';
import { readFile } from 'node:fs/promises';

// Parte 3 banco: request() tem que FALHAR quando a gravação falha —
// quem aguarda não pode receber resolução e marcar parte confirmada.
let falhar = true; const erros = []; let agora = 0; const timers = [];
const saver = createTrailingSaver(async () => { if (falhar) throw new Error('quota cheia'); }, {
  intervalMs: 2000, now: () => agora,
  schedule: (fn) => { timers.push(fn); return timers.length; }, cancel: () => {},
  onError: e => erros.push(e.message),
});
await assert.rejects(saver.request(true), /quota cheia/, 'force rejeita na falha');
assert.deepEqual(erros, ['quota cheia'], 'onError continua avisando a UI');
// Trailing também rejeita, não resolve calado.
agora = 100; const p = saver.request(); agora = 2100;
timers.splice(0).forEach(fn => fn());
await assert.rejects(p, /quota cheia/, 'trailing rejeita na falha');
// Fila segue viva: gravação boa depois resolve.
falhar = false; agora = 5000;
await saver.request(true);
// Fire-and-forget não vira unhandled rejection (handler interno).
falhar = true; agora = 9000; saver.request(true);
await new Promise(r => setTimeout(r, 20));
// Fiação: "Guardei" só depois da gravação; falha marca incerta/não-guardada.
const src = await readFile(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(src, /persistParts\(false\)\.then\(\(\)=>\{(?:paintRetomar\(\);)?logUnified\('checkpoint'[\s\S]{0,300}Guardei/, 'Guardei dentro do then da gravação');
assert.match(src, /checkpoint-falhou/, 'falha de checkpoint nomeada no log');
assert.doesNotMatch(src, /await persistParts\(true\);\n      onStage\('Parado\.'/, 'await sem catch no caminho de erro');
console.log('verde saver request falha 1.1.195');
