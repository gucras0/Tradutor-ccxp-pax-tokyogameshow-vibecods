// LIC-286 grupos parado/traduzindo/OCR/guardado/IA lotada:
// fatiar página gigante O(n²), retryDelay sem teto, 429 billing
// como lotada, uniformização duplicando termo, download sem
// timeout, cache OCR sem timeout, erro do gate gigante.
import assert from 'node:assert/strict';
import { splitOversizeText, parseGeminiErrorDetails, uniformizeProject, translateWithProvider } from '../assets/api.js';
import { downloadOnDemand } from '../assets/basico.js';
import { ocrPagesWith } from '../assets/manga.js';
import { exportDecision } from '../assets/gate.js';

const t0 = Date.now();
const chunks = splitOversizeText('palavra '.repeat(3000));
assert.ok(chunks.length >= 2 && chunks.join('').length >= 24000, 'fatias completas');
assert.ok(Date.now() - t0 < 2000, `fatiar rápido: ${Date.now() - t0}ms`);

const det = parseGeminiErrorDetails({ error: { details: [{ retryDelay: '86400s' }] } });
assert.ok(det.retryDelayMs <= 300000, `retryDelay com teto: ${det.retryDelayMs}`);

const project = { glossary: [{ original: 'Seasoned', translation: 'Experiente', forbidden: ['Calejado'] }],
  parts: [{ translation: 'O herói Experiente Calejado.' }] };
uniformizeProject(project);
assert.equal(project.parts[0].translation, 'O herói Experiente.', 'sem duplicar termo certo');

// 429 billing: não é lotada, não retenta como espera.
const fetchImpl = async () => ({ ok: false, status: 429,
  headers: { get: () => null },
  json: async () => ({ error: { code: 'insufficient_quota', message: 'You exceeded your current quota, check your plan and billing details.' } }),
  clone() { return this; } });
await assert.rejects(
  translateWithProvider({ provider: 'chatgpt', apiKey: 'chave-teste', prompt: 'oi', fetchImpl, maxRetries: 0 }),
  e => e.code === 'billing' && e.retryable === false && /saldo|billing|crédito/i.test(e.message),
  '429 billing nomeado, sem espera');

await assert.rejects(
  downloadOnDemand({ name: 'x.mobi', type: 'application/octet-stream', make: () => new Promise(() => {}) },
    { timeoutMs: 60, yieldFn: async () => {}, trigger: () => {} }),
  /passou de|timeout|gerando/i, 'download formato único com timeout');

const ctl = new AbortController();
setTimeout(() => ctl.abort(), 50);
await assert.rejects(
  ocrPagesWith([1], { ocrCache: { get: () => new Promise(() => {}), set: async () => {} },
    signal: ctl.signal, renderPage: async () => ({}), recognize: async () => ({ text: 'x' }) }),
  e => e.code === 'aborted', 'cache OCR respeita Parar');

const many = Array.from({ length: 300 }, (_, i) => ({ id: 'diagramacao-original', message: `página ${i + 1} divergente com texto longo de diagnóstico` }));
const dec = exportDecision([{ part: 1, verdict: 'ACEITA' }], { preflight: many, totalParts: 1 });
assert.ok(dec.reason.length < 1200, `erro do gate resumido: ${dec.reason.length} chars`);
console.log('tickets-parado-lotada-311 ok');
