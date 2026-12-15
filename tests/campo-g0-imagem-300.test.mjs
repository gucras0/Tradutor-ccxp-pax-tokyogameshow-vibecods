import assert from 'node:assert/strict';
import { qaTranslation, englishResidueIssues } from '../assets/api.js';
import { semanticContrastCheck } from '../assets/qualidade.js';
import { completenessDecision } from '../assets/ocr-rota.js';

// Campo v1.1.300 15/12 14:31: G0 novo com imagem via OCR,
// inglês→guarani, língua de origem automática (vazia).
const src = 'G0 NOVO Hello world. The blue door is open. The green door is closed. Translate this page. Keep the image, the two columns and the page size.';
const bad = "<!-- página 1 -->\nMaitei ko yvy ape ári. Pe rokẽ hũ ojepe'a. Pe rokẽ hũ green [N. do T.: sem equivalente consagrado; explicação curta] oñemboty. Ejesavy'o ko jasypapaha. Eñongatu pe ta'angáva, umi mokõi coluna ha pe jave.";
const good = "<!-- página 1 -->\nMaitei ko yvy ape ári. Pe rokẽ hovy ojepe'a. Pe rokẽ hovy oñemboty.";

// Detector reprova mesmo sem sourceLanguage e com nota longa.
assert.ok(semanticContrastCheck({ source: src, translation: bad,
  sourceLanguage: '', targetLanguage: 'guarani' }).some(i => /cor trocada/.test(i)),
  semanticContrastCheck({ source: src, translation: bad, sourceLanguage: '', targetLanguage: 'guarani' }));
assert.deepEqual(semanticContrastCheck({ source: 'The blue door is open. The green door is closed.',
  translation: good, sourceLanguage: '', targetLanguage: 'guarani' }), []);
// Preto legítimo não acusa.
assert.deepEqual(semanticContrastCheck({ source: 'The black door is closed.',
  translation: "Pe rokẽ hũ oñemboty.", sourceLanguage: '', targetLanguage: 'guarani' }), []);

// Inglês residual (green) e nota não passam QA.
assert.ok(englishResidueIssues(bad, 'guarani', src).some(i => /green/.test(i)),
  englishResidueIssues(bad, 'guarani', src));
const qa = qaTranslation({ source: src, translation: bad, start: 1, end: 1 }, [],
  { targetLanguage: 'guarani', sourceLanguage: '' });
assert.equal(qa.ok, false, qa.issues);

// complete=0 do gate nunca vira conferida/100% na tela.
const comp = completenessDecision({ parts: [{ translation: bad }], totalParts: 1,
  pendingRepair: [], suspectParts: [], verifyFix: { ok: true },
  gateComplete: { complete: false } });
assert.equal(comp.complete, false, comp);
assert.ok(comp.pct < 100, comp);
const compOk = completenessDecision({ parts: [{ translation: good }], totalParts: 1,
  pendingRepair: [], suspectParts: [], verifyFix: { ok: true },
  gateComplete: { complete: true } });
assert.equal(compOk.complete, true, compOk);
// ZIP30: blue/green com nota sobrando reprova nomeando a nota.
const zip30 = "<!-- página 1 -->\nPe rokẽ blue [N. do T.: sem equivalente consagrado; explicação curta] ojao. Pe rokẽ green [N. do T.: sem equivalente consagrado; explicação curta] ojao.";
assert.ok(englishResidueIssues(zip30, 'guarani', src).some(i => /Nota do tradutor sobrando/.test(i)),
  englishResidueIssues(zip30, 'guarani', src));
console.log('campo-g0-imagem-300 ok');
