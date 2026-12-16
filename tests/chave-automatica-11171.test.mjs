// 1.1.174 campo moto g15 07:47: 4 chaves, 1 "empresa? confira a
// chave". Gustavo: "Não precisa escolher nada, tem que ser
// automático." Formatos novos detectados; sk- ambíguo só sonda GET
// /models das plausíveis com consentimento explícito. Chaves falsas.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { detectProvider, keyProbeCandidates, probeUnknownKey } from '../assets/providers.js';

assert.equal(detectProvider('ABSK' + 'Ab1+/='.repeat(8)), 'bedrock');
assert.equal(detectProvider('ya29.' + 'x'.repeat(40)), 'vertex');
assert.equal(detectProvider('a1'.repeat(32)), 'together');
assert.equal(detectProvider('sk-or-' + 'x'.repeat(40)), 'openrouter');
assert.equal(detectProvider('gsk_' + 'x'.repeat(40)), 'groq');
// sk- pelado continua sem chute no formato…
const ambigua = 'sk-' + 'Ab3'.repeat(16);
assert.equal(detectProvider(ambigua), null);
// …mas tem candidatas plausíveis pra sondagem automática.
assert.deepEqual(keyProbeCandidates(ambigua).map(c => c.provider),
  ['chatgpt', 'deepseek', 'qwen', 'kimi', 'tencent']);
assert.deepEqual(keyProbeCandidates('sk-or-' + 'x'.repeat(40)), [], 'prefixo próprio não sonda');
assert.deepEqual(keyProbeCandidates('qualquercoisa123456789'), [], 'sem formato plausível não sonda');
// Sondagem: só GET /models, para na primeira que aceita, sem gerar texto.
const calls = [];
const fetchImpl = async (url, opts) => {
  calls.push([url, opts.method]);
  return { ok: String(url).includes('moonshot') };
};
assert.equal(await probeUnknownKey(ambigua, { fetchImpl }), null,
  'sem consentimento não sonda');
assert.equal(calls.length, 0, 'sem consentimento, zero fetch');
assert.equal(await probeUnknownKey(ambigua, { fetchImpl, consent: true }), 'kimi');
assert.ok(calls.every(([, m]) => m === 'GET'), 'só GET, sem gastar tradução');
assert.ok(calls.every(([u]) => u.endsWith('/models')), 'só lista de modelos');
assert.equal(await probeUnknownKey(ambigua, { fetchImpl: async () => ({ ok: false }), consent: true }), null,
  'ninguém aceitou = null, sem chute');
// Tela: automático, sem seletor manual de empresa.
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /reconhecendo a empresa sozinho/);
assert.match(basico, /probeKeyCompany/);
console.log('chave-automatica 1.1.174 OK', { calls: calls.length });

// Ticket #63: SambaNova CORS derrubava partes e a rodada parava
// mesmo com Gemini viva (onda exigia todas transient). Agora a
// empresa morta sai e a viva assume na mesma rodada. Despacho
// duplicado aparente é log (api-dispatch + api-start da MESMA
// chamada); hedging é opt-in e aqui está desligado: 1 fetch por
// tentativa, sem duplicar gasto.
const { createProject, automateTranslation } = await import('../assets/api.js');
const pages = Array.from({ length: 5 }, (_, i) =>
  `<!-- página ${i + 1} -->\nThe hero opens door number ${i + 1} and walks in slowly today.`);
const pr = createProject({ pages, glossary: [] });
pr.parts = pages.map((source, i) => ({ index: i, start: i + 1, end: i + 1,
  source, translation: '', status: 'pendente' }));
let sambaCalls = 0, geminiCalls = 0;
const fetch63 = async url => {
  if (String(url).includes('sambanova')) { sambaCalls++; throw new TypeError('Failed to fetch'); }
  geminiCalls++;
  return { ok: true, status: 200, headers: { get: () => null },
    json: async () => ({ candidates: [{ content: { parts: [{ text:
      '<!-- página 1 -->\nO herói abre a porta e entra devagar hoje mesmo.' }] } }] }) };
};
await automateTranslation(pr, { provider: 'sambanova', apiKey: 'x', fetchImpl: fetch63,
  targetLanguage: 'português brasileiro', // LIC-139: destino explícito, sem fallback calado
  maxFixRounds: 0, concurrency: 3, highDemandWaitMs: 1, sleepImpl: async () => {},
  keyPool: [{ provider: 'sambanova', apiKey: 'x', model: 'Meta-Llama-3.3-70B-Instruct' },
    { provider: 'sambanova', apiKey: 'y', model: 'Meta-Llama-3.3-70B-Instruct' },
    { provider: 'gemini', apiKey: 'z', model: 'gemini-3.5-flash-lite' }] });
assert.ok(pr.parts.every(p => p.translation), 'Gemini viva assumiu e terminou as 5');
assert.ok(geminiCalls >= 1 && geminiCalls <= 8, `sem duplicação gastando token: ${geminiCalls} chamadas Gemini`);
console.log('ticket63 cors-onda OK', { sambaCalls, geminiCalls });
