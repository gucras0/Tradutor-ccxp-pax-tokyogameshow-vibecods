// Análise externa evolução 02/01/2027 item 1: CBZ não pode depender
// do jsDelivr. JSZip 3.10.1 (MIT ou GPL-3.0 dual) mora no próprio
// site, com licença, SRI conferindo nos bytes locais e pré-cache
// essencial do SW. Sem rede externa, o arquivo entra.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');

const cdn = read('assets/cdn.js');
assert.ok(!cdn.includes("jsZip: 'https://"), 'jsZip ainda vem de CDN externo');
assert.match(cdn, /jsZip: 'assets\/vendor\/jszip-3\.10\.1\.min\.js'/,
  'jsZip não aponta para o arquivo local do site');

const vendor = new URL('assets/vendor/jszip-3.10.1.min.js', root);
assert.ok(existsSync(vendor), 'JSZip local ausente do site');
const bytes = readFileSync(vendor);
const sri = 'sha384-' + createHash('sha384').update(bytes).digest('base64');
assert.ok(cdn.includes(`jsZip: '${sri}'`),
  'SRI pinado não confere com os bytes locais do JSZip');

const licenca = read('assets/vendor/jszip-LICENSE.markdown');
assert.match(licenca, /MIT|GPL/, 'licença do JSZip não acompanhou o arquivo');
assert.match(read('THIRD-PARTY-LICENSES.md'), /JSZip 3\.10\.1/,
  'crédito JSZip sumiu de THIRD-PARTY-LICENSES');

const sw = read('sw.js');
const essencial = sw.slice(sw.indexOf('CORE_ESSENTIAL'), sw.indexOf('const CORE ='));
assert.ok(essencial.includes("v('assets/vendor/jszip-3.10.1.min.js')"),
  'JSZip fora do pré-cache essencial do SW');
assert.ok(!sw.includes('jszip@3.10.1/dist/jszip.min.js'),
  'SW ainda pré-baixa JSZip do jsDelivr no pacote completo');
console.log('jszip-local-evolucao-20270102 OK');
