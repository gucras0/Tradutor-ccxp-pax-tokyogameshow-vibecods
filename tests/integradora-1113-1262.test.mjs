// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chaveCacheQwenGguf, planoConfigQwenGguf }
  from '../assets/modelo-local.js';
import { planoThreadsMotorLocal } from '../assets/worker-pool.js';

test('threads: Pages sem isolamento = 1 fio honesto; isolado fraco teto 2', () => {
  assert.equal(planoThreadsMotorLocal({}).nThreads, 1);
  assert.equal(planoThreadsMotorLocal({ crossOriginIsolated: true,
    sharedArrayBuffer: true, hardwareConcurrency: 8,
    deviceMemoryGB: 4, userAgent: 'Android' }).nThreads, 2);
  const p = planoConfigQwenGguf('qwen3-0.6b-gguf', {});
  assert.equal(p.threads, 1);
  assert.equal(p.quantizacao, 'Q4_K_M');
  assert.equal(p.contextoTokens, 512);
  assert.equal(p.temperatura, null);
  assert.equal(p.memoriaLiberadaMB, null);
});

test('quantizacao vem do pino real, modelo desconhecido nao inventa', () => {
  assert.match(planoConfigQwenGguf('qwen3-0.6b-gguf').arquivo,
    /q4_k_m\.gguf$/i);
  assert.throws(() => planoConfigQwenGguf('modelo-inventado'),
    /modelo GGUF desconhecido/);
});

test('cache: pagina sozinha nao e chave; escopo completo evita reuso errado', () => {
  const base = { modeloId: 'qwen3-0.6b-gguf', origem: 'Japanese',
    destino: 'Brazilian Portuguese', glossario: '勇者 = herói',
    texto: '勇者は来た。', paginaId: 1 };
  assert.equal(chaveCacheQwenGguf(base),
    chaveCacheQwenGguf({ ...base, paginaId: 99 }));
  assert.notEqual(chaveCacheQwenGguf(base),
    chaveCacheQwenGguf({ ...base, destino: 'English' }));
  assert.notEqual(chaveCacheQwenGguf(base),
    chaveCacheQwenGguf({ ...base, glossario: '' }));
  const p = planoConfigQwenGguf('qwen3-0.6b-gguf');
  assert.equal(p.cache.tetoEntradas, 128);
  assert.equal(p.cache.escopo, 'modelo-linguas-glossario-texto-exato');
  assert.equal(p.checkpointPagina, 'guardado-retomar-confirmado');
});

test('desligar Qwen aguarda confirmacao do worker, sem fingir memoria', async () => {
  const modelo = await readFile(new URL('../assets/modelo-local.js',
    import.meta.url), 'utf8');
  const worker = await readFile(new URL('../assets/qwen-gguf-worker.js',
    import.meta.url), 'utf8');
  assert.match(modelo, /descarregarQwenGgufConfirmado/);
  assert.match(modelo, /tipo: 'descarregar'/);
  assert.match(modelo, /memoriaLiberadaMB: null/);
  assert.match(modelo, /await descarregarQwenGgufConfirmado/);
  assert.doesNotMatch(worker, /try \{ await motor\?\.exit\?\.\(\); \} catch \{\}\n      motor = null/);
  assert.match(worker, /estado: 'descarregado'/);
});

test('diario registra integradora 11-13', async () => {
  const d = await readFile(new URL(
    '../docs/diario-de-desenvolvimento.md', import.meta.url), 'utf8');
  assert.match(d, /Integradora níveis 11–13/);
});
