// 1.1.54 campo: espera 81s/42s sem linha de dispatch. Causa: timer
// de espera contava desde o último progresso (extração/auto-ref),
// antes de qualquer despacho. Agora: dispatch antes do fetch no
// caminho da UI (translateBasic), heartbeat nomeado, preparo dito.
// 1.1.54 (revisão da IA convidada): mock trava a Promise do fetch
// antes dos headers E caso travando no corpo; AbortError realista
// (DOMException) com assert de signal; determinístico via promessa
// fetchCalled (sem setTimeout fixo); caso com carga de treinamento
// provando que preparo local não vira "esperando IA".
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as api from '../assets/api.js';
import { translateBasic } from '../assets/basico.js';
import { logEvent, stageOf, STR } from '../assets/terminal.js';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const abortError = () => new DOMException('Aborted', 'AbortError');

// Um caso = translateBasic real com fetch travado. mode 'headers':
// a Promise do fetch nunca resolve (servidor travado antes do TTFB).
// mode 'body': headers chegam, json() trava (corpo sem primeiro token).
async function runCase(mode, { training = null, glossary } = {}) {
  const order = [], events = [], stages = [];
  let fetchCalledResolve;
  const fetchCalled = new Promise(r => { fetchCalledResolve = r; });
  const fetchImpl = (url, init) => {
    assert.ok(init?.signal, 'fetch deve receber AbortSignal');
    order.push('fetch');
    fetchCalledResolve();
    const stall = new Promise((_, reject) => {
      if (init.signal.aborted) return reject(abortError());
      init.signal.addEventListener('abort', () => reject(abortError()), { once: true });
    });
    if (mode === 'headers') return stall;
    return Promise.resolve({ ok: true, status: 200,
      headers: { get: () => 'application/json' }, json: () => stall });
  };
  const book = { name: 'livro.pdf' };
  const doc = { pages: ['Hello world. '.repeat(80)], layoutPages: [], pageSizes: [] };
  const ctrl = new AbortController();
  const p = translateBasic(api, { book, training, doc, glossary: training ? undefined : (glossary ?? []),
    keys: [{ raw: 'deepseek:sk-teste', provider: 'deepseek', apiKey: 'sk-teste' }],
    language: 'português brasileiro' },
    { signal: ctrl.signal, fetchImpl,
      onStage: s => { stages.push(s); order.push('stage:' + s); },
      onEvent: e => { events.push(e); order.push(e.kind || e.type + ':' + (e.status || '')); } })
    .catch(e => e);
  await fetchCalled; // determinístico: só aborta depois do fetch sair
  assert.ok(order.includes('fetch'), 'fetch foi chamado');
  ctrl.abort();
  const err = await p;
  return { order, events, stages, err };
}

for (const mode of ['headers', 'body']) {
  const { order, events, err } = await runCase(mode);
  const kinds = events.map(e => e.kind).filter(Boolean);
  assert.ok(kinds.includes('api-dispatch'), `${mode}: dispatch no caminho UI: ` + kinds.join(','));
  assert.ok(order.indexOf('api-dispatch') < order.indexOf('fetch'), `${mode}: dispatch antes do fetch`);
  const d = events.find(e => e.kind === 'api-dispatch');
  assert.equal(d.provider, 'deepseek'); assert.equal(d.part, 1);
  assert.ok(d.poolIndex != null && d.chars > 0);
  // Abort limpo (Stop), não erro de rede/retry: código aborted do funil.
  assert.equal(err?.code, 'aborted', `${mode}: aborto limpo, veio ${err?.code || err?.name}: ${err?.message}`);
}

// Caso carga de treinamento (print de campo: [reading reference]):
// leitura da carga é preparo local — etapa própria, nenhum dispatch
// antes dela terminar, e stageOf nunca chama isso de "traduzindo".
const carga = new File(['Vampire,Vampiro\nMage,Mago\n'], 'carga.csv');
const tc = await runCase('headers', { training: carga, glossary: undefined });
const cargaStage = tc.stages.findIndex(s => /carga de treinamento/i.test(s));
assert.ok(cargaStage >= 0, 'etapa de leitura da carga apareceu: ' + tc.stages.join(' | '));
assert.notEqual(stageOf(tc.stages[cargaStage]), 'traduzindo',
  'leitura de referência não é traduzindo (sem "esperando IA" no preparo)');
const firstDispatch = tc.order.indexOf('api-dispatch');
const cargaOrder = tc.order.findIndex(x => x.startsWith('stage:') && /carga de treinamento/i.test(x));
assert.ok(cargaOrder >= 0 && cargaOrder < firstDispatch,
  'carga lida (preparo local) antes de qualquer despacho');
assert.ok(tc.order.indexOf('api-dispatch') < tc.order.indexOf('fetch'),
  'com carga: dispatch antes do fetch');

const d = tc.events.find(e => e.kind === 'api-dispatch');
assert.match(logEvent('en', 'waiting', { seconds: 81, provider: 'deepseek', model: d.model, poolIndex: 0, part: 1, total: 9 }, 0),
  /waiting for deepseek\/.*key #1.*part 1\/9 81s/);
assert.match(logEvent('pt', 'preparing', { seconds: 42 }, 0), /nenhuma chamada de IA despachada/);
assert.match(STR.en.preparing(42), /no AI call dispatched yet/);
assert.equal(stageOf('Esperando a sua IA…'), 'extraindo', 'espera sem despacho não é traduzindo');
assert.equal(stageOf('Traduzindo…'), 'traduzindo');
const basico = read('assets/basico.js');
assert.match(basico, /inflightApi\.size \? L\.waitingAi\(waited, inflightWho\(\)\) : L\.preparing\(waited\)/);
assert.match(basico, /logUnified\('preparing'/);
console.log('campo-1153 dispatch-ui + preparo honesto ok (headers/body/carga, 1.1.54)');
