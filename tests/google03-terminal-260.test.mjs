import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createUnifiedLog, diagBlock, lastBreathText, logEvent, unifiedLogLines } from '../assets/terminal.js';
import { normalizeUsage } from '../assets/token-base.js';

const NO_Q = (line, label) => assert.equal(line.includes('?'), false, `${label}: achou '?' em ${line}`);

test('order-proof sem interrogacao: antes/depois PDF, sem licenca, sem amostra', () => {
  const antesPdf = logEvent('pt', 'order-proof', {
    what: 'guarani-1p', pages: 1, ready: 1, parts: 1,
    firstPage: 1, originalFirstChars: 420, pdfPath: 'nao-gerado',
  });
  NO_Q(antesPdf, 'antes-pdf');
  assert.match(antesPdf, /pdfPages=nao-gerado/);
  assert.match(antesPdf, /fbUnicode=nao-gerado/);
  assert.match(antesPdf, /firstLicense=sem-licenca/);

  const depoisPdf = logEvent('pt', 'order-proof', {
    what: 'guarani-1p', pages: 1, ready: 1, parts: 1,
    firstLicense: 1, originalFirstLicense: 1, lastLicense: 1, frontMatter: 0,
    matchPage: 1, matchScore: 95, ownScore: 98, selfOk: 1, selfOf: 1,
    firstPage: 1, originalFirstChars: 420,
    pdfPath: 'fluxo', pdfPages: 1, pdfFirstPage: 1,
    pdfFirstLicense: 1, pdfLastLicense: 1, pdfBytes: 1270,
    fbMotivo: 'nao_solicitado',
  });
  NO_Q(depoisPdf, 'depois-pdf');
  assert.match(depoisPdf, /pdfBytes=1270/);
  assert.match(depoisPdf, /pdfPlaced=nao-aplicavel/);
  assert.match(depoisPdf, /fbUnicode=nao-aplicavel/);

  const semAmostra = logEvent('pt', 'order-proof', {});
  NO_Q(semAmostra, 'sem-amostra');
  assert.match(semAmostra, /páginas=sem-amostra/);
  assert.match(semAmostra, /selfMatch=sem-amostra\/sem-amostra/);

  const log = createUnifiedLog();
  log.push('order-proof', { what: 'guarani-1p', pages: 1, ready: 1, parts: 1, pdfPath: 'nao-gerado' });
  const [rendered] = unifiedLogLines(log, 'pt');
  NO_Q(rendered, 'unifiedLogLines');
  assert.match(rendered, /fbEmbutido=nao-gerado$/);
});

test('demais eventos do terminal nao emitem interrogacao sem campo', () => {
  NO_Q(diagBlock({}), 'diagBlock');
  NO_Q(lastBreathText({ step: 'translate', idx: '1/2', vis: 'visible', ts: 0 }, 'pt', 1000), 'lastBreathText');
  for (const kind of ['qa-problem', 'reparo-tentativa', 'reparo-resumo', 'progresso-saneado',
    'wait-limit', 'api-dispatch', 'api-start', 'api-waiting', 'api-retry', 'api-done',
    'ocr-page', 'ocr-stage', 'extract-timing', 'wake-lock', 'resume-check', 'last-breath',
    'run-header', 'pdf-build-error']) {
    NO_Q(logEvent('pt', kind, { ms: 100 }), kind);
  }
  const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
  assert.equal(basico.includes("fbUnicode:r.fb?.unicode??'?'"), false, 'basico ainda manda ? no fbUnicode');
  assert.equal(basico.includes("q[f] ?? '?'"), false, 'prova guardada ainda emite ?');
});

test('normalizeUsage preserva ausencia como null, nunca zero inventado', () => {
  const partial = normalizeUsage({ promptTokenCount: 120 });
  assert.equal(partial.inputTokens, 120);
  assert.equal(partial.outputTokens, null);
  assert.equal(partial.usageIncomplete, true);
  const partialOut = normalizeUsage({ candidatesTokenCount: 40 });
  assert.equal(partialOut.inputTokens, null);
  assert.equal(partialOut.outputTokens, 40);
});
