import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  NEURAL_ENGINE, NEURAL_MODEL, neuralLanguageCode,
  neuralLanguageSupported, createNeuralTranslator,
} from '../assets/neurotranslation.js';
import { fillMissingLocally, cleanForm } from '../assets/basico.js';

// LIC-141: neurotradução explícita sobre a rota NLLB que já existia.
// Mock em tudo: nenhum modelo baixado, nenhuma rede, zero fichinha.

assert.equal(NEURAL_ENGINE, 'nllb-200');
assert.equal(NEURAL_MODEL, 'Xenova/nllb-200-distilled-600M');
assert.equal(neuralLanguageCode('guarani'), 'grn_Latn');
assert.equal(neuralLanguageCode('português brasileiro'), 'por_Latn');
assert.equal(neuralLanguageSupported('guarani'), true);
assert.equal(neuralLanguageSupported('língua-inventada-xyz'), false);
assert.equal(neuralLanguageSupported(''), false);

// Origem explícita guarani chega ao motor como grn_Latn — nunca
// cai calado para eng_Latn pelo script latino.
let loaded = 0;
const fakeLoad = async () => {
  loaded++;
  return async (text, { src, tgt }) => {
    assert.equal(src, 'grn_Latn');
    assert.equal(tgt, 'por_Latn');
    return `TRADUÇÃO TESTE: ${text}`;
  };
};
const translator = await createNeuralTranslator({
  sourceLanguage: 'guarani',
  targetLanguage: 'português brasileiro',
  load: fakeLoad,
});
assert.equal(loaded, 1);
const result = await translator.translate("Mba'éichapa?");
assert.equal(result.text, "TRADUÇÃO TESTE: Mba'éichapa?");
assert.equal(result.engine, 'nllb-200');
assert.equal(result.model, NEURAL_MODEL);
assert.equal(result.sourceLanguage, 'guarani');
assert.equal(result.targetLanguage, 'português brasileiro');
assert.equal(result.qa, null, 'QA é outra camada; motor não declara pronto');
assert.equal(result.confidence, null, 'confiança não inventada');

// Sem origem, origem automática ou língua desconhecida: erro
// nomeado ANTES de carregar o modelo (zero download).
for (const bad of [
  { sourceLanguage: '', targetLanguage: 'guarani' },
  { sourceLanguage: 'detectar automaticamente', targetLanguage: 'guarani' },
  { sourceLanguage: 'língua-inventada-xyz', targetLanguage: 'guarani' },
  { sourceLanguage: 'guarani', targetLanguage: '' },
  { sourceLanguage: 'guarani', targetLanguage: 'língua-inventada-xyz' },
]) {
  await assert.rejects(
    createNeuralTranslator({ ...bad, load: fakeLoad }),
    /Neurotradução/);
}
assert.equal(loaded, 1, 'erro de língua não carrega modelo');

// fillMissingLocally com origem explícita: o mock recebe grn_Latn
// e a parte carrega proveniência completa, sem virar "pronta".
const seen = [];
const project = { parts: [
  { source: "Mba'éichapa, che irũ?", translation: '' },
  { source: 'já pronta', translation: 'pronta guardada' },
] };
const done = await fillMissingLocally(project, {
  language: 'português brasileiro',
  sourceLanguage: 'guarani',
  localTranslate: async (text, src) => { seen.push(src); return 'Como você está, meu amigo?'; },
});
assert.equal(done, 1);
assert.deepEqual(seen, ['grn_Latn']);
assert.equal(project.parts[0].translation, 'Como você está, meu amigo?');
assert.equal(project.parts[0].origin, 'local-nllb');
assert.equal(project.parts[0].translationEngine, 'neural');
assert.equal(project.parts[0].translationModel, NEURAL_MODEL);
assert.equal(project.parts[0].sourceLanguage, 'guarani');
assert.equal(project.parts[0].targetLanguage, 'português brasileiro');
assert.equal(project.parts[1].translation, 'pronta guardada',
  'parte pronta não é refeita');

// Formulário guarda método e origem; valor estranho volta ao padrão
// atual (llm), nunca troca silenciosa para neural.
assert.equal(cleanForm({}).translationEngine, 'hybrid');
assert.equal(cleanForm({ translationEngine: 'neural' }).translationEngine, 'neural');
assert.equal(cleanForm({ translationEngine: 'magico' }).translationEngine, 'hybrid');
assert.equal(cleanForm({ sourceLanguage: 'guarani' }).sourceLanguage, 'guarani');
assert.equal(cleanForm({}).sourceLanguage, 'japonês');

// Tela: escolha explícita com aviso honesto de peso/licença/QA.
const index = readFileSync('index.html', 'utf8');
const neuroUi = readFileSync('assets/neuro-ui.js', 'utf8');
assert.match(neuroUi, /metodo-traducao/);
assert.match(neuroUi, /Neurotradução neural — NLLB-200 local/);
assert.match(index, /id="neuro-ui"/);
assert.match(neuroUi, /lingua-origem/);
assert.match(neuroUi, /CC-BY-NC/);

console.log('neurotranslation: ok');
