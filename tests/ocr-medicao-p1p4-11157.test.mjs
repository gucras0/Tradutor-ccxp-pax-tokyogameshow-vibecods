// 1.1.158 P1-P4 DeepSeek: cold separado, rota, parcial, histograma.
import assert from 'node:assert/strict';
import { ocrSummaryStats, buildTicket, diagLine } from '../assets/basico.js';
import { logEvent, sanitizeLogEntry } from '../assets/terminal.js';
// P1+P4: cache não puxa cold; chars<50 suspeita, vazio falha
const s = ocrSummaryStats([
  { ms: 30000, chars: 2000 }, { ms: 20000, chars: 30 },
  { ms: 10, chars: 800, cached: 1 }, { ms: 40000, chars: 0 }], 'local', 0);
assert.equal(s.coldPages, 3); assert.equal(s.coldMs, 30000);
assert.equal(s.coldMaxMs, 40000); assert.equal(s.coldMedMs, 30000);
assert.equal(s.cached, 1); assert.equal(s.failures, 1); assert.equal(s.suspect, 2);
assert.deepEqual([s.charsLt30, s.chars30, s.chars100, s.chars500], [1, 1, 0, 2]);
// P2: bloco IA Labs charsList por página, média por página
const ia = ocrSummaryStats([{ ms: 60000, charsList: [1000, 20] }], 'ia-labs', 1);
assert.equal(ia.pages, 2); assert.equal(ia.ms, 30000); assert.equal(ia.partial, 1);
// terminal preserva campos novos (allowlist)
const entry = sanitizeLogEntry('ocr-summary', s);
assert.equal(entry.data.coldMs, 30000); assert.equal(entry.data.suspect, 2);
const line = logEvent('pt', 'ocr-summary', entry.data);
assert.match(line, /ocr-resumo rota=local paginas=4 .*ocrMsColdAvg=30000 ocrMsColdMax=40000 ocrMsColdMed=30000 cold=3 cached=1 falhas=1 parcial=0 charsHist=1\/1\/0\/2 suspeitas=2/);
// P2+P3: parcial substituído pelo final da rota; fallback acumula
const partial = logEvent('pt', 'ocr-summary',
  ocrSummaryStats(Array.from({length:10}, () => ({ ms: 1000, chars: 900 })), 'ia-labs', 1));
const iaFinal = logEvent('pt', 'ocr-summary',
  ocrSummaryStats(Array.from({length:20}, () => ({ ms: 2000, chars: 900 })), 'ia-labs', 0));
const fb = logEvent('pt', 'ocr-summary',
  ocrSummaryStats([{ ms: 5000, chars: 10 }], 'fallback-local', 0));
const ticket = buildTicket({ version: '1.1.158', browser: 'Android Chrome',
  unifiedLog: [partial, iaFinal, fb].join('\n') });
assert.match(ticket.body, /\|ocr=21\|/);
assert.match(ticket.body, /\|ocrRotas=ia-labs:20\+fallback-local:1\|/);
assert.match(ticket.body, /\|ocrHist=1\/0\/0\/20\|ocrSusp=1\|/);
assert.ok(!diagLine({ version: '1.1.158' }).includes('|ocr='), 'sem OCR intacto');
console.log('ocr-medicao-p1p4-11157 ok');
