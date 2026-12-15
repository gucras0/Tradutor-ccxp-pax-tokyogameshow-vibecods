// LIC-276 campo ZIP32: G0 com imagem saiu texto certo, arte/colunas
// perdidas e PDF como conferido. Geometria determinística manda;
// VLM só opt-in propõe regiões, validador decide.
import assert from 'node:assert/strict';
import { layoutBookPage, preflightDocument, diagramacaoOriginalCheck } from '../assets/layout.js';
import { matchVlmRegionsToBlocks, validateVlmRegions } from '../assets/vlm-layout.js';
import { ocrLineBoxes, columnsFromOcrLines } from '../assets/manga.js';

const measure = (t, s) => String(t).length * s * 0.5;
// Fixture G0: A4, arte esquerda, texto direita + pé esquerdo.
const blocks = [
  { type: 'paragraph', text: 'Tereiko porãite.' },
  { type: 'paragraph', text: "Pe rokẽ hovy ojepe'a." },
  { type: 'paragraph', text: 'Pe rokẽ hovyũ oñemotyryry.' },
  { type: 'paragraph', text: 'Emongetĩ ko kuatiarogue.' },
];
const pageLost = { width: 595.2, height: 841.92, columns: 1, blocks,
  originalColumns: 2, originalArtCount: 1, images: [], figures: [] };
const layLost = layoutBookPage(pageLost, measure, {});
const checkLost = diagramacaoOriginalCheck(pageLost, layLost, 0);
assert.equal(checkLost.ok, false, 'arte/coluna perdida tem que reprovar');
assert.ok(checkLost.divergences.some(d => /arte/.test(d)));
assert.ok(checkLost.divergences.some(d => /colunas/.test(d)));
const preLost = preflightDocument({ pages: [pageLost] }, { measure });
assert.equal(preLost.ok, false);
assert.ok(preLost.checks.some(c => c.id === 'diagramacao-original' && c.level === 'erro'));

// VLM opt-in: figura vira caixa na posição, texto encaixa, colunas 2.
const parsed = validateVlmRegions(JSON.stringify({ regions: [
  { type: 'heading', x: 70, y: 50, w: 860, h: 120, order: 1, confidence: 0.95, anchor: 'G0 NOVO' },
  { type: 'figure', x: 110, y: 215, w: 310, h: 310, order: 2, confidence: 0.95, anchor: '' },
  { type: 'paragraph', x: 500, y: 240, w: 300, h: 160, order: 3, confidence: 0.95, anchor: 'Hello world' },
  { type: 'paragraph', x: 110, y: 570, w: 420, h: 90, order: 4, confidence: 0.95, anchor: 'Translate this' },
] }), 595.2, 841.92);
assert.equal(parsed.valid.length, 4);
const matched = matchVlmRegionsToBlocks(blocks, parsed.valid);
assert.equal(matched.figures.length, 1, 'figura do VLM não pode ser descartada');
assert.ok(matched.stats.matched >= 2);
const pageOk = { ...pageLost, columns: 2, figures: matched.figures,
  blocks: matched.blocks };
const layOk = layoutBookPage(pageOk, measure, {});
assert.equal(diagramacaoOriginalCheck(pageOk, layOk, 0).ok, true,
  JSON.stringify(diagramacaoOriginalCheck(pageOk, layOk, 0)));
// Texto não colide com a figura.
for (const l of layOk.placed.filter(l => l.text)) {
  const f = matched.figures[0];
  assert.ok(!(l.x < f.x + f.width && l.x + (l.width || 0) > f.x
    && l.y < f.y + f.height && l.y + l.size > f.y), `colisão: ${l.text}`);
}

// OCR local guarda caixas e infere colunas sem rede.
const lines = ocrLineBoxes({ lines: [
  { text: 'Hello world.', bbox: { x0: 800, y0: 400, x1: 1000, y1: 440 }, confidence: 90 },
  { text: 'The blue door is open.', bbox: { x0: 800, y0: 500, x1: 1150, y1: 540 }, confidence: 88 },
  { text: 'Translate this page.', bbox: { x0: 140, y0: 1000, x1: 600, y1: 1040 }, confidence: 91 },
] }, 1240, 1754);
assert.equal(lines.length, 3);
assert.ok(lines[0].x > 0.6 && lines[2].x < 0.2);
assert.equal(columnsFromOcrLines(lines), 2);
assert.equal(columnsFromOcrLines(lines.slice(2)), 1);
console.log('diagramacao-g0-301 ok');
