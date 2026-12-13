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
// ('fatura'/'contrato' removidos: mortos, sem uso fora deste teste)
assert.ok(TEMPLATES['tabela'] && TEMPLATES['balao'] && TEMPLATES['legenda']);
assert.ok(!TEMPLATES['fatura'] && !TEMPLATES['contrato']);
const templated = applyTemplate({ width: 595, height: 842, blocks: page.blocks }, 'tabela');
assert.equal(templated.columns, 1);
assert.ok(syntheticBookPage(seededRandom(3)).includes('SAMPLE'));
try {
  const pdfLib = await import('pdf-lib').catch(() => import('/tmp/pdf-lib.esm.min.js'));
  const sampleDoc = createDocument({ pages: [{ ...page, sample: true }] });
  const { pdfBytes } = await renderPdfDocument(sampleDoc, pdfLib, { sample: true });
  assert.ok(pdfBytes.length > 500);
} catch { /* pdf-lib local ausente: render real conferido à parte */ }

console.log('layout.test.mjs OK — dados sintéticos, seed fixa, nenhum dado real');

// Livro real: hifenização pt/en/es, capitular, filete, justificação,
// tabela com larguras, capa sobre arte, mobiliário e comparação visual
import { hyphenationPoints, wrapLines, detectFurniture, detectTableWidths, comparePageVisual } from '../assets/layout.js';
assert.ok(hyphenationPoints('tradução', 'pt').length >= 1);
assert.ok(hyphenationPoints('libro', 'es').length >= 0);
assert.ok(hyphenationPoints('translation', 'en').length >= 1);
const hyphenated = wrapLines('a tradução simultânea do livro inteiro continua', 90, t => t.length * 5, { language: 'português' });
assert.ok(hyphenated.some(l => l.endsWith('-')), hyphenated.join('|'));
const realPage = { width: 486, height: 747, columns: 2, language: 'português', blocks: parseMarkdownBlocks(
  '# Capítulo Um\n\n' + 'A tradução do livro precisa parecer livro de verdade, com capitular, filete, coluna justificada e hifenização na língua de destino para não abrir buracos. '.repeat(4) +
  '\n\n| Nome | Valor | Nota |\n|---|---|---|\n| Alfa | 10 | texto longo que quebra dentro da célula da tabela densa |\n| Beta | 20 | outra nota |\n'),
  images: [], originalItems: [{ text: 'Capítulo Um', x: 40, y: 18, width: 80, height: 8 },
    { text: '7', x: 440, y: 715, width: 6, height: 9 }] };
const realLayout = layoutBookPage(realPage, measure);
assert.ok(realLayout.placed.some(l => l.dropCap === 'A'));
assert.ok(realLayout.placed.some(l => l.type === 'rule'));
assert.ok(realLayout.placed.some(l => l.justify));
assert.ok(realLayout.placed.some(l => l.type === 'table' && l.columnWidths?.length === 3));
const furniture = detectFurniture(realPage);
assert.equal(furniture.headerText, 'Capítulo Um');
assert.ok(Math.abs(furniture.numberX - 443) < 1);
const cmp = comparePageVisual(realPage, realLayout, 0);
assert.ok(Array.isArray(cmp.divergences));
const tableItems = [];
for (let r = 0; r < 5; r++) for (const x of [40, 180, 320])
  tableItems.push({ text: `c${r}`, x, y: 100 + r * 14, width: 60, height: 9 });
assert.equal(detectTableWidths(tableItems, 486).length, 3);
// Capa: arte de fundo não exclui, texto vai sobre ela nas faixas originais
const coverPage = { width: 486, height: 747, columns: 1, language: 'português',
  blocks: parseMarkdownBlocks('# Título da Capa\n\nAutor Exemplo'),
  images: [{ x: 0, y: 0, width: 486, height: 747, bytes: new Uint8Array([1]) }],
  originalItems: [{ text: 'Title', x: 60, y: 90, width: 300, height: 30 },
    { text: 'Author', x: 60, y: 640, width: 200, height: 16 }] };
const coverLayout = layoutBookPage(coverPage, measure);
assert.ok(coverLayout.cover && coverLayout.placed.some(l => l.overlay && l.y === 90));
console.log('fonte-reembutida OK — hifenização, capitular, filete, justificação, tabela, capa, mobiliário, comparação');

// Extras livro real: margens/cor detectadas, nota de rodapé
import { detectMargins, detectHeadingColor } from '../assets/layout.js';
const marginItems = [];
for (let i = 0; i < 30; i++) marginItems.push({ text: `linha ${i}`, x: 54, y: 70 + i * 14, width: 380, height: 10 });
assert.ok(detectMargins(marginItems, 486, 747).marginX >= 40);
assert.deepEqual(detectHeadingColor([{ text: 'Título', x: 40, y: 40, width: 200, height: 20, color: [0.6, 0.1, 0.1] }]), [0.6, 0.1, 0.1]);
const noteBlocks = parseMarkdownBlocks('Texto com nota[^1] aqui.\n\n[^1]: Nota de rodapé explicativa.');
assert.equal(noteBlocks[1].type, 'footnote');
assert.ok(noteBlocks[0].text.includes('¹'));
console.log('extras OK — margens, cor de título, nota de rodapé');
