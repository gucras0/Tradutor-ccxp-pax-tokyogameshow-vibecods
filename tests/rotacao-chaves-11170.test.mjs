// 1.1.174 campo moto g15 07:34: tela "59 chave(s) trabalhando"
// (rótulo errado: partes em voo), log só chave #1 gemini, 9 em
// paralelo na mesma chave, 429/503 em cascata, parou 24% 16/75.
// Causas: AIMD por chave nascia com arranque global somado; falha/
// cooldown tiravam as outras chaves da frente pra sempre; retry
// 2-3s na mesma chave lotada queimava tentativa antes da onda.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createProject, automateTranslation, pickKeyIndex } from '../assets/api.js';

const st = (over = {}) => ({ calls: 0, failures: 0, emaMs: 0, cooldownUntil: 0,
  inflight: 0, disabled: false, aimd: 2, ...over });
const pool = [{ provider: 'gemini', model: 'gemini-3.5-flash-lite' },
  { provider: 'openrouter', model: 'openrouter/free' },
  { provider: 'gemini', model: 'gemini-3.5-flash-lite' }];
// Chave #1 saturada (inflight = teto AIMD dela): outra assume.
assert.notEqual(pickKeyIndex(pool, [st({ inflight: 2 }), st(), st()], { weight: 15000 }), 0,
  'saturada não recebe despacho havendo elegível');
// Chave #1 lotada em cooldown: outra assume mesmo com falha antiga nela.
assert.notEqual(pickKeyIndex(pool,
  [st({ cooldownUntil: Date.now() + 30000 }), st({ failures: 5 }), st({ failures: 5 })],
  { weight: 15000 }), 0, 'cooldown não despacha havendo elegível');
// Falha antiga não aposenta chave pra sempre: ociosa com falhas vence lotada.
assert.equal(pickKeyIndex(pool,
  [st({ inflight: 2, failures: 0 }), st({ failures: 9, inflight: 0 }), st({ inflight: 2 })],
  { weight: 15000 }), 1, 'ociosa com falha antiga volta ao jogo');

// Integração: Gemini 503 sempre, OpenRouter responde. Nenhuma parte
// pode ficar só na Gemini nem queimar retry na mesma chave lotada.
const pages = Array.from({ length: 6 }, (_, i) =>
  `<!-- página ${i + 1} -->\nThe hero opens door number ${i + 1} and walks in slowly today.`);
const pr = createProject({ pages, glossary: [] });
pr.parts = pages.map((source, i) => ({ index: i, start: i + 1, end: i + 1,
  source, translation: '', status: 'pendente' }));
let geminiCalls = 0, orCalls = 0, maxGeminiInflight = 0, geminiInflight = 0;
const fetchImpl = async url => {
  if (String(url).includes('generativelanguage')) {
    geminiCalls++; geminiInflight++;
    maxGeminiInflight = Math.max(maxGeminiInflight, geminiInflight);
    await new Promise(r => setTimeout(r, 5)); geminiInflight--;
    return { ok: false, status: 503, headers: { get: () => null },
      json: async () => ({ error: { message: 'high demand' } }) };
  }
  orCalls++;
  return { ok: true, status: 200, headers: { get: () => null },
    json: async () => ({ choices: [{ message: { content:
      '<!-- página 1 -->\nO herói abre a porta e entra devagar hoje mesmo.' } }] }) };
};
await automateTranslation(pr, {targetLanguage:'português brasileiro', provider: 'gemini', apiKey: 'x', fetchImpl,
  maxFixRounds: 0, concurrency: 9, aimdStart: 8, highDemandWaitMs: 10,
  sleepImpl: async () => {},
  keyPool: [{ provider: 'gemini', apiKey: 'x', model: 'gemini-3.5-flash-lite' },
    { provider: 'openrouter', apiKey: 'y', model: 'openrouter/free' }] });
assert.ok(pr.parts.every(p => p.translation), 'outra empresa assumiu e terminou');
assert.ok(orCalls >= 1, 'OpenRouter trabalhou');
assert.ok(maxGeminiInflight <= 2, `Gemini nunca passou do teto dela (2): ${maxGeminiInflight}`);
assert.ok(geminiCalls <= 6, `sem retry queimando na lotada: ${geminiCalls} chamadas Gemini`);

// Rótulo honesto: inflight é parte em voo, não chave trabalhando.
const terminal = readFileSync(new URL('../assets/terminal.js', import.meta.url), 'utf8');
assert.match(terminal, /parte\(s\) em voo/);
assert.doesNotMatch(terminal, /chave\(s\) trabalhando/);
console.log('rotacao-chaves 1.1.174 OK', { geminiCalls, orCalls, maxGeminiInflight });
