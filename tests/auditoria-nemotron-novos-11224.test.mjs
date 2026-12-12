// Nemotron 18:09: OCR cache set engolia erro de gravação (.catch vazio).
// Falha tem que aparecer no log unificado, sem jobKey (pode carregar nome).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
const m = basico.match(/set: \(page, text\) => idbOp\('readwrite'[\s\S]{0,300}/);
assert.ok(m, 'trecho ocr cache set existe');
assert.match(m[0], /ocr-cache-falhou/, 'falha OCR cache visível no log');
assert.doesNotMatch(m[0].split('.catch')[1]||'', /jobKey/, 'log sem jobKey');
console.log('auditoria-nemotron-novos-11224 ok');
