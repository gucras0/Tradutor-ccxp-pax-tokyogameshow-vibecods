import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gpuOffloadInfo, estadoMotorGpuQwen } from '../assets/gpu-estado.js';
import { rodarBenchmarkMotores } from '../assets/benchmark-local.js';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
// Externa motor local auditada: 4/28 camadas e offload, nao uso fisico.
test('offload nao vira gpu util fisica', () => {
  const o = gpuOffloadInfo({ camadasGpuPedidas: 4, camadasGpuEfetivas: 4 });
  assert.equal(o.camadasGpuEfetivas, 4); assert.equal(o.camadasTotais, 28);
  assert.equal(o.fracaoCamadasGpu, 4 / 28);
  assert.equal(o.gpuHardwareUtilPct, null);
  assert.equal(o.gpuHardwareUtilEstado, 'nao-exposto-pelo-webgpu');
  const e = estadoMotorGpuQwen({ runtime: 'wllama-webgpu-parcial', inferiu: true,
    camadasGpuPedidas: 4, camadasGpuEfetivas: 4, fallbackMotivo: 'nenhum' });
  assert.equal(e.gpuUtil, null); assert.equal(e.gpuLayerOffload.camadasGpuEfetivas, 4);
});
test('worker nomeia offload, prefill/decode null e tok/s da chamada', () => {
  const w = read('assets/qwen-gguf-worker.js');
  assert.doesNotMatch(w, /gpuUtilMedido|gpu_util=camadas/);
  assert.match(w, /gpu_offload_camadas=/);
  assert.match(w, /gpu_hardware_util_pct=null/);
  assert.match(w, /prefillMs: null, decodeMs: null/);
  assert.match(w, /tok_s_chamada_aproximado=/);
  assert.match(w, /n_batch: 64, n_ubatch: 64/);
  assert.match(w, /n_parallel: 1/);
});
test('benchmark guarda pico de memoria amostrado ou null', async () => {
  let i = 0; const amostras = [{ estado:'heap-js-medido', heapUsadoMB:10 },
    { estado:'heap-js-medido', heapUsadoMB:42 },
    { estado:'heap-js-medido', heapUsadoMB:20 },
    { estado:'heap-js-medido', heapUsadoMB:15 }];
  const motor = { id:'m', nome:'M', runtime:'teste', confirmado:true,
    carregar: async () => {}, descarregar: async () => {}, traduzir: async () => 'ola' };
  const r = await rodarBenchmarkMotores({ motores:[motor],
    amostra:[{ id:'a', jp:'あ', pt:'ola' }],
    medirMemoria: async () => amostras[Math.min(i++, amostras.length - 1)],
    descansoMs:0, sleep: async () => {} });
  assert.equal(r.motores[0].memoriaPicoMB, 42);
  assert.equal(r.motores[0].memoriaPicoEstado, 'pico-amostrado-heap-js-nao-ram-total');
});
test('forja avanca para Mesa Livre multi-jogador', () => {
  const f = read('forja.html');
  assert.match(f, /Mesa Livre multi-jogador: RESPONDIDA \/ AGUARDANDO PROVA DE CAMPO/);
  assert.doesNotMatch(f, /1\. motor local Qwen\/NLLB rapido no G15.*\(atual\)/);
});
console.log('motor local gpu offload ok');
