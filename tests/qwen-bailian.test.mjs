// Qwen/Bailian (Alibaba Model Studio) labs61: chave DashScope
// começa com sk- (ambígua), então só entra com prefixo qwen:/
// bailian:/dashscope: — sem adivinhar empresa. Endpoint
// internacional OpenAI-compatível documentado (Singapura).
import assert from 'node:assert';
import { AI_PROVIDERS, detectProvider, stripProviderHint } from '../assets/providers.js';
import { collectKeys, keyOptions } from '../assets/basico.js';
assert.equal(detectProvider('qwen:sk-abc123456789'), 'qwen');
assert.equal(detectProvider('bailian:sk-abc123456789'), 'qwen');
assert.equal(detectProvider('dashscope:sk-abc123456789'), 'qwen');
assert.deepEqual(stripProviderHint('qwen:sk-abc'), { provider: 'qwen', key: 'sk-abc' });
assert.notEqual(detectProvider('sk-abc123456789'), 'qwen', 'sk- pelado não vira Qwen por chute');
const p = AI_PROVIDERS.qwen;
assert.equal(p.api, 'openai-compatible');
assert.equal(p.endpoint, 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions');
assert.equal(p.defaultModel, 'qwen-plus');
const opts = keyOptions(collectKeys(['qwen:sk-abc123456789']));
assert.equal(opts.provider, 'qwen');
assert.equal(opts.apiKey, 'sk-abc123456789', 'prefixo sai antes de enviar');
console.log('qwen-bailian ok');
