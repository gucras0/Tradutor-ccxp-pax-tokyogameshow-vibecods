// LIC-148: makeBook é entrega (diagnóstico não vaza) e multilíngue
// só monta ZIP/PDF único com evidência VERIFIED de cada língua.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const api = await import('../assets/api.js');
const multi = await import('../assets/multilingue.js');
const src = 'Hello world. The blue door is open.';
const suspeito = () => ({ parts: [{ source: src,
    translation: "Maitei mundora. Pe oga rokẽ hovy ojepe'a.", start: 1, end: 1 }],
  pages: [src], targetLanguage: 'guarani', verifyFix: { ok: true }, suspectParts: [1] });

// flag guardada no projeto não desliga o gate
const flag = suspeito(); flag.diagnosticExport = true;
assert.throws(() => api.exportSingleFileHtml(flag), /suspeita/i);
// makeBook com diagnostic/enforce false continua entrega barrada
await assert.rejects(() => api.makeBook(suspeito(),
  { formats: ['txt'], diagnostic: true, enforceExportGate: false }), /suspeita/i);

// positivo makeBook devolve evidência de entrega
const project = api.createProject({ pages: ['# Knight\n\nText.'], pdfName: 'x.pdf', glossary: [], targetLanguage: 'pt-BR', sourceLanguage: 'en' });
api.setTranslation(project, 0, '<!-- página 1 -->\n# Cavaleiro\n\nTexto.');
const result = await api.makeBook(project, { formats: ['txt'] });
assert.equal(result.delivery?.status, 'VERIFIED');
assert.equal(result.delivery?.gate?.allowed, true);

// multilíngue: sem evidência ou PDF falso barra ZIP e PDF único
const lang = { code: 'gn', ptName: 'Guarani' };
const semEvidencia = [{ item: { lang }, result: { pdfBytes: new TextEncoder().encode('%PDF-1.7 x') } }];
assert.throws(() => multi.buildMultiZip({ done: semEvidencia }), /VERIFIED|gate/i);
const falso = [{ item: { lang }, result: { pdfBytes: new TextEncoder().encode('nao pdf'),
  delivery: { status: 'VERIFIED' } } }];
assert.throws(() => multi.buildMultiZip({ done: falso }), /PDF/i);
await assert.rejects(() => multi.buildSinglePdf({}, { done: semEvidencia }), /VERIFIED|gate/i);
// com evidência e cabeçalho, ZIP monta
const bom = [{ item: { lang }, result: { pdfBytes: new TextEncoder().encode('%PDF-1.7 x'),
  delivery: { status: 'VERIFIED' } } }];
assert.ok(multi.buildMultiZip({ done: bom }).zipBytes.length > 100);

// app guarda a evidência do makeBook e confere páginas ao clarear
const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
assert.match(app, /delivery:result\.delivery/);
assert.match(app, /r\.pages!==entry\.result\.pdfPages/);
console.log('gate-makebook-multilingue-148 OK');
