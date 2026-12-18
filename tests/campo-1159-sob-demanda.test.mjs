// 1.1.61 (veredito da IA convidada): PDF/EPUB/MOBI só no clique
// de baixar — um por vez, URL revogada, respiro entre formatos.
// MOBI mantido (aparelho do Gustavo).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { downloadOnDemand, materializeSequentially, translateBasic }
  from '../assets/basico.js';
import * as api from '../assets/api.js';
import { createZip } from '../assets/zip.js';
const MOBI=(()=>{const b=new Uint8Array(80);b.set(new TextEncoder().encode('BOOKMOBI'),60);return b})();
const EPUB=createZip([{name:'mimetype',data:'application/epub+zip'},{name:'META-INF/container.xml',data:'<container/>'},{name:'content.opf',data:'<package/>'}]);
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

// Nada gera antes do clique; no clique gera, baixa e revoga.
let made = 0; const events = [];
const out = { name: 'livro-traduzido.mobi', type: 'application/x-mobipocket-ebook',
  format: 'mobi', make: async () => { made++; events.push('make');
    return MOBI; } };
assert.equal(made, 0, 'descritor não gera bytes');
let revokeFn = null;
const r = await downloadOnDemand(out, {
  createUrl: () => { events.push('url'); return 'blob:fake'; },
  revokeUrl: u => events.push('revoke:' + u),
  trigger: (u, n) => events.push('trigger:' + n),
  yieldFn: async () => events.push('yield'),
  schedule: fn => { revokeFn = fn; } });
assert.equal(made, 1); assert.equal(r.bytes, MOBI.length);
assert.deepEqual(events,
  ['yield', 'make', 'url', 'trigger:livro-traduzido.mobi', 'yield']);
revokeFn();
assert.equal(events.at(-1), 'revoke:blob:fake', 'URL revogada depois');

// ZIP: sequencial com respiro entre cada formato, ordem preservada.
const order = [];
const files = await materializeSequentially(
  ['pdf', 'epub', 'mobi'].map(f => ({ name: 'x.' + f, format: f,
    make: async () => { order.push('make:' + f); return f === 'pdf' ? new TextEncoder().encode('%PDF-1.7 x') : f === 'epub' ? EPUB : MOBI; } })),
  { yieldFn: async () => order.push('yield'),
    onFormat: o => order.push('on:' + o.format) });
assert.deepEqual(files.map(f => f.name), ['x.pdf', 'x.epub', 'x.mobi']);
assert.deepEqual(order, ['on:pdf', 'make:pdf', 'yield',
  'on:epub', 'make:epub', 'yield', 'on:mobi', 'make:mobi', 'yield']);

// Um formato só: EPUB e MOBI reais, separados, MOBI continua.
const project = api.createProject({ pages: ['Hello world.'],
  glossary: [], pdfName: 'livro.pdf' });
project.parts[0].translation = 'Olá mundo.';
project.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
const epub = api.exportEbookFormat(project, 'epub', { language: 'português brasileiro' });
project.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
const mobi = api.exportEbookFormat(project, 'mobi', { language: 'português brasileiro' });
assert.ok(epub.name.endsWith('.epub') && epub.data.length > 100);
assert.ok(mobi.name.endsWith('.mobi') && mobi.data.length > 100);
project.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
assert.throws(() => api.exportEbookFormat(project, 'docx'), /desconhecido/);

// translateBasic com deferPdf não diagramar PDF antes da hora.
let pdfCalls = 0;
const fakeApi = { ...api,
  automateTranslation: async pr => { pr.parts.forEach(p => { p.translation = 'Olá.'; }); },
  exportPdfBook: async () => { pdfCalls++; return new Uint8Array([37]); } };
const res = await translateBasic(fakeApi,
  { book: { name: 'livro.pdf' }, training: null,
    doc: { pages: ['Hello.'], layoutPages: [], pageSizes: [] },
    glossary: [], keys: [{ raw: 'deepseek:sk-teste', provider: 'deepseek', apiKey: 'sk-teste' }],
    language: 'português brasileiro', deferPdf: true }, {});
assert.equal(pdfCalls, 0, 'PDF não gerado na tradução');
assert.equal(res.pdfBytes, null);

// Fiação: UI usa descritores, sem auto-download, auditoria honesta.
const basico = read('assets/basico.js');
assert.match(basico, /deferPdf: true/);
assert.match(basico, /lazyEbook\(api, out\.project, base, language, 'epub', jobKey\)/);
assert.match(basico, /lazyEbook\(api, out\.project, base, language, 'mobi', jobKey\)/);
assert.doesNotMatch(basico, /ebooksSerialized\(api/);
assert.doesNotMatch(basico, /autoDownload: true/);
assert.match(basico, /sobDemanda: true/);
assert.match(basico, /downloadOnDemand\(out, \{ trigger: triggerDownload \}\)/);
console.log('campo-1159 formatos sob demanda ok');
