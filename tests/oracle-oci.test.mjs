// Oracle Cloud Generative AI labs56: a OCI tem chave simples
// oficial (segredo sk-... no Authorization, diferente da chave
// IAM de par público/privado), endpoint OpenAI-compatível por
// região. sk- pelado é ambíguo: só com prefixo oracle:.
import assert from 'node:assert';
import { AI_PROVIDERS, detectProvider, stripProviderHint, oracleEndpoint } from '../assets/providers.js';
import { collectKeys, keyOptions } from '../assets/basico.js';
assert.equal(detectProvider('oracle:sk-abc123456789'), 'oracle');
assert.equal(detectProvider('oci:sk-abc123456789'), 'oracle');
assert.notEqual(detectProvider('sk-abc123456789'), 'oracle', 'sk- pelado não vira Oracle por chute');
const d = stripProviderHint('oracle:sk-abc123456789');
assert.equal(d.key, 'sk-abc123456789');
assert.equal(d.endpoint, 'https://inference.generativeai.us-chicago-1.oci.oraclecloud.com/20231130/actions/v1/chat/completions');
const r = stripProviderHint('oracle:eu-frankfurt-1:sk-abc123456789');
assert.equal(r.key, 'sk-abc123456789');
assert.equal(r.endpoint, oracleEndpoint('eu-frankfurt-1'));
assert.equal(stripProviderHint('oracle:xx-inventada-9:sk-abc').endpoint, oracleEndpoint('us-chicago-1'), 'região fora da lista oficial cai no padrão dito');
const p = AI_PROVIDERS.oracle;
assert.equal(p.api, 'openai-compatible');
assert.equal(p.defaultModel, 'meta.llama-3.3-70b-instruct');
const opts = keyOptions(collectKeys(['oracle:us-ashburn-1:sk-abc123456789']));
assert.equal(opts.provider, 'oracle');
assert.equal(opts.apiKey, 'sk-abc123456789', 'prefixo e região saem antes de enviar');
assert.match(opts.endpoint, /us-ashburn-1/);
console.log('oracle-oci ok');
