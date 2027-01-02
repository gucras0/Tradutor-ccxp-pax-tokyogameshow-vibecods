import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AI_PROVIDERS, MODEL_OPTIONS, FREE_KEY_LINKS, detectProvider, stripProviderHint } from '../assets/providers.js?v=1.1.304';
import { keyEntry, setModelChoice } from '../assets/basico.js?v=1.1.304';
// Together novo, prefixo força empresa
assert.equal(detectProvider('together:abc123'), 'together');
assert.equal(stripProviderHint('together:abc123').key, 'abc123');
assert.match(AI_PROVIDERS.together.endpoint, /api\.together\.xyz/);
// Meta Llama em várias empresas
const llama = Object.entries(MODEL_OPTIONS).filter(([, ms]) => ms.some(m => /llama/i.test(m))).map(([p]) => p);
// sambanova fora: lista atual do relay nao tem Llama (#130)
for (const p of ['groq','cerebras','together','openrouter','github','huggingface','nvidia','oracle','cloudflare','ollama'])
  assert.ok(llama.includes(p), 'Llama em ' + p);
// todas as empresas pedidas têm opção ou provedor
for (const p of ['gemini','claude','chatgpt','deepseek','qwen','xai','mistral','nvidia','watson','azure','bedrock','vertex','oracle','tencent','huawei','nec','github','huggingface','custom'])
  assert.ok(AI_PROVIDERS[p], 'provedor ' + p);
// padrão intacto: sem escolha, rápido automático de sempre
setModelChoice(null);
assert.equal(keyEntry('gsk_1234567890').model, 'llama-3.1-8b-instant');
// escolha opcional vale só pra mesma empresa
setModelChoice({ provider: 'groq', model: 'llama-3.3-70b-versatile' });
assert.equal(keyEntry('gsk_1234567890').model, 'llama-3.3-70b-versatile');
assert.equal(keyEntry('AIza12345678901234567890').model, 'gemini-3.5-flash-lite');
setModelChoice(null);
// tela: select opcional + links grátis, salvar ligado
const index = fs.readFileSync('index.html', 'utf8');
assert.match(index, /id="modelo-escolhido"/);
assert.match(index, /Modelo rápido automático \(padrão\)/);
assert.match(index, /id="chave-gratis"/);
assert.doesNotMatch(index, /id="salvar-chaves" type="checkbox" checked/); // opt-in v168
assert.ok(FREE_KEY_LINKS.length >= 8 && FREE_KEY_LINKS.every(([, u]) => u.startsWith('https://')));
console.log('opcoes-modelo-11131 ok');
