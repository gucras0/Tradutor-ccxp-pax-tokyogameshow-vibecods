import assert from 'node:assert/strict';
import { medicaoGpuCpuQwen } from '../assets/modelo-local.js';
// Adaptador sem medicao nao aprova GPU util; PSS/gpuUtil null.
const sem = medicaoGpuCpuQwen({ aparelho: 'Moto G15' });
assert.equal(sem.aprovado, false);
assert.equal(sem.estado, 'gpu-nao-aprovada-sem-medicao');
assert.equal(sem.pssMB, null); assert.equal(sem.gpuUtil, null);
assert.deepEqual(sem.naoMedidos, ['pss', 'gpuUtil']);
const base = { aparelho: 'Moto G15', modeloId: 'qwen3-0.6b-gguf',
  sha256: 'a'.repeat(64), promptHash: 'p1', cpuMs: 16000, gpuMs: 12000,
  camadasCpu: 20, camadasGpu: 8, camadasTotal: 28,
  validadorCpu: true, validadorGpu: true };
const ok = medicaoGpuCpuQwen(base);
assert.equal(ok.aprovado, true); assert.equal(ok.ganhoPct, 25);
assert.equal(ok.pssMB, null, 'PSS null nao bloqueia nem inventa');
const semGanho = medicaoGpuCpuQwen({ ...base, gpuMs: 15500 });
assert.equal(semGanho.aprovado, false);
assert.equal(semGanho.estado, 'gpu-medida-sem-ganho');
const camadasErradas = medicaoGpuCpuQwen({ ...base, camadasGpu: 0, camadasCpu: 28 });
assert.equal(camadasErradas.aprovado, false);
assert.ok(camadasErradas.faltas.includes('camadas-reais-cpu-gpu-nao-provadas'));
console.log('gpu medicao ok');
