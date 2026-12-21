import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { detectMangaPageWithVlm, visionRetryWaitMs } from '../assets/vlm-layout.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
// Ticket #160 (v447): visao pagina 3/4 levou 202s e pagina 4/4
// ficou pendurada sem limite; usuario parou. Fetch de visao sem
// timeout = espera infinita. Limite por tentativa + 1 retry girando
// chave; depois segunda chance/OCR reserva, guardado intacto.
const entry = { provider: 'gemini', apiKey: 'chave-teste', model: 'gemini-3.5-flash-lite' };
const page = { pageNumber: 4, base64: 'AAAA', mimeType: 'image/jpeg', width: 768, height: 1024 };
const hangFetch = (url, opts) => new Promise((_, reject) => {
  opts.signal?.addEventListener('abort', () =>
    reject(Object.assign(new Error('aborted'), { name: 'AbortError' })));
});
const t0 = Date.now();
const err = await Promise.race([
  detectMangaPageWithVlm(page, entry, { fetchImpl: hangFetch, timeoutMs: 60, llmFeedback: false })
    .then(() => null, e => e),
  new Promise(r => setTimeout(() => r(new Error('teste pendurou')), 3000)),
]);
ok(err && err.code === 'vision-timeout', `timeout nomeado (veio ${err?.code || err?.message})`);
ok(Date.now() - t0 < 2000, 'timeout corta rapido, nao espera infinito');
// um retry girando chave; depois para (sem retry infinito de 60s)
ok(visionRetryWaitMs({ code: 'vision-timeout' }, 0) != null, 'timeout tem 1 retry');
ok(visionRetryWaitMs({ code: 'vision-timeout' }, 1) == null, 'timeout nao repete infinito');
// Parar do usuario continua Parar, nao vira timeout
const ctrl = new AbortController();
const pAbort = detectMangaPageWithVlm(page, entry,
  { fetchImpl: hangFetch, timeoutMs: 60000, signal: ctrl.signal, llmFeedback: false })
  .then(() => null, e => e);
setTimeout(() => ctrl.abort(), 30);
const errAbort = await pAbort;
ok(errAbort && errAbort.code !== 'vision-timeout', 'Parar do usuario nao vira timeout');
// resposta rapida normal nao e cortada
const fastFetch = async () => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify({ bubbles: [{ text: 'こんにちは', translation: 'Ola', type: 'fala', x: 100, y: 100, w: 200, h: 120, confidence: 0.9 }] }) }] } }] }) });
const res = await detectMangaPageWithVlm(page, entry,
  { fetchImpl: fastFetch, timeoutMs: 60000, llmFeedback: false, targetLanguage: 'português brasileiro' });
ok(res.bubbles.length === 1, 'visao rapida segue normal');
const manga = readFileSync('assets/manga.js', 'utf8');
ok(manga.includes('visionTimeouts'), 'timeout de visao contado na auditoria');
console.log(`ticket160-448 ${n}/${n}`);
