// 1.1.202 Frente OCR (Gustavo: resolver OCR antes): mock sem rede.
// Vermelho antes: página sem texto re-OCR a cada Retomar (cache só
// guardava texto), branco gastava recognize, preprocesso ordenava
// milhões de pixels e copiava canvas do mesmo tamanho.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ocrPagesWith, enhancePixels, sharpenPixels, enhanceAndSharpenPixels, OCR_EMPTY_CACHE } from '../assets/manga.js';

// 1) Página ilustração (0 chars) entra no cache: 2ª rodada 0 recognize.
{
  const store = new Map();
  const cache = { get: async p => store.get(p) ?? null, set: async (p, t) => store.set(p, t) };
  let recognizes = 0;
  const run = () => ocrPagesWith([7], {
    ocrCache: cache,
    renderPage: async () => ({ width: 10, height: 10, ocrDensity: 0.4 }),
    recognize: async () => { recognizes++; return { text: '', confidence: 12 }; }
  });
  const [a] = await run();
  assert.equal(a.text, '');
  assert.equal(a.classificacao, 'ilustracao_ou_baixa_confianca');
  assert.ok(String(store.get(7)).startsWith(OCR_EMPTY_CACHE), 'sem-texto concluído tem que ir pro cache');
  const [b] = await run();
  assert.equal(recognizes, 1, 'Retomar não pode re-OCR página sem texto já concluída');
  assert.equal(b.cached, true);
  assert.equal(b.text, '', 'sentinela nunca vaza como texto do livro');
  assert.equal(b.classificacao, 'ilustracao_ou_baixa_confianca');
}
// 2) Falha/timeout NÃO entra no cache (tenta de novo depois).
{
  const store = new Map();
  const cache = { get: async p => store.get(p) ?? null, set: async (p, t) => store.set(p, t) };
  const [r] = await ocrPagesWith([9], {
    ocrCache: cache,
    renderPage: async () => ({ width: 10, height: 10, ocrDensity: 0.4 }),
    recognize: async () => { throw Object.assign(new Error('travou'), { code: 'ocr-timeout' }); }
  });
  assert.equal(r.classificacao, 'falha_ocr');
  assert.equal(store.has(9), false, 'falha não pode virar cache de sem-texto');
}
// 3) Branco amostrado (densidade 0) nem chama recognize.
{
  let recognizes = 0;
  const store = new Map();
  const [r] = await ocrPagesWith([3], {
    ocrCache: { get: async p => store.get(p) ?? null, set: async (p, t) => store.set(p, t) },
    renderPage: async () => ({ width: 10, height: 10, ocrDensity: 0 }),
    recognize: async () => { recognizes++; return { text: 'não devia' }; }
  });
  assert.equal(recognizes, 0, 'página em branco não gasta recognize');
  assert.equal(r.classificacao, 'branco_provavel');
  assert.ok(String(store.get(3)).startsWith(OCR_EMPTY_CACHE));
}
// 4) Página com texto segue normal e cacheia o texto.
{
  const store = new Map();
  const [r] = await ocrPagesWith([5], {
    ocrCache: { get: async p => store.get(p) ?? null, set: async (p, t) => store.set(p, t) },
    renderPage: async () => ({ width: 10, height: 10, ocrDensity: 0.08 }),
    recognize: async () => ({ text: 'texto da página 5', confidence: 90 })
  });
  assert.equal(r.text, 'texto da página 5');
  assert.equal(store.get(5), 'texto da página 5');
}
// 5) Preprocesso fundido = pipeline antigo, pixel a pixel (<=1 nível).
{
  const W = 320, H = 414;
  const make = () => {
    const d = new Uint8ClampedArray(W * H * 4);
    for (let i = 0; i < W * H; i++) {
      const v = (i * 2654435761 >>> 8) % 256;
      d[i * 4] = v; d[i * 4 + 1] = (v * 7) % 256; d[i * 4 + 2] = (v * 13) % 256; d[i * 4 + 3] = 255;
    }
    return d;
  };
  const oldPipe = sharpenPixels(enhancePixels(make()), W, H);
  const newPipe = enhanceAndSharpenPixels(make(), W, H);
  let maxDiff = 0;
  for (let i = 0; i < oldPipe.length; i++) maxDiff = Math.max(maxDiff, Math.abs(oldPipe[i] - newPipe[i]));
  assert.ok(maxDiff <= 1, `preprocesso fundido divergiu ${maxDiff} níveis`);
  // página quase branca e quase preta também
  for (const base of [250, 5]) {
    const mk = () => { const d = new Uint8ClampedArray(W * H * 4);
      for (let i = 0; i < W * H; i++) { const v = base + (i % 5) - 2;
        d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; } return d; };
    const a = sharpenPixels(enhancePixels(mk()), W, H);
    const b = enhanceAndSharpenPixels(mk(), W, H);
    let md = 0; for (let i = 0; i < a.length; i++) md = Math.max(md, Math.abs(a[i] - b[i]));
    assert.ok(md <= 1, `base ${base}: divergiu ${md}`);
  }
}
// 6) Código: sem sort de milhões de pixels, sem canvas duplicado no scan.
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.ok(!/Float32Array\.from\(gray\)\.sort\(\)/.test(manga), 'sort de pixels tem que sair');
assert.match(manga, /inPlace/, 'scan reaproveita o canvas renderizado');
console.log('ocr-rapido-11201 ok');
// 7) Ticket #69: Parar durante OCR não chama recognize em worker
// encerrado (erro postMessage de null) e sai como aborted limpo.
{
  const ac = new AbortController();
  let recognizes = 0;
  await assert.rejects(ocrPagesWith([117], {
    signal: ac.signal,
    renderPage: async () => { ac.abort(); return { width: 10, height: 10, ocrDensity: 0.2 }; },
    recognize: async () => { recognizes++; throw new TypeError("Cannot read properties of null (reading 'postMessage')"); }
  }), e => e.code === 'aborted');
  assert.equal(recognizes, 0, 'abortado no render não toca no worker encerrado');
}
{
  const ac = new AbortController();
  await assert.rejects(ocrPagesWith([117], {
    signal: ac.signal,
    renderPage: async () => ({ width: 10, height: 10, ocrDensity: 0.2 }),
    recognize: async () => { ac.abort(); throw new TypeError("Cannot read properties of null (reading 'postMessage')"); }
  }), e => e.code === 'aborted', 'postMessage pós-Parar vira aborted, não erro de página');
}
console.log('ticket69 parar-ocr ok');
