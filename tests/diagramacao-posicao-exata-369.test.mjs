// Diagramação igual = texto no mesmo lugar do original.
// Reproduzido em 17/12/2026: caixa em (100,200) desenhava em
// (103,202); mover a linha +80/+90 ainda passava no validador;
// itens digitais em y=300 refluíam p/ y≈42 e também passavam;
// Espelho ONU descartava a geometria e refluía em A4.
import assert from 'node:assert/strict';
import {
  layoutBookPage, diagramacaoOriginalCheck, layoutDiplomaticPages,
  buildPhysicalPlan, createDocument, preflightDocument,
  reconstructBoxes, detectTextAlignment
} from '../assets/layout.js';
import { buildBookDocument } from '../assets/api.js';

const measure = (t, size = 10) => String(t).length * size * 0.5;

// 1. Âncora exata da caixa; linha movida reprova nomeando delta.
{
  const page = { width: 595, height: 842, columns: 1, blocks: [{
    type: 'paragraph', text: 'Texto curto aqui.',
    box: { x: 100, y: 200, width: 240, height: 60, fontSize: 10,
      originalLines: 1, linePitch: 12 } }] };
  const lay = layoutBookPage(page, measure, {});
  assert.equal(lay.placed[0].x, 100);
  assert.equal(lay.placed[0].y, 200);
  assert.equal(diagramacaoOriginalCheck(page, lay, 0).ok, true);
  const moved = { ...lay, placed: lay.placed.map(l =>
    ({ ...l, x: l.x + 80, y: l.y + 90 })) };
  const chk = diagramacaoOriginalCheck(page, moved, 0);
  assert.equal(chk.ok, false);
  assert.ok(chk.divergences.some(d => /fora do lugar original/.test(d)),
    chk.divergences.join(';'));
  assert.equal(chk.maxPositionDeltaPt, 90);
}

// 2. Geometria digital conhecida sem caixa no bloco: herda o
// cluster original (inclusive linha única de 12pt), não reflui.
const digital = { width: 595, height: 842, columns: 2,
  originalColumns: 2,
  originalText: 'Original left line\n\nOriginal right line',
  originalItems: [
    { text: 'Original left line', x: 40, y: 300, width: 200,
      height: 12, fontSize: 10 },
    { text: 'Original right line', x: 340, y: 300, width: 200,
      height: 12, fontSize: 10 }],
  blocks: [{ type: 'paragraph', text: 'Tradução esquerda.' },
    { type: 'paragraph', text: 'Tradução direita.' }] };
{
  const lay = layoutBookPage(digital, measure, {});
  assert.deepEqual(lay.placed.filter(l => l.text)
    .map(l => [l.x, l.y, l.size]), [[40, 300, 10], [340, 300, 10]]);
  assert.equal(diagramacaoOriginalCheck(digital, lay, 0).ok, true);
  const pf = preflightDocument(createDocument({ pages: [digital] }),
    { measure });
  assert.ok(pf.checks.some(c => c.id === 'diagramacao-original'
    && c.level === 'ok'), JSON.stringify(pf.checks));
}

// 3. Espelho ONU geométrico: mesma posição relativa e fonte dos
// dois lados; folha é duas páginas originais lado a lado.
{
  const layouts = layoutDiplomaticPages(digital, measure, {});
  assert.equal(layouts.length, 1);
  assert.equal(layouts[0].diplomaticExact, true);
  assert.equal(layouts[0].pageWidth, 1290);
  assert.equal(layouts[0].pageHeight, 948);
  const original = layouts[0].placed
    .filter(l => l.side === 'original' && l.type === 'paragraph');
  const translation = layouts[0].placed
    .filter(l => l.side === 'translation' && l.type === 'paragraph');
  assert.deepEqual(original.map(l => [l.x, l.y, l.size]),
    [[80, 366, 10], [380, 366, 10]]);
  assert.deepEqual(translation.map(l => [l.x, l.y, l.size]),
    [[695, 366, 10], [995, 366, 10]]);
  const built = buildPhysicalPlan(
    createDocument({ pages: [digital] }),
    { diplomatic: true, measure });
  assert.equal(built.plan[0].page.width, 1290);
  assert.equal(diagramacaoOriginalCheck(
    built.plan[0].page, built.plan[0].layout, 0).ok, true);
}

// 4. Sem geometria, Espelho ONU segue por parágrafo mas declara
// posição NÃO MEDIDA (diplomaticExact=false), sem fingir igual.
{
  const page = { width: 400, height: 600,
    originalText: 'Original one.\n\nOriginal two.',
    blocks: [{ type: 'paragraph', text: 'Tradução um.' },
      { type: 'paragraph', text: 'Tradução dois.' }] };
  const layouts = layoutDiplomaticPages(page, measure, {});
  assert.equal(layouts[0].diplomaticExact, false);
  assert.equal(layouts[0].geometryMeasured, false);
}

// 5. Alinhamento medido das bordas: centro, direita, justificado.
assert.equal(detectTextAlignment([
  { x: 100, width: 200 }, { x: 150, width: 100 }]), 'center');
assert.equal(detectTextAlignment([
  { x: 100, width: 200 }, { x: 200, width: 100 }]), 'right');
assert.equal(detectTextAlignment([
  { x: 100, width: 200 }, { x: 100, width: 200 },
  { x: 100, width: 90 }]), 'justify');
{
  const page = { width: 595, height: 842, columns: 1,
    originalItems: [
      { text: 'Centered original line here', x: 100, y: 300,
        width: 200, height: 12, fontSize: 10 },
      { text: 'short', x: 150, y: 314, width: 100, height: 12,
        fontSize: 10 }],
    blocks: [{ type: 'paragraph',
      text: 'Linha traduzida centrada aqui mesmo agora' }] };
  const lay = layoutBookPage(page, measure, {});
  const first = lay.placed.find(l => l.text);
  assert.equal(first.align, 'center');
  assert.ok(Math.abs((first.x + first.textWidth / 2) - 200) <= 2,
    `centro ${first.x + first.textWidth / 2} vs 200`);
}

// 6. Fonte/linhas/caixa diferentes do original são divergência.
{
  const page = { width: 595, height: 842, columns: 1, blocks: [{
    type: 'paragraph',
    text: 'Uma frase traduzida bem mais longa que a linha original inteira aqui.',
    box: { x: 40, y: 100, width: 180, height: 60, fontSize: 20,
      originalLines: 1, linePitch: 24 } }] };
  const chk = diagramacaoOriginalCheck(
    page, layoutBookPage(page, measure, {}), 0);
  assert.equal(chk.ok, false);
  assert.equal(chk.exact, false);
  assert.ok(chk.warnings.some(d => /fonte .* vs 20pt/.test(d)),
    chk.warnings.join(';'));
  assert.ok(chk.divergences.some(d => /linha\(s\) vs 1 do original/.test(d)),
    chk.divergences.join(';'));
  const boxes = reconstructBoxes(
    [{ x: 0.1, y: 0.2, width: 0.2, height: 0.02, text: 'Short' }],
    595, 842, 1, [], { texts: ['Uma frase traduzida bem mais longa aqui'],
      measure });
  assert.ok(boxes[0].originalBox, 'caixa original preservada');
  assert.notEqual(boxes[0].height, boxes[0].originalBox.height,
    'caixa de desenho alterada não apaga a original');
  const scanPage = { width: 595, height: 842, columns: 1,
    blocks: [{ type: 'paragraph',
      text: 'Uma frase traduzida bem mais longa aqui',
      box: boxes[0] }] };
  const scanChk = diagramacaoOriginalCheck(
    scanPage, layoutBookPage(scanPage, measure, {}), 0);
  assert.ok(scanChk.warnings.some(
    d => /caixa de desenho diferente/.test(d)),
    scanChk.warnings.join(';'));
  assert.equal(scanChk.exact, false);
}

// 7. Alinhamento bloco↔geometria não um-a-um sai aproximado e
// nomeado, nunca igualdade fingida.
{
  const page = { ...digital, blocks: [
    { type: 'paragraph', text: 'Um.' },
    { type: 'paragraph', text: 'Dois.' },
    { type: 'paragraph', text: 'Três.' }] };
  const chk = diagramacaoOriginalCheck(
    page, layoutBookPage(page, measure, {}), 0);
  assert.equal(chk.ok, false);
  assert.ok(chk.divergences.some(d => /aproximada/.test(d)),
    chk.divergences.join(';'));
}

// 8. API: caixa digital guarda alinhamento + caixa original.
{
  const project = { pdfName: 'fixture.pdf',
    targetLanguage: 'português brasileiro', pages: ['original'],
    parts: [{ start: 1, end: 1,
      translation: 'Linha traduzida centrada aqui mesmo agora' }],
    pageSizes: [{ width: 595, height: 842 }],
    layoutPages: [{ width: 595, height: 842, columns: 1,
      images: [], boxes: [], ocrLines: [], items: [
        { text: 'Centered original line here', x: 100, y: 300,
          width: 200, height: 12, fontSize: 10 },
        { text: 'short', x: 150, y: 314, width: 100, height: 12,
          fontSize: 10 }] }] };
  const box = buildBookDocument(project).pages[0].blocks[0].box;
  assert.equal(box.align, 'center');
  assert.deepEqual(
    [box.originalBox.x, box.originalBox.y,
      box.originalBox.width, box.originalBox.height]
      .map(v => Math.round(v)),
    [100, 300, 200, 26]);
}

// 9. Mobília não vira caixa; geometria parcial nomeia sem barrar.
{
  const furnitureOnly = { width: 595, height: 842, columns: 1,
    blocks: [{ type: 'paragraph',
      text: 'Corpo traduzido da pagina com texto suficiente aqui.' }],
    originalItems: [{ text: '42', x: 520, y: 28, width: 16,
      height: 14, fontSize: 14 }] };
  const l1 = layoutBookPage(furnitureOnly, measure, {});
  assert.ok(!l1.effectiveBlocks[0].box,
    'fólio não vira caixa do corpo');
  const partial = { width: 595, height: 842, columns: 1,
    blocks: [{ type: 'heading', text: 'INTRODUÇÃO' },
      { type: 'paragraph',
        text: 'Olá mundo novo corajoso. '.repeat(20) }],
    originalItems: [{ text: 'INTRODUCTION', x: 50, y: 50,
      width: 200, height: 12, fontSize: 12 }] };
  const l2 = layoutBookPage(partial, measure, {});
  assert.ok(l2.geometryPartial, 'geometria parcial nomeada');
  assert.ok(l2.placed.some(l => l.text), 'corpo colocado');
  const chk = diagramacaoOriginalCheck(partial, l2, 0);
  assert.equal(chk.ok, true, chk.divergences.join(';'));
  assert.equal(chk.exact, false, 'parcial nunca é igualzinho');
  assert.ok(chk.warnings.some(w => /parcial/.test(w)));
}

console.log('diagramacao-posicao-exata-369 ok');
