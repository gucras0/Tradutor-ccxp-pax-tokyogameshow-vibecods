import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { glossaryFromTraining } from '../assets/basico.js';
import * as api from '../assets/api.js';
// Q-032: translateBasic não repassava ocrLocal/signal à carga.
test('translateBasic repassa ocrLocal/signal/ocrFn', () => {
  const src = readFileSync('assets/basico.js','utf8');
  assert.match(src, /glossaryFromTraining\(api, training, s => onStage\(s, progressBase\), \{ ocrLocal: autoOcr, signal, ocrFn: hooks\.ocrFn \}\)/);
});
test('carga escaneada com ocrLocal chama ocrFn; sem, não chama', async () => {
  const mock = { ...api, extractPdfDocument: async (file, opts) => {
    const pages = opts.pageNumbers || Array.from({length:50},(_,i)=>i+1);
    for (const n of pages) if (opts.onPage?.('', n, 50) === false) break;
    return { pages: [] };
  }};
  let calls = 0;
  const ocrFn = async () => { calls++; return [{page:50, text:'Lexicon\naction: A task that takes all of a character time and attention here.\n'}]; };
  const on = await glossaryFromTraining(mock, {name:'scan.pdf',size:1}, ()=>{}, {ocrLocal:true, ocrFn});
  assert.equal(calls, 1); assert.ok(on.length >= 1);
  const off = await glossaryFromTraining(mock, {name:'scan.pdf',size:1}, ()=>{}, {ocrLocal:false, ocrFn});
  assert.equal(calls, 1); assert.equal(off.length, 0);
});
