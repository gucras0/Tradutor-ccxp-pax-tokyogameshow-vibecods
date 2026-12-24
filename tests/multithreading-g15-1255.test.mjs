import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planoThreadsMotorLocal } from '../assets/worker-pool.js';

// Estudo multithreading Moto G15/Helio G81 (fontes legais, sem
// Sci-Hub): sem COOP/COEP+SharedArrayBuffer, wllama e 1 fio
// honesto (GitHub Pages hoje). Com isolamento, Android fraco
// usa no maximo os 2 nucleos grandes, nunca os 8. Pressao
// medida volta a 1 fio. Calor sem instrumento e null.
const pages = planoThreadsMotorLocal({ crossOriginIsolated: false,
  sharedArrayBuffer: false, hardwareConcurrency: 8, deviceMemoryGB: 4,
  userAgent: 'Android' });
assert.equal(pages.nThreads, 1);
assert.match(pages.motivo, /single-thread-honesto/);
assert.equal(pages.temperatura, null);

const isolado = planoThreadsMotorLocal({ crossOriginIsolated: true,
  sharedArrayBuffer: true, hardwareConcurrency: 8, deviceMemoryGB: 4,
  userAgent: 'Android' });
assert.equal(isolado.nThreads, 2);
assert.match(isolado.motivo, /dois-nucleos-grandes/);

const pressao = planoThreadsMotorLocal({ crossOriginIsolated: true,
  sharedArrayBuffer: true, hardwareConcurrency: 8, deviceMemoryGB: 4,
  userAgent: 'Android', longTasks: 420 });
assert.equal(pressao.nThreads, 1);
assert.match(pressao.motivo, /pressao-medida/);

const forte = planoThreadsMotorLocal({ crossOriginIsolated: true,
  sharedArrayBuffer: true, hardwareConcurrency: 16, deviceMemoryGB: 16,
  userAgent: 'Desktop' });
assert.equal(forte.nThreads, 4);

const worker = readFileSync(new URL('../assets/qwen-gguf-worker.js', import.meta.url), 'utf8');
assert.match(worker, /planoThreadsMotorLocal/);
assert.match(worker, /n_threads: planoAtual\.nThreads/);
assert.doesNotMatch(worker, /n_threads_batch/);

const estudo = readFileSync(new URL('../docs/estudo-multithreading-moto-g15.md', import.meta.url), 'utf8');
assert.match(estudo, /MediaTek/);
assert.match(estudo, /SciELO/);
assert.match(estudo, /NÃO MEDIDO/);
assert.match(estudo, /Sci-Hub pirata não foi usado/);
const diario = readFileSync(new URL('../docs/diario-de-desenvolvimento.md', import.meta.url), 'utf8');
assert.match(diario, /Estudo multithreading Moto G15/);
console.log('multithreading-g15-1255 ok');
