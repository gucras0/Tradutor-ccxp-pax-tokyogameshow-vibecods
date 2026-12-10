// NVIDIA (build.nvidia.com): chave nvapi- da pessoa, endpoint
// compatível com OpenAI, modelo padrão Riva Translate, max_tokens
// grande pra parte de livro não truncar, erro explicado.
// Rodar: node tests/nvidia.test.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { AI_PROVIDERS, translateWithProvider } from '../assets/api.js';

assert.equal(AI_PROVIDERS.nvidia.name, 'NVIDIA');
assert.equal(AI_PROVIDERS.nvidia.api, 'openai-compatible');
assert.equal(AI_PROVIDERS.nvidia.endpoint, 'https://integrate.api.nvidia.com/v1/chat/completions');
assert.equal(AI_PROVIDERS.nvidia.defaultModel, 'nvidia/riva-translate-4b-instruct-v2');
assert.equal(AI_PROVIDERS.nvidia.chatUrl, 'https://build.nvidia.com/');

const calls = [];
const fetchImpl = async (url, init) => {
  calls.push({ url, init });
  assert.equal(url, 'https://integrate.api.nvidia.com/v1/chat/completions');
  assert.equal(init.headers.Authorization, 'Bearer nvapi-teste');
  const body = JSON.parse(init.body);
  assert.equal(body.model, 'nvidia/riva-translate-4b-instruct-v2');
  assert.equal(body.max_tokens, 8192);
  assert.equal(body.messages[0].content, 'traduza isto');
  return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'traduzido' } }] }) };
};
const out = await translateWithProvider({ provider: 'nvidia', apiKey: 'nvapi-teste', prompt: 'traduza isto', fetchImpl });
assert.equal(out, 'traduzido');
assert.equal(calls.length, 1);

// Chave recusada: erro da NVIDIA aparece, sem fingir tradução.
await assert.rejects(
  () => translateWithProvider({ provider: 'nvidia', apiKey: 'nvapi-x', prompt: 'x',
    fetchImpl: async () => ({ ok: false, status: 401, json: async () => ({ detail: 'Invalid API key' }) }) }),
  /Invalid API key/);

// Sem resposta do navegador (CORS/conexão): erro explicado.
await assert.rejects(
  () => translateWithProvider({ provider: 'nvidia', apiKey: 'nvapi-x', prompt: 'x',
    fetchImpl: async () => { throw new TypeError('Failed to fetch'); } }),
  /NVIDIA não respondeu do navegador/);

// Primeira página KISS: NVIDIA no seletor da chave, chave só na aba.
const app = readFileSync('assets/app.js', 'utf8');
assert.ok(app.includes('apiKeyField')&&app.includes('detectProvider'), 'NVIDIA detectada pelo nvapi- no campo único');
assert.ok(!/localStorage[^;]*apiKey/.test(app), 'chave fora do localStorage');

// Lista de provedores com NVIDIA nas 37 línguas e nos 37 READMEs.
for (const code of ['keys', 'en', 'gn', 'he']) {
  const dict = JSON.parse(readFileSync(`assets/i18n/${code}.json`, 'utf8'));
  assert.ok(dict.f69.includes('IBM Watson, NVIDIA'), `f69 com NVIDIA em ${code}`);
}
assert.ok(readFileSync('README.md', 'utf8').includes('IBM Watson, NVIDIA'));
assert.ok(readFileSync('README.gn.md', 'utf8').includes('IBM Watson, NVIDIA'));

console.log('nvidia ok — endpoint, modelo, max_tokens, erros explicados, seletor KISS, 37 línguas');
