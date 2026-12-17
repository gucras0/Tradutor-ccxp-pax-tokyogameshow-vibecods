// LIC-279 campo ZIP37: texto certo, diagramação NÃO igual.
// Reconstruir: fundo original + cobertura opaca + tradução nos
// retângulos do texto antigo (OCR), 2 colunas, sem inglês escondido.
import assert from 'node:assert/strict';
import { layoutBookPage, preflightDocument, diagramacaoOriginalCheck, reconstructBoxes, ocrCoverRects } from '../assets/layout.js';
import { buildBookDocument } from '../assets/api.js';

const measure = (t, s) => String(t).length * s * 0.5;
// Fixture G0 novo com imagem: A4, faixa título, porta azul esquerda,
// texto direita, pé esquerdo. OCR em frações da página.
const ocrLines = [
  { text: 'G0 NOVO', x: 0.11, y: 0.09, width: 0.30, height: 0.03 },
  { text: 'Hello world.', x: 0.50, y: 0.24, width: 0.28, height: 0.025 },
  { text: 'The blue door isopen.', x: 0.50, y: 0.285, width: 0.34, height: 0.025 },
  { text: 'The green door isclosad.', x: 0.50, y: 0.33, width: 0.36, height: 0.025 },
  { text: 'Translate this page. Keepthe image,', x: 0.11, y: 0.57, width: 0.42, height: 0.025 },
  { text: 'the twocolumnsand the page size.', x: 0.11, y: 0.615, width: 0.40, height: 0.025 },
];
const translated = ['Tereiko porãite.', "Pe rokẽ hovy ojepe'a.",
  'Pe rokẽ hovy oñemboty.', 'Embohasa ko papapy. Eheja ta\'ãnga,',
  'pe mokõi tenda ha pe papapy tuichakue.'];
const boxes = reconstructBoxes(ocrLines, 595.2, 841.92, translated.length);
// LIC-281: título da arte na frente + um retângulo por bloco.
assert.equal(boxes.length, translated.length + 1, 'título + um retângulo por bloco traduzido');
assert.equal(boxes[0].title, true);
// Texto direita fica na direita; pé fica embaixo à esquerda.
assert.ok(boxes[1].x > 280, `bloco direita x=${boxes[1].x}`);
assert.ok(boxes[4].x < 120 && boxes[4].y > 450, `pé x=${boxes[4].x} y=${boxes[4].y}`);
// Cobertura: cada linha OCR está dentro de algum retângulo opaco.
for (const l of ocrLines) {
  const cx = (l.x + l.width / 2) * 595.2, cy = (l.y + l.height / 2) * 841.92;
  assert.ok(ocrCoverRects(ocrLines, 595.2, 841.92).some(b => cx >= b.x && cx <= b.x + b.width && cy >= b.y && cy <= b.y + b.height),
    `linha sem cobertura: ${l.text}`);
}

// buildBookDocument: scan folha inteira vira fundo reconstruído,
// não some; blocos ganham caixa; arte/colunas declaradas.
const scanBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
const project = {
  pdfName: 'G0 novo com imagem.pdf', targetLanguage: 'guarani',
  pages: [ocrLines.map(l => l.text).join('\n')],
  parts: [{ start: 1, end: 1, translation: translated.join('\n\n') }],
  pageSizes: [{ width: 595.2, height: 841.92 }],
  layoutPages: [{ width: 595.2, height: 841.92, columns: 2, items: [],
    images: [{ x: 0, y: 0, width: 595.2, height: 841.92, bytes: scanBytes, format: 'jpg' }],
    boxes: [], ocrLines }],
};
const doc = buildBookDocument(project);
const page = doc.pages[0];
assert.ok(page.background?.bytes?.length, 'fundo original tem que voltar');
assert.equal(page.originalArtCount, 1);
assert.equal(page.originalColumns, 2);
assert.ok(page.blocks.every(b => b.box), 'todo bloco com retângulo do texto antigo');
assert.ok(page.covers?.length >= ocrLines.length, 'cobertura opaca por linha antiga');

const lay = layoutBookPage(page, measure, {});
assert.equal(lay.columns, 2);
assert.equal(lay.overflowLines, 0, JSON.stringify(lay.overflow));
const chk = diagramacaoOriginalCheck(page, lay, 1);
assert.equal(chk.ok, true, JSON.stringify(chk));
assert.equal(chk.maxPositionDeltaPt, 0,
  'âncora de cada bloco no lugar original');
// Caixa alargada/fonte encolhida p/ caber a tradução não é
// igualzinho: aviso nomeado, exact=false, sem fingir igualdade.
assert.equal(chk.exact, false, JSON.stringify(chk.warnings));
assert.ok(chk.warnings.length > 0, JSON.stringify(chk));
const pre = preflightDocument(doc, { measure });
assert.ok(!pre.checks.some(c => c.id === 'diagramacao-original' && c.level === 'erro'),
  JSON.stringify(pre.checks.filter(c => c.level === 'erro')));
assert.ok(pre.checks.some(c => c.id === 'diagramacao-original'
  && c.level === 'aviso' && /não igualzinho/.test(c.message)),
  JSON.stringify(pre.checks));
// Sem fundo/caixa (ZIP37) continua reprovando honesto.
const lost = { ...page, background: null, covers: [], blocks: page.blocks.map(({ box, ...b }) => b) };
assert.equal(diagramacaoOriginalCheck(lost, layoutBookPage(lost, measure, {}), 0).ok, false);
console.log('diagramacao-reconstroi-304 ok');
