// Nemotron extract/estimate: erro de leitura no boot era engolido
// (catch {}) e charsByFile ausente virava 0 na estimativa — número
// falso, não desconhecido honesto.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { estimateReadState, estimateReadWarning } from '../assets/ocr-rota.js';

const bom = { name: 'bom.pdf' }, ruim = { name: 'ruim.pdf' }, manga = { name: 'manga.cbz' };
const chars = new Map([[bom, 120000]]);
const failed = new Set([ruim]);

// bom lido + ruim falhou + mangá ainda sem OCR: conta separada,
// conhecida só a do bom, completa = false.
assert.deepEqual(estimateReadState([bom, ruim, manga], chars, failed),
  { failed: 1, unknown: 1, knownChars: 120000, complete: false });
// só o ruim: knownChars 0 mas failed 1 — tela deve dizer
// desconhecida/incompleta, nunca faixa numérica como se fosse zero.
assert.deepEqual(estimateReadState([ruim], chars, failed),
  { failed: 1, unknown: 0, knownChars: 0, complete: false });
// tudo lido: completa.
assert.deepEqual(estimateReadState([bom], chars, new Set()),
  { failed: 0, unknown: 0, knownChars: 120000, complete: true });
// vazio/ausente não lança.
assert.deepEqual(estimateReadState(),
  { failed: 0, unknown: 0, knownChars: 0, complete: true });

const src = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
// Crash 22/12 (v481): restaurar nao reextrai na abertura; sem
// leitura, chars ausente = desconhecido honesto na estimativa
// (estimateReadState acima), e o erro de leitura no toque segue
// visivel (readFailed.add + logError no adicionar arquivo).
assert.doesNotMatch(src, /extract-boot-falhou/);
assert.match(src, /readFailed\.add\(book\)/);
assert.match(src, /readState\(bookFiles,charsByFile,readFailed\)/);
assert.match(estimateReadWarning({ failed: 1, knownChars: 0 }), /Estimativa desconhecida/);
assert.match(estimateReadWarning({ failed: 1, knownChars: 9 }), /Estimativa incompleta/);
assert.equal(estimateReadWarning({ failed: 0, knownChars: 0 }), '');
// leu depois da falha: conhecido vence a marca, sem aviso falso.
assert.deepEqual(estimateReadState([ruim], new Map([[ruim, 50]]), failed),
  { failed: 0, unknown: 0, knownChars: 50, complete: true });
assert.doesNotMatch(src, /else if \(kind === 'legenda' \|\| kind === 'texto'\) charsByFile\.set\(book, \(await book\.text\(\)\)\.length\);\s*\n\s*\} catch \{\}/);
console.log('ok auditoria-nemotron-extract-estimate-11237');
