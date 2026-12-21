import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { baixarEProvarSmolLeve, erroEhPerdaWebGPU,
  prepararTradutorLocal } from '../assets/modelo-local.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
// Campo 21/12 01:14 v448: SmolLM2 135M erro GPUBuffer.mapAsync,
// valid external Instance reference no longer exists, 0,0 MB.
const erroCampo = new Error("modelo local: Failed to execute 'mapAsync' on 'GPUBuffer': A valid external Instance reference no longer exists. — nenhuma API externa foi chamada no lugar dela");
ok(erroEhPerdaWebGPU(erroCampo), 'erro do print reconhecido como perda WebGPU');
const workerSrc = readFileSync('assets/modelo-local-wasm-worker.js', 'utf8');
ok(/device: 'wasm'/.test(workerSrc) && /dtype: 'q8'/.test(workerSrc),
  'reserva CPU/WASM q8, sem GPU');
ok(/numThreads = 1/.test(workerSrc), 'um fio CPU, leve sem esquentar');
ok(/SmolLM2-135M-Instruct/.test(workerSrc), 'mesmo Smol 135M na reserva');
// GPU carrega mas perde aparelho: cai para WASM e prova nomeia CPU.
let wasmCarregou = false, wasmGerou = null;
const estados = [];
const r = await baixarEProvarSmolLeve({
  cliente: { modeloCarregado: null,
    carregar: async () => { throw erroCampo; },
    gerar: async () => { throw new Error('GPU nao devia gerar'); } },
  clienteWasm: { modeloCarregado: null,
    carregar: async function (m, { onProgress } = {}) {
      wasmCarregou = true; this.modeloCarregado = m;
      onProgress?.({ baixados: 70000000, total: 137000000, percentual: 0.51 });
      return m; },
    gerar: async (opts) => { wasmGerou = opts; return 'Ola, tudo bem?'; } },
  confirmFn: () => true, detectarGpu: async () => ({ ok: true }),
  onEstado: t => estados.push(t) });
ok(wasmCarregou, 'perda GPU baixa/carrega reserva WASM');
ok(r.estado === 'pronto' && r.backend === 'wasm-cpu', 'prova pronta via CPU/WASM');
ok(r.quemTrabalhou.some(q => q.includes('local-llm-wasm-cpu/smollm2-135m-instruct')),
  'quem trabalhou nomeia CPU/WASM, nao GPU nem nuvem');
ok(wasmGerou.maxTokens <= 32, 'prova curta leve');
ok(estados.some(t => /WebGPU perdeu o aparelho/.test(t) && /CPU\/WASM/.test(t)),
  'troca GPU->CPU visivel, sem silencio');
// Sem WebGPU: tambem reserva, nao erro final.
let wasm2 = false;
const r2 = await baixarEProvarSmolLeve({
  cliente: { modeloCarregado: null,
    carregar: async () => { throw new Error('GPU nao devia carregar'); } },
  clienteWasm: { modeloCarregado: null,
    carregar: async function (m) { wasm2 = true; this.modeloCarregado = m; return m; },
    gerar: async () => 'Ola' },
  confirmFn: () => true,
  detectarGpu: async () => ({ ok: false, motivo: 'sem WebGPU neste navegador' }) });
ok(wasm2 && r2.backend === 'wasm-cpu', 'sem WebGPU usa CPU/WASM');
// Traducao preparada tambem cai para WASM se GPU perder no carregar.
Object.defineProperty(globalThis, 'navigator', { configurable: true,
  value: { gpu: { requestAdapter: async () =>
    ({ features: new Set(['shader-f16']) }) },
    storage: { estimate: async () => ({ quota: 10e9, usage: 0 }),
      persisted: async () => true } } });
let traduziuWasm = false;
const fn = await prepararTradutorLocal({
  localModelId: 'smollm2-135m-instruct', localConfirmed: true,
  language: 'português brasileiro',
  localClient: { modeloCarregado: null, temCache: async () => true,
    carregar: async () => { throw erroCampo; } },
  localClientWasm: { modeloCarregado: null,
    carregar: async function (m) { this.modeloCarregado = m; return m; },
    gerar: async () => { traduziuWasm = true; return 'Ola'; } },
  onStage: () => {} });
ok((await fn('こんにちは')).includes('Ola') && traduziuWasm,
  'traduzir local usa reserva CPU/WASM apos perda GPU');
// Reserva tambem falha: erro nomeado dos dois, sem nuvem fingida.
const err = await baixarEProvarSmolLeve({
  cliente: { modeloCarregado: null, carregar: async () => { throw erroCampo; } },
  clienteWasm: { modeloCarregado: null,
    carregar: async () => { throw new Error('WASM sem memoria'); } },
  confirmFn: () => true, detectarGpu: async () => ({ ok: true }) })
  .then(() => null, e => e);
ok(err && /CPU\/WASM falhou/.test(err.message) &&
  /nenhuma API externa/.test(err.message), 'falha dupla nomeada honesta');
console.log(`smol-wasm-449 ${n}/${n}`);
