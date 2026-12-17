// Auditoria ChatGPT 17/12/2026: P1/P2 diagramação + ML experimental.
// Mock/local: não prova campo, calor nem generalização.
import assert from 'node:assert/strict';
import * as L from '../assets/layout.js';
import * as M from '../assets/diagramacao-ml.js';
import { assertExportedPdfGate, exportedPdfReady, pdfArtifactFingerprint } from '../assets/gate.js';
const measure = (t, s) => String(t).length * s * 0.5;

// Hifenização: dígrafo, pontuação, grafema combinante, guarani.
assert.deepEqual(L.hyphenationPoints('machado', 'pt'), [2]);
assert.ok(L.hyphenationPoints('conhecimento', 'pt').every(p => p !== 3));
assert.ok(L.hyphenationPoints('«palavracomprida»', 'pt').every(p => p > 2));
assert.ok(L.hyphenationPoints('sau\u0301depublica', 'pt').every(p => p !== 3));
assert.ok(L.hyphenationPoints('n\u0303andejara', 'gn').length > 0);
assert.ok(L.hyphenationPoints('ñandejara,', 'gn').length > 0);

// Verso/estrofe preservados.
const verse = L.parseMarkdownBlocks('Primeira linha do verso\nsegunda linha do verso\n\nNova estrofe comeca aqui\noutra linha da estrofe');
assert.equal(verse[0].type, 'verse');
assert.ok(verse[0].text.includes('\n'));
assert.deepEqual(L.wrapInlineRuns(L.parseInlineRuns('linha um\n\nlinha dois'), 500, t => t.length * 5, {}).map(l => l.text),
  ['linha um', '', 'linha dois']);

// maxFont < minFont coerente.
const page = { width: 595, height: 842, columns: 1,
  blocks: [{ type: 'paragraph', text: 'palavra '.repeat(80) }] };
const lay = L.layoutBookPage(page, measure, { maxFont: 7 });
assert.equal(lay.fontSize, 8.5); assert.equal(lay.fontClamped, true);
assert.equal(L.fitFontSize('palavra outra', { maxWidth: 500, maxLines: 2,
  measure: t => t.length * 5, max: 7, min: 8.5 }).fits, false);
assert.equal(L.layoutBubble('ola mundo', { x: 0, y: 0, width: 200, height: 100 },
  (t, s) => t.length * s * .5, { maxFont: 10, minFont: 20 }).reason,
  'maxFont-menor-que-minFont');

// Geometria ausente = NÃO MEDIDO; arte sem bytes/dpi desconhecido.
assert.equal(L.diagramacaoOriginalCheck(page, lay, 0).measured, false);
const pre = L.preflightDocument({ pages: [{ ...page,
  images: [{ name: 'arte', x: 0, y: 0, width: 100, height: 100 }] }] }, {});
assert.equal(pre.summary.diagramacaoMeasured, false);
assert.equal(pre.summary.diagramacaoOk, false);
assert.ok(pre.checks.some(c => c.level === 'erro' && /sem bytes/.test(c.message)));
const pre2 = L.preflightDocument({ pages: [{ ...page, originalArtCount: 1,
  originalColumns: 1, images: [{ name: 'a', x: 0, y: 0, width: 100,
    height: 100, bytes: new Uint8Array([1, 2, 3]) }] }] }, {});
assert.equal(pre2.summary.unknownResImages, 1);
assert.ok(!pre2.checks.some(c => c.level === 'ok' && /DPI/.test(c.message)));

// Exact sem expected não compara consigo; fonte ausente não é zero.
const doc = { pages: [page] };
const noExp = L.exactLayoutDocumentScore(doc, { measure });
assert.equal(noExp.measured, false); assert.equal(noExp.exact, false);
const metrics = L.exactPageMetrics(
  [{ width: 595, height: 842, columns: 2, blocks: [{ box: { x: 0, y: 0, width: 10, height: 10, fontSize: 10 } }] }],
  [{ width: 595, height: 842, columns: 3, blocks: [{ box: { x: 0, y: 0, width: 10, height: 10 } }] }]);
assert.equal(metrics.fontMissing, 1); assert.equal(metrics.pageMismatches, 1);

// Fólio renumerado declarado.
const folio = L.folioPlan({ width: 595, height: 842,
  originalItems: [{ text: 'vii', x: 280, y: 800, fontSize: 9 }] },
  {}, 5, 300, t => t.length * 5);
assert.equal(folio.originalText, 'vii'); assert.equal(folio.renumbered, true);

// Pixel medido barra no gate; ausente sai NÃO MEDIDO, não fingido.
const bytes = new TextEncoder().encode('%PDF-fake');
const base = { preflight: { ok: true, checks: [] },
  pdfReal: { complete: true, reopened: true, reopenedPages: 1,
    physicalPages: 1, offBoxChars: 0, bytes: bytes.length,
    fingerprint: pdfArtifactFingerprint(bytes) } };
assert.equal(assertExportedPdfGate(base, bytes).pixelMeasured, false);
assert.match(assertExportedPdfGate(base, bytes).reason, /NÃO MEDIDO/);
const bad = structuredClone(base);
bad.pdfReal.pixelCheck = { status: 'ok', inspected: 1, totalPages: 1,
  blankPages: [1], edgeClipPages: [1], artCollisionPages: [] };
assert.throws(() => assertExportedPdfGate(bad, bytes), /olho de pixel/);
bad.pdfGate = { allowed: true };
assert.equal(exportedPdfReady(bad, bytes), false);

// ML: sem treino null/padrão; sombra não aplica; apply só medido
// melhor; coleta mede todos; grupo atual excluído; sem texto.
const dense = { width: 595, height: 842, columns: 2,
  blocks: [{ type: 'paragraph', text: 'palavra '.repeat(900) }] };
const examples = [];
for (let g = 0; g < 4; g++) for (let i = 0; i < 4; i++)
  examples.push({ group: 'g' + g, features: M.layoutPageFeatures(dense),
    scores: Object.fromEntries(M.LAYOUT_CANDIDATES.map(c =>
      [c.id, c.id === 'compacto' ? 10 : 100])), exact: {} });
const noTrain = M.planLayoutMlPages({ pages: [dense] }, [], { mode: 'apply' });
assert.equal(noTrain.pages[0].candidateId, null);
assert.equal(noTrain.pages[0].fallback, 'sem-treino-minimo');
const shadow = M.planLayoutMlPages({ pages: [dense] }, examples,
  { mode: 'shadow', collectPages: 1 });
const builtShadow = L.buildPhysicalPlan({ pages: [dense] }, { layoutMl: shadow });
assert.equal(builtShadow.layoutMl.records[0].candidate.applied, 'padrao');
assert.equal(builtShadow.layoutMl.records[0].fallback, 'shadow-nao-aplica');
assert.equal(Object.keys(builtShadow.layoutMl.records[0].collectedExample.scores).length, 7);
assert.equal(builtShadow.layoutMl.records[0].cost.heat, 'NAO_MEDIDO');
assert.ok(!JSON.stringify(builtShadow.layoutMl).includes('palavra palavra'));
const apply = M.planLayoutMlPages({ pages: [dense] }, examples, { mode: 'apply' });
const builtApply = L.buildPhysicalPlan({ pages: [dense] }, { layoutMl: apply });
const rec = builtApply.layoutMl.records[0];
if (rec.candidate.applied !== 'padrao')
  assert.ok(rec.measured.candidate.score < rec.measured.padrao.score);
else assert.equal(rec.fallback, 'validador-manteve-padrao');
// Score layout × ML idêntico.
const layDense = L.layoutBookPage(dense, measure, {});
assert.equal(L.measuredLayoutScore(dense, layDense, {}).score,
  M.scoreMeasuredLayout(dense, layDense, {}, L.diagramacaoOriginalCheck).score);
// Orçamento estourado e opção explícita.
const broke = M.planLayoutMlPages({ pages: [dense] }, examples,
  { mode: 'apply', budgetMs: 0 });
assert.equal(L.buildPhysicalPlan({ pages: [dense] }, { layoutMl: broke })
  .layoutMl.records[0].fallback, 'orcamento-custo');
const explicit = M.planLayoutMlPages({ pages: [dense] }, examples,
  { mode: 'apply', baseOptions: { margin: 44 } });
assert.equal(explicit.pages[0].fallback, 'opcao-explicita');
// Desligado: sem layoutMl, caminho de sempre.
assert.equal(L.buildPhysicalPlan({ pages: [dense] }, {}).layoutMl, null);
console.log('auditoria-chatgpt-p1-ml-355 OK');
