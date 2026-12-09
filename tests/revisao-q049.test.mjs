import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { createPdfPreviewRenderer } from '../assets/basico.js';

// Q-049: corrida de render no mesmo canvas + open() duplicado na
// prévia. Mock de PDF.js: render lento cancelável, getDocument contado.
const tick = () => new Promise(r => setTimeout(r, 5));
function mockPdfJs({ failBlob = false } = {}) {
  const state = { getDocument: 0, renders: 0, concurrent: 0, maxConcurrent: 0,
    cancelled: 0, destroyed: 0, urls: [] };
  const pdfjs = { getDocument(opts) {
    state.getDocument++; state.urls.push(opts.url || null);
    if (failBlob && opts.url)
      return { promise: Promise.reject(new Error('blob falhou')) };
    const doc = { numPages: 10, async destroy() { state.destroyed++; },
      async getPage(n) { await tick();
        return { getViewport: ({ scale }) => ({ width: 600 * scale, height: 800 * scale }),
          cleanup() {},
          render() { state.renders++; state.concurrent++;
            state.maxConcurrent = Math.max(state.maxConcurrent, state.concurrent);
            let reject; const promise = new Promise((res, rej) => { reject = rej;
              setTimeout(() => { state.concurrent--; res(); }, 25); });
            return { promise, cancel() { state.cancelled++; state.concurrent--;
              const e = new Error('cancelado'); e.name = 'RenderingCancelledException';
              reject(e); } }; } }; } };
    return { promise: (async () => { await tick(); return doc; })() };
  } };
  return { state, loadPdfJsFn: async () => pdfjs };
}
const canvas = () => ({ width: 0, height: 0, getContext: () => ({}) });
const file = new Blob(['%PDF-fake'], { type: 'application/pdf' });

// Duas show() antes do open resolver: UM getDocument, sem render
// concorrente, a vencida devolve false, a última pinta (true).
{
  const { state, loadPdfJsFn } = mockPdfJs();
  const r = createPdfPreviewRenderer(file, { loadPdfJsFn });
  const c = canvas();
  const [a, b] = await Promise.all([r.show(1, c), r.show(9, c)]);
  assert.equal(state.getDocument, 1, 'open memoizado: um documento só');
  assert.equal(a, false, 'chamada vencida não pinta');
  assert.equal(b, true, 'última página pinta');
  assert.equal(state.maxConcurrent, 1, 'nunca dois render no mesmo canvas');
  assert.ok(c.width > 0 && c.width <= 1200);
  await r.close();
  assert.equal(state.destroyed, 1);
}

// Troca de página no meio do render: cancela o anterior, não rejeita
// pra fora (antes o catch escondia a página pelo resto da tradução).
{
  const { state, loadPdfJsFn } = mockPdfJs();
  const r = createPdfPreviewRenderer(file, { loadPdfJsFn });
  const c = canvas();
  const first = r.show(1, c);
  await tick(); await tick(); await tick(); // render da p.1 rodando
  const second = r.show(9, c);
  assert.equal(await first, false, 'render cancelado devolve false, sem throw');
  assert.equal(await second, true);
  assert.ok(state.cancelled >= 1, 'renderTask anterior cancelado');
  assert.equal(state.maxConcurrent, 1);
  await r.close();
}

// Blob falha: URL revogada e cai pro arrayBuffer (sem vazar blob:).
{
  const { state, loadPdfJsFn } = mockPdfJs({ failBlob: true });
  const revoked = [];
  const orig = URL.revokeObjectURL;
  URL.revokeObjectURL = u => { revoked.push(u); };
  try {
    const r = createPdfPreviewRenderer(file, { loadPdfJsFn });
    assert.equal(await r.show(2, canvas()), true);
    assert.equal(state.getDocument, 2, 'blob falhou, tentou data');
    assert.equal(revoked.length, 1, 'blob: revogada na falha');
    await r.close();
  } finally { URL.revokeObjectURL = orig; }
}

// close() no meio: show devolve false, documento destruído.
{
  const { state, loadPdfJsFn } = mockPdfJs();
  const r = createPdfPreviewRenderer(file, { loadPdfJsFn });
  const pending = r.show(3, canvas());
  await r.close();
  assert.equal(await pending, false);
  assert.ok(state.destroyed >= 1);
}

// Fiação: paint só desesconde em ok, falha zera shownPage (tenta de
// novo), setFile(null) zera o canvas.
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
// 1.1.55: paint virou paintPage com estado dito — ok desesconde,
// falha esconde o canvas mas MOSTRA o motivo (nunca branco calado).
assert.match(basico, /shownPage = page; failedPage = 0; pageWrap\.hidden = false;/);
assert.match(basico, /pageWrap\.hidden = true; region\.hidden = true;\n\s+setPageState\('falhou'/);
assert.match(basico, /if \(!file\) \{ canvas\.width = canvas\.height = 0;/);
assert.match(basico, /openPromise \?\?=/);
assert.match(basico, /RenderingCancelledException/);

console.log('revisao-q049 ok');
