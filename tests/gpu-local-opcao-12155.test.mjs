// Gustavo: pessoa escolhe usar a propria GPU no LLM local.
// Auto/ligada/desligada visivel, fallback CPU/WASM nomeado,
// GPU util nunca prometida sem medicao.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { opcaoGpuLocal, barreiraMemoriaHyMt3 } from '../assets/modelo-local.js';

assert.equal(opcaoGpuLocal('desligada').usarGpu, false);
assert.equal(opcaoGpuLocal('ligada').usarGpu, true);
assert.equal(opcaoGpuLocal('auto').modo, 'auto');
assert.match(opcaoGpuLocal('ligada').fallback, /cpu-wasm/);
assert.match(opcaoGpuLocal('ligada').promessa, /nao-medida/);
assert.equal(barreiraMemoriaHyMt3({ deviceMemory: 8, gpuLocal: 'desligada' }).nGpuLayers, 0);
assert.equal(barreiraMemoriaHyMt3({ deviceMemory: 4, gpuLocal: 'ligada' }).nGpuLayers, null);
const basico = readFileSync('assets/basico.js', 'utf8');
assert.match(basico, /gpu-local-opcao/, 'opcao visivel');
assert.match(basico, /tradutor-gpu-local/, 'escolha guardada');
console.log('gpu-local-opcao-12155: ok');
