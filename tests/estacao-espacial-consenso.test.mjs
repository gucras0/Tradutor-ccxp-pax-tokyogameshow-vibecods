import assert from 'node:assert/strict';
import { medoidConsensus, iso6393Code, pivotPlan, buildPrompt } from '../assets/api.js?v=1.1.118';
import { guessNllbSource, fillMissingLocally, opfsCheckpoint, cleanForm } from '../assets/basico.js?v=1.1.118';
import fs from 'node:fs';

// medoide: candidato central vence o divergente
const m = medoidConsensus(['o gato preto dorme', 'o gato preto dorme bem', 'xyz completamente diferente aqui']);
assert.ok(m.index < 2 && m.scores[m.index] >= Math.max(...m.scores));
assert.equal(medoidConsensus(['só um']).text, 'só um');
// ISO 639-3 / pivotamento com custo declarado
assert.equal(iso6393Code('ucraniano'), 'ukr');
assert.equal(iso6393Code('yor'), 'yor');
assert.equal(iso6393Code('língua inventada xyz'), null);
const pv = pivotPlan('iorubá', 'guarani');
assert.equal(pv.pivot, 'eng'); assert.equal(pv.costMultiplier, 1); // etapa mental, 1 chamada (Q-005)
assert.equal(pivotPlan('inglês', 'português').costMultiplier, 1);
assert.match(buildPrompt({ source: 'hello' }, [], { targetLanguage: 'guarani', pivot: true }), /PIVOTAMENTO ISO 639-3/);
assert.doesNotMatch(buildPrompt({ source: 'hello' }, [], { targetLanguage: 'guarani' }), /PIVOTAMENTO/);
// Estação Espacial: fonte por script, preenche só o que falta, marcador fica
assert.equal(guessNllbSource('Київ і Львів'), 'ukr_Cyrl');
assert.equal(guessNllbSource('Москва'), 'rus_Cyrl');
const project = { parts: [
  { source: '<!-- página 1 -->\nHello', translation: 'pronto' },
  { source: '<!-- página 2 -->\nWorld', translation: '' }] };
let done = 0;
const n = await fillMissingLocally(project, { language: 'português brasileiro',
  localTranslate: async t => 'LOCAL:' + t.trim(), onPartDone: () => done++ });
assert.equal(n, 1); assert.equal(done, 1);
assert.equal(project.parts[0].translation, 'pronto');
assert.match(project.parts[1].translation, /<!-- página 2 -->/);
assert.match(project.parts[1].translation, /LOCAL:World/);
assert.equal(project.parts[1].origin, 'local-nllb');
// OPFS espelho atômico (fake) e ausência honesta
let written = '';
const nav = { storage: { getDirectory: async () => ({ getFileHandle: async () => ({
  createWritable: async () => ({ write: async t => { written = t; }, close: async () => {} }) }) }) } };
assert.equal(await opfsCheckpoint(['a'], nav), true);
assert.match(written, /"a"/);
assert.equal(await opfsCheckpoint(['a'], {}), false);
// opt-ins desligados por padrão, persistem no formulário
assert.equal(cleanForm({}).spaceStation, false);
assert.equal(cleanForm({ consensus: true, pivot: true }).consensus, true);
const idx = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
assert.match(idx, /id="estacao-espacial"/); assert.match(idx, /até 3×/); assert.match(idx, /Pivotamento ISO 639-3/);
console.log('estacao-espacial-consenso ok');
