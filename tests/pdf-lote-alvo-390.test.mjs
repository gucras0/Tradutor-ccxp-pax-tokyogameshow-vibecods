import assert from 'node:assert';
import * as pdfLib from 'pdf-lib';
import { lightenPdf, planPdfBudget } from '../assets/multilingue.js';

// Orçamento: 400 páginas em 20 MB -> bytes/página com margem
const plan = planPdfBudget({ pages: 400, targetBytes: 20 * 1024 * 1024 });
assert.equal(plan.pages, 400);
assert.ok(plan.bytesPerPage > 40000 && plan.bytesPerPage < 52429, `bytes/página ${plan.bytesPerPage}`);
assert.ok(plan.samplePages <= 15 && plan.batchSize >= 10 && plan.batchSize <= 20);

const mkPdf = async n => {
  const d = await pdfLib.PDFDocument.create();
  const f = await d.embedFont(pdfLib.StandardFonts.Helvetica);
  for (let i = 0; i < n; i++) d.addPage([595, 842]).drawText('p' + i, { x: 50, y: 800, size: 14, font: f });
  return d.save();
};
const tinyJpg = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==', 'base64');
// render falso: tamanho da página cresce com a qualidade (como JPEG real)
const renderPage = async (i, { quality, maxWidth }) => {
  assert.ok(maxWidth > 0 && maxWidth <= 1600, 'largura máxima padronizada');
  const pad = Math.round(quality * 60000);
  return { bytes: new Uint8Array(Buffer.concat([tinyJpg, Buffer.alloc(pad, 0x20)])) };
};

// 60 páginas, alvo 1,2 MB: calibra na amostra e bate o alvo sem fatiar
const src = await mkPdf(60);
let batches = 0;
const r = await lightenPdf(pdfLib, src, { level: 'bemleve', grayscale: true, renderPage,
  targetBytes: 1200 * 1024, onBatch: () => batches++ });
assert.ok(r.after <= 1200 * 1024, `bateu o alvo: ${r.after}`);
assert.equal(r.pages, 60);
assert.ok(r.qualityUsed < 0.72 && r.qualityUsed >= 0.3, `qualidade calibrada ${r.qualityUsed}`);
assert.ok(batches >= 3, `processou em lotes (${batches})`);
assert.equal(r.parts.length, 1);

// Alvo impossível sem perder legibilidade: fatia em partes, nada se perde
const r2 = await lightenPdf(pdfLib, src, { level: 'bemleve', renderPage,
  targetBytes: 300 * 1024, split: true });
assert.ok(r2.parts.length > 1, `fatiou em ${r2.parts.length} partes`);
assert.equal(r2.parts.reduce((n, p) => n + p.pages, 0), 60, 'todas as páginas nas partes');
for (const p of r2.parts) assert.ok(p.bytes.length <= 300 * 1024 + 60000, `parte ${p.bytes.length}`);
assert.match(r2.note, /partes/);

// Sem alvo: comportamento antigo (qualidade fixa do nível) continua
const r3 = await lightenPdf(pdfLib, src, { level: 'equilibrado', renderPage });
assert.equal(r3.qualityUsed, 0.72);
assert.equal(r3.pages, 60);
// Calibragem anti-calor (ideia trazida pelo Gustavo, sem copiar o
// HTML externo): amostra curta reaproveitada, largura desce
// 1200→1100→1000→900 antes de qualidade abaixo de 0,40.
let renders = 0;
const renderLargura = async (i, { quality, maxWidth }) => {
  renders++;
  const pad = Math.round(quality * 60000 * (maxWidth / 1200) ** 2);
  return { bytes: new Uint8Array(Buffer.concat([tinyJpg, Buffer.alloc(pad, 0x20)])) };
};
const r4 = await lightenPdf(pdfLib, src, { level: 'bemleve', renderPage: renderLargura,
  targetBytes: 900 * 1024, split: true });
assert.equal(r4.widthUsed, 900, `degrau de largura ${r4.widthUsed}`);
assert.equal(r4.qualityUsed, 0.4, 'qualidade não caiu abaixo de 0,40');
assert.ok(r4.budget.calibrationRenders <= 35, `calibragem renderizou ${r4.budget.calibrationRenders}`);
assert.ok(renders <= 60 + 35, `renderizações totais ${renders} (amostra reaproveitada)`);
assert.equal(r4.parts.reduce((n, p) => n + p.pages, 0), 60, 'split sem perder página');
assert.ok(r4.budget.kbPerPage > 0, 'orçamento KB/página visível');

// 400–600 imagens soltas (pasta): capítulos em lotes de 60, streaming
import { planChapters } from '../assets/manga.js';
const imgs = Array.from({ length: 450 }, (_, i) => ({ name: `p${String(i + 1).padStart(3, '0')}.jpg` }));
const chapters = planChapters(imgs);
assert.equal(chapters.length, 8, `450 imagens em ${chapters.length} lotes`);
assert.ok(chapters.every(c => c.files.length <= 60));
assert.equal(chapters.reduce((n, c) => n + c.files.length, 0), 450);

// Limite: total da pasta pode passar de 100 MB; imagem/compactado e
// PDF até 300 MB entram pela rota em lotes/faixas (1.1.392).
import { splitOversizeFiles } from '../assets/basico.js';
const MB = 1048576;
const split = splitOversizeFiles([
  { name: 'revista.cbz', size: 250 * MB },
  { name: 'foto.jpg', size: 120 * MB },
  { name: 'livro.pdf', size: 250 * MB },
  { name: 'pequeno.pdf', size: 5 * MB }]);
assert.deepEqual(split.ok.map(f => f.name), ['revista.cbz', 'foto.jpg', 'livro.pdf', 'pequeno.pdf']);
assert.deepEqual(split.refused.map(f => f.name), []);
console.log('pdf-lote-alvo-390.test OK');
