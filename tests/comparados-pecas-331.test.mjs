// Peças compatíveis dos três tradutores comparados (16/12/2026):
// OpenBookTranslation Apache-2.0 e bilingual_book_maker MIT — ideia
// geral, implementação própria, licença citada; Dusk Translate sem
// licença — só ideia geral de revisão em estágios, nenhum código,
// texto ou prompt copiado.
import assert from 'node:assert/strict';
import { mergeAnalysisGlossary, qaTranslation, rosettaMarkdown, scriptIdenticalWarnings, stagedReviewDiff } from '../assets/api.js';

// OpenBook: glossário da pessoa vence; análise só acrescenta termo
// novo e conflito é nomeado, nunca sobrescreve calado.
const merged = mergeAnalysisGlossary(
  [{ original: 'Fumble', translation: 'falha crítica', source: 'glossário da pessoa' }],
  [{ original: 'fumble', translation: 'tropeço', source: 'análise prévia' },
   { original: 'Edge', translation: 'vantagem', source: 'análise prévia' },
   { original: 'Edge', translation: 'borda', source: 'análise prévia' }]);
assert.equal(merged.glossary.find(t => t.original === 'Fumble').translation, 'falha crítica');
assert.equal(merged.glossary.find(t => t.original === 'Edge').translation, 'vantagem');
assert.equal(merged.added, 1);
assert.ok(merged.conflicts.some(c => /fumble/i.test(c.original) && c.kept === 'falha crítica' && c.rejected === 'tropeço'));

// bilingual: bloco idêntico em escrita que o destino não usa avisa
// sem bloquear (warning separado de issue). Nome/tabela curta não.
const jp = 'これは長い日本語の段落です。翻訳されずにそのまま残っています。';
const warn = scriptIdenticalWarnings(jp, jp, 'português brasileiro');
assert.equal(warn.length, 1);
assert.match(warn[0], /escrita|idêntico/i);
assert.deepEqual(scriptIdenticalWarnings(jp, jp, 'japonês'), []);
assert.deepEqual(scriptIdenticalWarnings('HP 10 | MP 5', 'HP 10 | MP 5', 'português brasileiro'), []);
const qa = qaTranslation({ start: 1, end: 1, source: `<!-- página 1 -->\n${jp}`,
  translation: `<!-- página 1 -->\n${jp}` }, [], { targetLanguage: 'português brasileiro' });
assert.ok(qa.warnings.length >= 1, 'QA não expôs o aviso de escrita');

// Dusk (só ideia): revisão em estágios com diff por parte, no
// caminho real da Pedra Roseta lado a lado.
const project = { pages: ['A porta azul estava aberta para todos.'],
  parts: [{ start: 1, end: 1, status: 'pronta',
    source: '<!-- página 1 -->\nA porta azul estava aberta para todos.',
    translation: '<!-- página 1 -->\nA porta azul estava aberta.' }],
  suspectParts: [], pendingRepair: [], verifyFix: { ok: true } };
const review = stagedReviewDiff(project);
assert.equal(review.rows[0].stage, 'pronta');
assert.ok(review.rows[0].removed >= 2 && review.rows[0].added >= 0);
assert.match(rosettaMarkdown(project, { targetLanguage: 'português brasileiro' }),
  /Revisão em estágios[\s\S]*Parte 1[\s\S]*pronta/);
console.log('comparados-pecas-331 OK');

// Google24: termo de análise nasce candidato com rank baixo;
// diff não acusa NFC x NFD como mudança de palavra.
assert.equal(merged.glossary.find(t => t.original === 'Edge').sourceType,
  'analise-previa-candidata');
const nfd = stagedReviewDiff({ parts: [{ status: 'pronta',
  source: 'O café da manhã estava pronto para todos nós.',
  translation: 'O cafe\u0301 da manha\u0303 estava pronto para todos nós.' }] });
assert.equal(nfd.totals.added, 0);
assert.equal(nfd.totals.removed, 0);
console.log('google24-candidato-nfc OK');
