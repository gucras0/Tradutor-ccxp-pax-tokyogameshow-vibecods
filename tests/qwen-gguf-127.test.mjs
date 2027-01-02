import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const mod = await import('../assets/modelo-local.js');
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
assert.equal(read('versao.txt').trim(), '1.2.172');
assert.equal(mod.MODELO_PRINCIPAL_ID, 'qwen3-0.6b-gguf');
assert.equal(mod.MODELO_LOCAL_PADRAO.id, 'qwen3-0.6b-gguf');
const p = mod.QWEN_GGUF_PINOS['qwen3-0.6b-gguf'];
assert.equal(p.url, 'https://huggingface.co/unsloth/Qwen3-0.6B-GGUF/resolve/50968a4468ef4233ed78cd7c3de230dd1d61a56b/Qwen3-0.6B-Q4_K_M.gguf');
assert.equal(p.licenca, 'Apache-2.0');
assert.equal(p.downloadMB, 378);
const r = mod.QWEN_GGUF_PINOS['qwen3.5-0.8b-gguf'];
assert.match(r.url, /unsloth\/Qwen3\.5-0\.8B-GGUF\/resolve\/6ab461498e2023f6e3c1baea90a8f0fe38ab64d0\/Qwen3\.5-0\.8B-Q4_K_M\.gguf/);
assert.equal(r.licenca, 'Apache-2.0');
assert.deepEqual(
  [p.config.n_gpu_layers, p.config.n_ctx, p.config.n_batch, p.config.n_threads,
   p.config.parallelDownloads, p.config.enable_thinking, p.config.max_tokens],
  [0, 512, 64, 1, 1, false, 128]);
assert.ok(p.config.temperature <= 0.3);
assert.match(mod.rotuloBotaoBaixarModelo(p.id), /Qwen3 0\.6B GGUF/);
assert.match(mod.rotuloBotaoBaixarModelo(p.id), /378 MB/);
assert.match(mod.promptQwenGguf('こんにちは', { origem: 'Japanese', destino: 'Brazilian Portuguese' }),
  /Japanese.*Brazilian Portuguese/s);
assert.match(mod.promptQwenGguf('こんにちは', { origem: 'Japanese', destino: 'English' }),
  /Japanese.*English/s);
const fonte = read('assets/modelo-local.js');
assert.match(fonte, /qwen3\.5-0\.8b-gguf/);
assert.equal(mod.modeloLocalPorId(p.modelId || 'unsloth/Qwen3-0.6B-GGUF/Qwen3-0.6B-Q4_K_M.gguf').id, 'qwen3-0.6b-gguf');
assert.match(fonte, /cpu-reserva-moto-g15/);
assert.doesNotMatch(fonte, /MODELO_PRINCIPAL_ID = 'gemma|MODELO_PRINCIPAL_ID = 'qwen3\.5-2b'/);
const worker = read('assets/qwen-gguf-worker.js');
for (const trecho of ['parallelDownloads: 1', 'carregar(0)', 'n_ctx: 512',
  'n_batch: 64', 'n_threads: planoAtual.nThreads', 'enable_thinking: false', 'max_tokens: 128',
  'createWritable', 'GGUF', 'quemTrabalhou', '/no_think'])
  assert.ok(worker.includes(trecho), trecho);
assert.match(read('licencas-js.html'), /qwen-gguf-worker\.js/);
assert.match(read('assets/hy-mt3-worker.js'), /parallelDownloads: 1/);
console.log('qwen-gguf-127 ok');
// Patches externos A-E auditados
const webllmWorker = read('assets/modelo-local-worker.js');
assert.match(webllmWorker, /runtime !== 'wllama-gguf'/);
assert.match(webllmWorker, /context_window_size/);
assert.match(webllmWorker, /extra_body.*enable_thinking: false/s);
assert.match(webllmWorker, /disposed.*engine = null/s);
const wasmWorker = read('assets/modelo-local-wasm-worker.js');
assert.match(wasmWorker, /baixados \/ total \* 100/);
assert.match(wasmWorker, /fase: 'baixando-wasm'/);
assert.match(wasmWorker, /interromper/);
const hyWorker = read('assets/hy-mt3-worker.js');
assert.match(hyWorker, /recusar-arquivo-alterado[\s\S]*throw/);
assert.doesNotMatch(hyWorker, /catch \{\}\n  \}\n  if \(!achouArquivo/);
assert.match(hyWorker, /tipo === 'descarregar'/);
assert.match(hyWorker, /tipo === 'interromper'/);
const seq = read('assets/motor-sequencia.js');
assert.match(seq, /out of memory/);
assert.match(seq, /unknown architecture/);
console.log('patches-a-e ok');
assert.match(worker, /abortSignal: abortAtual\.signal/);
assert.match(worker, /preserve_thinking: false/);
assert.match(worker, /setCompat/);
assert.match(worker, /tipo === 'descarregar'/);
console.log('wllama-api-audit ok');
assert.match(seq, /timeoutMs = 120000/);
assert.match(read('assets/modelo-local.js'), /timeoutMs: 120000, descansoMs/);
assert.match(read('assets/modelo-local.js'), /cancelar\(motivo\) \{ pararQwenGguf/);
assert.match(read('assets/modelo-local.js'), /return r\.texto;/); // traduzir STRING, nao objeto
console.log('adaptador-contrato ok');
assert.match(read('assets/medicoes-ticket.js'), /v === null \|\| v === undefined/);
console.log('medicoes-num-null ok');
