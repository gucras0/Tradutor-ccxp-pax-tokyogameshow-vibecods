import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { callableProvidersFromKeys, capabilitiesForEngine, resolveEnginePlan,
  selectSamplePages, estimateComparisonRun, compareEnginesOnSample,
  saveWinningEngineChoice, MAX_SAMPLE_PAGES } from '../assets/motor-ia.js';
import { qaTranslation } from '../assets/api.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
assert.equal(MAX_SAMPLE_PAGES, 4, 'teto de 4 páginas mantido');
// Muse api:null nunca chamada automática
const callable = callableProvidersFromKeys([{ provider: 'muse' }, { provider: 'gemini' }]);
assert.equal(callable.length, 1); assert.equal(callable[0].provider, 'gemini');
assert.equal(capabilitiesForEngine({ provider: 'muse' }).callable, false);
// texto-puro cai local em leitura/redesenho, tradução fica
const planDeep = resolveEnginePlan({ mode: 'single', single: { provider: 'deepseek', model: 'deepseek-chat' } });
assert.equal(planDeep.reading.mode, 'local-sem-visao');
assert.equal(planDeep.layout.mode, 'local-sem-visao');
assert.equal(planDeep.translation.mode, 'ia');
// restrito bloqueia rede
assert.equal(estimateComparisonRun({ candidates: [{ provider: 'gemini' }],
  samplePages: [1, 2], restricted: true }).allowed, false);
const cmpRestrito = await compareEnginesOnSample({ project: { pages: ['P1', 'P2'] },
  candidates: [{ provider: 'gemini' }], restricted: true,
  translatePageFn: async () => { throw new Error('nao deve chamar rede'); } });
assert.equal(cmpRestrito.blocked, true); assert.equal(cmpRestrito.results.length, 0);
// amostra teto 4 + comparação reusa pronto/cache sem regastar
const project = { targetLanguage: 'português brasileiro',
  pages: ['Page 1 cover', '# Setting the Scene\n\nPlayers act in turns.'],
  layoutPages: [{ columns: 1 }, { columns: 2, tableColumnWidths: [0.5, 0.5] }],
  parts: [{ start: 1, end: 1, provider: 'gemini', model: 'gemini-3.5-flash-lite',
    translation: '<!-- página 1 -->\nCapa página 1' }] };
const sample = selectSamplePages(project);
assert.deepEqual(sample, [1, 2]);
let apiCalls = 0;
const cmp = await compareEnginesOnSample({ project,
  candidates: [{ provider: 'gemini', model: 'gemini-3.5-flash-lite' },
    { provider: 'claude', model: 'claude-sonnet-4-5' }],
  samplePages: sample, cache: new Map(), qaFn: qaTranslation,
  translatePageFn: async (part, cand) => { apiCalls++;
    return cand.provider === 'gemini'
      ? { text: '# Setting the Scene\n\nJogadores agem em turnos.', usage: { totalTokens: 320 } }
      : { text: '# Preparando a Cena\n\nJogadores agem em turnos.' }; } });
assert.equal(cmp.results.length, 2); assert.equal(apiCalls, 3);
assert.equal(cmp.results[0].custo.fromCacheCount, 1);
assert.ok(cmp.results[0].traducao.englishResidueCount >= 1);
assert.equal(cmp.results[0].custo.tokens.totalTokens, 320);
assert.equal(cmp.results[1].traducao.englishResidueCount, 0);
assert.equal(cmp.results[1].custo.tokens, null, 'sem usage não inventa tokens');
// Missão nunca grava; normal grava sem chave
const fakeStorage = { map: new Map(), setItem(k, v) { this.map.set(k, v); },
  getItem(k) { return this.map.get(k) || null; } };
assert.equal(saveWinningEngineChoice(fakeStorage,
  { mode: 'single', single: { provider: 'claude', apiKey: 'SEGREDO' } }, { mission: true }), false);
assert.equal(saveWinningEngineChoice(fakeStorage,
  { mode: 'single', single: { provider: 'claude', apiKey: 'SEGREDO' } }, { mission: false }), true);
assert.equal(fakeStorage.getItem('tradutor-motor-ia').includes('SEGREDO'), false);
// carga inicial KISS: motor fora do CORE, montagem preguiçosa
const swSrc = readFileSync(resolve(__dirname, '../sw.js'), 'utf8');
const coreBlock = swSrc.slice(swSrc.indexOf('const CORE_ESSENTIAL'), swSrc.indexOf('const CORE ='));
assert.ok(!coreBlock.includes('motor-ia')); assert.ok(swSrc.includes("'motor-ia'"));
const basico = readFileSync(resolve(__dirname, '../assets/basico.js'), 'utf8');
assert.ok(basico.includes("import('./motor-ia.js"));
assert.ok(!/^import .*motor-ia/m.test(basico));
assert.ok(basico.includes('preferredKey:motorChoice'));
console.log('motor-ia-comparar-11146 ok');
