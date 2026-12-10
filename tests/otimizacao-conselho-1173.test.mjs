// 1.1.76: conselho de otimização conferido contra o código.
// Já existia: getTextContent sem render no texto, worker PDF.js,
// chunks ~16k chars, 4 partes em paralelo, streaming SSE, progresso
// real, original+tradução na prévia, Gemini visão no IA Labs.
// Faltava: blocos IA Labs em paralelo (eram sequenciais).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { extractPdfIaLabs, IA_LABS_PARALLEL } from '../assets/ia-labs-documentos.js';

assert.equal(IA_LABS_PARALLEL, 3);
const api = readFileSync('assets/api.js', 'utf8');
assert.match(api, /page\.getTextContent\(\)/);
assert.match(api, /streamGenerateContent\?alt=sse/);
assert.match(api, /PART_CHAR_BUDGET = 16000/);
const cdn = readFileSync('assets/cdn.js', 'utf8');
assert.match(cdn, /GlobalWorkerOptions\.workerSrc/);
const basico = readFileSync('assets/basico.js', 'utf8');
assert.match(basico, /speedPlan.*providerFastProfile/);
assert.match(basico, /vm-src/); // original ao lado da tradução na prévia

const fakePdfLib = { PDFDocument: {
  load: async () => ({ getPageCount: () => 40 }),
  create: async () => { let n = 0; return {
    copyPages: async (src, idx) => idx.map(i => ({ i })),
    addPage: () => n++, save: async () => new Uint8Array(n * 10) }; } } };
let inflight = 0, maxInflight = 0, calls = 0;
const fetchImpl = async (url, opts) => {
  calls++; inflight++; maxInflight = Math.max(maxInflight, inflight);
  const body = JSON.parse(opts.body);
  const m = body.contents[0].parts[0].text.match(/N de (\d+) a (\d+)/);
  const start = Number(m[1]), count = Number(m[2]) - start + 1;
  // Bloco posterior responde antes: ordem final não pode quebrar.
  await new Promise(r => setTimeout(r, (50 - start)));
  inflight--;
  const text = Array.from({ length: count }, (_, i) =>
    `=== PÁGINA ${start + i} ===\ntexto ${start + i}`).join('\n');
  return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text }] } }],
    usageMetadata: { totalTokenCount: 10 } }) };
};
const progress = [];
const doc = await extractPdfIaLabs(new Uint8Array([1]), { mode: 'gemini',
  geminiKey: 'AIzaTESTE1234567890', fetchImpl, pdfLib: fakePdfLib,
  confirm: async p => p.calls === 20, // bloco de 2 páginas (campo 1.1.122)
  onProgress: p => progress.push(p.page) });
assert.equal(calls, 20);
assert.ok(maxInflight > 1 && maxInflight <= 3, `paralelo limitado: ${maxInflight}`);
assert.equal(doc.pages.length, 40);
assert.equal(doc.pages[0], 'texto 1');
assert.equal(doc.pages[39], 'texto 40');
assert.equal(progress.at(-1), 40);
assert.ok(progress.every((v, i) => i === 0 || v > progress[i - 1]), 'progresso real crescente');
console.log('otimizacao-conselho 1.1.76 ok');
