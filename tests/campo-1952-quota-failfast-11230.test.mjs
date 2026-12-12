// Campo 19:52 v1.1.229: todas Gemini PerDay + NVIDIA CORS,
// 12 em paralelo, 88 partes despachadas falhando, 0 prontas.
// Defeito: quota diária em todas as chaves vivas não virava fatal,
// worker pegava a próxima parte e falhava instantâneo até acabar.
import assert from 'node:assert/strict';
import { createProject, automateTranslation } from '../assets/api.js';

const book = Array.from({ length: 88 }, (_, i) =>
  `Pagina ${i + 1} texto suficiente para traduzir e conferir sem repetir igual numero ${i}. `.repeat(60));
const project = createProject({ pages: book, glossary: [] });
assert.ok(project.parts.length >= 10, 'partes: ' + project.parts.length);

let geminiCalls = 0, nvidiaCalls = 0;
const fetchImpl = async (url) => {
  const u = String(url);
  if (u.includes('nvidia')) { nvidiaCalls++; throw new TypeError('Failed to fetch'); }
  geminiCalls++;
  return { ok: false, status: 429, headers: { get: () => null },
    json: async () => ({ error: { message: 'quota', details: [
      { '@type': 'type.googleapis.com/google.rpc.QuotaFailure',
        violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] }] } }) };
};
const keyPool = [
  { provider: 'gemini', apiKey: 'g1' }, { provider: 'gemini', apiKey: 'g2' },
  { provider: 'gemini', apiKey: 'g3' }, { provider: 'nvidia', apiKey: 'n1' },
];
let error = null;
try {
  await automateTranslation(project, { provider: 'gemini', apiKey: 'g1', keyPool,
    targetLanguage: 'português brasileiro', fetchImpl, maxFixRounds: 0,
    sleepImpl: async () => {} });
} catch (e) { error = e; }
assert.ok(error, 'erro honesto de quota');
assert.match(String(error.message), /quota diária|Quota diária/i, 'mensagem quota, não high demand: ' + error.message);
assert.ok((error.failedParts || []).length <= 12,
  'fail-fast: poucas partes falham, resto nem despacha: ' + (error.failedParts || []).length);
assert.ok(geminiCalls <= 12, 'gemini não martela: ' + geminiCalls);
assert.ok(nvidiaCalls <= 2, 'nvidia CORS uma vez e fora: ' + nvidiaCalls);
// Nemotron cursor/bulkhead: naoDespachadas = partes - despachadas
// (falhadas). cursor só anda depois do gate, em pending[cursor++];
// cursor-- desfaria despacho real. Conta tem que fechar exata.
const naoDesp = Number(String(error.message).match(/não mandei as (\d+) restantes/)?.[1]);
assert.equal(naoDesp, project.parts.length - error.failedParts.length,
  `cursor fecha: naoDespachadas=${naoDesp} partes=${project.parts.length} falhadas=${error.failedParts.length}`);
console.log('ok campo-1952-quota-failfast-11230', { geminiCalls, nvidiaCalls, failed: error.failedParts?.length });
