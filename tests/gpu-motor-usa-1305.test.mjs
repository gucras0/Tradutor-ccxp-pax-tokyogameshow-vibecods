import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { estadoMotorGpuQwen } from '../assets/gpu-estado.js';
const term = await import('../assets/terminal.js');
// Adaptador/device sozinhos nao provam motor usando GPU.
assert.equal(estadoMotorGpuQwen({ gpu:'adapter-obtido', device:'obtido' }).motorUsaGpu,
  'nao-provado-motor-nao-carregado');
// Carga WebGPU parcial concluida: 4 camadas pedidas e efetivas.
const parcial = estadoMotorGpuQwen({ runtime:'wllama-webgpu-parcial', carregou:true,
  camadasGpuPedidas:4, camadasGpuEfetivas:4, fallbackMotivo:'nenhum' });
assert.equal(parcial.motorUsaGpu, 'sim-parcial-4-camadas');
assert.equal(parcial.camadasGpuEfetivas, 4);
// Inferencia concluida mantem verdade; fallback CPU nomeia motivo.
assert.equal(estadoMotorGpuQwen({ runtime:'wllama-webgpu-parcial', inferiu:true,
  camadasGpuPedidas:4, camadasGpuEfetivas:4, fallbackMotivo:'nenhum' }).motorUsaGpu,
  'sim-parcial-4-camadas');
const fb = estadoMotorGpuQwen({ runtime:'wllama-cpu', carregou:true,
  camadasGpuPedidas:4, camadasGpuEfetivas:0, fallbackMotivo:'erro_gpu_carga' });
assert.equal(fb.motorUsaGpu, 'nao-fallback-cpu-erro_gpu_carga');
assert.equal(fb.fallbackMotivo, 'erro_gpu_carga');
assert.equal(estadoMotorGpuQwen({ runtime:'wllama-cpu', carregou:true,
  camadasGpuPedidas:0, camadasGpuEfetivas:0, fallbackMotivo:'adapter_null' }).motorUsaGpu,
  'nao-fallback-cpu-adapter_null');
// Linha inicial preenche estado real recebido, sem fingir.
const linha = term.linhaProvaGpuThreads({ gpu:'adapter-obtido', shaderF16:1, device:'obtido',
  nucleos:8, workersOk:8, workersTentados:8, workerMs:170, isolado:0, sab:0,
  motorUsaGpu:'nao-provado-motor-nao-carregado' });
assert.match(linha, /motorUsaGpu=nao-provado-motor-nao-carregado/);
const worker = readFileSync(new URL('../assets/qwen-gguf-worker.js', import.meta.url), 'utf8');
assert.match(worker, /estadoMotorGpuQwen/);
assert.match(worker, /motorUsaGpu/);
assert.match(worker, /camadasGpuPedidas/);
assert.match(worker, /camadasGpuEfetivas/);
const modelo = readFileSync(new URL('../assets/modelo-local.js', import.meta.url), 'utf8');
assert.match(modelo, /motorUsaGpu/);
console.log('gpu-motor-usa-1305 ok');
