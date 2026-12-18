import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
const api = readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
// 1 mensagem falsa retomado
assert.match(app+await import('node:fs').then(m=>m.readFileSync(new URL('../assets/gate.js',import.meta.url),'utf8')), /não baixei a entrega/);
assert.doesNotMatch(app, /diagnóstico ≠ Pronto'\}: baixei/);
// 2 hidratação não-PDF antes do gate
for (const fn of ['exportTmxBook','exportSingleFileHtml','exportEbooks','exportEbookFormat','exportEbooksSerialized','exportMarkdownZip']) {
  const i = api.indexOf('function '+fn); assert.ok(i>0, fn);
  const seg = api.slice(i, i+700);
  assert.ok(seg.indexOf('hydratePersistedTranslations') >= 0 &&
    seg.indexOf('hydratePersistedTranslations') < seg.indexOf('assertProjectExportAllowed'), fn+' hidrata antes do gate');
}
// 3 verifyFix herdado: fingerprint das partes
assert.match(api, /partsFingerprint/);
const gate = await import('../assets/gate.js');
assert.equal(typeof gate.partsFingerprint, 'function');
const proj = { parts:[{translation:'Olá mundo.'}], verifyFix:{ok:true, issues:[], missingParts:[], pendingRepair:[]} };
proj.verifyFix.partsFingerprint = gate.partsFingerprint(proj.parts);
assert.doesNotThrow(()=>gate.assertProjectExportAllowed(proj,{enforceExportGate:true}));
proj.parts[0].translation='Texto trocado depois da verificação.';
assert.throws(()=>gate.assertProjectExportAllowed(proj,{enforceExportGate:true}), /verifyFix|herdad|desatualiz/i);
// 4 audiolivro download passa pelo gate
assert.match(app, /audiolivroGate|assertProjectExportAllowed\(state\.project/);
// 5 ZIP-tudo parcial rotulado e sem arquivo real não baixa
assert.match(basico, /traduzidos-parcial\.zip/);
assert.match(basico, /nenhum arquivo terminou/);
console.log('buracos-396 ok');

const zipmod = await import('../assets/zip.js');
const z = zipmod.createZip([{name:'a.txt',data:'ola'},{name:'b/c.txt',data:'mundo'}]);
assert.deepEqual(zipmod.verifyZipEntries(z,['b/c.txt','a.txt']).sort(),['a.txt','b/c.txt']);
assert.throws(()=>zipmod.verifyZipEntries(z,['a.txt']),/conjunto/);
assert.match(basico,/verifyZipEntries\(zip/);
console.log('zip-reaberto ok');

assert.match(basico,/preTranslations: jobKey \? savedParts\.get\(jobKey\)/);
assert.match(basico,/exportTmxBook\(out\.project, \{[^}]*preTranslations: savedParts\.get\(jobKey\)/);
assert.doesNotMatch(api,/persistedTranslations/);
console.log('hidratacao-formato-real ok');
assert.match(app,/state\.progress=entrega\.progress/);assert.match(app,/state\.progress=mangaReady\?100:99/);assert.match(app,/state\.progress=subtitleReady\?100:99/);console.log('progresso-barrado ok');
