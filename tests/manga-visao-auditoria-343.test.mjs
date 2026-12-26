import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  planMangaVision, validateMangaVisionBubbles, detectMangaPageWithVlm,
} from '../assets/vlm-layout.js';
import { planMangaRedraw, summarizeMangaAudit } from '../assets/manga.js';

// Campo 16/12 21:42 (ZIP v1.1.342): arte preservada, mas balão
// japonês ficou sem tradução e auditoria.json disse falhas=[] e
// metricas=null. OCR local sozinho não lê a caligrafia/balão; a
// visão da IA da pessoa lê a página, transcreve e traduz, com
// validador determinístico e OCR local só de reserva.
const plan = planMangaVision({ pages: 52,
  keyEntry: { provider: 'gemini', model: 'gemini-3.5-flash-lite' } });
assert.equal(plan.allowed, true);
assert.equal(plan.calls, 18, '9 pedidos de seis + 9 grades QC');
assert.equal(plan.batchCalls, 9); assert.equal(plan.gradeQcCalls, 9);
assert.match(plan.estimatePt, /52 página/);
assert.match(plan.estimatePt, /OCR local.*reserva|reserva.*OCR local/i);
assert.equal(planMangaVision({ pages: 52, restricted: true,
  keyEntry: { provider: 'gemini' } }).allowed, false);
assert.equal(planMangaVision({ pages: 52, enabled: false,
  keyEntry: { provider: 'gemini' } }).allowed, false);

const parsed = validateMangaVisionBubbles(JSON.stringify({ bubbles: [
  { text: '待ってください', translation: 'Espera, por favor.', type: 'fala',
    x: 600, y: 150, w: 180, h: 260, order: 1, confidence: 0.94,
    orientation: 'vertical' },
  { text: 'ドキドキ', translation: 'tum-tum', type: 'onomatopeia',
    x: 120, y: 500, w: 220, h: 90, order: 2, confidence: 0.9 },
  { text: '何か', translation: '何か', type: 'fala',
    x: 300, y: 300, w: 120, h: 180, order: 3, confidence: 0.9 },
  { text: '巨大', translation: 'caixa gigante', type: 'fala',
    x: 0, y: 0, w: 980, h: 700, order: 4, confidence: 0.9 },
  { text: '待ってください', translation: 'Espera, por favor.', type: 'fala',
    x: 605, y: 155, w: 175, h: 255, order: 5, confidence: 0.8 },
]}), 1350, 1920, { targetLanguage: 'português brasileiro' });
// v1.1.350 (campo 23:09): eco e caixa gigante são recuperados
// (lote de texto / nota), só o duplicado é rejeitado.
assert.equal(parsed.bubbles.length, 4, 'eco e gigante recuperados');
assert.equal(parsed.rejected, 1, 'duplicado rejeitado');
assert.equal(parsed.salvagedReasons.eco, 1);
assert.equal(parsed.salvagedReasons['caixa-gigante'], 1);
assert.equal(parsed.bubbles[0].source, 'visao-ia');
assert.equal(parsed.bubbles[0].translation, 'Espera, por favor.');
assert.ok(parsed.bubbles[0].bbox.x0 > 800 && parsed.bubbles[0].bbox.y1 < 850);
assert.equal(planMangaRedraw(parsed.bubbles[0],
  { pageWidth: 1350, pageHeight: 1920, targetLanguage: 'português brasileiro' }).action,
  'paint');
assert.equal(planMangaRedraw({ ...parsed.bubbles[0], type: 'titulo' },
  { pageWidth: 1350, pageHeight: 1920, targetLanguage: 'português brasileiro' }).action,
  'note', 'título/logo não apaga a capa');

let seenUrl = '', seenBody = null, seenHeaders = null;
const fetchImpl = async (url, opts) => {
  seenUrl = url; seenHeaders = opts.headers; seenBody = JSON.parse(opts.body);
  if (/contact sheet/i.test(JSON.stringify(seenBody)))
    return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{
      text: JSON.stringify({ paginas: [{ pagina: 1, defeitos: [] }] }) }] } }] }) };
  return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{
    text: JSON.stringify({ bubbles: [{ text: 'ありがとう',
      translation: 'Obrigado.', type: 'fala', x: 700, y: 200, w: 130,
      h: 220, order: 1, confidence: 0.95, orientation: 'vertical' }] }),
  }] } }] }) };
};
const vision = await detectMangaPageWithVlm(
  { pageNumber: 3, base64: 'AAAA', width: 1350, height: 1920 },
  { provider: 'gemini', apiKey: 'chave-falsa-de-teste', model: 'gemini-3.5-flash-lite' },
  { fetchImpl, sourceLanguage: 'japonês', targetLanguage: 'português brasileiro' });
assert.equal(vision.bubbles.length, 1);
assert.equal(vision.bubbles[0].page, 3);
assert.ok(!seenUrl.includes('chave-falsa'), 'chave fora da URL');
assert.equal(seenHeaders['x-goog-api-key'], 'chave-falsa-de-teste');
assert.match(JSON.stringify(seenBody), /transcribe|transcreva/i);
await assert.rejects(() => detectMangaPageWithVlm(
  { pageNumber: 1, base64: 'AAAA' },
  { provider: 'gemini', apiKey: 'x' },
  { restricted: true, fetchImpl: async () => { throw new Error('rede'); } }),
  /bloqueado/);

const audit = summarizeMangaAudit({
  stats: { pages: 52, bubbles: 100, aiCalls: 3, visionCalls: 50,
    visionPages: 50, visionFailures: 2, ocrFailures: 1, untranslated: 7 },
  pageBubbles: [
    [{ text: '待って', translation: 'Espera', redraw: 'paint' }],
    [{ text: '何か', translation: '何か', untranslated: true,
      untranslatedReason: 'eco-ia', redraw: 'preserve',
      redrawReason: 'sem-traducao-arte-intacta' }],
  ],
  ocrFailures: ['Página 9: timeout'],
});
assert.equal(audit.complete, false);
assert.equal(audit.metricas.baloesSemTraducao, 1);
assert.equal(audit.metricas.paginasComSemTraducao, 1);
assert.ok(audit.falhas.some(f => /sem tradução/i.test(f)));
assert.ok(audit.falhas.some(f => /Página 9/.test(f)));

const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.ok(manga.includes('detectMangaPageWithVlm'), 'visão ligada no caminho real do mangá');
assert.ok(manga.includes('visionCache'), 'página pronta da visão é guardada p/ Retomar');
assert.ok(basico.includes('mangaAudit'), 'auditoria do mangá chega ao ZIP');
assert.ok(basico.includes('audit.manga'), 'auditoria.json nomeia o mangá');
assert.ok(basico.includes('relatorio-manga'), 'relatório do mangá sai no ZIP');
console.log('manga-visao-auditoria-343 ok');

// Integração comportamental: visão fecha a página, Tesseract nem
// carrega, tradução de texto não regasta e Retomar usa o guardado.
import { makeManga } from '../assets/manga.js';
class FakeCtx {
  constructor(canvas) { this.canvas = canvas; }
  drawImage() {} beginPath() {} moveTo() {} arcTo() {} closePath() {}
  fill() {} fillText() {} fillRect() {} strokeRect() {} save() {} restore() {}
  measureText(t) { return { width: String(t).length * 10 }; }
  getImageData(x, y, w, h) {
    const data = new Uint8ClampedArray(Math.max(4, w * h * 4)).fill(255);
    return { data, width: w, height: h };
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
const visionCacheStore = new Map();
const visionCache = { get: async p => visionCacheStore.get(p) || null,
  set: async (p, v) => visionCacheStore.set(p, v) };
const gradeQcStore = new Map();
const gradeQcCache = { get: async p => gradeQcStore.get(p) || null,
  set: async (p, v) => gradeQcStore.set(p, v) };
const page = { name: 'pagina-001.jpg', blob: new Blob(['x']) };
const out1 = await makeManga([], { pages: [page], pdf: false,
  provider: 'gemini', apiKey: 'chave-falsa', model: 'gemini-3.5-flash-lite',
  sourceLanguage: 'japonês', targetLanguage: 'português brasileiro',
  visionCache, gradeQcCache, _upscaleIaSession: { upscale: async c => ({ canvas: c, ms: 1, tiles: 1 }) },
  vision: { enabled: true, confirmFn: () => true, fetchImpl } });
assert.equal(out1.stats.visionPages, 1);
assert.equal(out1.stats.visionCalls, 2, 'pagina individual + grade seis QC');
assert.equal(out1.stats.aiCalls, 0, 'visão já traduziu: sem segunda chamada de texto');
assert.equal(out1.audit.complete, true);
assert.ok(out1.cbzBytes.length > 0);
const out2 = await makeManga([], { pages: [page], pdf: false,
  provider: 'gemini', apiKey: 'chave-falsa', model: 'gemini-3.5-flash-lite',
  sourceLanguage: 'japonês', targetLanguage: 'português brasileiro',
  visionCache, gradeQcCache, _upscaleIaSession: { upscale: async c => ({ canvas: c, ms: 1, tiles: 1 }) },
  vision: { enabled: true, confirmFn: () => true,
    fetchImpl: async () => { throw new Error('não regastar'); } } });
assert.equal(out2.stats.visionCachedPages, 1);
assert.equal(out2.stats.visionCalls, 0);
console.log('manga-visao-integracao-343 ok');
