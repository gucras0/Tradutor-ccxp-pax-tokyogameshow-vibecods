// IBM Watson (watsonx.ai): chave troca por token IAM, chat leva
// Project ID e model_id, token reaproveitado na aba, sem Project ID
// explica em vez de chamar. Rodar: node tests/watson-ibm.test.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { AI_PROVIDERS, translateWithProvider } from '../assets/api.js';

assert.equal(AI_PROVIDERS.watson.name, 'IBM Watson (watsonx.ai)');
assert.equal(AI_PROVIDERS.watson.api, 'watsonx');
assert.equal(AI_PROVIDERS.watson.needsProjectId, true);

const calls = [];
const fetchImpl = async (url, init) => {
  calls.push({ url, init });
  if (url.includes('iam.cloud.ibm.com')) {
    assert.match(init.body, /grant_type=urn%3Aibm%3Aparams%3Aoauth%3Agrant-type%3Aapikey/);
    assert.match(init.body, /apikey=chave-teste/);
    return { ok: true, status: 200, json: async () => ({ access_token: 'token-teste', expires_in: 3600 }) };
  }
  assert.match(url, /^https:\/\/us-south\.ml\.cloud\.ibm\.com\/ml\/v1\/text\/chat\?version=/);
  assert.equal(init.headers.Authorization, 'Bearer token-teste');
  const body = JSON.parse(init.body);
  assert.equal(body.project_id, 'projeto-123');
  assert.equal(body.model_id, 'ibm/granite-3-3-8b-instruct');
  assert.equal(body.messages[0].content, 'traduza isto');
  return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'traduzido' } }] }) };
};

const out = await translateWithProvider({ provider: 'watson', apiKey: 'chave-teste', projectId: 'projeto-123', prompt: 'traduza isto', fetchImpl });
assert.equal(out, 'traduzido');
assert.equal(calls.length, 2, 'IAM + chat');

// Segunda chamada reaproveita o token: só o chat.
await translateWithProvider({ provider: 'watson', apiKey: 'chave-teste', projectId: 'projeto-123', prompt: 'traduza isto', fetchImpl });
assert.equal(calls.length, 3, 'token em cache, sem nova troca IAM');

// Sem Project ID: erro explicado, nenhuma chamada.
await assert.rejects(
  () => translateWithProvider({ provider: 'watson', apiKey: 'chave-teste', prompt: 'x', fetchImpl }),
  /Project ID do IBM Watson/);
assert.equal(calls.length, 3);

// Primeira página KISS: Watson no seletor da chave e campo Project ID
// só quando ele é escolhido; chave e Project ID só na aba.
const app = readFileSync('assets/app.js', 'utf8');
assert.ok(app.includes('apiKeyField')&&app.includes('detectProvider'), 'Watson detectado no campo único, Project ID abre sozinho');
assert.ok(app.includes('AI_PROVIDERS[state.provider]?.needsProjectId'), 'campo Project ID/Account ID condicional');
assert.ok(app.includes('projectId:state.watsonProjectId'), 'Project ID chega ao motor');
assert.ok(!/localStorage[^;]*watsonProjectId|localStorage[^;]*apiKey/.test(app), 'chave e Project ID fora do localStorage');

console.log('watson-ibm ok — IAM, Project ID, model_id, token em cache, campo só com Watson');
