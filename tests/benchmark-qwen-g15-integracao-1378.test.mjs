import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { QWEN_G15_BENCHMARK, AMOSTRAS_QWEN_G15, residuoCjkTexto,
  resumirBackendQwenG15, decidirBenchmarkQwenG15 }
  from '../assets/benchmark-qwen-g15.js';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
// Patch integracao auditado: importava modulo inexistente, recarregava
// o modelo a cada balao (ms incluia carga), qualidade null sempre e
// zero medido virava null (0 || null). Adaptado provado abaixo.
test('protocolo fixo 15 baloes lote 3 contexto 512', () => {
  assert.deepEqual({ ...QWEN_G15_BENCHMARK },
    { contexto: 512, lote: 3, baloesPorBackend: 15, frios: 3 });
  assert.equal(AMOSTRAS_QWEN_G15.length, 15);
});
test('residuo CJK medido da saida, zero e zero', () => {
  assert.equal(residuoCjkTexto('Ola, tudo bem?'), 0);
  assert.equal(residuoCjkTexto('Ola こんにちは'), 5);
});
const amostras = (base, extra = {}) => Array.from({ length: 15 },
  (_, i) => ({ ms: base + i, lote: Math.floor(i / 3) + 1, balao: i + 1,
    residuoCjk: 0, truncado: false, erro: null, ...extra }));
test('resumo frio/aquecido mediana p95 qualidade zero preservada', () => {
  const r = resumirBackendQwenG15(amostras(100));
  assert.equal(r.n, 15); assert.deepEqual(r.frioMs, [100, 101, 102]);
  assert.deepEqual(r.aquecidoMs, [112, 113, 114]);
  assert.equal(r.medianaMs, 107); assert.ok(r.p95Ms >= 113);
  assert.deepEqual(r.qualidade, { residuoCjk: 0, truncamentos: 0, erros: 0 });
});
test('decisao manter so com ganho qualidade e backend provados', () => {
  const cpu = resumirBackendQwenG15(amostras(1000));
  const gpu = resumirBackendQwenG15(amostras(500));
  const ok = decidirBenchmarkQwenG15({ cpu, gpu,
    runtime: 'wllama-webgpu-parcial', camadasGpuEfetivas: 4,
    fallbackMotivo: 'nenhum' });
  assert.equal(ok.decisao, 'MANTER-GPU'); assert.ok(ok.vitorias >= 2);
  const semGpu = decidirBenchmarkQwenG15({ cpu, gpu,
    runtime: 'wllama-cpu', camadasGpuEfetivas: 0, fallbackMotivo: 'x' });
  assert.equal(semGpu.decisao, 'CPU');
  const sujo = decidirBenchmarkQwenG15({ cpu,
    gpu: resumirBackendQwenG15(amostras(500, { residuoCjk: 1 })),
    runtime: 'wllama-webgpu-parcial', camadasGpuEfetivas: 4,
    fallbackMotivo: 'nenhum' });
  assert.equal(sujo.decisao, 'CPU');
});
test('integracao carrega uma vez por backend e mede inferencia', () => {
  const s = read('assets/modelo-local.js');
  const fn = s.slice(s.indexOf('export async function medirGanhoGpuQwenGguf'),
    s.indexOf('export async function traduzirQwenGguf('));
  assert.match(s, /from '.\/benchmark-qwen-g15\.js/);
  assert.equal((fn.match(/tipo: 'carregar'/g) || []).length, 1);
  assert.match(fn, /r\.motorMs/);
  assert.match(fn, /residuoCjkTexto\(r\.texto\)/);
  assert.match(fn, /temperatura: null/);
  assert.match(fn, /gpuHardwareUtilPct: null/);
  assert.doesNotMatch(fn, /qualidade\.residuoCjk = null/);
});
console.log('benchmark qwen g15 integracao ok');
