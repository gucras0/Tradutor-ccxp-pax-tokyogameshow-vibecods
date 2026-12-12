import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { ocrPagesWith, withOcrTimeout, OCR_PAGE_TIMEOUT_MS } from '../assets/manga.js';

// 1.1.174 scanner travando: reconhecer/renderizar sem limite prendia o
// livro; Parar podia não soltar recognize pendente.
assert.equal(OCR_PAGE_TIMEOUT_MS, 60000);
const never = () => new Promise(() => {});
// Página travada no reconhecer: falha honesta, próxima página segue.
{
  const r = await ocrPagesWith([7, 8], {
    renderPage: async () => ({ width: 10, height: 10 }),
    recognize: async (img, page) => page === 7 ? never() : { text: 'ok', confidence: 90 },
    recognizeTimeoutMs: 30, renderTimeoutMs: 1000,
  });
  assert.equal(r[0].text, ''); assert.equal(r[0].code, 'ocr-timeout');
  assert.match(r[0].error, /passou de/);
  assert.equal(r[1].text, 'ok');
}
// Render travado também não prende o livro.
{
  const r = await ocrPagesWith([1, 2], {
    renderPage: async page => page === 1 ? never() : ({ width: 10, height: 10 }),
    recognize: async () => ({ text: 'ok', confidence: 90 }),
    recognizeTimeoutMs: 1000, renderTimeoutMs: 30,
  });
  assert.equal(r[0].code, 'ocr-timeout'); assert.equal(r[1].text, 'ok');
}
// Parar solta na hora mesmo se recognize nunca responder.
{
  const ctrl = new AbortController();
  const p = ocrPagesWith([1], {
    renderPage: async () => ({ width: 10, height: 10 }),
    recognize: never, signal: ctrl.signal, recognizeTimeoutMs: 60000,
  });
  setTimeout(() => ctrl.abort(), 20);
  await assert.rejects(p, e => e.code === 'aborted');
}
// withOcrTimeout: sucesso e erro real passam intactos.
assert.equal(await withOcrTimeout(Promise.resolve(3), 1000, null), 3);
await assert.rejects(withOcrTimeout(Promise.reject(new Error('boom')), 1000, null), /boom/);
// Worker travado é encerrado e reposto no caminho real.
const src = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(src, /error\?\.code === 'ocr-timeout'[\s\S]*workers\[slot\] = null[\s\S]*old\?\.terminate[\s\S]*workers\[slot\] = await makeWorker\(\)/, '1.1.203 errata: slot zera antes de recriar');
assert.match(src, /Carregar o motor OCR/);
console.log('scanner-timeout-11169 ok');
