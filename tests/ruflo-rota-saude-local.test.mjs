// Auditoria Ruflo oficial (17/12/2026): ideia de roteamento por
// resultado reimplementada com código próprio sobre o feedback
// local já existente. Sugere apenas: não troca provedor sozinho,
// não gasta chamada, não declara pronto e sem amostra é null.
import assert from 'node:assert/strict';
import {
  apiOrchestratorSnapshot, suggestProviderRoute,
} from '../assets/api-orquestrador.js';

const summary = {
  total: 24,
  byProviderModel: [
    { provider: 'gemini', model: 'flash', task: 'texto',
      calls: 10, ok: 9, errors: { 'rate-limit': 1 }, avgMs: 900 },
    { provider: 'openrouter', model: 'free', task: 'texto',
      calls: 10, ok: 4, errors: { 'rate-limit': 6 }, avgMs: 700 },
    { provider: 'groq', model: 'small', task: 'texto',
      calls: 4, ok: 4, errors: {}, avgMs: 300 },
    { provider: 'gemini', model: 'vision', task: 'visao',
      calls: 12, ok: 12, errors: {}, avgMs: 100 },
  ],
};

const rota = suggestProviderRoute(summary, { task: 'texto' });
assert.equal(rota.provider, 'gemini');
assert.equal(rota.model, 'flash');
assert.equal(rota.sample, 10);
assert.equal(rota.successRate, 0.9);
assert.equal(rota.authority, 'sugere-apenas');
assert.equal(rota.spendsCalls, 0);
assert.equal(rota.declaresReady, false);
assert.match(rota.reason, /amostra local/);

assert.equal(suggestProviderRoute({ total: 3, byProviderModel: [
  { provider: 'groq', model: 'small', task: 'texto',
    calls: 3, ok: 3, errors: {}, avgMs: 10 },
] }, { task: 'texto' }), null, 'amostra pequena não vira rota');

const snap = apiOrchestratorSnapshot({
  batches: [], checkpoints: 0, parts: [], feedbackSummary: summary,
});
assert.equal(snap.routeSuggestion.provider, 'gemini');
assert.equal(snap.declaresReady, false);

console.log('ok ruflo-rota-saude-local');
