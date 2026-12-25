import assert from 'node:assert/strict';
import { makeManga } from '../assets/manga.js';
class FakeCtx {
  drawImage() {} beginPath() {} moveTo() {} arcTo() {} closePath() {}
  fill() {} fillText() {} fillRect() {}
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

const fala = { text: 'ありがとう', translation: 'Obrigado.', type: 'fala', x: 700, y: 200, w: 130, h: 220, order: 1, confidence: 0.95 };
const tamanhos = [];
const fetchImpl = async (_u, init) => {
  const parts = JSON.parse(init.body).contents[0].parts;
  const nums = parts.map(p => /^PAGE (\d+)$/.exec(p.text || '')?.[1]).filter(Boolean).map(Number);
  if (/contact sheet/i.test(JSON.stringify(parts)))
    return { ok: true, status: 200, headers: { get: () => null }, text: async () => '',
      json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify({ paginas: (JSON.stringify(parts).includes('P7') ? [7,8] : [1,2,3,4,5,6]).map(pagina => ({ pagina, defeitos: [] })) }) }] } }] }) };
  tamanhos.push(nums.length || 1);
  // A página 3 falta na resposta do lote: tem de ser relida sozinha.
  const corpo = nums.length ? { pages: nums.filter(n => n !== 3).map(n => ({ page: n, bubbles: [fala] })) } : { bubbles: [fala] };
  return { ok: true, status: 200, headers: { get: () => null }, text: async () => '',
    json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(corpo) }] } }] }) };
};
const pages = Array.from({ length: 8 }, (_, i) => ({ name: `pagina-00${i + 1}.jpg`, blob: new Blob(['x' + i]) }));
const out = await makeManga([], { pages, pdf: false, provider: 'gemini', apiKey: 'chave-de-teste',
  model: 'gemini-3.5-flash-lite', sourceLanguage: 'japonês', targetLanguage: 'português brasileiro',
  vision: { enabled: true, confirmFn: () => true, fetchImpl, paceMs: 0, sleepImpl: async () => {} } });
assert.deepEqual(tamanhos, [6, 1, 2], 'lote de 6, releitura da que faltou, lote de 2');
assert.equal(out.stats.visionPages, 8);
assert.equal(out.stats.visionFailures, 0);
console.log('ok manga em lotes de 6');
