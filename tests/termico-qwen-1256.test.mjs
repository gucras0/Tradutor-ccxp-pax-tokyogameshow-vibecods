import assert from 'node:assert/strict';
import { planoTermicoQwen } from '../assets/cluster-local.js';
import { planoExecucaoProfessor } from '../assets/manga-page-pipeline.js';
const frio = planoTermicoQwen({ userAgent:'Android', deviceMemoryGB:4 });
assert.equal(frio.temperatura, null); assert.equal(frio.gpuUtil, null);
assert.equal(frio.nGpuLayers, 0); assert.equal(frio.nThreads, 1);
assert.equal(frio.nCtx, 512); assert.equal(frio.umMotorResidente, true);
const pressao = planoTermicoQwen({ userAgent:'Android', deviceMemoryGB:4,
  longTasks:420, loteMs:60000, heapMB:90,
  battery:{ level:0.1, charging:false } });
assert.equal(pressao.estado, 'pausar-apos-checkpoint');
assert.equal(pressao.checkpointAntesDaPausa, true);
assert.ok(pressao.pausaMs >= 4000); assert.equal(pressao.poolRegioes, 8);
assert.equal(pressao.nBatch, 32); assert.equal(pressao.maxItensLote, 4);
const carregando = planoTermicoQwen({ userAgent:'Android',
  battery:{ level:0.1, charging:true } });
assert.notEqual(carregando.estado, 'pausar-apos-checkpoint');
assert.equal(carregando.bateriaCarregando, true);
const plano = planoExecucaoProfessor({ regioes:20, paginas:35,
  userAgent:'Android', deviceMemoryGB:4, longTasks:420,
  battery:{ level:0.1, charging:false } });
assert.equal(plano.termico.estado, 'pausar-apos-checkpoint');
assert.equal(plano.termico.temperatura, null);
console.log('termico-qwen-1256 ok');
