import test from 'node:test'; import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { guardiaoFioTemperaturaPausa, checkpointLote512 }
  from '../assets/manga-page-pipeline.js';
import { planoThreadsMotorLocal } from '../assets/worker-pool.js';

// Guardia 4-6 auditada: fio vem do plano real (Pages=1 honesto,
// isolado fraco=2, pressao=1), nunca declaracao solta; temperatura
// sem API web e null com medido null (nunca undefined, nunca leitura
// fingida); pausa so sob pressao medida + checkpoint confirmado, e
// depois do respiro o fluxo RETOMA (externo travava para sempre).
const cp = checkpointLote512({ escopo: 'obra-x', total: 512, indice: 8,
  janelaResidente: 1, confirmado: true });
const pressaoAlta = { userAgent: 'Android', deviceMemoryGB: 4,
  heapMB: 80, longTasks: 300, loteMs: 60000 };

test('fio: plano real manda, sem fingir isolamento unico', async () => {
  const pages = planoThreadsMotorLocal({ crossOriginIsolated: false,
    sharedArrayBuffer: false, userAgent: 'Android', deviceMemoryGB: 4 });
  const r = await guardiaoFioTemperaturaPausa({ planoThreads: pages,
    checkpoint: cp, yieldFn: async () => {} });
  assert.equal(r.fios.fiosUsados, 1);
  assert.equal(r.fios.execucaoUnica, true);
  assert.match(r.fios.motivo, /single-thread-honesto/);
  const isolado = planoThreadsMotorLocal({ crossOriginIsolated: true,
    sharedArrayBuffer: true, hardwareConcurrency: 8,
    userAgent: 'Android', deviceMemoryGB: 4 });
  const r2 = await guardiaoFioTemperaturaPausa({ planoThreads: isolado,
    checkpoint: cp, yieldFn: async () => {} });
  assert.equal(r2.fios.fiosUsados, 2);
  assert.equal(r2.fios.execucaoUnica, false);
  const semPlano = await guardiaoFioTemperaturaPausa({ checkpoint: cp });
  assert.equal(semPlano.ok, false);
  assert.equal(semPlano.fios.fiosUsados, null);
  assert.equal(semPlano.fios.execucaoUnica, null);
});

test('temperatura: null honesto, medido null, leitura fingida fora', async () => {
  const r = await guardiaoFioTemperaturaPausa({
    planoThreads: planoThreadsMotorLocal({}),
    checkpoint: cp, leituraTemperatura: 42, yieldFn: async () => {} });
  assert.equal(r.temperatura.valor, null);
  assert.equal(r.temperatura.medido, null);
  assert.notStrictEqual(r.temperatura.medido, undefined);
  assert.equal(r.temperatura.sensorValido, false);
  assert.equal(r.temperatura.leituraDescartada, true);
});

test('pausa: pressao+checkpoint respira e retoma, sem travar', async () => {
  let cedeu = 0;
  const r = await guardiaoFioTemperaturaPausa({
    planoThreads: planoThreadsMotorLocal({}), checkpoint: cp,
    termico: pressaoAlta, yieldFn: async () => { cedeu++; } });
  assert.equal(r.pausa.pausou, true);
  assert.equal(r.pausa.podeProsseguir, true);
  assert.equal(cedeu, 1);
  assert.ok(r.pausa.pausaMs > 0);
  assert.equal(r.pausa.maxItensLote, 4);
});

test('pausa: sem pressao nao pausa; sem checkpoint nao prossegue', async () => {
  let cedeu = 0;
  const calmo = await guardiaoFioTemperaturaPausa({
    planoThreads: planoThreadsMotorLocal({}), checkpoint: cp,
    termico: { userAgent: 'Android', deviceMemoryGB: 4 },
    yieldFn: async () => { cedeu++; } });
  assert.equal(calmo.pausa.pausou, false);
  assert.equal(calmo.pausa.podeProsseguir, true);
  const semCp = await guardiaoFioTemperaturaPausa({
    planoThreads: planoThreadsMotorLocal({}), checkpoint: null,
    termico: pressaoAlta, yieldFn: async () => { cedeu++; } });
  assert.equal(semCp.pausa.podeProsseguir, false);
  assert.equal(semCp.pausa.motivo, 'pausa-sem-checkpoint-confirmado');
  assert.equal(cedeu, 0);
});

test('diario entrada guardia 4-6', () => {
  const d = readFileSync(new URL('../docs/diario-de-desenvolvimento.md',
    import.meta.url), 'utf8');
  assert.ok(d.includes('Guardiã níveis 4–6'));
  assert.ok(d.includes('undefined'));
});
