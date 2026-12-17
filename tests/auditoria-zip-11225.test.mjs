import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('sumário não latino, link dict, outline hex',()=>{const s=read('assets/layout.js');assert.match(s,/\\p\{L\}/);assert.doesNotMatch(s,/flateStream\('', \{\s*\n\s*Type: 'Annot'/);assert.match(s,/PDFHexString\.fromText/);assert.match(s,/normalizeTitle\(h\.title\) &&/);});
test('missão não afirma guardou e apagar inclui ocr-local',()=>{const s=read('assets/basico.js');assert.match(s,/missionOn\?'Guardado só nesta aba/);assert.match(s,/startsWith\('ocr-local:'\)/);});
test('merge quality vencedor e CI permissions',()=>{const s=read('assets/ocr-rota.js');assert.match(s,/quality:\{\.\.\.\(winner===incoming\?existing:incoming\)\.quality/);assert.match(read('.github/workflows/ci.yml'),/permissions:\s*\n\s*contents: read/);});
test('nota cortada vira aviso no relatório',()=>{assert.match(read('assets/layout.js'),/Nota de rodapé cortada/);});
test('patch externo: ocr por job e runtime estável',()=>{assert.match(read('assets/basico.js'),/ocr-local:' \+ j/);assert.match(read('sw.js'),/tradutor-runtime-estavel/);});
test('v2: log isolado e running antes confirm',()=>{const s=read('assets/basico.js');assert.match(s,/try \{ persistOrderProof/);assert.ok(s.indexOf("if(running){say('Para a tradução antes de apagar")<s.indexOf('eraseSavedDecision({ parts: info.parts'));});
test('v3 resíduo/IP_SALT/youtube doc',()=>{assert.doesNotMatch(read('assets/api.js'),/rótulo sem traduzir/);assert.match(read('worker/worker.mjs'),/env\.IP_SALT/);assert.match(read('docs/privacidade-lgpd.md'),/Ligada por padrão/);});
