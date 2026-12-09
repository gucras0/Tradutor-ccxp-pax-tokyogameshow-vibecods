// 1.1.53 campo: espera 81s/42s sem linha de dispatch. Causa: timer
// de espera contava desde o último progresso (extração/auto-ref),
// antes de qualquer despacho. Agora: dispatch antes do fetch no
// caminho da UI (translateBasic), heartbeat nomeado, preparo dito.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as api from '../assets/api.js';
import { translateBasic } from '../assets/basico.js';
import { logEvent, stageOf, STR } from '../assets/terminal.js';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

const order = [], events = [];
const fetchImpl = async (url, init) => { order.push('fetch');
  return { ok: true, status: 200, headers: { get: () => 'application/json' },
    json: () => new Promise((_, reject) =>
      init.signal.addEventListener('abort', () => reject(new Error('abort')))) }; };
const book = { name: 'livro.pdf' };
const doc = { pages: ['Hello world. '.repeat(80)], layoutPages: [], pageSizes: [] };
// exportPdfBook real exige geometria; caminho UI até o despacho basta:
// aborta pelo timeout curto via signal externo depois do heartbeat.
const ctrl = new AbortController();
const p = translateBasic(api, { book, training: null, doc, glossary: [],
  keys: [{ raw: 'deepseek:sk-teste', provider: 'deepseek', apiKey: 'sk-teste' }],
  language: 'português brasileiro' },
  { signal: ctrl.signal, fetchImpl,
    onEvent: e => { events.push(e); order.push(e.kind || e.type + ':' + (e.status || '')); } })
  .catch(e => e);
await new Promise(r => setTimeout(r, 300));
ctrl.abort(); await p;
const kinds = events.map(e => e.kind).filter(Boolean);
assert.ok(kinds.includes('api-dispatch'), 'dispatch no caminho UI: ' + kinds.join(','));
assert.ok(order.indexOf('api-dispatch') < order.indexOf('fetch'), 'dispatch antes do fetch');
const d = events.find(e => e.kind === 'api-dispatch');
assert.equal(d.provider, 'deepseek'); assert.equal(d.part, 1);
assert.ok(d.poolIndex != null && d.chars > 0);
assert.match(logEvent('en', 'waiting', { seconds: 81, provider: 'deepseek', model: d.model, poolIndex: 0, part: 1, total: 9 }, 0),
  /waiting for deepseek\/.*key #1.*part 1\/9 81s/);
assert.match(logEvent('pt', 'preparing', { seconds: 42 }, 0), /nenhuma chamada de IA despachada/);
assert.match(STR.en.preparing(42), /no AI call dispatched yet/);
assert.equal(stageOf('Esperando a sua IA…'), 'extraindo', 'espera sem despacho não é traduzindo');
assert.equal(stageOf('Traduzindo…'), 'traduzindo');
const basico = read('assets/basico.js');
assert.match(basico, /inflightApi\.size \? L\.waitingAi\(waited, inflightWho\(\)\) : L\.preparing\(waited\)/);
assert.match(basico, /logUnified\('preparing'/);
console.log('campo-1153 dispatch-ui + preparo honesto ok');
