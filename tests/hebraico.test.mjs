// Hebraico: OCR heb, RTL livro/legenda, ordem visual, export dir.
import assert from 'node:assert';
import { isRtlLanguage, langCode, layoutBookPage, layoutSubtitle, parseMarkdownBlocks, toVisualOrder } from '../assets/layout.js';
import { ocrLanguageFor, resolveDirection, scriptDirection } from '../assets/manga.js';
import { exportSubtitles, parseSubtitles } from '../assets/legendas.js';
import { exportHtml } from '../assets/exportar.js';

assert.equal(langCode('hebraico'), 'he');
assert.equal(isRtlLanguage('עברית'), true);
assert.equal(ocrLanguageFor('hebraico'), 'heb');
assert.equal(resolveDirection('auto', 'hebraico'), 'rtl');
assert.equal(scriptDirection('שלום עולם'), 'rtl');
assert.equal(toVisualOrder('שלום'), 'םולש');
assert.equal(toVisualOrder('abc'), 'abc');

const measure = (t, size = 10) => [...t].length * size * 0.5;
const page = { width: 486, height: 747, columns: 2, language: 'hebraico',
  blocks: parseMarkdownBlocks('# שלום\n\n' + 'זה ספר תפקידים בעברית. '.repeat(30)), images: [] };
const layout = layoutBookPage(page, measure, { language: 'hebraico' });
assert.equal(layout.rtl, true);
const first = layout.placed.find(l => l.text && l.type === 'paragraph');
assert.ok(first.x > page.width / 2, 'primeira coluna RTL é a da direita');

const sub = layoutSubtitle('שלום עולם זה מבחן', 42, 2, { rtl: true });
assert.ok(sub.startsWith('\u202B') && sub.endsWith('\u202C'));
const doc = parseSubtitles('1\n00:00:01,000 --> 00:00:02,000\nשלום\n', 'x.srt');
assert.ok(exportSubtitles(doc, { rtl: true }).includes('\u202Bשלום\u202C'));
assert.ok(exportHtml({ title: 'x', pages: [] }, { language: 'he' }).includes('dir="rtl"'));
console.log('hebraico.test.mjs OK');

assert.ok(toVisualOrder('שלום AC 15 עולם').includes('AC 15'), 'AC 15 não inverte');
assert.ok(toVisualOrder('שלום 2d6 + 3 עולם').includes('2d6 + 3'));
