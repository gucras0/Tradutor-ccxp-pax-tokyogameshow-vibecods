// Google24: falso conflito de glossário, diff >400 sem fingir,
// status sem-ia preservado, avisos de escrita contados.
import assert from 'node:assert/strict';
import { mergeAnalysisGlossary, scriptIdenticalWarnings, stagedReviewDiff, rosettaMarkdown } from '../assets/api.js';

// Caixa/NFC/puso iguais não são conflito; conflito real continua.
const semFalso = mergeAnalysisGlossary(
  [{ original: 'Sword', translation: 'Espada Longa' },
   { original: 'forest', translation: "ka'aguy" }],
  [{ original: 'sword', translation: 'espada longa' },
   { original: 'forest', translation: 'kaꞌaguy' }]);
assert.equal(semFalso.conflicts.length, 0, 'falso conflito caixa/puso');
const real = mergeAnalysisGlossary(
  [{ original: 'Sword', translation: 'Espada Longa' }],
  [{ original: 'sword', translation: 'Lâmina Longa' }]);
assert.equal(real.conflicts.length, 1, 'conflito real sumiu');

// Parte >400 palavras idêntica: não exibe +450/-450 como diff.
const grande = Array.from({ length: 450 }, (_, i) => 'palavra' + i).join(' ');
const rev = stagedReviewDiff({ parts: [{ status: 'pronta', source: grande, translation: grande }] });
assert.equal(rev.rows[0].lcsCapped, true, 'lcsCapped ausente');
const md = rosettaMarkdown({ pages: [], parts: [{ status: 'pronta', source: grande, translation: grande }] });
assert.match(md, /nao-medido \(>400p\)/);
assert.doesNotMatch(md, /\+450 \| -450/);
// Totais não somam contagem bruta de parte capped como diff medido.
assert.equal(rev.totals.added, 0);
assert.equal(rev.totals.removed, 0);

// sem-ia-branco não vira pendente.
const semIa = stagedReviewDiff({ parts: [{ status: 'sem-ia-branco', source: 'abc def', translation: '' }] });
assert.equal(semIa.rows[0].stage, 'sem-ia-branco');

// Dois blocos japoneses idênticos: aviso conta os dois, não para no 1º.
const jp1 = 'これは長い日本語の段落です。翻訳されずにそのまま残っています。';
const jp2 = 'こちらも別の日本語の段落で、まだ翻訳されていません。確認が必要です。';
const warns = scriptIdenticalWarnings(jp1 + '\n\n' + jp2, jp1 + '\n\n' + jp2, 'português brasileiro');
assert.ok(warns.length >= 1);
assert.match(warns.join(' '), /2 bloco/, 'aviso não contou os 2 blocos');
// Guarani é destino latino: bloco japonês idêntico avisa.
assert.ok(scriptIdenticalWarnings(jp1, jp1, 'guarani').length >= 1, 'guarani fora de TARGET_SCRIPTS');
console.log('google24-patches OK');
