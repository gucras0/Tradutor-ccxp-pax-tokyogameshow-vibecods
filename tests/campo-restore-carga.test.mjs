import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { glossaryFromTraining, glossaryWithSaved, trainingCacheKey } from '../assets/basico.js';
import * as api from '../assets/api.js';
// Campo 1.1.33: diálogo ambas 0 termos, 1 referência salva ~107MB.
test('CSP connect-src blob: PDF.js lê em faixas sem copiar p/ RAM', () => {
  const idx = readFileSync('index.html','utf8');
  assert.match(idx, /connect-src https: blob:/);
});
test('restore: glossário guardado não some se releitura der 0', () => {
  const saved = [{original:'action',translation:'',definition:'task'}];
  assert.equal(glossaryWithSaved([], saved), saved);
  assert.equal(glossaryWithSaved([{original:'x',translation:'y'}], saved).length, 1);
  assert.match(trainingCacheKey({name:'a.pdf',size:10,lastModified:2}), /^carga:a\.pdf\|10\|2$/);
  const src = readFileSync('assets/basico.js','utf8');
  assert.match(src, /trainingCacheKey\(f\)/); assert.match(src, /já lida antes/);
});
test('amostra meio+fim antes de declarar escaneado', async () => {
  // Frente escaneada (25 pp vazias), Lexicon no fim: não é scan.
  const calls = [];
  const mock = { ...api, extractPdfDocument: async (file, opts) => {
    calls.push(opts.pageNumbers || 'full');
    const total = 100;
    const pages = opts.pageNumbers || Array.from({length:total},(_,i)=>i+1);
    for (const n of pages) {
      const text = n > 90 ? 'Lexicon\naction: A task that takes all of a character time and attention here.\nadvantage: A character trait such as Health measured in dots here.\n' : '';
      if (opts.onPage?.(text, n, total) === false) break;
    }
    return { pages: [] };
  }};
  const terms = await glossaryFromTraining(mock, { name:'livro.pdf', size:1 }, ()=>{});
  assert.ok(calls.some(c => Array.isArray(c)), 'amostrou páginas do fim');
  assert.ok(terms.length >= 2, terms.length);
  assert.equal(terms.trainingScan.scanned, false);
});
test('scan de verdade continua scan', async () => {
  const mock = { ...api, extractPdfDocument: async (file, opts) => {
    const pages = opts.pageNumbers || Array.from({length:100},(_,i)=>i+1);
    for (const n of pages) if (opts.onPage?.('', n, 100) === false) break;
    return { pages: [] };
  }};
  const terms = await glossaryFromTraining(mock, { name:'scan.pdf', size:1 }, ()=>{});
  assert.equal(terms.length, 0); assert.equal(terms.trainingScan.scanned, true);
});
test('cache envenenado 0 termos não vale: relê (OCR retry funciona)', async () => {
  const { usableCachedTraining, trainingScanWarning } = await import('../assets/basico.js');
  assert.equal(usableCachedTraining({terms:[],scan:{scanned:true}}), null);
  assert.equal(usableCachedTraining(null), null);
  assert.equal(usableCachedTraining({terms:[{original:'a'}],scan:null}).length, 1);
  const src = readFileSync('assets/basico.js','utf8');
  assert.match(src, /if \(terms\.length \|\| !terms\.trainingScan\?\.scanned\) idbOp\('readwrite'.*trainingCacheKey/);
  assert.match(trainingScanWarning(['a.pdf','b.pdf'],{lang:'en'}), /files .* are scanned/);
});
