// 1.1.126: datamining de ticket sem privacidade — DIAG canônico no
// topo, symptomCode fechado, pDist por faixas. Só números.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildTicket, ticketIssueUrl, pageDist, symptomCode, diagLine }
  from '../assets/basico.js?v=1.1.304';
import { sanitizeLogEntry, logEvent } from '../assets/terminal.js?v=1.1.304';

// pDist: scan 80 páginas vazias + 3 com texto
assert.equal(pageDist([...Array(80).fill(0), 1500, 1600, 1400]), '80x0,3x1000');
assert.equal(pageDist([0, 50, 300, 700, 1500, 3000, 9000]),
  '1x0,1x1,1x100,1x500,1x1000,1x2000,1x4000+');
assert.equal(pageDist([]), '');

// symptomCode: cada sintoma fechado, sem chute
assert.equal(symptomCode({ pdfPages: 83, pages: 83, ready: 11, parts: 11,
  pdfPlaced: 4500, pdfRendered: 4500, firstPage: 81, pdfPDist: '80x0,3x1000' }),
  'ERR_SCAN_NO_OCR');
assert.equal(symptomCode({ pdfPages: 83, ready: 11, parts: 11, pdfRendered: 100000,
  pdfOffBox: 40000 }), 'ERR_CROPBOX_CLIP');
assert.equal(symptomCode({ pdfPages: 83, ready: 11, parts: 11, pdfRendered: 90000,
  pdfCached: 10, pdfHydrated: 0, pdfMissing: 10 }), 'ERR_HYDRATION_GAP');
// guardado já nas partes (hydrated=0, missing=0) NÃO é gap
assert.equal(symptomCode({ pdfPages: 83, ready: 11, parts: 11, pdfRendered: 138000,
  pdfPlaced: 138000, pdfCached: 10, pdfHydrated: 0, pdfMissing: 0,
  firstPage: 2 }), 'STATE_CLEAN');
assert.equal(symptomCode({ pages: 83, ready: 5, parts: 11 }), 'ERR_PARTIAL_SESSION');
// Varredura 17/12/2026: suspiro antigo + página nova é atualização
// normal (falso positivo corrigido); stale só com página mais velha.
assert.equal(symptomCode({}, { version: '1.1.126',
  lastBreath: { version: '1.1.118' } }), 'NO_PROOF');
assert.equal(symptomCode({}, { version: '1.1.118',
  lastBreath: { version: '1.1.126' } }), 'ERR_STALE_CACHE');
assert.equal(symptomCode({}), 'NO_PROOF');

// DIAG no topo do ticket, minerável por regex, sem livro/chave
const log = '[10:00:00] 🧭 prova da ordem: PDF · páginas=83 partes=11/11 ' +
  'selfMatch=2/2 firstPage=81 pdfPath=pagina pdfPages=83 pdfPlaced=4500 ' +
  'pdfRendered=4500 pdfOffBox=0 pdfCached=10 pdfHydrated=10 pdfMissing=0 ' +
  'pDist=80x0,3x1000 pdfBytes=40000';
const t = buildTicket({ version: '1.1.126', browser: 'Mozilla Android Chrome',
  stage: 'PDF branco', unifiedLog: log, env: { mem: 4, cores: 8 } });
const diag = t.body.split('\n').find(l => l.startsWith('DIAG:'));
assert.ok(diag, 'DIAG presente');
assert.match(diag, /^DIAG: v=1\.1\.126\|dev=and-chr\|p=83\|pts=11\/11\|cch=10\|hyd=10\|mis=0\|plc=5k\|rnd=5k\|off=0\|fp=81\|sm=2\/2\|pDist=80x0,3x1000\|mem=4\|cores=8\|origem=prova-sessao\|code=ERR_SCAN_NO_OCR$/);
assert.ok(t.body.indexOf('DIAG:') < t.body.indexOf('Log unificado'),
  'DIAG antes do log longo (imune ao corte)');
// DIAG sobrevive ao corte do meio da URL
const url = decodeURIComponent(ticketIssueUrl(
  { title: t.title, body: t.body + '\n' + 'x'.repeat(9000) }, { previewed: true }));
assert.ok(url.includes('code=ERR_SCAN_NO_OCR'), 'DIAG sobrevive ao corte');
// sem prova: NO_PROOF, nunca STATE_CLEAN fingido
assert.ok(buildTicket({ version: '1.1.126' }).body.includes('code=NO_PROOF'));
// pDist malicioso não entra no log
assert.equal(sanitizeLogEntry('order-proof', { pdfPDist: '80x0;rm' }).data.pdfPDist,
  undefined);
assert.equal(sanitizeLogEntry('order-proof', { pdfPDist: '80x0,3x1000' }).data.pdfPDist,
  '80x0,3x1000');
assert.ok(logEvent('pt', 'order-proof', { pdfPDist: '80x0,3x1000' })
  .includes('pDist=80x0,3x1000'));
// fiação: layout conta por página, api guarda, basico emite
const layout = readFileSync(new URL('../assets/layout.js', import.meta.url), 'utf8');
const api = readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.ok(layout.includes('renderedPageChars') && layout.includes('pageChars:'));
assert.ok(api.includes('pageChars: Array.isArray(rendered.pageChars)'));
assert.ok(basico.includes('pdfPDist:pageDist(r.pageChars)'));
assert.ok(basico.includes('navigator.deviceMemory'));
console.log('ticket-diag-symptom-pdist-11126 ok');
