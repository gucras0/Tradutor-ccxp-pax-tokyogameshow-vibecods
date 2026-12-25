import assert from 'node:assert/strict';
import { makeManga } from '../assets/manga.js';

// ZIP81 (capítulo CBZ 52p na v1.1.383): 9 cabeçalhos repetidos
// saíram em eco inglês e foram descartados no desenho. O primeiro
// item do texto repetido era traduzido, mas a repetição cuja visão
// devolveu eco já tinha translation preenchida (o próprio original),
// então a propagação do cache — que só olhava translation == null —
// nunca entregava a tradução pronta nem marcava sem tradução.
class FakeCtx {
  constructor(canvas) { this.canvas = canvas; }
  drawImage() {} beginPath() {} moveTo() {} arcTo() {} closePath() {}
  fill() {} fillText() {}
  measureText(t) { return { width: String(t).length * 10 }; }
  getImageData(x, y, w, h) {
    return { data: new Uint8ClampedArray(Math.max(4, w * h * 4)).fill(255),
      width: w, height: h };
  }
}
class FakeCanvas {
  constructor() { this.width = 300; this.height = 150; this.ctx = new FakeCtx(this); }
  getContext() { return this.ctx; }
  toDataURL() { return 'data:image/jpeg;base64,AAAA'; }
  toBlob(cb) { cb(new Blob(['jpg'])); }
}
globalThis.document = { createElement: () => new FakeCanvas() };
globalThis.createImageBitmap = async () => ({ width: 1350, height: 1920, close() {} });

const header = 'Behind the supermarket, smoking with you. — URAYANI ILLUSTRATIONS —';
// Visão ecoa o cabeçalho nas duas páginas; o lote de texto traduz
// o item único uma vez e a repetição tem que receber o pronto.
const fetchReal = globalThis.fetch;
globalThis.fetch = async (url, opts) => String(url).includes('jsdelivr') ? fetchReal(url, opts) : ({ ok: true, status: 200,
  headers: { get: () => null },
  json: async () => ({ candidates: [{ content: { parts: [{
    text: JSON.stringify([{ text:
      'Atrás do supermercado, fumando com você. — ILUSTRAÇÕES DE URAYANI —',
      type: 'legenda' }]) }] } }] }) });
const fetchImpl = async () => {
  const translation = header;
  return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{
    text: JSON.stringify({ bubbles: [{ text: header, translation,
      type: 'legenda', x: 100, y: 40, w: 800, h: 60, order: 1,
      confidence: 0.95, orientation: 'horizontal' }] }),
  }] } }] }) };
};
const pages = [
  { name: 'pagina-001.jpg', blob: new Blob(['a']) },
  { name: 'pagina-002.jpg', blob: new Blob(['b']) },
];
const out = await makeManga([], { pages, pdf: false,
  provider: 'gemini', apiKey: 'chave-falsa', model: 'gemini-3.5-flash-lite',
  sourceLanguage: 'japonês', targetLanguage: 'português brasileiro',
  vision: { enabled: true, confirmFn: () => true, fetchImpl } });
assert.equal(out.stats.aiCalls, 1,
  'uma chamada de texto para o item único; repetição não regasta');
assert.equal(out.audit.metricas.traducoesDescartadas, 0,
  'eco repetido não é descartado no desenho');
assert.equal(out.audit.metricas.baloesSemTraducao, 0);
assert.match(out.reportText, /ILUSTRAÇÕES DE URAYANI/g);
assert.equal((out.reportText.match(/ILUSTRAÇÕES DE URAYANI/g) || []).length, 2,
  'as duas páginas saem traduzidas');
console.log('zip81-eco-repetido-385 ok');
