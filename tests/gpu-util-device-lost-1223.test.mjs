import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkpointMetaFields, mergeCheckpointMetaFields, checkpointMetaFor } from '../assets/ocr-rota.js';
import * as term from '../assets/terminal.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const worker=read('assets/qwen-gguf-worker.js');
// GPU obtida != util: adapter de fallback nao tenta GPU; motivos canonicos
assert.match(worker,/isFallbackAdapter/);
for(const m of ['adapter_null','device_null','adapter_fallback','device_lost']) assert.match(worker,new RegExp(m));
// device perdido/erro GPU na inferencia: recarrega CPU e repete 1x, nomeado
assert.match(worker,/fallback=wllama-cpu motivo=/);
assert.match(worker,/await carregar\(0\); abortAtual = new AbortController\(\); r = await pedir\(\)/);
// utilidade nao declarada sem comparar tempos: motorMs+runtime+gpuUtil nomeados
assert.match(worker,/gpuUtil.*nao-medido|gpu_util=nao-medido/);
assert.match(worker,/motorMs/);
// checkpoint herda runtime/n_gpu_layers (Retomar nao mistura estados)
const f=checkpointMetaFields({runtimeLocal:'wllama-webgpu-parcial',nGpuLayers:4});
assert.equal(f.runtimeLocal,'wllama-webgpu-parcial'); assert.equal(f.nGpuLayers,4);
const m=mergeCheckpointMetaFields({old:{runtimeLocal:'wllama-cpu',nGpuLayers:0},incoming:{}});
assert.equal(m.runtimeLocal,'wllama-cpu'); assert.equal(m.nGpuLayers,0);
const c=checkpointMetaFor({project:{parts:[],runtimeLocal:'wllama-cpu',nGpuLayers:0},old:{}});
assert.equal(c.runtimeLocal,'wllama-cpu');
// log schema preserva motivo/motorMs/gpuUtil, segredo fora
const e=term.sanitizeLogEntry('quem-trabalhou',{quemTrabalhou:['qwen'],runtime:'wllama-cpu',fallback:'wllama-cpu',fallbackMotivo:'device_lost',motorMs:123,gpuUtil:'nao-medido',chave:'segredo'});
assert.equal(e.data.fallbackMotivo,'device_lost'); assert.equal(e.data.motorMs,123);
assert.equal(e.data.gpuUtil,'nao-medido'); assert.equal(e.data.chave,undefined);
console.log('gpu-util-device-lost-1223 ok');
