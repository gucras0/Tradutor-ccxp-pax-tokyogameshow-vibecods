// 1.1.246 G0 novo (campo 13/12 20:38-21:07): PDF guarani de
// 1 página abria com '?' no lugar do ẽ — fallback de fonte
// silencioso (catch=>null -> Helvetica -> safeText '?').
// Agora: retry, fb= observável no log, render Unicode na thread
// principal e erro honesto em vez de PDF corrompido.
import assert from 'node:assert';
import fs from 'node:fs';
import { exportPdfBook } from '../assets/api.js';
import { sanitizeLogEntry, logEvent } from '../assets/terminal.js';
import { needsUnicodeFont } from '../assets/cdn.js';
assert.equal(needsUnicodeFont('Olá mundo\nsegunda linha\t— “aspas”'), false, 'quebra de linha não pede fonte');
assert.equal(needsUnicodeFont('ok\u1ebd'), true, 'ẽ pede fonte');

const GUARANI = 'Mba\u2019éichapa. Pe ok\u1ebd o\u00ef peve. \u00d1ande reko.';
const project = () => ({ pdfName: 'fixture.pdf', targetLanguage: 'guarani',
  pages: ['Hello world. The blue door is open.'],
  parts: [{ start: 1, end: 1, translation: GUARANI }],
  pageSizes: [{ width: 612, height: 792 }],
  layoutPages: [{ width: 612, height: 792, columns: 1, items: [],
    images: [], boxes: [], fonts: [], fontFiles: [], number: 1 }] });

// 1) Fonte ausente (porta falha_unicode): erro honesto, sem PDF '?'
{
  const p = project(); p.verifyFix = { ok: true };
  await assert.rejects(
    exportPdfBook(p, { pdfLib: await import('pdf-lib'),
      fontkit: { create: () => ({ characterSet: [] }) },
      unicodeFonts: null, pixelEye: false }),
    /Fonte Unicode não carregou \(falha_unicode\)/);
  assert.equal(p.pdfFont.motivo, 'falha_unicode');
  assert.equal(p.pdfFont.solicitado, 1);
}

// 2) Embed falhou (bytes inválidos): erro honesto, fb no pdfReal
{
  const p = project(); p.verifyFix = { ok: true };
  await assert.rejects(
    exportPdfBook(p, { pdfLib: await import('pdf-lib'),
      fontkit: { create: () => { throw new Error('fonte inválida'); } },
      unicodeFonts: { regular: new Uint8Array([1, 2, 3]),
        bold: new Uint8Array([4, 5, 6]) }, pixelEye: false }),
    /não embutiu|não carregou/);
}

// 3) Log fb=: campos sobrevivem à sanitização e aparecem na linha
{
  const e = sanitizeLogEntry('order-proof',
    { pdfBytes: 1225, fbMotivo: 'ok', fbUnicode: 1, fbFontkit: 1, fbEmbutido: 1 });
  assert.equal(e.data.fbMotivo, 'ok');
  assert.equal(e.data.fbEmbutido, 1);
  const line = logEvent('pt', 'order-proof', e.data);
  assert.match(line, /fb=ok fbUnicode=1 fbFontkit=1 fbEmbutido=1/);
  const bad = sanitizeLogEntry('order-proof', { fbMotivo: 'texto do livro' });
  assert.equal(bad.data.fbMotivo, undefined, 'motivo fora do enum não entra');
}

// 4) Código: retry + worker fora do caminho Unicode + cache evicta
{
  const api = fs.readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
  assert.match(api, /tenta2\(loadFontkit\)/);
  assert.match(api, /!unicodeFonts && !hebrewFonts/);
  const cdn = fs.readFileSync(new URL('../assets/cdn.js', import.meta.url), 'utf8');
  assert.match(cdn, /fontCache\.delete\(url\)/);
}
console.log('g0-novo-fonte-unicode-11246 ok');
