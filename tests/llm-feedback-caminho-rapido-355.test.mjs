// Feedback da LLM sem mexer no caminho rápido (17/12/2026):
// registrar resultado de chamada (provedor/modelo/tarefa/ok-erro/
// código/ms/tamanho) só neste aparelho, sem texto do livro, sem
// chave, sem rede e sem await novo no caminho que já funciona.
// Registro é fire-and-forget: memória limitada, persistência
// adiada e coalescida, falha de storage nunca quebra a tradução.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { version: V } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const {
  createLlmFeedbackRecorder, sanitizeLlmFeedbackEvent,
  llmFeedback, recordLlmFeedback, LLM_FEEDBACK_SCHEMA,
} = await import(`../assets/llm-feedback.js?v=${V}`); // mesma instância do api.js/vlm-layout.js

// Saneamento por lista branca: prompt/texto/chave/nome somem,
// só número e enum curto sobrevivem.
const clean = sanitizeLlmFeedbackEvent({
  provider: 'gemini', model: 'gemini-3.5-flash-lite', task: 'visao-manga',
  outcome: 'ok', ms: 1234.6, promptChars: 900, outputChars: 400,
  prompt: 'texto do livro', apiKey: 'segredo', name: 'Pessoa',
  text: 'tradução inteira', endpoint: 'https://exemplo.invalid/?key=segredo',
});
assert.equal(clean.provider, 'gemini');
assert.equal(clean.outcome, 'ok');
assert.equal(clean.ms, 1235);
const serializedClean = JSON.stringify(clean);
for (const forbidden of ['texto do livro', 'segredo', 'Pessoa', 'tradução inteira', 'endpoint', '"prompt":', '"apiKey":', '"text":'])
  assert.ok(!serializedClean.includes(forbidden), `vazou ${forbidden}`);
// Outcome fora do enum não inventa sucesso.
assert.equal(sanitizeLlmFeedbackEvent({ outcome: 'mais-ou-menos' }).outcome, 'erro');
assert.equal(sanitizeLlmFeedbackEvent(null), null);

// Registro síncrono O(1), anel limitado, persistência adiada:
// nada grava no ato; flush agendado grava uma vez só (coalescido).
const writes = [];
const scheduled = [];
const recorder = createLlmFeedbackRecorder({
  capacity: 3,
  storage: { setItem: (k, v) => writes.push([k, v]) },
  schedule: fn => scheduled.push(fn),
  now: () => 1000,
});
assert.equal(recorder.record({ provider: 'gemini', model: 'm', task: 'texto', outcome: 'ok', ms: 10 }), true);
assert.equal(recorder.record({ provider: 'gemini', model: 'm', task: 'texto', outcome: 'erro', code: 'rate-limit', status: 429, ms: 20 }), true);
assert.equal(writes.length, 0, 'persistência não pode ser síncrona no caminho rápido');
assert.equal(scheduled.length, 1, 'flush coalescido: um agendamento só');
scheduled.splice(0).forEach(fn => fn());
assert.equal(writes.length, 1);
assert.equal(JSON.parse(writes[0][1]).schema, LLM_FEEDBACK_SCHEMA);
// Anel: capacidade dura, mais velho sai, nada cresce sem teto.
for (let i = 0; i < 5; i++)
  recorder.record({ provider: 'groq', model: 'm2', task: 'texto', outcome: 'ok', ms: i });
assert.equal(recorder.snapshot().length, 3);
// Resumo aproveitável pelo loop ML/feedback, sem declarar pronto.
const summary = recorder.summary();
assert.equal(summary.total, 3);
assert.equal(summary.byProviderModel[0].provider, 'groq');
assert.equal(summary.closesTicket, false);
assert.equal(summary.spendsCalls, 0);
// Storage quebrado nunca lança no caminho rápido.
const broken = createLlmFeedbackRecorder({
  storage: { setItem() { throw new Error('quota'); } },
  schedule: fn => fn(),
});
assert.equal(broken.record({ provider: 'x', outcome: 'ok' }), true);
assert.equal(broken.record(null), false);
// Desligado: não registra nada (opt-out respeitado).
const off = createLlmFeedbackRecorder({ enabled: false });
assert.equal(off.record({ provider: 'x', outcome: 'ok' }), false);
assert.equal(off.snapshot().length, 0);
// Apagar feedback (revogação) limpa memória e storage.
recorder.clear();
assert.equal(recorder.snapshot().length, 0);

// Fiação sem mexer no caminho rápido: mesmo promise retornado,
// registro anexado sem await; texto (api.js) e visão (vlm-layout.js).
const api = readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
assert.match(api, new RegExp("from '\\./llm-feedback\\.js\\?v=" + JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version.replace(/\./g, '\\.') + "'"));
assert.match(api, /recordLlmFeedback\(/);
assert.ok(!/await recordLlmFeedback/.test(api), 'registro nunca é aguardado');
const vlm = readFileSync(new URL('../assets/vlm-layout.js', import.meta.url), 'utf8');
assert.match(vlm, new RegExp("from '\\./llm-feedback\\.js\\?v=" + JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version.replace(/\./g, '\\.') + "'"));
assert.match(vlm, /recordLlmFeedback\(/);
assert.ok(!/await recordLlmFeedback/.test(vlm), 'visão: registro nunca é aguardado');
// Módulo registrado no SW e no LibreJS, como os vizinhos.
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
assert.match(sw, /'llm-feedback'/);
const lic = readFileSync(new URL('../licencas-js.html', import.meta.url), 'utf8');
assert.match(lic, /assets\/llm-feedback\.js/);
// Singleton existe e não lança fora do navegador (sem storage).
assert.equal(typeof recordLlmFeedback, 'function');
assert.equal(typeof llmFeedback.snapshot, 'function');

// Comportamento de ponta a ponta com fetch mockado: resultado da
// chamada idêntico, feedback registrado depois, sem o prompt.
const { translateWithProvider } = await import('../assets/api.js');
llmFeedback.clear();
const out = await translateWithProvider({ provider: 'groq', apiKey: 'k',
  prompt: 'texto secreto do livro', maxRetries: 0,
  fetchImpl: async () => ({ ok: true, status: 200,
    json: async () => ({ choices: [{ message: { content: 'olá mundo' } }] }) }) });
assert.equal(out, 'olá mundo');
await assert.rejects(() => translateWithProvider({ provider: 'groq', apiKey: 'k',
  prompt: 'outro texto secreto', maxRetries: 0,
  fetchImpl: async () => ({ ok: false, status: 500,
    json: async () => ({ error: { message: 'boom' } }) }) }));
await new Promise(r => setTimeout(r, 10)); // handler fire-and-forget
const recorded = llmFeedback.snapshot();
assert.equal(recorded.length, 2);
assert.equal(recorded[0].outcome, 'ok');
assert.equal(recorded[0].provider, 'groq');
assert.equal(recorded[1].outcome, 'erro');
assert.equal(recorded[1].status, 500);
assert.ok(!JSON.stringify(recorded).includes('secreto'));
llmFeedback.clear();
console.log('llm-feedback-caminho-rapido-355 OK');
