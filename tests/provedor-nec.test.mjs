import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { AI_PROVIDERS, detectProvider, stripProviderHint, priceFor }
  from '../assets/providers.js';
import { keyEntry, validateKeys } from '../assets/basico.js';

// NEC Generative AI API (SaaS), doc oficial
// docs.genai-api.nec-cloud.com/user-guide/development/api/genai-oai-api.html:
// OpenAI-compatível, bearerAuth, stream, modelo do exemplo oficial
// cotomi-fast-v2.0. Sem base URL pública na doc: endpoint é do contrato.
assert.equal(AI_PROVIDERS.nec.api, 'openai-compatible');
assert.equal(AI_PROVIDERS.nec.defaultModel, 'cotomi-fast-v2.0');
assert.equal(AI_PROVIDERS.nec.endpoint, '', 'nenhum endpoint inventado');

const ep = 'https://tenant.example.nec-cloud.com/v1/chat/completions';
assert.equal(detectProvider(`nec:${ep}|cotomi-fast-v2.0|abc123`), 'nec');
assert.deepEqual(stripProviderHint(`nec:${ep}|cotomi-fast-v2.0|abc123`),
  { provider: 'nec', key: 'abc123', model: 'cotomi-fast-v2.0', endpoint: ep });
// Sem modelo: padrão do exemplo oficial.
assert.deepEqual(stripProviderHint(`nec:${ep}|abc123`),
  { provider: 'nec', key: 'abc123', model: 'cotomi-fast-v2.0', endpoint: ep });
// Modelo do contrato troca; chave com | depois fica inteira.
const m = stripProviderHint(`nec:${ep}|cotomi-pro-v2.0|abc|def`);
assert.equal(m.model, 'cotomi-pro-v2.0'); assert.equal(m.key, 'abc|def');
// http e credencial na URL não valem.
assert.equal(detectProvider('nec:http://tenant.example.com/v1|abc123456'), null);
assert.equal(detectProvider('nec:https://user:pass@tenant.example.com/v1|abc123456'), null);
// nec:CHAVE sozinho reconhece a empresa mas validateKeys pede endpoint.
const semEp = keyEntry('nec:abc123456');
assert.equal(semEp.provider, 'nec'); assert.equal(semEp.endpoint, undefined);
assert.match(validateKeys([semEp]), /endpoint do seu contrato NEC/);
assert.equal(validateKeys([keyEntry(`nec:${ep}|abc123`)]), '');
// Preço fora da tabela datada = desconhecido dito.
assert.equal(priceFor('nec'), null);
// Cisco segue fora sem fingir.
assert.equal(AI_PROVIDERS.cisco, undefined);
assert.equal(detectProvider('cisco:abc123456'), null);
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
assert.match(index, /nec:ENDPOINT\|CHAVE \(cotomi\)/);
assert.doesNotMatch(index, /NEC\/Cisco fora/);
console.log('provedor-nec ok');
