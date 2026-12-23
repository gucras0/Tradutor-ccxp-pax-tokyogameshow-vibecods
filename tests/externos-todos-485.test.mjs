import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { detectarCapacidadeLocal, MODELOS_LOCAIS, barreiraMemoriaHyMt3, HY_MT3_PINOS } from '../assets/modelo-local.js';
import { promptOficialHyMt3, nomeCompletoLinguaHy } from '../assets/hy-prompt.js';
import { planoDownloadRetomavel } from '../assets/download-retomavel.js';
import { avaliarBenchmarkHipotese } from '../assets/benchmark-local.js';

const worker = readFileSync(new URL('../assets/hy-mt3-worker.js', import.meta.url), 'utf8');

test('capacidade: iOS forca Smol135 antes 360, sem inventar memoria', () => {
  const c = detectarCapacidadeLocal({ userAgent: 'iPhone Safari', deviceMemory: undefined, hardwareConcurrency: 6, webgpuOk: true });
  assert.equal(c.plataforma, 'ios');
  assert.equal(c.motorRecomendado, 'qwen3-0.6b-gguf');
  assert.equal(c.podeHy, true); // sem barreira, decisao Gustavo 22/12 22:55
  assert.equal(c.memoriaGB, null);
  assert.deepEqual(c.ordemFallback, ['qwen3-0.6b-gguf', 'qwen3.5-0.8b-gguf', 'smollm2-135m-instruct', 'hy-mt3-1.8b-q4']);
});
test('capacidade: Android 4GB Smol135 real; desktop forte Hy confirmado permitido', () => {
  const a = detectarCapacidadeLocal({ userAgent: 'Android Chrome', deviceMemory: 4, hardwareConcurrency: 8, webgpuOk: true });
  assert.equal(a.motorRecomendado, 'qwen3-0.6b-gguf');
  assert.equal(a.podeHy, true); // 4GB permitido confirmado, risco nomeado
  const d = detectarCapacidadeLocal({ userAgent: 'Windows Chrome', deviceMemory: 8, hardwareConcurrency: 8, webgpuOk: false });
  assert.equal(d.podeHy, true); // wllama CPU nao exige WebGPU
  assert.equal(d.motorRecomendado, 'hy-mt3-1.8b-q4');
});
test('catalogo runtime explicito e pinos reais', () => {
  const por = id => MODELOS_LOCAIS.find(m => m.id === id);
  assert.match(por('smollm2-135m-instruct').runtime, /webllm/);
  assert.match(por('smollm2-135m-instruct').runtime, /wasm/);
  assert.equal(por('smollm2-360m').runtime, 'webllm-webgpu');
  assert.equal(por('hy-mt3-1.8b-q4').runtime, 'wllama-gguf');
  assert.equal(HY_MT3_PINOS.q4Bytes, 1348432160);
  assert.match(HY_MT3_PINOS.url, /02969629/);
  assert.doesNotMatch(HY_MT3_PINOS.url, /resolve\/main/);
});
test('prompt Hy oficial manual, nome completo, glossario terminologia', () => {
  assert.equal(nomeCompletoLinguaHy('português brasileiro'), 'Brazilian Portuguese');
  assert.equal(nomeCompletoLinguaHy('en'), 'English');
  assert.equal(promptOficialHyMt3('こんにちは', { lingua: 'inglês' }),
    'Translate the following text into English. Note that you should only output the translated result without any additional explanation:\nこんにちは');
  const g = promptOficialHyMt3('猫', { lingua: 'pt', glossario: '猫 = gato; 犬 = cachorro' });
  assert.match(g, /Reference the following translations:/);
  assert.match(g, /`猫` translates to `gato`/);
  assert.match(g, /into Brazilian Portuguese/);
});
test('worker Hy usa createCompletion manual, nao template chat embutido', () => {
  assert.match(worker, /createCompletion/);
  assert.doesNotMatch(worker, /createChatCompletion/);
  assert.match(worker, /promptOficialHyMt3/);
  assert.match(worker, /n_gpu_layers/);
});
test('barreira Hy fraco desliga GPU layers; forte nao inventa 20', () => {
  assert.equal(barreiraMemoriaHyMt3({ deviceMemory: 4 }).nGpuLayers, 0);
  assert.equal(barreiraMemoriaHyMt3({ deviceMemory: 8 }).nGpuLayers, null);
});
test('download retomavel: Range so com parcial valido e 206', () => {
  assert.deepEqual(planoDownloadRetomavel({ parcialBytes: 100, totalBytes: 1000, status: 206 }),
    { acao: 'retomar', inicio: 100, manterExistente: true, cabecalhoRange: 'bytes=100-' });
  assert.equal(planoDownloadRetomavel({ parcialBytes: 100, totalBytes: 1000, status: 200 }).acao, 'recomecar');
  assert.equal(planoDownloadRetomavel({ parcialBytes: 0, totalBytes: 1000 }).acao, 'comecar');
  assert.equal(planoDownloadRetomavel({ parcialBytes: 1000, totalBytes: 1000 }).acao, 'ja-completo');
  assert.match(worker, /executarDownloadRetomavel/);
  assert.match(readFileSync(new URL('../assets/download-retomavel.js', import.meta.url), 'utf8'), /Range/);
});
test('criterio benchmark por runtime e hipotese, wllama mais lento', () => {
  const base = { estado: 'medido', taxaErro: 0, taxaResiduoMedia: 0, taxaTruncamento: 0, msMedio: 12000 };
  assert.equal(avaliarBenchmarkHipotese({ ...base, runtime: 'wllama-gguf' }).passouHipotese, true);
  assert.equal(avaliarBenchmarkHipotese({ ...base, runtime: 'webllm-webgpu' }).passouHipotese, false);
});
