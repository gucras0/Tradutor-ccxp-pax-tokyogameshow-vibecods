import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const api=fs.readFileSync(new URL('../assets/api.js',import.meta.url),'utf8');
test('PDF roundtrip QC trace sem duplicar pipeline',()=>{
 assert.match(api,/roundtrip: \{ criterio: 'reabrir-pdf-lib-paginas-e-tamanhos'/);
 assert.match(api,/tamanhosOk: reopenedSizes\.length === reopenedPages/);
 assert.equal((api.match(/PDFDocument\.load\(pdfBytes/g)||[]).length,1);
});
