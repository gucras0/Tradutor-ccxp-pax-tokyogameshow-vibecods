// Print 26/12 09:05: ocr-manga-pagina fase=nao-informada na segunda
// chance da visao (whitelist sem segunda-chance) e previa dizendo
// esperando Traduzir com a rodada andando.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const term = await import('../assets/terminal.js');
const e = term.sanitizeLogEntry('ocr-manga-pagina',
  { page: 8, total: 36, fase: 'segunda-chance' });
assert.equal(e.data.fase, 'segunda-chance');
assert.match(term.logEvent('pt', e.kind, e.data, 0),
  /ocr-manga-pagina p\.8\/36 fase=segunda-chance/);
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /rStage/);
assert.match(basico, /trabalhando agora: /);
assert.match(basico, /preview\.stage\(stageShown\)/);
console.log('print-visao-fase-1334 ok');
