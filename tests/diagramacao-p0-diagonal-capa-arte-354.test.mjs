// P0 diagramação (17/12/2026): (1) caixa alargada+crescida atropelava
// arte na diagonal, (2) capa/overlay perto da borda saía da folha com
// fits:true, (3) colisão texto×arte era cega p/ arte >55%, figura
// grande e arte ≤40pt. Exceção só capa/fundo declarado, não área.
import assert from 'node:assert/strict';
import { layoutBookPage, diagramacaoOriginalCheck, comparePageVisual,
  reconstructBoxes, parseMarkdownBlocks } from '../assets/layout.js';

const measure = (t, size = 10) => String(t).length * size * 0.55;
const intersects = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x
  && a.y < b.y + b.height && a.y + a.height > b.y;

// 1. Diagonal: linha única em (60,60) 120x14; arte em (260,110) —
// fora da faixa de y original e fora da faixa de x original, mas
// dentro do retângulo alargado (até ~297) + crescido (~+27).
{
  const linha = { x: 60 / 595, y: 60 / 842, width: 120 / 595,
    height: 14 / 842, text: 'linha curta original', fontSize: 11 };
  const arte = { x: 260 / 595, y: 110 / 842, width: 200 / 595, height: 200 / 842 };
  const boxes = reconstructBoxes([linha], 595, 842, 1, [arte]);
  const artePt = { x: 260, y: 110, width: 200, height: 200 };
  assert.equal(boxes.length, 1);
  assert.ok(!intersects(boxes[0], artePt),
    `caixa alargada+crescida invadiu arte na diagonal: ${JSON.stringify(boxes[0])}`);
  // Não encolhe abaixo do retângulo original p/ fugir da arte.
  assert.ok(boxes[0].width >= 119 && boxes[0].height >= 13,
    'caixa menor que o original');
}

// 2. Capa: faixa original colada na borda direita e outra no pé da
// folha — overlay não sai da página nem declara fits mentindo.
{
  const page = { width: 486, height: 747, columns: 1, language: 'português',
    cover: true,
    blocks: parseMarkdownBlocks('# Título Comprido da Capa Aqui\n\nAutor Exemplo Silva'),
    images: [{ x: 0, y: 0, width: 486, height: 747, bytes: new Uint8Array([1]) }],
    originalItems: [
      { text: 'Title', x: 430, y: 90, width: 300, height: 30 },
      { text: 'Author', x: 60, y: 735, width: 200, height: 16 }] };
  const lay = layoutBookPage(page, measure);
  for (const l of lay.placed.filter(l => l.text)) {
    const w = l.textWidth ?? l.width ?? 0;
    assert.ok(l.x >= -0.5 && l.x + w <= page.width + 0.5,
      `overlay fora da folha em x: x=${l.x} w=${w} "${l.text}"`);
    assert.ok(l.y >= -0.5 && l.y + (l.size || 10) <= page.height + 0.5,
      `overlay fora da folha em y: y=${l.y} "${l.text}"`);
  }
  if (lay.fits) assert.equal(lay.overflowLines, 0, 'fits:true com excedente');
}

// 3a. Arte >55% sem capa declarada: texto sobre ela é colisão nomeada.
{
  const page = { width: 595, height: 842, columns: 1, images: [
      { x: 40, y: 40, width: 500, height: 600 }],
    figures: [], originalItems: Array.from({ length: 30 }, (_, i) =>
      ({ text: 'linha ' + i, x: 60, y: 60 + i * 14, width: 300, height: 10 })),
    blocks: [{ type: 'paragraph', text: 'Texto sobre arte grande aqui.',
      box: { x: 60, y: 60, width: 240, height: 40 } }] };
  const lay = layoutBookPage(page, measure, {});
  const chk = diagramacaoOriginalCheck(page, lay, 1);
  assert.equal(chk.ok, false, 'arte grande sem capa declarada não é fundo');
  assert.ok(chk.divergences.some(d => /colidindo/.test(d)), chk.divergences.join(';'));
  assert.ok(comparePageVisual(page, lay, 1).collisions >= 1,
    'comparePageVisual também enxerga arte grande');
}

// 3b. Arte pequena (≤40pt) e figura grande: colisão nomeada igual.
{
  const page = { width: 595, height: 842, columns: 1,
    images: [{ x: 60, y: 60, width: 30, height: 30 }],
    figures: [{ x: 60, y: 160, width: 400, height: 300 }],
    blocks: [
      { type: 'paragraph', text: 'Texto sobre icone pequeno aqui.',
        box: { x: 60, y: 60, width: 240, height: 40 } },
      { type: 'paragraph', text: 'Texto sobre figura grande aqui.',
        box: { x: 60, y: 160, width: 240, height: 40 } }] };
  const lay = layoutBookPage(page, measure, {});
  const chk = diagramacaoOriginalCheck(page, lay, 1);
  assert.equal(chk.ok, false);
  assert.ok(chk.divergences.some(d => /colidindo/.test(d)), chk.divergences.join(';'));
}

// 3c. Capa declarada: texto sobre o fundo é o desenho, sem falso positivo.
{
  const page = { width: 486, height: 747, columns: 1, language: 'português',
    cover: true,
    blocks: parseMarkdownBlocks('# Título da Capa\n\nAutor Exemplo'),
    images: [{ x: 0, y: 0, width: 486, height: 747, bytes: new Uint8Array([1]) }],
    originalItems: [{ text: 'Title', x: 60, y: 90, width: 300, height: 30 },
      { text: 'Author', x: 60, y: 640, width: 200, height: 16 }] };
  const lay = layoutBookPage(page, measure);
  assert.ok(lay.cover && lay.fits, 'capa declarada cabe');
  const chk = diagramacaoOriginalCheck(page, lay, 1);
  assert.ok(!chk.divergences.some(d => /colidindo/.test(d)),
    'fundo de capa declarada não é colisão: ' + chk.divergences.join(';'));
  assert.equal(comparePageVisual(page, lay, 1).collisions, 0);
}

console.log('diagramacao-p0-diagonal-capa-arte-354 OK');
