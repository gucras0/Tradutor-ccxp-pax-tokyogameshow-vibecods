// Relatório visual em slides HTML. Rodar: node tests/relatorio.test.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { buildVisualReport } from '../assets/relatorio.js';

const html = buildVisualReport({
  project: {
    pdfName: 'SWADE.pdf', pages: ['a', 'b'],
    glossary: [{ original: 'Seasoned', translation: 'Experiente', source: 'SWADE PT-BR' }],
    parts: [{ start: 1, end: 2, status: 'conferida', translation: 'x', report: 'ok' }],
  },
  learn: {
    topic: 'SWADE', goal: 'mestrar',
    graph: { nodes: [{ id: 'a', title: 'Testes', status: 'aprendido' }], edges: [] },
    exam: { score: { nota: 9, acertos: 9, total: 10 } },
  },
  libraryCount: 2, annotations: [{}],
  exportedAt: new Date('2026-12-07T12:00:00Z'),
});
assert.match(html, /<!doctype html>/);
assert.ok((html.match(/class="slide/g) || []).length >= 5, 'slides');
assert.match(html, /Experiente/);
assert.match(html, /1\/1 · 100%/);
assert.match(html, /scroll-snap/);
assert.match(html, /@media print/);
assert.ok(!html.includes('<script src'), 'arquivo único, sem CDN');
const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
assert.match(app, /Exportar relatório visual \(HTML\)/);
console.log('relatorio.test.mjs OK — slides HTML num arquivo só');
