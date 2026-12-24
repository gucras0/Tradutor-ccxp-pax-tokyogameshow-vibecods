import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as p from '../assets/manga-page-pipeline.js';
import { thermalBatchPlan, nextThermalBatch } from '../assets/scheduler.js';
import { createWorkerPool } from '../assets/worker-pool.js';

// Aula 1/5: pool 8-12 adaptativo, pagina por vez, descarte por chunk.
const plano = p.planoExecucaoProfessor({ regioes: 263, paginas: 35,
  deviceMemoryGB: 4, cores: 8, userAgent: 'Android', heapMB: 16,
  longTasks: 420, loteMs: 60000 });
assert.ok(plano.poolRegioes >= 8 && plano.poolRegioes <= 12);
assert.equal(plano.paginasSimultaneas, 1);
assert.equal(plano.maxWorkers, 2, 'Android: Qwen residente + 1 lane CPU, sem 3 workers pesados');
assert.deepEqual(plano.lanes, ['deteccao-ocr', 'mascara-reconstrucao', 'lettering-qc']);
assert.equal(plano.temperatura, null, 'calor nao fingido');
assert.ok(plano.pausaMs >= 2000 && plano.pausaMs <= 5000);

// Contexto 512: prompt estimado + saida reservada nunca estoura.
const longas = Array.from({ length: 8 }, (_, i) => ({ page: 1, order: i + 1,
  type: 'fala', text: 'あ'.repeat(150) }));
const lotes = p.agruparLotesPagina(longas);
assert.ok(lotes.length > 1, 'batch reparte por contexto, nao so 8 itens');
for (const lote of lotes) {
  const orc = p.orcamentoContextoLote(lote.map(x => x.text), { contextoTokens: 512 });
  assert.ok(orc.promptTokensEstimados + orc.maxTokensSaida <= 512, JSON.stringify(orc));
  assert.ok(orc.maxTokensSaida >= 32);
}
assert.equal(p.agruparLotesPagina(Array.from({ length: 10 }, (_, i) =>
  ({ page: 1, text: 't' + i }))).length, 2, 'curtas seguem max 8');

// Pool processa em chunks nomeados, cede thread, preserva ordem.
let cedidas = 0; const vistos = [];
const pool = await p.processarPoolRegioes(Array.from({ length: 25 }, (_, i) => i),
  async x => { vistos.push(x); return x * 2; },
  { tamanho: 8, nome: 'lettering-qc', ceder: async () => { cedidas++; } });
assert.deepEqual(vistos, Array.from({ length: 25 }, (_, i) => i));
assert.deepEqual(pool.resultados.slice(0, 3), [0, 2, 4]);
assert.equal(pool.chunks, 4); assert.ok(cedidas >= 3);
assert.equal(pool.nome, 'lettering-qc');

// Mascara destino P0: fora mascara/destino, vazio, corte, fonte piso.
const qc = p.checklistP0Pagina([
  { id_regiao: 'ok', tipo: 'fala', destino: 'balao', translation: 'Oi',
    bbox: { x0: 0, y0: 0, x1: 100, y1: 80 },
    maskRects: [{ x: 10, y: 10, width: 50, height: 30 }],
    letterBox: { x: 12, y: 12, width: 40, height: 20 }, fontSize: 12 },
  { id_regiao: 'fora', tipo: 'fala', destino: 'balao', translation: 'Oi',
    bbox: { x0: 0, y0: 0, x1: 100, y1: 80 },
    maskRects: [{ x: 10, y: 10, width: 50, height: 30 }],
    letterBox: { x: 90, y: 12, width: 40, height: 20 }, fontSize: 8 },
  { id_regiao: 'vazio', tipo: 'legenda', destino: 'balao', translation: '',
    bbox: { x0: 0, y0: 0, x1: 100, y1: 80 }, maskRects: [], fontSize: 12 },
], { glossarioCheckpoint: true, painelSpreadRtl: true });
assert.equal(qc.pronto, false);
assert.ok(qc.motivos.includes('fora:lettering-fora-destino'));
assert.ok(qc.motivos.includes('fora:fonte-abaixo-do-piso-legivel'));
assert.ok(qc.motivos.includes('vazio:balao-vazio'));
assert.equal(qc.itens.fonteMinima, false);
assert.equal(qc.itens.glossarioCheckpoint, true);

// Calor: ritmo caiu -> pausa 2-5s nomeada, lote encolhe, temp null.
const fraco = thermalBatchPlan({ deviceMemoryGB: 4, cores: 8, userAgent: 'Android' });
const quente = nextThermalBatch(fraco, { pages: 1, elapsedMs: 60000, baselineMsPerPage: 1000, longTasks: 420 });
assert.equal(quente.state, 'respiro-termico');
assert.ok(quente.pauseMs >= 2000 && quente.pauseMs <= 5000);
assert.ok(quente.batchSize < fraco.batchSize || quente.batchSize <= 6);
assert.equal(quente.temperature, null);

// Worker lanes nomeadas sem passar cap.
let peak = 0, active = 0;
const wp = createWorkerPool({ maxWorkers: 2, makeWorker: () => ({
  onmessage: null, onerror: null, terminate() {},
  postMessage(msg) { active++; peak = Math.max(peak, active);
    setTimeout(() => { active--; this.onmessage?.({ data: { id: msg.id, ok: true, lane: msg.lane } }); }, 5); },
}) });
const lanes = await Promise.all(['deteccao-ocr', 'mascara-reconstrucao', 'lettering-qc']
  .map(lane => wp.run('pipeline-regioes', { regioes: [] }, { lane })));
assert.equal(peak, 2); assert.deepEqual(lanes.map(x => x.lane),
  ['deteccao-ocr', 'mascara-reconstrucao', 'lettering-qc']);
assert.equal(wp.stats().lanes['lettering-qc'].concluidas, 1);

// Fiacao real: manga usa pool/checklist, modelo reparte contexto,
// cpu-worker conhece pipeline-regioes. qualidade intocado por hash no CI.
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
const modelo = readFileSync(new URL('../assets/modelo-local.js', import.meta.url), 'utf8');
const cpu = readFileSync(new URL('../assets/cpu-worker.js', import.meta.url), 'utf8');
assert.match(manga, /processarPoolRegioes/);
assert.match(manga, /checklistP0Pagina/);
assert.match(manga, /planoExecucaoProfessor/);
assert.match(modelo, /orcamentoContextoLote/);
assert.doesNotMatch(modelo, /Math\.min\(512, Math\.max\(64/);
assert.match(cpu, /pipeline-regioes/);
console.log('aulas-professor-1248 ok');
