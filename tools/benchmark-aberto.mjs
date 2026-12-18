#!/usr/bin/env node
// 1.1.147: Benchmark aberto determinístico (sem rede, sem chave, CI local).
// Mede apenas o motor local (QA + diagramação + preflight + PDF real se pdf-lib existir).
// NÃO mede qualidade semântica de IA nem desempenho no Android real.
import { BENCHMARK_FIXTURES } from '../fixtures/benchmark/casos-abertos.js';
import { qaTranslation } from '../assets/api.js';
import {
  createDocument, parseMarkdownBlocks, layoutBookPage,
  comparePageVisual, preflightDocument, renderPdfDocument
} from '../assets/layout.js';

export async function runOpenBenchmark({ pdfLib = null } = {}) {
  let lib = pdfLib;
  if (!lib) {
    for (const c of ['pdf-lib', '/tmp/pdf-lib.esm.min.js',
      process.env.HOME + '/workspace/ts-spaces/botao-de-traduzir-livro/node_modules/pdf-lib/dist/pdf-lib.esm.min.js'])
      try { lib = await import(c); break; } catch {}
  }
  const measure = (t, s) => String(t).length * s * 0.5;
  const rows = [];
  for (const fx of BENCHMARK_FIXTURES) {
    const t0 = performance.now();
    const qa = qaTranslation(
      { start: 1, end: 1, source: `<!-- página 1 -->\n${fx.source}`, translation: fx.translated.includes('<!-- página 1 -->') ? fx.translated : `<!-- página 1 -->\n${fx.translated}` },
      fx.glossary,
      { targetLanguage: fx.targetLanguage, sourceLanguage: fx.sourceLanguage || '' }
    );
    const blocks = parseMarkdownBlocks(fx.translated.replace(/<!--[^>]*-->/g, ''));
    const pg = { width: 595, height: 842, columns: fx.columns, number: 1, language: fx.targetLanguage, blocks, images: [], boxes: [] };
    const lay = layoutBookPage(pg, measure, { profile: 'digital' });
    const cmp = comparePageVisual(pg, lay, 0);
    const doc = createDocument({ kind: 'livro', title: fx.title, pages: [pg] });
    const pf = preflightDocument(doc, { profile: 'digital', unicodeCoverage: true }) // fixture sintética declara cobertura; sem ela tofu bloqueia (394);
    let pdfRenderedChars = null, pdfBytesLen = null;
    if (lib?.PDFDocument) {
      const r = await renderPdfDocument(doc, lib, { profile: 'digital', reflow: false });
      pdfRenderedChars = r.renderedChars;
      pdfBytesLen = r.pdfBytes?.length || 0;
    }
    rows.push({
      id: fx.id,
      license: fx.license,
      qaOk: qa.ok,
      qaIssues: qa.issues.length,
      englishResidue: qa.issues.filter(i => /resíduo em inglês/i.test(i)).length,
      collisions: cmp.collisions,
      overflowLines: lay.overflowLines,
      preflightErrors: pf.summary.errors,
      preflightWarnings: pf.summary.warnings,
      pdfRenderedChars,
      pdfBytesLen,
      wallMs: Math.round(performance.now() - t0)
    });
  }
  return {
    scope: 'MOTOR_LOCAL_DETERMINISTICO (sem rede, sem chave, maquina CI != Android)',
    pdfLibAvailable: !!lib?.PDFDocument,
    fixtures: rows
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const out = await runOpenBenchmark();
  console.log(JSON.stringify(out, null, 2));
}
