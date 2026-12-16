// Campo moto g15 (ticket #52, mem=4): 1.1.148 ligou 2 workers
// Tesseract a 2400px + PDF inteiro em RAM e barra presa 16–18%.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { automaticOcrRoute, translateBasic } from '../assets/basico.js';
import {
  ocrWorkerLimitForDevice, ocrRenderWidthForDevice, ocrPagesWith, parseOcrCacheValue,
} from '../assets/manga.js';

assert.equal(ocrWorkerLimitForDevice('Mozilla/5.0 (Linux; Android 15; moto g15)', 4, 81), 1);
assert.equal(ocrWorkerLimitForDevice('Mozilla/5.0 (Linux; Android 15)', 8, 81), 2);
assert.equal(ocrWorkerLimitForDevice('Mozilla/5.0 (X11; Linux x86_64)', 4, 81), 1); // #54 modo desktop
assert.equal(ocrWorkerLimitForDevice('Mozilla/5.0 (Linux; Android 15)', 8, 3), 1);
assert.equal(ocrRenderWidthForDevice('Mozilla/5.0 (Linux; Android 15; moto g15)'), 1600);
assert.equal(ocrRenderWidthForDevice('Mozilla/5.0 (X11; Linux x86_64)', 8), 2000);
assert.equal(ocrRenderWidthForDevice('Mozilla/5.0 (X11; Linux x86_64)', 4), 1600); // #54

assert.equal(automaticOcrRoute({ scannedMajority: true, candidates: 81, hasGeminiKey: true, ocrLocal: true }), 'ia-labs');
assert.equal(automaticOcrRoute({ scannedMajority: true, candidates: 81, hasGeminiKey: true, restricted: true }), 'local');
assert.equal(automaticOcrRoute({ scannedMajority: true, candidates: 81, hasGeminiKey: true, mission: true }), 'local');

// Barra do scan 16→45% e tradução não volta pra 18% depois.
const bars = [];
const pages = Array.from({ length: 10 }, () => '');
const api = {
  extractPdfDocument: async () => ({ pages: [...pages], layoutPages: [], pageSizes: [] }),
  scannedPageNumbers: p => p.map((_, i) => i + 1),
  wholePageOcrPageNumbers: p => p.map((_, i) => i + 1),
  mergeOcrPages: (pagesIn, results) => ({
    pages: pagesIn.map((t, i) => results.find(r => r.page === i + 1)?.text || t),
    ocrPages: results.map(r => r.page), failed: [],
  }),
  createProject: ({ pages: ps }) => ({ pages: ps, parts: [{ start: 1, end: 10, source: ps.join('\n'), translation: '' }] }),
  automateTranslation: async p => { p.parts[0].translation = 'Traduzido ok.'; },
};
await translateBasic(api, { book: { name: 'D6.pdf' }, key: '', language: 'português brasileiro', glossary: [], ocrLocal: true, deferPdf: true }, {
  onStage: (_s, pct) => { if (Number.isFinite(pct)) bars.push(pct); },
  ocrPagesFn: async (_b, opts) => {
    const out = [];
    for (const n of opts.pageNumbers) {
      opts.onProgress?.({ done: out.length, total: opts.pageNumbers.length, page: n, etaMs: 0 });
      out.push({ page: n, text: 'Texto da pagina ' + n + '. '.repeat(15) });
      opts.onProgress?.({ done: out.length, total: opts.pageNumbers.length, page: n, etaMs: (opts.pageNumbers.length - out.length) * 5000 });
    }
    return out;
  },
});
assert.ok(Math.max(...bars) >= 45, 'barra do scan sobe ate 45%, deu: ' + Math.max(...bars));
const afterScan = bars.slice(bars.indexOf(45));
assert.ok(afterScan.every(p => p >= 45), 'barra nao volta depois do scan: ' + afterScan.join(','));

// Checkpoint: página salva não relê; pronta grava na hora.
const cacheMap = new Map([[1, 'Pagina 1 ja salva no cache']]);
const rendered = [];
const res = await ocrPagesWith([1, 2], {
  ocrCache: { get: async p => cacheMap.get(p) || null, set: async (p, t) => cacheMap.set(p, t) },
  renderPage: async p => { rendered.push(p); return { width: 10, height: 10 }; },
  recognize: async (_img, p) => ({ text: 'Reconhecida p.' + p, confidence: 90 }),
});
assert.deepEqual(rendered, [2]);
assert.equal(parseOcrCacheValue(cacheMap.get(2)).text, 'Reconhecida p.2', 'cache guarda texto+linhas (LIC-292)');
assert.equal(res[0].cached, true);

// runOne passa ocrCache IDB por jobKey+página (Missão: null) e o
// scan lê Blob por objectURL/range, sem duplicar o PDF em RAM.
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /ocrCache: missionOn \? null : wrapOcrCacheWithStats\(\{/);
assert.match(basico, /'ocr-local:' \+ jobKey \+ ':' \+ page/);
assert.match(basico, /ocrLocal: autoOcr/);
const ocrRota = readFileSync(new URL('../assets/ocr-rota.js', import.meta.url), 'utf8'); // 1.1.150 extraído
assert.match(ocrRota, /IA Labs indisponível — lendo no aparelho/);
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(manga, /URL\.createObjectURL\(input\)/);
assert.match(manga, /rangeChunkSize: 1048576/);
assert.match(manga, /URL\.revokeObjectURL\(objUrl\)/);
console.log('scan-moto-g15-11149 ok');
