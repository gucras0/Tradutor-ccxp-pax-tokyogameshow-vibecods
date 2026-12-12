// Nemotron circuit, só provado: 429 sem details (sem QuotaFailure)
// em todas Gemini + NVIDIA CORS. Antes: 114 chamadas Gemini para
// 22 partes (cada parte gira todas as reservas, ondas repetem).
// Disjuntor provedor/modelo: reserva mesma empresa limitada,
// irmãs esfriam juntas; outra empresa continua assumindo.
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
  await automateTranslation(project, { provider: 'gemini', apiKey: 'g1',
    keyPool: [{ provider: 'gemini', apiKey: 'g1' }, { provider: 'gemini', apiKey: 'g2' },
      { provider: 'gemini', apiKey: 'g3' }, { provider: 'nvidia', apiKey: 'n1' }],
    targetLanguage: 'português brasileiro', fetchImpl, maxFixRounds: 0,
    sleepImpl: async () => {} });
} catch (e) { error = e; }
assert.ok(error, 'erro honesto');
assert.ok(gemini <= 70, 'circuit: gemini não gira todas reservas toda onda: ' + gemini);
assert.ok(nvidia <= 2, 'nvidia CORS fora: ' + nvidia);
console.log('ok campo-1952-circuit-429-11231', { gemini, nvidia, parts: project.parts.length });
