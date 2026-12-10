// 1.1.128: roadmap todo classificado, reescrita por módulos,
// classificador não diz limpo/scan antes do PDF existir.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { symptomCode } from '../assets/basico.js';
// antes do PDF: relato do livro não é prova
assert.equal(symptomCode({ pages: 83, ready: 11, parts: 11, firstPage: 81 }), 'NO_PROOF');
assert.equal(symptomCode({ pages: 83, ready: 11, parts: 11 }), 'NO_PROOF');
// PDF montado scan sem OCR continua decidindo
assert.equal(symptomCode({ pdfPages: 83, pages: 83, ready: 11, parts: 11,
  pdfPlaced: 4500, pdfRendered: 4500, firstPage: 81 }), 'ERR_SCAN_NO_OCR');
// PDF montado limpo continua limpo
assert.equal(symptomCode({ pdfPages: 83, ready: 11, parts: 11,
  pdfPlaced: 138000, pdfRendered: 138000, firstPage: 2 }), 'STATE_CLEAN');
const doc = readFileSync('docs/roadmap-decisao-11128.md', 'utf8');
const road = readFileSync('docs/ROADMAP.md', 'utf8');
const open = road.split('\n').filter(l => l.startsWith('- [ ]')).length;
assert.ok(doc.includes(`(${open})`), 'contagem de itens abertos confere');
for (let i = 1; i <= open; i++) assert.ok(doc.includes(`| ${i} |`), 'item ' + i + ' classificado');
for (const k of ['Não reescrever tudo', 'PDF recompilado', 'Checklist único',
  'Book-to-skill', 'Universal Brain', 'TPIC', 'Malta'])
  assert.ok(doc.includes(k), k);
assert.ok(!doc.includes('STATE_CLEAN fingido') || doc.includes('NO_PROOF'));
console.log('roadmap-reescrever-malta-11128: ok', open, 'itens');
