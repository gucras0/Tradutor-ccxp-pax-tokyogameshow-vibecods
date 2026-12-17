// ML local da diagramação (17/12/2026): prevê ordem de
// candidatos a partir de score MEDIDO do validador; sem treino
// mínimo devolve null (padrão manda); avaliação por grupo, sem
// leakage. Mock verde não é campo: qualidade real NÃO PROVADA.
import assert from 'node:assert/strict';
import { LAYOUT_CANDIDATES, layoutPageFeatures,
  predictLayoutCandidates, evaluateLayoutMl }
  from '../assets/diagramacao-ml.js';

const IDS = LAYOUT_CANDIDATES.map(c => c.id);
const mk = (group, dense) => ({
  group,
  features: [2, 7, dense ? 6 : 2, 0.8, 0, 0.1, 0, 1.6, 0.7],
  scores: Object.fromEntries(IDS.map(id => [id,
    id === 'padrao' ? (dense ? 1000 : 0)
      : id === 'compacto' ? (dense ? 30 : 40) : 500])),
  exact: Object.fromEntries(IDS.map(id => [id,
    dense ? id === 'compacto' : id === 'padrao'])),
  source: 'mock',
});
const train = [];
for (let g = 0; g < 4; g++)
  for (let i = 0; i < 4; i++) train.push(mk(`grupo-${g}`, i % 2 === 0));

// Sem treino mínimo: null, nunca chute.
assert.equal(predictLayoutCandidates(mk('x', true).features, []), null);
assert.equal(predictLayoutCandidates(mk('x', true).features,
  train.slice(0, 5)), null);
assert.equal(predictLayoutCandidates([1, 2], train), null);
assert.equal(evaluateLayoutMl(train.slice(0, 4)), null);

// Página densa: ML aprende que compacto vence o padrão medido.
const pred = predictLayoutCandidates(mk('novo', true).features, train);
assert.equal(pred.order[0], 'compacto');
assert.equal(pred.trainGroups, 4);
// Página leve: padrão continua primeiro (não encolhe de graça).
assert.equal(predictLayoutCandidates(mk('novo', false).features,
  train).order[0], 'padrao');
// Determinístico.
assert.deepEqual(predictLayoutCandidates(mk('novo', true).features,
  train).order, pred.order);

// Exemplo sem score medido não treina.
const dirty = [...train, { group: 'grupo-9',
  features: mk('x', true).features, scores: { padrao: 0 } }];
assert.equal(predictLayoutCandidates(mk('novo', true).features,
  dirty).trainExamples, train.length);

// Avaliação por grupo: ML bate o padrão e encosta no oráculo.
const ev = evaluateLayoutMl(train);
assert.equal(ev.evaluated, 16);
assert.ok(ev.meanScore.ml < ev.meanScore.padrao, JSON.stringify(ev));
assert.ok(ev.exactRate.ml >= ev.exactRate.padrao);
assert.equal(ev.rendersPerPage.oracle, IDS.length);

// Atributos não carregam texto do livro.
const feats = layoutPageFeatures({ width: 595, height: 842, columns: 2,
  blocks: [{ type: 'paragraph', text: 'segredo do livro aqui',
    box: { x: 0, y: 0, width: 10, height: 10 } }], images: [] });
assert.equal(feats.length, 9);
assert.ok(feats.every(Number.isFinite));

console.log('diagramacao-ml-354 OK');
