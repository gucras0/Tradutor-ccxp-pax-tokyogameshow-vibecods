// ISS/velocidade: âncora estática (prompt caching) + streaming SSE.
import assert from 'node:assert';
import fs from 'node:fs';
import { PROMPT_ANCHOR, buildPrompt, sseDelta, readSseStream, translateWithProvider } from '../assets/api.js';
import { livePreview } from '../assets/basico.js';

// Âncora idêntica byte a byte entre língua/livro/juramentado/glossário.
const a = buildPrompt({ source: '<!-- página 1 -->\nThe fumble.' }, [], { targetLanguage: 'inglês' });
const b = buildPrompt({ source: '<!-- página 9 -->\nOutro texto.' },
  [{ original: 'fumble', translation: 'falha' }], { sworn: true, targetLanguage: 'ucraniano', shadowContext: 'antes' });
assert.ok(a.startsWith(PROMPT_ANCHOR) && b.startsWith(PROMPT_ANCHOR), 'âncora não é prefixo fixo');
assert.ok(!PROMPT_ANCHOR.includes('ucraniano') && !PROMPT_ANCHOR.includes('JURAMENTADO'), 'dinâmico vazou pra âncora');
assert.ok(a.indexOf('Traduza de') > PROMPT_ANCHOR.length, 'língua tem que vir depois da âncora');
// Glossário reordenado = mesmo prompt (cache não quebra à toa).
const g1 = [{ original: 'beta', translation: 'B' }, { original: 'alfa', translation: 'A' }];
const src = { source: 'alfa beta' };
assert.equal(buildPrompt(src, g1, {}), buildPrompt(src, [...g1].reverse(), {}), 'ordem do glossário muda o prompt');

// SSE: extratores por família.
assert.equal(sseDelta('openai', { choices: [{ delta: { content: 'oi' } }] }).text, 'oi');
assert.equal(sseDelta('anthropic', { type: 'content_block_delta', delta: { text: 'oi' } }).text, 'oi');
assert.equal(sseDelta('gemini', { candidates: [{ content: { parts: [{ text: 'oi' }] } }] }).text, 'oi');
assert.equal(sseDelta('openai', { choices: [{ delta: {}, finish_reason: 'length' }] }).stop, 'length');

// Leitor SSE com chunk partido no meio da linha.
const sse = 'data: {"choices":[{"delta":{"content":"Olá "}}]}\n\ndata: {"choices":[{"delta":{"content":"mundo"},"finish_reason":"stop"}]}\n\ndata: [DONE]\n';
const bytes = new TextEncoder().encode(sse);
const resp = new Response(new ReadableStream({
  start(c) { c.enqueue(bytes.slice(0, 17)); c.enqueue(bytes.slice(17)); c.close(); }
}));
const seen = [];
const r = await readSseStream(resp, 'openai', (d, t) => seen.push(t));
assert.equal(r.text, 'Olá mundo'); assert.equal(r.stop, 'stop');
assert.deepEqual(seen, ['Olá ', 'Olá mundo'], 'onToken não viu o texto chegando');

// OpenAI-compatível: stream:true + system=âncora; sem onToken, sem stream.
let body;
const fakeFetch = async (url, init) => { body = JSON.parse(init.body);
  return new Response('data: {"choices":[{"delta":{"content":"pronto"},"finish_reason":"stop"}]}\n', { status: 200 }); };
const out = await translateWithProvider({ provider: 'deepseek', apiKey: 'k', prompt: a, maxRetries: 0, fetchImpl: fakeFetch, onToken: () => {} });
assert.equal(out, 'pronto'); assert.equal(body.stream, true);
assert.ok(body.messages[0].content.startsWith(PROMPT_ANCHOR), 'âncora não é o prefixo da mensagem');
const fakeJson = async (url, init) => { body = JSON.parse(init.body);
  return new Response(JSON.stringify({ choices: [{ message: { content: 'ok' } }] }), { status: 200 }); };
await translateWithProvider({ provider: 'deepseek', apiKey: 'k', prompt: a, maxRetries: 0, fetchImpl: fakeJson });
assert.ok(!body.stream, 'sem onToken não pode ligar stream');

// Anthropic: cache_control na âncora.
await translateWithProvider({ provider: 'claude', apiKey: 'k', prompt: a, maxRetries: 0, fetchImpl: fakeJson });
assert.equal(body.system[0].cache_control.type, 'ephemeral');
assert.equal(body.system[0].text, PROMPT_ANCHOR);

// Prévia ao vivo com throttle.
const stages = [];
const preview = livePreview((s, pct, d) => stages.push(d), 10);
preview({ part: 1, total: 4, text: '<!-- página 1 --> Chegando agora' });
preview({ part: 1, total: 4, text: 'segundo dentro do throttle' });
assert.equal(stages.length, 1); assert.ok(stages[0].includes('Chegando agora'));

// Roadmap honesto: NLLB/OPFS/WebRTC registrados, sem código fingido.
const roadmap = fs.readFileSync('docs/ROADMAP.md', 'utf8');
for (const need of ['NLLB', 'OPFS', 'WebRTC']) assert.ok(roadmap.includes(need), 'roadmap sem ' + need);
const api = fs.readFileSync('assets/api.js', 'utf8');
assert.ok(!/RTCPeerConnection|getDirectory\(\)/.test(api), 'WebRTC/OPFS fingido no motor');
console.log('iss-offline-velocidade ok');

// Wikipedia langlinks: canônico, rank 30, oficial vence.
const { wikipediaLanglinkTerm, resolveGlossaryConflicts, SOURCE_RANKS } = await import('../assets/api.js');
const fakeWiki = async () => ({ json: async () => ({ query: { pages: { 1: { title: 'Fumble', langlinks: [{ lang: 'pt', '*': 'Falha crítica' }] } } } }) });
const pair = await wikipediaLanglinkTerm('Fumble', { fetch: fakeWiki });
assert.equal(pair.translation, 'Falha crítica'); assert.equal(pair.rank, 30);
assert.ok(pair.rank < SOURCE_RANKS['livro-oficial'] && pair.rank < SOURCE_RANKS['glossario-usuario']);
const resolved = resolveGlossaryConflicts([pair,
  { original: 'Fumble', translation: 'Falha', source: 'SWADE PT-BR', sourceType: 'livro-oficial' }]);
assert.equal(resolved.glossary[0].translation, 'Falha', 'livro oficial tem que vencer o langlink');
assert.ok(resolved.glossary[0].forbidden.includes('Falha crítica'));
assert.equal(await wikipediaLanglinkTerm('Fumble', { localOnly: true, fetch: fakeWiki }), null, 'só-local não pesquisa');
assert.equal(await wikipediaLanglinkTerm('X', { fetch: async () => ({ json: async () => ({ query: { pages: { '-1': {} } } }) }) }), null);
