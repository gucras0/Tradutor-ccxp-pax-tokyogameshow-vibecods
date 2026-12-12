// Checkout/provider loop: reserva da mesma empresa no máximo 1 por
// parte vale também quando a primária é outra empresa. Antes, com
// NVIDIA primária (CORS), alternates incluíam todas as irmãs Gemini
// e a cadeia girava g1..g4 na mesma parte (70 chamadas p/ 22 partes).
import assert from 'node:assert/strict';
import { createProject, automateTranslation } from '../assets/api.js';
const book = Array.from({ length: 88 }, (_, i) =>
  `Pagina ${i + 1} texto suficiente para traduzir conferir numero ${i}. `.repeat(60));
const project = createProject({ pages: book, glossary: [] });
let gemini = 0, nvidia = 0;
const fetchImpl = async (url) => {
  if (String(url).includes('nvidia')) { nvidia++; throw new TypeError('Failed to fetch'); }
  gemini++;
  return { ok: false, status: 429, headers: { get: () => null },
    json: async () => ({ error: { message: 'limit' } }) };
};
let error = null;
try {
  await automateTranslation(project, { provider: 'nvidia', apiKey: 'n1',
    keyPool: [{ provider: 'nvidia', apiKey: 'n1' }, { provider: 'gemini', apiKey: 'g1' },
      { provider: 'gemini', apiKey: 'g2' }, { provider: 'gemini', apiKey: 'g3' },
      { provider: 'gemini', apiKey: 'g4' }],
    targetLanguage: 'português brasileiro', fetchImpl, maxFixRounds: 0,
    sleepImpl: async () => {} });
} catch (e) { error = e; }
assert.ok(error, 'erro honesto');
assert.ok(gemini <= 68, 'irmãs da mesma empresa não giram todas por parte: ' + gemini);
assert.ok(nvidia <= 2, 'nvidia CORS fora: ' + nvidia);
console.log('ok auditoria-nemotron-checkout-11232', { gemini, nvidia, parts: project.parts.length });
