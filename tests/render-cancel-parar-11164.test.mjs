import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { renderPdfPage } from '../assets/manga.js';

// 1.1.173: Parar cancela o renderTask do PDF.js (antes só terminava o
// worker Tesseract; o render seguia até o fim da página).
const canvas = { width: 100, height: 100, getContext: () => ({}) };

// Abort durante o render chama task.cancel() e vira erro 'aborted'.
{
  const ctrl = new AbortController();
  let cancelled = false;
  const page = { render: () => ({
    promise: new Promise((_, reject) => setTimeout(() => {
      const e = new Error('cancelled'); e.name = 'RenderingCancelledException'; reject(e);
    }, 20)),
    cancel: () => { cancelled = true; },
  }) };
  const p = renderPdfPage(page, canvas, {}, ctrl.signal);
  ctrl.abort();
  await assert.rejects(p, e => e.code === 'aborted');
  assert.equal(cancelled, true, 'abort chamou renderTask.cancel()');
}
// Já abortado antes: nem começa o render.
{
  const ctrl = new AbortController(); ctrl.abort();
  let started = false;
  const page = { render: () => { started = true; return { promise: Promise.resolve(), cancel() {} }; } };
  await assert.rejects(renderPdfPage(page, canvas, {}, ctrl.signal), e => e.code === 'aborted');
  assert.equal(started, false);
}
// Render normal resolve; erro real do PDF.js não vira 'aborted'.
{
  const page = { render: () => ({ promise: Promise.resolve(), cancel() {} }) };
  await renderPdfPage(page, canvas, {}, undefined);
  const bad = { render: () => ({ promise: Promise.reject(new Error('boom')), cancel() {} }) };
  await assert.rejects(renderPdfPage(bad, canvas, {}, undefined), /boom/);
}
// Código real usa o helper nos dois renders do manga.js (OCR + mangá).
const src = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.equal((src.match(/await renderPdfPage\(page, canvas, viewport, signal\)/g) || []).length, 2);
assert.doesNotMatch(src, /await page\.render\(/);
console.log('render-cancel-parar-11164 ok');
