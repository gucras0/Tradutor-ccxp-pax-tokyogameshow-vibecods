// 1.1.62 campo: livro de 287 págs. lento na extração/auto-referência
// (ticket #12, último suspiro extract 6/287). Cortes medidos em
// chamadas: lista de operadores 2x->1x por página, fonte conhecida
// não relê, fontes novas em paralelo, respiro por tempo.
// + Document AI opcional (opt-in, desligado, token não guardado).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { extractPageArt, extractPageFonts, parseDocumentAiConfig,
  documentAiEndpoint, documentAiPages, extractPdfDocumentAi } from '../assets/api.js';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

// arte reusa operadores de quem chama: getOperatorList NÃO é chamado
let opsCalls = 0;
const page = { getOperatorList: async () => { opsCalls++; throw new Error('não devia ler de novo'); } };
const ops = { fnArray: [], argsArray: [] };
const art = await extractPageArt({ OPS: {} }, page, { width: 600, height: 800 }, new Map(), ops);
assert.equal(opsCalls, 0); assert.deepEqual(art.images, []);

// fontes: estilo conhecido pula; só o novo resolve, com styleName
const resolved = [];
const fontPage = { commonObjs: { get: (name, cb) => { resolved.push(name);
  const f = { name: 'F-' + name, data: new Uint8Array([1, 2]) }; cb(f); return f; } } };
const known = new Map([['g_d0_f1', { name: 'velha' }]]);
const files = await extractPageFonts(fontPage,
  { styles: { g_d0_f1: {}, g_d0_f2: {} } }, known);
assert.deepEqual(resolved, ['g_d0_f2']);
assert.equal(files.length, 1); assert.equal(files[0].styleName, 'g_d0_f2');

// Document AI: config, endpoint, páginas por textAnchor
const cfg = parseDocumentAiConfig('docai:meu-projeto-1/us/abc123:tok-secreto');
assert.equal(cfg.project, 'meu-projeto-1'); assert.equal(cfg.location, 'us');
assert.equal(parseDocumentAiConfig('AIzaChaveSimples'), null);
assert.match(documentAiEndpoint(cfg),
  /^https:\/\/us-documentai\.googleapis\.com\/v1\/projects\/meu-projeto-1\/locations\/us\/processors\/abc123:process$/);
assert.deepEqual(documentAiPages({ text: 'umdois',
  pages: [{ layout: { textAnchor: { textSegments: [{ startIndex: '0', endIndex: '2' }] } } },
          { layout: { textAnchor: { textSegments: [{ startIndex: '2', endIndex: '6' }] } } }] }),
  ['um', 'dois']);

// blocos de 15: 32 págs = 3 chamadas, progresso, Bearer, sem vazar token no erro
const calls = [];
const fakeLib = { PDFDocument: {
  load: async () => ({ getPageCount: () => 32 }),
  create: async () => ({ copyPages: async (src, idx) => idx.map(() => ({})),
    addPage() {}, save: async () => new Uint8Array([37, 80, 68, 70]) }) } };
const progress = [];
const doc = await extractPdfDocumentAi(new Uint8Array([1]),
  { config: cfg, pdfLib: fakeLib, onProgress: p => progress.push(p.page),
    fetchImpl: async (url, init) => { calls.push({ url, init });
      const n = JSON.parse(init.body).rawDocument.mimeType === 'application/pdf' ? 15 : 0;
      return { ok: true, json: async () => ({ document: { text: 'x'.repeat(32),
        pages: Array.from({ length: n }, (_, i) => ({ layout: { textAnchor:
          { textSegments: [{ startIndex: String(i), endIndex: String(i + 1) }] } } })) } }) }; } });
assert.equal(calls.length, 3); assert.equal(doc.pages.length, 32);
assert.deepEqual(progress, [15, 30, 32]);
assert.equal(calls[0].init.headers.Authorization, 'Bearer tok-secreto');
assert.match(doc.warnings[0], /sem layout\/arte/);
await assert.rejects(extractPdfDocumentAi(new Uint8Array([1]),
  { config: cfg, pdfLib: fakeLib, fetchImpl: async () => ({ ok: false, status: 401 }) }),
  e => /401/.test(e.message) && !e.message.includes('tok-secreto'));
await assert.rejects(extractPdfDocumentAi(new Uint8Array([1]), { config: '' }),
  /Nada foi enviado/);

// fiação: opt-in desligado, só na rodada, cache separado, token fora do storage
const basico = read('assets/basico.js'), api = read('assets/api.js'), guia = read('assets/guia.js');
assert.ok(basico.includes("const rawMode = opts.iaModeOverride || ($('ia-labs-doc')?.value || 'off')")); // 1.1.150 sem depender do DOM
assert.ok(basico.includes("running && !missionOn && !iaRestricted ? rawMode : 'off'")); // 1.1.76 seletor IA Labs + restrito visível
assert.ok(basico.includes('|ialabs:'));
assert.doesNotMatch(basico, /localStorage\.setItem\('tradutor-docai/);
assert.match(read('assets/ia-labs-documentos.js'), /Pronto quando sua chave Gemini/);
assert.match(api, /const ops = await page\.getOperatorList\(\)\.catch/);
assert.equal((api.match(/page\.getOperatorList/g) || []).length, 3); // 1.1.76: extração completa + passada de arte adiada (ticket #14) + fallback
assert.match(guia, /IA Labs documentos \(opcional, desligado\)/);
assert.match(guia, /IA Labs documents \(optional, off\)/);
const { lightBookText } = await import('../assets/basico.js');
assert.equal(lightBookText(['um', ''], 'md'), '<!-- página 1 -->\n\num\n\n<!-- página 2 -->\n\n\n');
assert.match(lightBookText(['um'], 'txt'), /--- página 1 ---/);
assert.match(basico, /livro-leve-md/); assert.match(basico, /Light book/);
console.log('campo-1162 extracao-rapida + docai + livro leve ok');
