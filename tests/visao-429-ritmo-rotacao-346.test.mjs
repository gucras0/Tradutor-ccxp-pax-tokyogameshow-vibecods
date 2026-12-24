import assert from 'node:assert/strict';
import { visionRetryWaitMs } from '../assets/vlm-layout.js';
import { makeManga, planMangaRedraw } from '../assets/manga.js';

// Campo 16/12 22:09 (ZIP v1.1.344): visão leu 22 de 52 páginas e
// 30 caíram para o OCR local — chamada por página sem ritmo, sem
// retry e sem rotação: o limite (429) da chave derrubava a página.
assert.equal(visionRetryWaitMs({ status: 429, retryAfterMs: 30000 }, 0), 30000,
  'Retry-After do provedor manda');
assert.ok(visionRetryWaitMs({ status: 429, retryAfterMs: 0 }, 0) >= 5000,
  '429 sem Retry-After espera de verdade, não martela');
assert.ok(visionRetryWaitMs({ status: 503, retryAfterMs: 0 }, 1) >
  visionRetryWaitMs({ status: 503, retryAfterMs: 0 }, 0), 'espera cresce');
assert.equal(visionRetryWaitMs({ status: 429, code: 'billing' }, 0), null,
  'cobrança/cota não é congestionamento: gira, não espera na mesma chave');
assert.equal(visionRetryWaitMs({ status: 400 }, 0), null, 'erro duro não repete');

class FakeCtx {
  drawImage() {} beginPath() {} moveTo() {} arcTo() {} closePath() {}
  fill() {} fillText() {}
  measureText(t) { return { width: String(t).length * 10 }; }
  getImageData(x, y, w, h) {
    return { data: new Uint8ClampedArray(Math.max(4, w * h * 4)).fill(255), width: w, height: h };
  }
}
class FakeCanvas {
  constructor() { this.width = 300; this.height = 150; }
  getContext() { return new FakeCtx(); }
  toDataURL() { return 'data:image/jpeg;base64,AAAA'; }
  toBlob(cb) { cb(new Blob(['jpg'])); }
}
globalThis.document = { createElement: () => new FakeCanvas() };
globalThis.createImageBitmap = async () => ({ width: 1350, height: 1920, close() {} });

const okBody = { candidates: [{ content: { parts: [{ text: JSON.stringify({
  bubbles: [{ text: 'ありがとう', translation: 'Obrigado.', type: 'fala',
    x: 700, y: 200, w: 130, h: 220, order: 1, confidence: 0.95,
    orientation: 'vertical' }] }) }] } }] };
const seenKeys = [], waits = [];
let calls = 0;
const fetchImpl = async (url, opts) => {
  calls++;
  seenKeys.push(opts.headers['x-goog-api-key']);
  if (calls === 1) return { ok: false, status: 429,
    headers: { get: h => h.toLowerCase() === 'retry-after' ? '7' : null },
    text: async () => JSON.stringify({ error: { status: 'RESOURCE_EXHAUSTED',
      details: [{ '@type': 'type.googleapis.com/google.rpc.RetryInfo', retryDelay: '7s' }] } }),
    json: async () => ({}) };
  return { ok: true, status: 200, headers: { get: () => null },
    json: async () => okBody, text: async () => JSON.stringify(okBody) };
};
const page = { name: 'pagina-001.jpg', blob: new Blob(['x']) };
const out = await makeManga([], { pages: [page], pdf: false,
  provider: 'gemini', apiKey: 'chave-um', model: 'gemini-3.5-flash-lite',
  keyPool: [
    { provider: 'gemini', apiKey: 'chave-um', model: 'gemini-3.5-flash-lite', poolIndex: 0 },
    { provider: 'gemini', apiKey: 'chave-dois', model: 'gemini-3.5-flash-lite', poolIndex: 1 }],
  sourceLanguage: 'japonês', targetLanguage: 'português brasileiro',
  vision: { enabled: true, confirmFn: () => true, fetchImpl, paceMs: 0,
    sleepImpl: async ms => { waits.push(ms); } } });
assert.equal(out.stats.visionPages, 1, 'página fecha pela visão apesar do 429');
assert.equal(out.stats.visionFailures, 0, '429 não derruba mais para o OCR local');
assert.equal(out.stats.visionCalls, 2, 'duas tentativas contadas com honestidade');
assert.ok(out.stats.visionRetries >= 1, 'retry contado');
assert.deepEqual(seenKeys, ['chave-um', 'chave-dois'], 'girou para a segunda chave');
assert.equal(out.audit.metricas.chamadasVisao, 2);
assert.ok(out.audit.metricas.retriesVisao >= 1, 'auditoria nomeia o retry');
// Uma chave só: espera o Retry-After e tenta de novo na mesma.
calls = 0; waits.length = 0;
const outSingle = await makeManga([], { pages: [page], pdf: false,
  provider: 'gemini', apiKey: 'chave-um', model: 'gemini-3.5-flash-lite',
  sourceLanguage: 'japonês', targetLanguage: 'português brasileiro',
  vision: { enabled: true, confirmFn: () => true, fetchImpl, paceMs: 0,
    sleepImpl: async ms => { waits.push(ms); } } });
assert.equal(outSingle.stats.visionPages, 1, 'chave única também recupera do 429');
assert.ok(waits.reduce((a,ms)=>a+ms,0) >= 6000 && waits.every(ms=>ms<=1000), 'esperou o Retry-After em fatias Parar-responsivas: ' + waits.join(',')); // #181
// Redesenho ZIP83: português dentro da caixa exata do balão
// vertical, sem vazar; máscara apaga o letreiro inteiro.
const redrawPlan = planMangaRedraw({ text: '待ってください、もう少しだけ',
  translation: 'Espera, por favor, só mais um pouquinho.',
  type: 'fala', vision: true, confidence: 94,
  bbox: { x0: 800, y0: 200, x1: 950, y1: 650 },
  lineBoxes: [{ x0: 800, y0: 200, x1: 950, y1: 650 }] },
  { pageWidth: 1350, pageHeight: 1920, targetLanguage: 'português brasileiro' });
assert.equal(redrawPlan.action, 'paint');
assert.ok(redrawPlan.box.width <= 150 + 48 && redrawPlan.box.x >= 800 - 24 &&
  redrawPlan.box.x + redrawPlan.box.width <= 950 + 24,
  'caixa exata sem vazar: ' + JSON.stringify(redrawPlan.box));
assert.ok(redrawPlan.maskRects.some(r => r.x <= 800 && r.x + r.width >= 950),
  'máscara cobre o letreiro inteiro');
console.log('visao-429-ritmo-rotacao-346 ok');
