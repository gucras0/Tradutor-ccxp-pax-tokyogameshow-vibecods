// Campo 22:38 v1.1.238: alternates fotografadas no checkout;
// cadeia em voo repetia chave/empresa já morta (Gemini #1 429
// PerDay despachada em 7 outras partes; SambaNova/NVIDIA CORS
// idem). Mock sem API: conta chamadas por chave. Depois da 1ª
// morte conhecida de uma chave/empresa, nenhuma reserva velha
// pode despachar pra ela de novo.
import assert from 'node:assert/strict';
import { createProject, automateTranslation } from '../assets/api.js';
const book = Array.from({ length: 156 }, (_, i) =>
  `Pagina ${i + 1} texto suficiente para traduzir conferir numero ${i}. `.repeat(60));
const project = createProject({ pages: book, glossary: [] });
const calls = {};
const fetchImpl = async (url, opts = {}) => {
  const h = opts.headers || {};
  const key = h['x-goog-api-key'] || String(h.Authorization || '').replace(/^Bearer /, '') || '?';
  calls[key] = (calls[key] || 0) + 1;
  // Campo: a 2ª cadeia só escolhe reserva DEPOIS da morte da g1
  // já conhecida (log 22:38:54 erro antes do despacho seguinte).
  if (key === 's2') await new Promise(r => setTimeout(r, 80));
  if (String(url).includes('generativelanguage'))
    return { ok: false, status: 429, headers: { get: () => null },
      json: async () => ({ error: { message: 'quota per day',
        details: [{ '@type': 'type.googleapis.com/google.rpc.QuotaFailure',
          violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] }] } }) };
  throw new TypeError('Failed to fetch'); // SambaNova/NVIDIA rede/CORS
};
let error = null;
try {
  await automateTranslation(project, { provider: 'gemini', apiKey: 'g1',
    keyPool: [{ provider: 'gemini', apiKey: 'g1' }, { provider: 'sambanova', apiKey: 's1' },
      { provider: 'sambanova', apiKey: 's2' }, { provider: 'gemini', apiKey: 'g2' },
      { provider: 'gemini', apiKey: 'g3' }, { provider: 'gemini', apiKey: 'g4' },
      { provider: 'nvidia', apiKey: 'n1' }, { provider: 'gemini', apiKey: 'g5' }],
    targetLanguage: 'português brasileiro', fetchImpl, maxFixRounds: 0,
    sleepImpl: async () => {} });
} catch (e) { error = e; }
const total = Object.values(calls).reduce((a, b) => a + b, 0);
console.log('campo-2238-reserva-velha', { parts: project.parts.length, calls, total,
  prontas: project.parts.filter(p => p.translation).length, erro: error?.code || null });
assert.ok(error, 'erro honesto, nenhuma pronta falsa');
assert.equal(project.parts.filter(p => p.translation).length, 0, '0 prontas');
// Cada chave morre uma vez: primárias em voo podem morrer juntas,
// mas reserva velha não repete. Teto: 1 chamada por chave do pool.
for (const [k, n] of Object.entries(calls))
  assert.ok(n <= 1, `chave ${k} chamada ${n}x depois de morta (reserva velha)`);
assert.ok(total <= 8, 'total <= chaves do pool: ' + total);
console.log('ok campo-2238-reserva-velha-11239');
