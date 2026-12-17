// Diagramação igual: buracos reproduzidos em 17/12/2026 — a
// checagem dizia ok com (1) palavra longa vazando da caixa,
// (2) duas caixas de texto sobrepostas, (3) caixa fora da folha.
// PDF gerado não é diagramação terminada: o validador nomeia.
import assert from 'node:assert/strict';
import { layoutBookPage, diagramacaoOriginalCheck, preflightDocument, createDocument, reconstructBoxes, ocrCoverRects, renderPdfDocument } from '../assets/layout.js';
import { assertExportedPdfGate } from '../assets/gate.js';

const measure = (t, size = 10) => String(t).length * size * 0.55;

// 1. Palavra maior que a caixa: não pinta vazando; reflui/nomeia.
{
  const page = { width: 595, height: 842, columns: 2, images: [], figures: [],
    blocks: [{ type: 'paragraph', text: 'Supercalifragilisticoexpialidoso palavra',
      box: { x: 40, y: 40, width: 80, height: 60 } }] };
  const lay = layoutBookPage(page, measure, {});
  for (const l of lay.placed.filter(l => l.text))
    assert.ok((l.textWidth ?? measure(l.text, l.size)) <= 80,
      `linha vazou da caixa: ${l.text}`);
  assert.ok(lay.overflowLines >= 1 || lay.boxStats.overflowed >= 1,
    'palavra que não cabe vira excedente nomeado, não pintura vazando');
  const chk = diagramacaoOriginalCheck(page, lay, 0);
  assert.equal(chk.ok, false, 'checagem reprova caixa com excedente');
}

// 2. Caixas sobrepostas: texto sobre texto é divergência nomeada.
{
  const page = { width: 595, height: 842, columns: 2, images: [], figures: [],
    blocks: [
      { type: 'paragraph', text: 'Primeiro texto da caixa um aqui', box: { x: 40, y: 40, width: 200, height: 60 } },
      { type: 'paragraph', text: 'Segundo texto sobreposto aqui', box: { x: 40, y: 45, width: 200, height: 60 } }] };
  const lay = layoutBookPage(page, measure, {});
  const chk = diagramacaoOriginalCheck(page, lay, 0);
  assert.equal(chk.ok, false);
  assert.ok(chk.divergences.some(d => /sobrepost/.test(d)), chk.divergences.join(';'));
}

// 3. Caixa fora da folha: divergência + preflight erro (y negativo incluso).
{
  const page = { width: 595, height: 842, columns: 2, images: [], figures: [],
    blocks: [{ type: 'paragraph', text: 'Texto fora da folha aqui',
      box: { x: 560, y: -30, width: 200, height: 60 } }] };
  const lay = layoutBookPage(page, measure, {});
  const chk = diagramacaoOriginalCheck(page, lay, 0);
  assert.equal(chk.ok, false);
  assert.ok(chk.divergences.some(d => /fora da página/.test(d)), chk.divergences.join(';'));
  const pf = preflightDocument(createDocument({ pages: [page] }), {});
  assert.ok(pf.checks.some(c => c.level === 'erro'), 'preflight barra linha fora do trim');
}

// 4. Página sã continua ok (sem falso positivo novo).
{
  const page = { width: 595, height: 842, columns: 2, images: [], figures: [],
    blocks: [{ type: 'paragraph', text: 'Texto curto que cabe na caixa sem problema nenhum aqui dentro.',
      box: { x: 40, y: 40, width: 240, height: 80 } }] };
  const lay = layoutBookPage(page, measure, {});
  const chk = diagramacaoOriginalCheck(page, lay, 0);
  assert.equal(chk.ok, true, chk.divergences.join(';'));
}

// 5. Tabela larga: soma das colunas nunca passa da largura da
// coluna/página (mínimo por coluna não invade a coluna vizinha).
{
  const rows = [Array.from({ length: 12 }, (_, i) => 'coluna' + i),
    Array.from({ length: 12 }, () => 'valor longo aqui')];
  const page = { width: 595, height: 842, columns: 2, images: [], figures: [],
    blocks: [{ type: 'table', rows }] };
  const lay = layoutBookPage(page, measure, {});
  for (const l of lay.placed.filter(l => l.columnWidths)) {
    const sum = l.columnWidths.reduce((a, b) => a + b, 0);
    assert.ok(sum <= l.width + 0.5, `tabela soma ${sum} > largura ${l.width}`);
    assert.ok(l.x + sum <= page.width + 0.5, 'tabela fora da página');
  }
}

// 6. reconstructBoxes: bloco a mais que linha ganha caixa subdividida.
{
  const linha = { x: 0.1, y: 0.1, width: 0.4, height: 0.02, text: 'linha' };
  assert.equal(reconstructBoxes([linha], 595, 842, 3).length, 3);
  const rects = ocrCoverRects([{ x: 0.9, y: 0.97, width: 0.2, height: 0.05, text: 'borda' }], 595, 842);
  assert.ok(rects[0].x + rects[0].width <= 595 + 0.5, 'cobertura fora da página');
  assert.ok(rects[0].y + rects[0].height <= 842 + 0.5, 'cobertura abaixo da página');
}

// 7. Palavra longa no fluxo: largura real gravada e vazamento nomeado.
{
  const page = { width: 595, height: 842, columns: 1, images: [], figures: [],
    blocks: [{ type: 'paragraph', text: 'x'.repeat(120) }] };
  const lay = layoutBookPage(page, measure, {});
  const chk = diagramacaoOriginalCheck(page, lay, 0);
  assert.equal(chk.ok, false, 'palavra vazando do fluxo reprova');
}

// 8. Arte que falha ao embutir: preflight rebaixa e gate barra.
{
  const pdfLib = await import('pdf-lib');
  const doc = createDocument({ pages: [{ width: 595, height: 842, columns: 1,
    originalArtCount: 1,
    images: [{ x: 40, y: 40, width: 200, height: 150, format: 'png',
      bytes: new Uint8Array([137, 80, 78, 71, 1, 2, 3]) }],
    blocks: [{ type: 'paragraph', text: 'Texto da página com arte quebrada aqui.' }] }] });
  const rendered = await renderPdfDocument(doc, pdfLib, {});
  assert.equal(rendered.preflight.ok, false, 'arte não embutida reprova o preflight');
}

// 9. Gate: campo ausente é NÃO MEDIDO, não zero.
{
  const project = { pdfReal: { complete: true, reopened: true, reopenedPages: 99,
    bytes: 4, fingerprint: undefined } };
  assert.throws(() => assertExportedPdfGate(project, new Uint8Array([37, 80, 68, 70, 45])));
  const semOffBox = { preflight: { ok: true, checks: [] },
    pdfReal: { complete: true, reopened: true, reopenedPages: 1,
      pages: 1, physicalPages: 1, bytes: 5 } };
  // fingerprint real calculado pelo próprio gate via bytes iguais:
  const { pdfArtifactFingerprint } = await import('../assets/gate.js');
  semOffBox.pdfReal.fingerprint = pdfArtifactFingerprint(new Uint8Array([37, 80, 68, 70, 45]));
  assert.throws(() => assertExportedPdfGate(semOffBox, new Uint8Array([37, 80, 68, 70, 45])),
    /offBox|NÃO MEDIDO/i);
}

// 10. Continuação: título largo consome a faixa nas duas colunas,
// passo respeita o tamanho da linha (sem sobrepor coluna 2).
{
  const { layoutContinuationPage } = await import('../assets/layout.js');
  const lines = [
    { text: 'Título largo de capítulo aqui', size: 15, type: 'heading', wide: true, width: 500, textWidth: 480 },
    ...Array.from({ length: 80 }, (_, i) => ({ text: 'linha ' + i, size: 8.5, type: 'paragraph', width: 245, textWidth: 100 }))];
  const page = { width: 595, height: 842, columns: 2, blocks: [] };
  const lay = layoutContinuationPage(page, lines, measure, {});
  const title = lay.placed[0];
  for (const l of lay.placed.slice(1).filter(l => l.text))
    assert.ok(l.y >= title.y + title.size || l.x >= title.x + 500,
      `linha sobreposta ao título largo: y=${l.y} x=${l.x}`);
  const gaps = lay.placed.slice(1, 4).map((l, i, a) => i ? l.y - a[i - 1].y : 0);
  assert.ok(Math.min(...gaps.slice(1)) >= 8.5 * 1.28 - 0.5, 'passo aperta linha');
}

// 11. Recuo de primeira linha descontado da quebra.
{
  const texto = Array.from({ length: 60 }, () => 'palavra').join(' ');
  const page = { width: 595, height: 842, columns: 2, images: [], figures: [],
    blocks: [{ type: 'paragraph', text: texto }, { type: 'paragraph', text: texto }] };
  const lay = layoutBookPage(page, measure, {});
  for (const l of lay.placed.filter(l => l.text && l.indent))
    assert.ok(l.indent + (l.textWidth ?? 0) <= lay.columnWidth + 0.5,
      `recuo vaza da coluna: ${l.indent}+${l.textWidth} > ${lay.columnWidth}`);
}

console.log('diagramacao-igual-buracos-354 ok');
