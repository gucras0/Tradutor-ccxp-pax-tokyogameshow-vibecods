import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const worker = await readFile(new URL('../assets/qwen-gguf-worker.js', import.meta.url), 'utf8');
// gpu_util medido (camadas GPU/total + tok/s), nunca nao-medido seco
assert.doesNotMatch(worker, /gpu_util=nao-medido|gpuUtil: 'nao-medido'/);
assert.match(worker, /function gpuUtilMedido\(camadas, totalCamadas = 28\)/);
assert.match(worker, /tok_s=/);
assert.match(worker, /n_gpu_layers: camadas, n_ctx: 512, n_batch: 64/); // lote pagina, residente
const pipeline = await readFile(new URL('../assets/manga-page-pipeline.js', import.meta.url), 'utf8');
assert.match(pipeline, /traduzirPaginaEmLote/); // lote por pagina, retry so invalido
console.log(JSON.stringify({ gpuUtilMedido: true, lotePagina: true }));
