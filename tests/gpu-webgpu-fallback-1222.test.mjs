import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const worker=read('assets/qwen-gguf-worker.js');
const modelo=read('assets/modelo-local.js');
// Tentativa GPU parcial documentada (4 camadas), nunca -1/20 inventados
assert.match(worker,/requestAdapter/);
assert.match(worker,/requestDevice/);
assert.match(worker,/carregar\(4\)/); assert.match(worker,/n_gpu_layers: camadas/);
assert.doesNotMatch(worker,/n_gpu_layers: -1|n_gpu_layers: 20/);
// Fallback CPU nomeado apos falha GPU, motor novo
assert.match(worker,/fallback=wllama-cpu/);
assert.match(worker,/carregar\(0\)/);
assert.match(worker,/gpu=adapter-obtido|adapter-obtido/);
assert.match(worker,/runtime.*webgpu|wllama-webgpu-parcial/);
// Quem trabalhou/config reais, nao CPU hardcoded na prova
assert.match(modelo,/motor\.config|motor\.runtime/);
assert.doesNotMatch(modelo,/backend: 'wllama-cpu',\s*\n\s*provaTexto/);
console.log('gpu-webgpu-fallback-1222 ok');
