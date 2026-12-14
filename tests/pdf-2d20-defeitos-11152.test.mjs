import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseMarkdownBlocks, layoutBookPage, safeText, needsUnicodeRun, tofuChars } from '../assets/layout.js';
import { exportPdfBook } from '../assets/api.js';

// Bullet de lista nunca vira '?' (campo 2D20: '? item').
const listBlocks = parseMarkdownBlocks('- Primeiro item\n- Segundo item');
assert.equal(listBlocks[0].type, 'list');
assert.ok(!safeText(listBlocks[0].text).includes('?'), safeText(listBlocks[0].text));
assert.ok(safeText(listBlocks[0].text).includes('·'));
assert.equal(needsUnicodeRun('• item'), false);
assert.deepEqual(tofuChars('• item'), []);

// Capitular larga Q/M: indent maior que o glifo medido em 3.1x.
const wideMeasure = (t, s, bold) => String(t).length * s * (bold ? 0.85 : 0.5);
const lay = layoutBookPage({
  width: 595, height: 842, columns: 2,
  blocks: parseMarkdownBlocks('# Título\n\n' + 'Quando os personagens agem juntos em cena de combate ou investigação de campo no sistema inteiro aqui. '.repeat(3))
}, wideMeasure, {});
const dropLine = lay.placed.find(l => l.dropCap === 'Q');
assert.ok(dropLine, 'capitular Q gerada');
assert.ok(dropLine.indent > wideMeasure('Q', dropLine.size * 3.1, true, false),
  `indent ${dropLine.indent} <= glifo ${wideMeasure('Q', dropLine.size * 3.1, true, false)}`);

// [N. do T.] fora do PDF normal; juramentada mantém; nota original fica.
const notePage = { width: 595, height: 842, columns: 1,
  blocks: parseMarkdownBlocks('Texto comum [N. do T.: no original consta "Such individuals"].\n\n[^1]: Nota do original.') };
assert.equal(layoutBookPage(notePage, wideMeasure, {}).footnotes.length, 1, 'só nota original no PDF normal');
assert.equal(layoutBookPage(notePage, wideMeasure, { swornPageNumbers: true }).footnotes.length, 2, 'juramentada mantém N. do T.');

// Subtítulo colado após parágrafo terminado em ponto vira título.
const glued = parseMarkdownBlocks('Fim do parágrafo anterior.\nDificuldade do Teste\n' + 'Quando o Mestre de Jogo pede um Teste de Perícia ele define a Dificuldade para esse Teste sempre. '.repeat(2));
assert.ok(glued.some(b => b.type === 'heading' && b.text === 'Dificuldade do Teste'), JSON.stringify(glued));

// Cabeçalho só com folga real acima do corpo.
const layoutSrc = readFileSync(new URL('../assets/layout.js', import.meta.url), 'utf8');
assert.ok(layoutSrc.includes('headerTop + hSize + 4 <= firstBodyY'));

// Olho canvas: p.1 esperada branca reprova mesmo em livro de 10p.
let pdfLib = null;
for (const c of ['pdf-lib', '/tmp/pdf-lib.esm.min.js',
  process.env.HOME + '/workspace/ts-spaces/botao-de-traduzir-livro/node_modules/pdf-lib/dist/pdf-lib.esm.min.js'])
  try { pdfLib = await import(c); break; } catch {}
if (pdfLib?.PDFDocument) {
  const pages = Array.from({ length: 10 }, (_, i) => `Página ${i + 1} com texto bastante para desenhar na folha inteira do livro.`);
  const proj = {
    pdfName: '2d20.pdf', targetLanguage: 'português brasileiro', pages,
    parts: [{ start: 1, end: 10, source: pages.join('\n'),
      translation: pages.map((t, i) => `<!-- página ${i + 1} -->\n${t}`).join('\n') }]
  };
  await assert.rejects(() => exportPdfBook(proj, {
    pdfLib,
    inspectPage: async idx => idx === 0
      ? { inkRatio: 0, edgeInkRatio: 0, artCollisionRatio: 0 }
      : { inkRatio: 0.08, edgeInkRatio: 0, artCollisionRatio: 0 }
  }), /Olho visual reprovou o PDF|suspeita/i);
}
console.log('pdf-2d20-defeitos-11152 ok');
