import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { AI_PROVIDERS, detectProvider, stripProviderHint, priceFor }
  from '../assets/providers.js';
import { keyEntry, validateKeys } from '../assets/basico.js';

// Tencent Hunyuan: doc oficial OpenAI-compatível, Bearer, modelo do
// exemplo oficial; tencent:MODELO:CHAVE troca o modelo (TokenHub).
assert.equal(detectProvider('tencent:sk-abc123'), 'tencent');
assert.equal(detectProvider('hunyuan:sk-abc123'), 'tencent');
assert.deepEqual(stripProviderHint('tencent:sk-abc123'),
  { provider: 'tencent', key: 'sk-abc123' });
assert.deepEqual(stripProviderHint('tencent:hunyuan-t1-latest:sk-abc:def'),
  { provider: 'tencent', key: 'sk-abc:def', model: 'hunyuan-t1-latest' });
assert.equal(AI_PROVIDERS.tencent.endpoint,
  'https://api.hunyuan.cloud.tencent.com/v1/chat/completions');
assert.equal(AI_PROVIDERS.tencent.defaultModel, 'hunyuan-turbos-latest');
assert.equal(AI_PROVIDERS.tencent.api, 'openai-compatible');

// Huawei MaaS: oficial intl é CN-Hong Kong (ap-southeast-1), modelo
// assinado no console; cn: usa host da China; MODELO: troca.
assert.equal(detectProvider('huawei:abc123'), 'huawei');
assert.equal(detectProvider('modelarts:abc123'), 'huawei');
assert.deepEqual(stripProviderHint('huawei:abc123'),
  { provider: 'huawei', key: 'abc123' });
assert.equal(AI_PROVIDERS.huawei.endpoint,
  'https://api-ap-southeast-1.modelarts-maas.com/openai/v1/chat/completions');
assert.equal(AI_PROVIDERS.huawei.defaultModel, 'glm-5.3');
const cn = stripProviderHint('huawei:cn:openpangu-2.0-flash:abc123');
assert.equal(cn.provider, 'huawei');
assert.equal(cn.model, 'openpangu-2.0-flash');
assert.equal(cn.key, 'abc123');
assert.equal(cn.endpoint,
  'https://api.modelarts-maas.com/openai/v1/chat/completions');
const hk = stripProviderHint('huawei:deepseek-v4.1-flash-1017:abc123');
assert.equal(hk.model, 'deepseek-v4.1-flash-1017');
assert.equal(hk.endpoint, undefined, 'sem cn: vale o endpoint padrão HK');

// keyEntry carrega modelo/endpoint da dica; validação aceita os dois.
const e1 = keyEntry('tencent:hunyuan-t1-latest:sk-abc123');
assert.equal(e1.provider, 'tencent'); assert.equal(e1.model, 'hunyuan-t1-latest');
const e2 = keyEntry('huawei:cn:openpangu-2.0-flash:abc123');
assert.match(e2.endpoint, /api\.modelarts-maas\.com/);
assert.equal(validateKeys([e1, e2]), '');

// Preço: fora da tabela datada = desconhecido dito, nunca chutado.
assert.equal(priceFor('tencent'), null);
assert.equal(priceFor('huawei'), null);

// NEC/Cisco fora sem fingir: nenhum provedor inventado, ajuda diz.
assert.equal(AI_PROVIDERS.nec, undefined);
assert.equal(AI_PROVIDERS.cisco, undefined);
assert.equal(detectProvider('nec:abc123456'), null);
assert.equal(detectProvider('cisco:abc123456'), null);
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
assert.match(index, /tencent:\/huawei:/);
assert.match(index, /NEC\/Cisco fora \(sem chave pública\)/);
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /NEC \(cotomi\) e Cisco não têm chave pública/);

console.log('provedores-tencent-huawei ok');
