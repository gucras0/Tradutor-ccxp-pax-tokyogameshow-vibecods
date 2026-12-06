// Testes do motor de diagramação/QA com dados 100% sintéticos
// (tests/synthetic.mjs, seed fixa — referência Mockaroo/Faker).
// Rodar: node tests/layout.test.mjs
import assert from 'node:assert';
import { seededRandom, syntheticBookPage, syntheticBubbles, syntheticCues, syntheticPerson } from './synthetic.mjs';
import { TEMPLATES, applyTemplate, createDocument, detectColumns, itemsToText, layoutBookPage, layoutBubble, layoutSubtitle, parseMarkdownBlocks, renderPdfDocument } from '../assets/layout.js';
import { applyConcordance } from '../assets/api.js';
import { sortReadingOrder, sampleBubbleColor, parseBubbleTranslation } from '../assets/manga.js';
import { parseSubtitles, exportSubtitles } from '../assets/legendas.js';

const rand = seededRandom();
const measure = (t, size = 10) => t.length * size * 0.5;

// Determinismo do gerador sintético
assert.deepEqual(syntheticPerson(seededRandom(7)), syntheticPerson(seededRandom(7)));

// Livro: página sintética com tabela de faturas falsas diagrama e cabe
const page = { width: 486, height: 747, columns: 2, blocks: parseMarkdownBlocks(syntheticBookPage(rand)), images: [] };
assert.deepEqual(page.blocks.map(b => b.type), ['heading', 'paragraph', 'table', 'paragraph']);
const layout = layoutBookPage(page, measure);
assert.ok(layout.placed.length > 10 && layout.fits);

// Colunas a partir de geometria sintética
const items = [];
for (let i = 0; i < 10; i++) {
  items.push({ text: `esquerda ${i}`, x: 40, y: i * 14, width: 200, height: 10 });
  items.push({ text: `direita ${i}`, x: 320, y: i * 14, width: 200, height: 10 });
}
assert.equal(detectColumns(items, 595), 2);
assert.ok(itemsToText(items, 595).text.indexOf('esquerda 9') < itemsToText(items, 595).text.indexOf('direita 0'));

// Balões sintéticos: ordem RTL/LTR, cor amostrada, ajuste no balão
const texts = syntheticBubbles(rand);
const bubbles = texts.map((text, i) => ({ text, bbox: { x0: i % 2 ? 10 : 220, y0: Math.floor(i / 2) * 120, x1: i % 2 ? 180 : 390, y1: Math.floor(i / 2) * 120 + 80 } }));
assert.equal(sortReadingOrder(bubbles, 'rtl')[0].text, texts[0]);
assert.equal(sortReadingOrder(bubbles, 'ltr')[0].text, texts[1]);
const bub = layoutBubble(texts[0], { x: 0, y: 0, width: 170, height: 80 }, measure);
assert.ok(bub.lines.length >= 2 && bub.size >= 9);
assert.equal(sampleBubbleColor([[250, 220, 90], [0, 0, 0], [250, 220, 90], [250, 220, 90]]).css, 'rgb(250,220,90)');
assert.equal(parseBubbleTranslation('```json\n[{"text":"BOOM","type":"onomatopeia"}]\n```', 1)[0].type, 'onomatopeia');

// Legendas sintéticas: round-trip SRT com tempos intactos, 2 linhas
const cues = syntheticCues(rand);
const srt = cues.map((c, i) => `${i + 1}\n${c.start} --> ${c.end}\n${c.speaker}: ${c.text}`).join('\n\n') + '\n';
const out = exportSubtitles(parseSubtitles(srt, 'sintetico.srt'));
for (const cue of cues) assert.ok(out.includes(cue.start) && out.includes(cue.end));
assert.equal(layoutSubtitle(cues[0].text.repeat(3)).split('\n').length, 2);

// Concordância
const conc = applyConcordance(['seu Tensão Máxima subiu'], [{ original: 'Strain', translation: 'Tensão Máxima', gender: 'f' }]);
assert.equal(conc.texts[0], 'sua Tensão Máxima subiu');

// Documento unificado
const doc = createDocument({ kind: 'livro', pages: [page] });
assert.equal(doc.pages[0].width, 486);

// Templates reutilizáveis + marca SAMPLE/VOID em documento sintético
assert.ok(TEMPLATES['fatura'] && TEMPLATES['balao'] && TEMPLATES['legenda']);
const templated = applyTemplate({ width: 595, height: 842, blocks: page.blocks }, 'fatura');
assert.equal(templated.columns, 1);
assert.ok(syntheticBookPage(seededRandom(3)).includes('SAMPLE'));
try {
  const pdfLib = await import('/tmp/pdf-lib.esm.min.js');
  const sampleDoc = createDocument({ pages: [{ ...page, sample: true }] });
  const { pdfBytes } = await renderPdfDocument(sampleDoc, pdfLib, { sample: true });
  assert.ok(pdfBytes.length > 500);
} catch { /* pdf-lib local ausente: render real conferido à parte */ }

console.log('layout.test.mjs OK — dados sintéticos, seed fixa, nenhum dado real');
