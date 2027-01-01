// Fila leve: timeout nomeado, contador monotonico, id duplicado
// sem colisao, checkpoint seguro, uma pesada, seis de rede.
import test from 'node:test';
import assert from 'node:assert/strict';
import { criarFilaLeve } from '../assets/manga-fila-leve.js';

test('contador concluidas/total monotonico via onProgresso', async () => {
  const vistos = [];
  const fila = criarFilaLeve({ onProgresso: p => vistos.push({ ...p }) });
  await Promise.all([1, 2, 3].map(n =>
    fila.rede({ id: 'r' + n, executar: async () => n })));
  for (let i = 1; i < vistos.length; i++)
    assert.ok(vistos[i].concluidas >= vistos[i - 1].concluidas);
  assert.deepEqual(fila.progresso(), { total: 3, processadas: 3, sucessos: 3,
    concluidas: 3, falhas: 0, needsReview: 0, retomadas: 0 });
});

test('timeout em toda etapa vira erro nomeado, fila continua', async () => {
  const fila = criarFilaLeve({ timeoutMs: 30 });
  const r = await fila.paginaPesada({
    id: 'p1', etapa: 'upscale',
    executar: () => new Promise(r => setTimeout(r, 200)),
  });
  assert.equal(r.ok, false);
  assert.match(r.erro, /ERR_FILA_TIMEOUT:upscale/);
  const r2 = await fila.paginaPesada({ id: 'p2', executar: async () => 'ok' });
  assert.equal(r2.ok, true);
});

test('id duplicado nao colide', async () => {
  const fila = criarFilaLeve();
  const [a, b] = await Promise.all([
    fila.rede({ id: 'mesmo', executar: async () => 1 }),
    fila.rede({ id: 'mesmo', executar: async () => 2 }),
  ]);
  assert.notEqual(a.id, b.id);
  assert.ok(a.ok && b.ok);
});

test('checkpoint que falha nao derruba a fila', async () => {
  const fila = criarFilaLeve({
    checkpoint: async () => { throw new Error('quota'); },
  });
  const r = await fila.rede({ id: 'c1', executar: async () => 7 });
  assert.equal(r.ok, true);
  assert.equal(r.resultado, 7);
});

test('uma pagina pesada por vez, ate seis de rede', async () => {
  const fila = criarFilaLeve();
  let pesadas = 0, maxPesadas = 0, redes = 0, maxRedes = 0;
  const espera = ms => new Promise(r => setTimeout(r, ms));
  await Promise.all([
    ...[1, 2, 3].map(n => fila.paginaPesada({
      id: 'p' + n,
      executar: async () => { maxPesadas = Math.max(maxPesadas, ++pesadas); await espera(20); pesadas--; },
    })),
    ...Array.from({ length: 10 }, (_, n) => fila.rede({
      id: 'n' + n,
      executar: async () => { maxRedes = Math.max(maxRedes, ++redes); await espera(20); redes--; },
    })),
  ]);
  assert.equal(maxPesadas, 1);
  assert.ok(maxRedes <= 6, 'rede max ' + maxRedes);
});
