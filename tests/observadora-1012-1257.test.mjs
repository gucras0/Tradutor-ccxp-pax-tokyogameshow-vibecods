import assert from 'node:assert/strict';
import { orcamentoCalorObservadora, planoReducaoQwenObservadora,
  pararSeguroObservadora } from '../assets/manga-page-pipeline.js';

// Nivel 10: sem sensor de temperatura/limite 42 inventado.
const normal = orcamentoCalorObservadora({ userAgent: 'Android',
  deviceMemoryGB: 4, loteMs: 1000, longTasks: 0, heapMB: 10,
  battery: { level: 0.8, charging: false } });
assert.equal(normal.temperatura, null);
assert.equal(normal.limiteTemperatura, null);
assert.equal(normal.processar, true);
assert.equal(normal.pausar, false);
const pressao = orcamentoCalorObservadora({ userAgent: 'Android',
  deviceMemoryGB: 4, loteMs: 60000, longTasks: 300, heapMB: 80,
  battery: { level: 0.1, charging: false } });
assert.equal(pressao.processar, false);
assert.equal(pressao.pausar, true);
assert.equal(pressao.checkpointAntesDaPausa, true);
assert.equal(pressao.bateriaNivel, 0.1);
const semBateria = orcamentoCalorObservadora({ userAgent: 'Android' });
assert.equal(semBateria.bateriaNivel, null);
assert.equal(semBateria.bateriaEstado, 'battery-nao-disponivel');

// Nivel 11: Qwen real, nao Hy; fraco continua 0 camadas GPU/1 fio.
const reducao = planoReducaoQwenObservadora({ userAgent: 'Android',
  deviceMemoryGB: 4, loteMs: 60000, longTasks: 300, heapMB: 80,
  battery: { level: 0.1, charging: false } });
assert.equal(reducao.motor, 'qwen3-0.6b-gguf');
assert.equal(reducao.nGpuLayers, 0);
assert.equal(reducao.nThreads, 1);
assert.equal(reducao.nCtx, 512);
assert.equal(reducao.nBatch, 32);
assert.equal(reducao.maxItensLote, 4);
assert.equal(reducao.gpuUtil, null);
assert.equal(reducao.umMotorResidente, true);

// Nivel 12: checkpoint confirmado ANTES de descarregar janela/motor.
const ordem = [];
const janela = { carregada: true, imagens: [{ close() { ordem.push('janela'); } }] };
const parado = await pararSeguroObservadora({ comando: 'parar', janela,
  escopo: 'obra-sintetica', total: 512, indice: 8, janelaResidente: 1,
  gravarCheckpoint: async () => { ordem.push('checkpoint'); return true; },
  descarregarMotor: async () => { ordem.push('motor'); } });
assert.deepEqual(ordem, ['checkpoint', 'janela', 'motor']);
assert.equal(parado.ok, true);
assert.equal(parado.checkpointConfirmado, true);
assert.equal(parado.janelaDescarregada, true);
assert.equal(parado.motorDescarregado, true);
assert.equal(janela.imagens.length, 0);

const janela2 = { carregada: true, imagens: [{ close() { throw new Error('nao devia'); } }] };
let motor2 = false;
const recusado = await pararSeguroObservadora({ comando: 'parar', janela: janela2,
  escopo: 'obra-sintetica', total: 512, indice: 8,
  gravarCheckpoint: async () => false,
  descarregarMotor: async () => { motor2 = true; } });
assert.equal(recusado.ok, false);
assert.equal(recusado.motivo, 'parar-sem-checkpoint-confirmado');
assert.equal(janela2.imagens.length, 1);
assert.equal(motor2, false);
console.log('observadora-1012-1257 ok');
