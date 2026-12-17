// 17/12/2026: texto digital (camada de texto do PDF) — posição,
// fonte e fólio do original mandam no redesenho. Antes o fólio
// saía sempre centrado no rodapé a 36pt, fonte 8–11pt, mesmo com
// o original no canto superior a 14pt; ano no rodapé virava fólio;
// fólio romano/decorado não era detectado; e originalItems não
// escalavam quando a página era normalizada (≤5%), dessincronizando
// posição/fonte da folha redesenhada.
import assert from 'node:assert/strict';
import { detectFurniture, folioPlan, createDocument, renderPdfDocument, parseMarkdownBlocks } from '../assets/layout.js';
import zlib from 'node:zlib';
import { buildBookDocument } from '../assets/api.js';

const measure = (t, size) => String(t).length * size * 0.5;

// Fólio digital no canto superior direito, fonte 14pt.
const corner = { width: 595, height: 842, originalItems: [
  { text: 'Capítulo Um', x: 48, y: 28, width: 90, height: 8, fontSize: 11 },
  { text: '42', x: 520, y: 28, width: 16, height: 14, fontSize: 14 },
  { text: 'corpo', x: 48, y: 120, width: 400, height: 10, fontSize: 10 },
] };
const furn = detectFurniture(corner);
assert.equal(furn.headerText, 'Capítulo Um');
assert.equal(furn.headerX, 48, 'cabeçalho guarda o x original');
assert.equal(furn.headerSize, 11, 'fonte do cabeçalho é fontSize digital, não a altura da caixa');
assert.equal(furn.numberX, 528);
assert.equal(furn.numberY, 28);
assert.equal(furn.numberSize, 14, 'fonte do fólio é a original');

const plan = folioPlan(corner, {}, 2, 22, measure);
assert.equal(plan.text, 'Página 3 de 22');
assert.equal(plan.size, 14, 'fólio redesenhado na fonte original, sem teto de 11pt');
assert.equal(plan.baselineY, 42, 'baseline na posição original (y do topo + fonte)');
assert.ok(plan.centerX > 400, `fólio fica no canto original, centerX=${plan.centerX}`);
assert.ok(plan.centerX + measure(plan.text, plan.size) / 2 <= 595 - 12 + 0.5,
  'texto do fólio não vaza da folha');
assert.equal(plan.source, 'original');

// Sem mobília digital: padrão centrado no rodapé, como antes.
const padrao = folioPlan({ width: 595, height: 842, originalItems: [] }, {}, 0, 9, measure);
assert.equal(padrao.centerX, 297.5);
assert.equal(padrao.baselineY, 842 - 36);
assert.equal(padrao.size, 9);
assert.equal(padrao.source, 'padrao');

// Igual sobre fundo sem fólio original: nenhum fólio inventado.
assert.equal(folioPlan({ width: 595, height: 842, originalItems: [],
  background: { bytes: new Uint8Array([1]) } }, {}, 0, 9, measure), null);

// Fólio decorado e romano são fólio; ano sozinho no rodapé não é.
for (const txt of ['— 42 —', '- 42 -', 'Page 42', 'Página 42', '42.']) {
  const f = detectFurniture({ width: 595, height: 842, originalItems: [
    { text: txt, x: 280, y: 800, width: 36, height: 9, fontSize: 9 }] });
  assert.equal(f.numberY, 800, `fólio decorado detectado: ${txt}`);
}
const roman = detectFurniture({ width: 595, height: 842, originalItems: [
  { text: 'vii', x: 290, y: 800, width: 14, height: 9, fontSize: 9 }] });
assert.equal(roman.numberY, 800, 'fólio romano de frontispício detectado');
const ano = detectFurniture({ width: 595, height: 842, originalItems: [
  { text: '2026', x: 48, y: 800, width: 24, height: 9, fontSize: 9 },
  { text: 'Editora Exemplo', x: 80, y: 800, width: 90, height: 9, fontSize: 9 }] });
assert.equal(ano.numberY, null, 'ano no rodapé não vira fólio');

// Normalização de página (≤5%): itens digitais escalam junto com
// caixas/arte/margens — posição e fonte na folha redesenhada.
const project = {
  pdfName: 'digital.pdf', targetLanguage: 'português brasileiro',
  pages: ['Um.', 'Dois.'],
  parts: [{ start: 1, end: 2, translation: 'Um.\n\nDois.' }],
  pageSizes: [{ width: 486, height: 747 }, { width: 477, height: 729 }],
  layoutPages: [
    { width: 486, height: 747, columns: 2, items: [], images: [], boxes: [] },
    { width: 477, height: 729, columns: 2, images: [], boxes: [],
      items: [{ text: '42', x: 440, y: 700, width: 12, height: 9, fontSize: 9 }] },
  ],
};
const doc = buildBookDocument(project);
const item = doc.pages[1].originalItems[0];
assert.ok(Math.abs(item.x - 440 * 486 / 477) < 0.6, `item x escalado: ${item.x}`);
assert.ok(Math.abs(item.y - 700 * 747 / 729) < 0.6, `item y escalado: ${item.y}`);
assert.ok(Math.abs(item.fontSize - 9 * 747 / 729) < 0.1, `fonte escalada: ${item.fontSize}`);
assert.ok(Math.abs(item.height - 9 * 747 / 729) < 0.1, `altura escalada: ${item.height}`);


// Render real: operador do fólio na posição/fonte originais e nota
// de rodapé sem descer sobre o fólio do rodapé.
const pdfLib = await import('pdf-lib').catch(() => null);
if (pdfLib) {
  const mk = items => ({ width: 595, height: 842, columns: 1, originalItems: items,
    blocks: parseMarkdownBlocks('# Capitulo\n\n'
      + 'Texto do corpo da pagina traduzida com leitura boa e digna. '.repeat(6)
      + '\n\n[^1]: Nota de rodape explicativa da pagina.') });
  const opsOf = async pages => {
    const { pdfBytes } = await renderPdfDocument(
      createDocument({ kind: 'livro', title: 't', pages }), pdfLib, {});
    const raw = Buffer.from(pdfBytes).toString('latin1'); const ops = [];
    for (const m of raw.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
      let st = m[1];
      try { st = zlib.inflateSync(Buffer.from(m[1], 'latin1')).toString('latin1'); } catch {}
      for (const o of st.matchAll(/\/\S+ ([\d.]+) Tf\s+\d+ TL\s+1 0 0 1 ([\d.-]+) ([\d.-]+) Tm\s+<([0-9A-Fa-f]+)> Tj/g))
        ops.push({ size: +o[1], x: +o[2], y: +o[3],
          text: Buffer.from(o[4], 'hex').toString('latin1') });
    }
    return ops;
  };
  const cornerOps = await opsOf([mk([]),
    mk([{ text: '42', x: 520, y: 28, width: 16, height: 14, fontSize: 14 }])]);
  const folioOp = cornerOps.find(o => o.text.includes('gina 2 de 2'));
  assert.ok(folioOp, 'fólio renderizado');
  assert.equal(folioOp.size, 14, `fonte do fólio no PDF: ${folioOp.size}`);
  assert.ok(Math.abs(folioOp.y - (842 - 42)) < 1, `fólio no topo original, y=${folioOp.y}`);
  assert.ok(folioOp.x > 380, `fólio no canto original, x=${folioOp.x}`);

  const bottomOps = await opsOf([mk([]),
    mk([{ text: '42', x: 290, y: 800, width: 14, height: 9, fontSize: 9 }])]);
  const bottomFolio = bottomOps.find(o => o.text.includes('gina 2 de 2'));
  const noteOp = bottomOps.find(o => o.text.includes('Nota de rodape'));
  assert.ok(bottomFolio && noteOp, 'fólio e nota renderizados');
  assert.ok(noteOp.y > bottomFolio.y + 10,
    `nota acima do fólio: nota y=${noteOp.y} fólio y=${bottomFolio.y}`);
}
console.log('diagramacao-digital-folio-354 ok');
