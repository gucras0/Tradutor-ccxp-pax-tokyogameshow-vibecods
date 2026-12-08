// Provedores corporativos labs61 (Oracle/Azure/Bedrock/Vertex):
// fonte oficial de cada um, prefixo claro, sem adivinhar empresa.
import assert from 'node:assert';
import { AI_PROVIDERS, detectProvider, stripProviderHint } from '../assets/providers.js';
import { collectKeys, keyOptions } from '../assets/basico.js';
assert.equal(detectProvider('oracle:sk-abc123456789'), 'oracle');
assert.equal(stripProviderHint('oracle:eu-frankfurt-1:sk-abc').endpoint,
  'https://inference.generativeai.eu-frankfurt-1.oci.oraclecloud.com/20231130/actions/v1/chat/completions');
const az = keyOptions(collectKeys(['azure:minha-empresa/gpt-4o:chaveazure123']));
assert.equal(az.provider, 'azure'); assert.equal(az.apiKey, 'chaveazure123');
assert.equal(az.model, 'gpt-4o');
assert.match(az.endpoint, /^https:\/\/minha-empresa\.openai\.azure\.com\/openai\/deployments\/gpt-4o\/chat\/completions\?api-version=/);
assert.equal(AI_PROVIDERS.azure.authHeader, 'api-key');
const bd = keyOptions(collectKeys(['bedrock:sa-east-1:chavebedrock123']));
assert.equal(bd.provider, 'bedrock'); assert.match(bd.endpoint, /bedrock-runtime\.sa-east-1\.amazonaws\.com\/openai\/v1\/chat\/completions/);
assert.equal(AI_PROVIDERS.bedrock.defaultModel, 'openai.gpt-oss-120b-1:0');
const vx = keyOptions(collectKeys(['vertex:meu-projeto/us-central1:ya29.token123']));
assert.equal(vx.provider, 'vertex'); assert.equal(vx.apiKey, 'ya29.token123');
assert.match(vx.endpoint, /us-central1-aiplatform\.googleapis\.com\/v1\/projects\/meu-projeto\/locations\/us-central1\/endpoints\/openapi\/chat\/completions/);
assert.equal(AI_PROVIDERS.vertex.defaultModel, 'google/gemini-2.5-flash');
assert.notEqual(detectProvider('sk-abc123456789'), 'oracle');
console.log('corporativos ok');
