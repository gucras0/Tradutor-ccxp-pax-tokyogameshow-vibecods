import assert from 'node:assert/strict';
import { chooseTranslationEngine, neuralTranslate,
  compareNeuralCandidates } from '../assets/neurotranslation.js';

// LIC-140: adaptador neural reversível. Sem modelo baixado neste
// teste: o motor é injetado (mock), como o NLLB local será um dia
// ligado atrás da mesma interface, só com opt-in da pessoa.

// Padrão continua o caminho atual; neural/híbrido são escolha
// explícita, nunca troca silenciosa de motor.
assert.equal(chooseTranslationEngine(), 'llm');
assert.equal(chooseTranslationEngine('neural'), 'neural');
assert.equal(chooseTranslationEngine('hybrid'), 'hybrid');
assert.throws(() => chooseTranslationEngine('magico'), /motor de tradução desconhecido/);

// Origem e destino explícitos: sem "detectar automaticamente" e sem
// cair calado para português brasileiro (LIC-139) no primeiro teste.
let calls = 0;
const mock = async (text, { sourceLanguage, targetLanguage }) => {
  calls++;
  assert.equal(sourceLanguage, 'inglês');
  assert.equal(targetLanguage, 'guarani');
  return "Maitei mundora. Pe oga rokẽ hovy ojepe'a.";
};
await assert.rejects(
  neuralTranslate({ text: 'Hello world.', targetLanguage: 'guarani',
    translateImpl: mock }), /sourceLanguage ausente/);
await assert.rejects(
  neuralTranslate({ text: 'Hello world.', sourceLanguage: 'inglês',
    translateImpl: mock }), /targetLanguage ausente/);
assert.equal(calls, 0, 'sem origem/destino, zero chamada ao motor');

// Sem motor injetado, nada baixa sozinho: erro nomeado, não download.
await assert.rejects(
  neuralTranslate({ text: 'Hello world.', sourceLanguage: 'inglês',
    targetLanguage: 'guarani' }), /motor neural não ligado/);

const out = await neuralTranslate({
  text: 'Hello world. The blue door is open.',
  sourceLanguage: 'inglês', targetLanguage: 'guarani',
  model: 'mock-local', translateImpl: mock,
  glossary: [{ source: 'blue door', target: 'oga rokẽ hovy' },
    { source: 'dragon', target: 'teju' }],
  memory: [{ source: 'Hello world.', target: 'Maitei mundora.' }] });
assert.equal(calls, 1);
assert.equal(out.engine, 'neural');
assert.equal(out.model, 'mock-local');
assert.equal(out.sourceLanguage, 'inglês');
assert.equal(out.targetLanguage, 'guarani');
assert.equal(out.glossaryHits, 1, 'só o termo presente na fonte conta');
assert.equal(out.memoryHits, 1);
assert.equal(out.qa, null, 'QA é outra camada; adaptador não declara pronto');
assert.equal(out.confidence, null, 'confiança não inventada sem o modelo dar');
assert.match(out.provenance.sourceHash, /^[0-9a-f]{64}$/);
assert.match(out.provenance.translationHash, /^[0-9a-f]{64}$/);
assert.equal(out.provenance.modelPath, 'inglês->guarani');
assert.equal(out.provenance.translationEqualsSource, false);
assert.equal(JSON.stringify(out.provenance).includes('Hello'), false,
  'proveniência carrega hash e metadado, não o livro');

// Cópia do original volta sinalizada, nunca como tradução pronta.
const copia = await neuralTranslate({
  text: 'The dragon attacks the village.', sourceLanguage: 'inglês',
  targetLanguage: 'guarani', model: 'mock-local',
  translateImpl: async t => t });
assert.equal(copia.provenance.translationEqualsSource, true);
assert.equal(copia.qa, null);

// Saída vazia do motor é falha nomeada, não parte pronta.
await assert.rejects(
  neuralTranslate({ text: 'Hello.', sourceLanguage: 'inglês',
    targetLanguage: 'guarani', translateImpl: async () => '  ' }),
  /motor neural devolveu tradução vazia/);

// Cancelamento antes de gastar: zero chamada.
const ac = new AbortController(); ac.abort();
await assert.rejects(
  neuralTranslate({ text: 'Hello.', sourceLanguage: 'inglês',
    targetLanguage: 'guarani', signal: ac.signal, translateImpl: mock }),
  /cancelada/);
assert.equal(calls, 1);

// Ensemble preserva divergência sem votação: maioria não é prova.
const cmp = compareNeuralCandidates([
  { engine: 'neural', model: 'a', text: 'X' },
  { engine: 'llm', model: 'b', text: 'Y' },
  { engine: 'neural', model: 'c', text: 'X' }]);
assert.equal(cmp.candidates.length, 3);
assert.equal(cmp.distinctTexts, 2);
assert.equal(cmp.divergent, true);
assert.equal('winner' in cmp, false, 'sem vencedor por maioria');
assert.equal('consensus' in cmp, false, 'consenso não vira prova');

console.log('neurotraducao-140: ok');
