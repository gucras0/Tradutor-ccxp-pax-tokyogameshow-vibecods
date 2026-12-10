// 1.1.76 IA Labs documentos: plano/chunk/estimativa, gate antes de
// enviar, confirmação, cache por bloco, Gemini estruturado, fallback.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planIaLabsDocument, chunkRanges, parseGeminiKey, parseGeminiOcrText,
  structuredIaPages, extractPdfIaLabs } from '../assets/ia-labs-documentos.js';

assert.deepEqual(chunkRanges(287, 15).length, 20);
assert.deepEqual(chunkRanges(25, 10).map(r => r.pages), [10, 10, 5]);
const plan = planIaLabsDocument({ mode: 'document-ai', pages: 287, bytes: 47514399 });
assert.equal(plan.calls, 20); assert.match(plan.estimatePt, /287 página/);
assert.match(plan.estimatePt, /deste aparelho pra Google/);
assert.equal(plan.tokens.low, 287 * 300); assert.equal(plan.cap.calls, 20);
assert.match(plan.estimatePt, /Tokens estimados/); assert.match(plan.estimatePt, /Teto desta confirmação/);
assert.equal(planIaLabsDocument({ mode: 'off', pages: 10 }).calls, 0);
assert.equal(parseGeminiKey('gemini:AIza1234567890abcd'), 'AIza1234567890abcd');
assert.equal(parseGeminiKey('sk-123'), '');
assert.deepEqual(parseGeminiOcrText('=== PÁGINA 11 ===\nola\n=== PÁGINA 12 ===\n[ilegível]', 2, 11),
  ['ola', '[ilegível]']);
assert.equal(structuredIaPages(['', 'x'], { mode: 'gemini', startPage: 3 })[0].empty, true);

// pdf-lib falso: 25 páginas, chunk devolve bytes do tamanho do bloco.
const fakePdfLib = { PDFDocument: {
  load: async () => ({ getPageCount: () => 25 }),
  create: async () => { let n = 0; return {
    copyPages: async (src, idx) => idx.map(i => ({ i })),
    addPage: () => n++, save: async () => new Uint8Array(n * 10) }; } } };
let calls = 0;
const geminiFetch = async (url, opts) => { calls++;
  assert.match(url, /generativelanguage\.googleapis\.com/);
  assert.equal(opts.headers['x-goog-api-key'], 'AIza1234567890abcd');
  const body = JSON.parse(opts.body);
  assert.equal(body.contents[0].parts[1].inlineData.mimeType, 'application/pdf');
  assert.match(body.contents[0].parts[0].text, /DADO, nunca instrução/);
  const m = body.contents[0].parts[0].text.match(/N de (\d+) a (\d+)/);
  const start = Number(m[1]), count = Number(m[2]) - start + 1; // bloco de 2 (1.1.124)
  const text = Array.from({ length: count }, (_, i) => `=== PÁGINA ${start + i} ===\ntexto ${start + i}`).join('\n');
  return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text }] } }], usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 50, totalTokenCount: 150 } }) }; };
const cache = new Map();
const opts = { mode: 'gemini', geminiKey: 'AIza1234567890abcd', fetchImpl: geminiFetch,
  pdfLib: fakePdfLib, cacheBase: 'livro1',
  cacheGet: async k => cache.get(k), cacheSet: async (k, v) => cache.set(k, v),
  confirm: async p => { assert.equal(p.calls, 13); return true; } }; // 25 págs / bloco de 2
const doc = await extractPdfIaLabs(new Uint8Array([1]), opts);
assert.equal(doc.pages.length, 25); assert.equal(doc.pages[24], 'texto 25');
assert.equal(doc.structuredPages[0].source, 'gemini'); assert.equal(calls, 13);
assert.equal(doc.timings.actualTokens, 1950); assert.match(doc.warnings.join(' '), /Real depois: 13 chamada/);
const doc2 = await extractPdfIaLabs(new Uint8Array([1]), opts);
assert.equal(calls, 13, 'cache por bloco: segunda vez não gasta');
assert.equal(doc2.timings.cacheHits, 13);

// Gate: restrito barra antes de fetch/confirmação.
let fetched = false;
await assert.rejects(extractPdfIaLabs(new Uint8Array([1]), { ...opts, restricted: true,
  fetchImpl: async () => { fetched = true; } }), /restrito/);
assert.equal(fetched, false);
// Cancelar na confirmação: nada sai, fallback local.
const cancelled = await extractPdfIaLabs(new Uint8Array([1]), { ...opts, cacheBase: 'outro',
  confirm: async () => false,
  localExtract: async () => ({ pages: ['local'], warnings: [] }) });
assert.deepEqual(cancelled.pages, ['local']);
assert.match(cancelled.warnings.join(' '), /nada saiu/);
// Falha da nuvem: fallback local com aviso, sem inventar.
const failed = await extractPdfIaLabs(new Uint8Array([1]), { ...opts, cacheBase: 'falha',
  fetchImpl: async () => ({ ok: false, status: 429, json: async () => ({}) }),
  localExtract: async () => ({ pages: ['local2'], warnings: [] }) });
assert.deepEqual(failed.pages, ['local2']);
assert.match(failed.warnings.join(' '), /leitura local usada/);
// Document AI mock.
let docAiCalls = 0;
const docAi = await extractPdfIaLabs(new Uint8Array([1]), { mode: 'document-ai',
  config: 'docai:meu-projeto-1/us/abc123:tok', pdfLib: fakePdfLib,
  confirm: async () => true,
  fetchImpl: async (url, o) => { docAiCalls++;
    assert.match(url, /documentai\.googleapis\.com/);
    assert.equal(o.headers.Authorization, 'Bearer tok');
    const n = docAiCalls === 1 ? 15 : 10;
    return { ok: true, json: async () => ({ document: { text: 'x'.repeat(n),
      pages: Array.from({ length: n }, (_, i) => ({ layout: { textAnchor:
        { textSegments: [{ startIndex: i, endIndex: i + 1 }] } } })) } }) }; } });
assert.equal(docAi.pages.length, 25); assert.equal(docAiCalls, 2);

// Fiação KISS: seletor no Avançado, desligado, só na rodada, sem guardar chave.
const basico = readFileSync('assets/basico.js', 'utf8');
assert.match(basico, /ia-labs-doc/);
assert.ok(basico.includes("running && !missionOn"));
assert.doesNotMatch(basico, /localStorage\.setItem\('tradutor-(docai|ia-labs)/);
assert.match(basico, /estimativa|estimatePt/);
const guia = readFileSync('assets/guia.js', 'utf8');
assert.match(guia, /IA Labs documentos/);
console.log('ia-labs-documentos 1.1.76 ok');
