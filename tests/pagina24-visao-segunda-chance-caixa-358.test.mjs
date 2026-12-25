import assert from 'node:assert/strict';
import { visionRetryWaitMs } from '../assets/vlm-layout.js';
import { makeManga, placeMangaNote, mangaRectsOverlap } from '../assets/manga.js';

// Campo 17/12 09:24 (ZIP 69, v1.1.357): a página 24 foi a única que a
// visão não leu; caiu no OCR local e 21 dos 24 balões sem tradução
// ficaram nela. Falha transitória de uma página não pode condenar a
// página: sem balão válido tenta de novo girando chave e, se ainda
// falhar, a página volta uma vez no fim da fila antes do OCR local.
assert.ok(visionRetryWaitMs({ code: 'sem-balao-valido' }, 0) != null,
  'sem balão válido é transitório: tenta de novo, não cai direto no OCR');
assert.equal(visionRetryWaitMs({ status: 400, code: 'http' }, 0), null,
  'erro duro continua sem retry imediato na mesma chave');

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
// Página 1 falha duro na primeira passada; página 2 lê; a página 1
// volta no fim da fila (segunda chance) e lê.
let calls = 0;
const fetchImpl = async () => {
  calls++;
  if (calls === 1) return { ok: false, status: 400,
    headers: { get: () => null },
    text: async () => JSON.stringify({ error: { message: 'bad request' } }),
    json: async () => ({}) };
  return { ok: true, status: 200, headers: { get: () => null },
    json: async () => okBody, text: async () => JSON.stringify(okBody) };
};
const pages = [
  { name: 'pagina-001.jpg', blob: new Blob(['x']) },
  { name: 'pagina-002.jpg', blob: new Blob(['y']) },
];
const out = await makeManga([], { pages, pdf: false,
  provider: 'gemini', apiKey: 'chave-um', model: 'gemini-3.5-flash-lite',
  sourceLanguage: 'japonês', targetLanguage: 'português brasileiro',
  vision: { enabled: true, confirmFn: () => true, fetchImpl, paceMs: 0,
    concurrency: 1, paginasPorPedido: 1, sleepImpl: async () => {} } });
assert.equal(out.stats.visionPages, 2,
  'página que falhou lê na segunda chance, sem cair no OCR local');
assert.equal(out.stats.visionFailures, 0, 'falha recuperada não conta como falha final');
assert.equal(out.stats.visionSecondChances, 1, 'segunda chance contada com honestidade');
assert.equal(out.audit.metricas.segundasChancesVisao, 1,
  'auditoria nomeia a segunda chance');

// Caixa cortada/sobreposta (ZIP 69 p.8/p.13): nota perto da borda
// direita com vizinhos ocupando os lugares óbvios ainda acha lugar
// livre dentro da página, sem sobrepor pintura já colocada.
const placed = [
  { x: 900, y: 100, width: 430, height: 300 },
  { x: 100, y: 100, width: 700, height: 300 },
  { x: 100, y: 430, width: 1230, height: 200 },
];
const note = placeMangaNote({ x0: 1200, y0: 150, x1: 1330, y1: 260 },
  420, 120, 1350, 1920, placed, 0);
assert.ok(note.x >= 6 && note.y >= 6 &&
  note.x + note.width <= 1350 - 6 && note.y + note.height <= 1920 - 6,
  'nota inteira dentro da página, com margem da borda: ' + JSON.stringify(note));
assert.ok(!placed.some(r => mangaRectsOverlap(note, r)),
  'nota não sobrepõe pintura vizinha havendo espaço livre');
console.log('pagina24-visao-segunda-chance-caixa-358 ok');
