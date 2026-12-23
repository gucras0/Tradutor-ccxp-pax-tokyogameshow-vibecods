import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import * as pdfLib from 'pdf-lib';
import { thermalBatchPlan, nextThermalBatch } from '../assets/scheduler.js';
import { lightenPdf } from '../assets/multilingue.js';

// Aparelho fraco (Moto G15: 4 GB) começa com lote menor e pausa maior,
// estado nomeado; temperatura nunca é fingida.
const weak = thermalBatchPlan({ deviceMemoryGB: 4, cores: 8, userAgent: 'Android' });
assert.equal(weak.weak, true);
assert.ok(weak.batchSize <= 10, `lote fraco ${weak.batchSize}`);
assert.ok(weak.pauseMs >= 1000, `pausa fraca ${weak.pauseMs}`);
assert.equal(weak.state, 'respiro-termico');
assert.equal(weak.temperature, null, 'temperatura NÃO MEDIDA, nunca inventada');

const strong = thermalBatchPlan({ deviceMemoryGB: 16, cores: 12, userAgent: 'Desktop' });
assert.equal(strong.weak, false);
assert.ok(strong.batchSize >= weak.batchSize);

// Ritmo caiu (300 ms/página contra base de 100): próximo lote encolhe
// e a pausa cresce, com estado nomeado.
const slowed = nextThermalBatch(weak, { pages: 10, elapsedMs: 3000, baselineMsPerPage: 100 });
assert.ok(slowed.batchSize < weak.batchSize, `encolheu ${weak.batchSize}->${slowed.batchSize}`);
assert.ok(slowed.pauseMs > weak.pauseMs, `pausa cresceu ${weak.pauseMs}->${slowed.pauseMs}`);
assert.equal(slowed.state, 'respiro-termico');
assert.equal(slowed.reason, 'ritmo-caiu');

// Ritmo estável não pune: lote se mantém/recupera até o teto do plano.
const stable = nextThermalBatch(slowed, { pages: 5, elapsedMs: 500, baselineMsPerPage: 100 });
assert.ok(stable.batchSize >= slowed.batchSize);
assert.ok(stable.pauseMs <= slowed.pauseMs);

// Caminho real do recompositor: lightenPdf mede cada lote no aparelho,
// encolhe o próximo e dorme a pausa nomeada entre lotes.
const mkPdf = async n => {
  const d = await pdfLib.PDFDocument.create();
  const f = await d.embedFont(pdfLib.StandardFonts.Helvetica);
  for (let i = 0; i < n; i++) d.addPage([595, 842]).drawText('p' + i, { x: 50, y: 800, size: 14, font: f });
  return d.save();
};
const tinyJpg = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==', 'base64');
let clock = 0;
const renderPage = async i => { clock += i < 10 ? 100 : 400; return { bytes: new Uint8Array(tinyJpg) }; };
const batches = [], sleeps = [];
const r = await lightenPdf(pdfLib, await mkPdf(60), {
  level: 'bemleve', renderPage,
  thermal: { deviceMemoryGB: 4, cores: 8, userAgent: 'Android' },
  nowFn: () => clock,
  sleepFn: async ms => { sleeps.push(ms); clock += ms; },
  onBatch: b => batches.push(b),
});
assert.equal(r.pages, 60, 'nenhuma página se perde na adaptação');
assert.ok(batches.length >= 4, `lotes ${batches.length}`);
assert.ok(batches[0].batchSize <= 10, `primeiro lote fraco ${batches[0].batchSize}`);
assert.ok(batches.some(b => b.state === 'respiro-termico' && b.nextBatchSize < b.batchSize),
  'algum lote nomeou respiro-termico e encolheu o próximo');
assert.ok(sleeps.length >= 1 && Math.max(...sleeps) >= 1000, `pausas dormidas ${sleeps}`);
assert.ok(batches.every(b => Number.isFinite(b.elapsedMs) && Number.isFinite(b.done)),
  'cada lote reporta duração medida e páginas prontas');

// Última porta antes de baixar no recompositor (bulk e capítulo único):
// carimbo + assert antes do download, PDF por capítulo ligado na tela.
const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
assert.ok(app.includes('pdfPerChapter:true'), 'tela liga PDF final por capítulo-lote');
const bulkAt = app.indexOf('onChapterDone');
const bulkSlice = app.slice(bulkAt, bulkAt + 2600);
assert.ok(bulkSlice.indexOf('stampDeliveredArtifacts') > -1
  && bulkSlice.indexOf('stampDeliveredArtifacts') < bulkSlice.indexOf('baixarLotePronto491') && bulkSlice.indexOf('stampDeliveredArtifacts') < bulkSlice.indexOf('download(out.name'),
  'bulk carimba antes de baixar');
assert.ok(bulkSlice.includes('assertDeliveredExportFiles'), 'bulk passa na última porta antes de baixar');
const singleAt = app.indexOf("download('quadrinhos-traduzidos.cbz'");
const singleSlice = app.slice(Math.max(0, singleAt - 900), singleAt + 200);
assert.ok(singleSlice.includes('stampDeliveredArtifacts')
  && singleSlice.indexOf('stampDeliveredArtifacts') < singleSlice.indexOf("download('quadrinhos"),
  'capítulo único carimba antes de baixar');

console.log('respiro-termico-391.test OK');
