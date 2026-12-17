// ML local (17/12/2026): anomalia barata, rota de OCR e
// glossário candidato. ML sugere; validador/gate decide; humano
// promove termo; nada fecha ticket nem declara pronto. Mock
// verde não é campo: qualidade/calor NÃO PROVADOS.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { detectPageAnomalies, ocrPageFeatures, suggestOcrRoute,
  evaluateOcrRouteMl, suggestGlossaryCandidates,
  promoteGlossaryCandidate } from '../assets/ml-local.js';
import { selectLayoutCandidate } from '../assets/diagramacao-ml.js';

// --- Anomalia: estatística robusta + regra dura nomeada ---
const pages = Array.from({ length: 12 }, (_, i) => ({
  page: i + 1, tempoMs: 1000 + i * 50, chars: 2000, chamadas: 1,
  traduzidos: 10, offBoxChars: 0,
}));
pages[3] = { ...pages[3], tempoMs: 60000 };           // tempo absurdo
pages[5] = { ...pages[5], traduzidos: 0 };            // zero tradução
pages[7] = { ...pages[7], chamadas: 40 };             // excesso chamadas
pages[9] = { ...pages[9], offBoxChars: 25 };          // geometria impossível
const an = detectPageAnomalies(pages);
const kinds = an.flags.map(f => `${f.page}:${f.kind}`);
assert.ok(kinds.includes('4:tempo-absurdo'), kinds.join(','));
assert.ok(kinds.includes('6:zero-traducao'));
assert.ok(kinds.includes('8:excesso-chamadas'));
assert.ok(kinds.includes('10:geometria-impossivel'));
assert.ok(an.flags.every(f => f.action === 'revisao-humana'));
assert.equal(an.statistical, 'medido');
// Página normal não vira anomalia; amostra curta: estatística
// NÃO MEDIDA (regra dura continua valendo, sem fingir medição).
assert.ok(!an.flags.some(f => f.page === 1));
const curta = detectPageAnomalies(pages.slice(0, 3));
assert.match(curta.statistical, /nao-medido/);
assert.equal(detectPageAnomalies([]).flags.length, 0);

// --- Rota OCR: k-NN com exemplo revisado, null sem treino ---
const ocrEx = [];
for (let g = 0; g < 4; g++) for (let i = 0; i < 4; i++) {
  ocrEx.push({ group: `doc-${g}`, label: 'local', reviewed: true,
    source: 'human', features: [0.1, 0.9, 2000, 0, 0.05] });
  ocrEx.push({ group: `doc-${g}`, label: 'visao', reviewed: true,
    source: 'field', features: [0.9, 0.3, 300, 1, 0.8] });
}
assert.equal(suggestOcrRoute([0.9, 0.3, 300, 1, 0.8], []), null);
assert.equal(suggestOcrRoute([0.9, 0.3, 300, 1, 0.8],
  ocrEx.map(e => ({ ...e, reviewed: false }))), null);
assert.equal(suggestOcrRoute([0.9, 0.3, 300, 1, 0.8], ocrEx).route, 'visao');
assert.equal(suggestOcrRoute([0.1, 0.9, 2000, 0, 0.05], ocrEx).route, 'local');
// Restrito nunca sai do aparelho, mesmo com ML dizendo visão.
assert.equal(suggestOcrRoute([0.9, 0.3, 300, 1, 0.8], ocrEx,
  { restricted: true }).route, 'local');
// Alternativa já tentada: não repete OCR sem fim, pede humano.
assert.equal(suggestOcrRoute([0.9, 0.3, 300, 1, 0.8], ocrEx,
  { attempts: 1 }).route, 'revisao-humana');
const evOcr = evaluateOcrRouteMl(ocrEx);
assert.ok(evOcr.accuracy >= evOcr.baseline, JSON.stringify(evOcr));
assert.equal(evaluateOcrRouteMl(ocrEx.slice(0, 4)), null);
// Atributos sem texto do livro.
const feats = ocrPageFeatures({ verticalRatio: 0.8, confidence: 0.4,
  chars: 500, handwritten: true, kanaRatio: 0.7, text: 'segredo' });
assert.equal(feats.length, 5);
assert.ok(feats.every(Number.isFinite));

// --- Glossário: candidato recorrente, promoção só humana ---
const pairs = [
  { group: 'cap-1', source: 'The Starfinder Society met Starfinder agents.',
    translation: 'A Sociedade Starfinder encontrou agentes Starfinder.' },
  { group: 'cap-2', source: 'Starfinder ships crossed the Drift.',
    translation: 'Naves Starfinder cruzaram o Drift.' },
  { group: 'cap-3', source: 'A Starfinder beacon lit the Drift.',
    translation: 'Um farol Starfinder acendeu o Drift.' },
];
const cand = suggestGlossaryCandidates(pairs,
  [{ original: 'Drift', translation: 'Deriva' }]);
const star = cand.find(c => c.original === 'Starfinder');
assert.ok(star, JSON.stringify(cand));
assert.equal(star.status, 'CANDIDATO');
assert.equal(star.reviewed, false);
assert.ok(star.occurrences >= 3 && star.groups >= 2);
assert.ok(!cand.some(c => c.original === 'Drift')); // oficial manda
assert.throws(() => promoteGlossaryCandidate(star,
  { reviewed: true, source: 'llm' }), /humana|falante|oficial/);
assert.throws(() => promoteGlossaryCandidate(star,
  { reviewed: false, source: 'human' }), /revisado/);
const promoted = promoteGlossaryCandidate(star,
  { reviewed: true, source: 'speaker', reviewer: 'falante-1' });
assert.equal(promoted.status, 'REVISADO');
assert.equal(promoted.reviewed, true);

// --- Diagramação: ML ordena, validador mede e decide ---
const IDS = ['padrao', 'fonte-95', 'fonte-115', 'margem-estreita',
  'margem-larga', 'compacto', 'legivel'];
const train = [];
for (let g = 0; g < 4; g++) for (let i = 0; i < 4; i++) train.push({
  group: `grupo-${g}`, features: [2, 7, 6, 0.8, 0, 0.1, 0, 1.6, 0.7],
  scores: Object.fromEntries(IDS.map(id => [id,
    id === 'compacto' ? 30 : id === 'padrao' ? 1000 : 500])),
  exact: Object.fromEntries(IDS.map(id => [id, id === 'compacto'])),
});
let renders = 0;
const sel = selectLayoutCandidate({
  features: train[0].features, examples: train,
  validate: id => { renders++;
    return { score: id === 'compacto' ? 30 : 1000,
      exact: id === 'compacto' }; },
});
assert.equal(sel.candidate, 'compacto');
assert.equal(sel.source, 'ml');
assert.equal(sel.renders, 1); // exato na primeira: não paga fallback
assert.equal(sel.validatorDecided, true);
// ML erra na medição: fallback padrão medido vence, sem fingir.
const sel2 = selectLayoutCandidate({
  features: train[0].features, examples: train,
  validate: id => ({ score: id === 'padrao' ? 10 : 900, exact: false }),
});
assert.equal(sel2.candidate, 'padrao');
assert.equal(sel2.source, 'fallback-padrao');
assert.equal(sel2.renders, 2);
// Sem treino: só padrão, ML não chuta.
const sel3 = selectLayoutCandidate({
  features: train[0].features, examples: [],
  validate: () => ({ score: 5, exact: true }),
});
assert.equal(sel3.candidate, 'padrao');
assert.equal(sel3.source, 'padrao');
assert.equal(sel3.renders, 1);

// Registro: SW offline + LibreJS conhecem o módulo novo.
const root = new URL('../', import.meta.url);
assert.match(readFileSync(new URL('sw.js', root), 'utf8'), /'ml-local'/);
assert.match(readFileSync(new URL('licencas-js.html', root), 'utf8'),
  /assets\/ml-local\.js/);

console.log('ml-local-anomalia-ocr-glossario-355 OK');
