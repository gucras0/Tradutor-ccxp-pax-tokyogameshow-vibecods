import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { estadoMotorGpuQwen } from '../assets/gpu-estado.js';
import { ocrIaLeveCacheEstado } from '../assets/ocr-ia-leve.js';
// OCR: cache conferido antes de confirmar download.
const hit = await ocrIaLeveCacheEstado({ cachesApi: { open: async () => ({ match: async () => ({ ok:true }) }) } });
assert.equal(hit.cache, 'hit'); assert.equal(hit.precisaConfirmar, false);
const miss = await ocrIaLeveCacheEstado({ cachesApi: { open: async () => ({ match: async () => null }) } });
assert.equal(miss.cache, 'miss'); assert.equal(miss.precisaConfirmar, true);
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url),'utf8');
assert.match(manga, /ocrLevePreparado=true/);
assert.match(manga, /ocrLeveCache=/);
assert.match(manga, /ocrLevePrepMs=/);
assert.match(manga, /rotaOcr=ppocr-primario/);
// GPU: backend/camadas/ganho nomeados, sem inventar.
const gpu = estadoMotorGpuQwen({ carregou:true, runtime:'wllama-webgpu-parcial',
  camadasGpuPedidas:4, camadasGpuEfetivas:4, fallbackMotivo:'nenhum' });
assert.equal(gpu.backendReal, 'webgpu-parcial');
assert.equal(gpu.camadasConfiguradas, 4);
assert.equal(gpu.camadasEfetivas, 4);
assert.equal(gpu.camadasExecutadasNaGpu, 'nao-exposto');
assert.equal(gpu.ganhoGpu, null);
assert.equal(gpu.ganhoGpuEstado, 'nao-medido-cpu-x-gpu');
const cpu = estadoMotorGpuQwen({ inferiu:true, runtime:'wllama-cpu',
  camadasGpuPedidas:4, camadasGpuEfetivas:0, fallbackMotivo:'erro_gpu_carga' });
assert.equal(cpu.backendReal, 'cpu');
// Diagramação/página: classes, contorno, SFX, overflow no QC.
const pipe = readFileSync(new URL('../assets/manga-page-pipeline.js', import.meta.url),'utf8');
assert.match(pipe, /contornoDiffEsperado: 0/);
assert.match(manga, /QC overflow/);
const evid = readFileSync(new URL('../docs/evidencias-checklist.md', import.meta.url),'utf8');
assert.match(evid, /Tutorial externo OCR\/GPU\/diagramação\/página/);
console.log('tutorial-externo-ocr-gpu-pagina-1309 ok');
