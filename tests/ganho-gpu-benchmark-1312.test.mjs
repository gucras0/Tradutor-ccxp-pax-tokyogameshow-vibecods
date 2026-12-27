// Benchmark GPU adaptado ao worker real: motorMs (nao inferMs),
// camadasGpuEfetivas, fallbackMotivo, runtime wllama-webgpu-parcial.
// Esqueleto externo auditado: hash, descarte, intercalado, mediana,
// ganho so >=10% com >=2 vitorias <=90%; 0 camadas nunca e ganho.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { medirGanhoGpu, mediana } from '../assets/ganho-gpu.js';

assert.equal(mediana([3, 1, 2]), 2);
assert.equal(mediana([1, 2, 3, 4]), 2.5);

const sim = (cpuMs, gpuMs, camadas, motivo = 'nenhum') =>
  async ({ backend, modelHash }) => backend === 'cpu'
    ? { motorMs: cpuMs, runtime: 'wllama-cpu', camadasGpuEfetivas: 0,
        fallbackMotivo: 'benchmark-cpu-forcado', hash: modelHash,
        tokensIn: 10, tokensOut: 5 }
    : { motorMs: gpuMs, runtime: camadas ? 'wllama-webgpu-parcial' : 'wllama-cpu',
        camadasGpuEfetivas: camadas, fallbackMotivo: motivo,
        hash: modelHash, tokensIn: 10, tokensOut: 5 };
const base = { prompt: 'teste', modelHash: 'abc', n: 3, descarte: 1, log: () => {} };

let r = await medirGanhoGpu({ ...base, rodar: sim(1984, 1500, 4) });
assert.equal(r.status, 'ganho-consistente'); assert.equal(r.ganhoGpu, true);
assert.ok(r.ganhoPct >= 10 && r.vitorias >= 2);
assert.equal(r.camadasExecutadasNaGpu, 'nao-exposto');
assert.deepEqual(r.amostras.cpu, [1984, 1984, 1984]);

r = await medirGanhoGpu({ ...base, rodar: sim(1984, 1900, 4) });
assert.equal(r.status, 'nao-consistente'); assert.equal(r.ganhoGpu, false);

r = await medirGanhoGpu({ ...base, rodar: sim(1984, 1500, 0, 'erro_gpu_carga') });
assert.equal(r.status, 'queda-0-camadas'); assert.equal(r.ganhoGpu, false);
assert.equal(r.ganhoPct, null); assert.equal(r.motivoQueda, 'erro_gpu_carga');

// Hash divergente aborta; erro de execucao fica registrado, nao some.
r = await medirGanhoGpu({ ...base, rodar: async ({ backend }) =>
  ({ motorMs: 100, runtime: 'wllama-cpu', camadasGpuEfetivas: 0,
     fallbackMotivo: 'nenhum', hash: 'outro' }) });
assert.equal(r.status, 'hash-divergente'); assert.equal(r.ganhoGpu, false);

let chamadas = 0;
r = await medirGanhoGpu({ ...base, rodar: async (o) => {
  if (++chamadas === 3) throw new Error('falha simulada');
  return sim(1000, 800, 4)(o); } });
assert.equal(r.erros.length, 1);
assert.match(r.erros[0].erro, /falha simulada/);

// Worker real aceita forcar backend e devolve cargaMs; chamador expoe
// o benchmark com um motor por vez (descarrega entre rodadas).
const worker = readFileSync(new URL('../assets/qwen-gguf-worker.js', import.meta.url), 'utf8');
assert.match(worker, /forcarBackend/);
assert.match(worker, /benchmark-cpu-forcado/);
assert.match(worker, /cargaMs/);
const modelo = readFileSync(new URL('../assets/modelo-local.js', import.meta.url), 'utf8');
assert.match(modelo, /export async function medirGanhoGpuQwenGguf/);
assert.match(modelo, /from '\.\/benchmark-qwen-g15\.js\?v=/); // protocolo G15 substituiu ganho-gpu nesta funcao
console.log('ganho-gpu-benchmark-1312 ok');
