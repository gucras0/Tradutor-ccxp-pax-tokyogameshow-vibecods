import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WORLD_LANGUAGES } from '../assets/multilingue.js';
import { parseIsoTsv, auditLanguageMetadata, mergeCatalogs } from '../assets/catalogo-7000.js';
const __dirname=dirname(fileURLToPath(import.meta.url));
const basico=readFileSync(resolve(__dirname,'../assets/basico.js'),'utf8');
const cat=readFileSync(resolve(__dirname,'../assets/catalogo-7000.js'),'utf8');
const sw=readFileSync(resolve(__dirname,'../sw.js'),'utf8');
const V=JSON.parse(readFileSync(resolve(__dirname,'../package.json'),'utf8')).version; // pin vivo: package.json é a verdade única da versão, sem apodrecer a cada bump
assert.ok(cat.includes("fetchImpl('assets/data/iso639-3-mundo.tsv?v=" + V + "')"));
assert.ok(basico.includes('loadIsoCatalog')&&basico.includes('indexCatalog'));
assert.ok(basico.includes('iso639-3.sil.org')&&basico.includes('offline/reserva'));
assert.ok(!sw.split('CORE_ESSENTIAL')[1].split('const CORE')[0].includes('iso639-3-mundo.tsv'),'TSV fora precache obrigatório');
assert.ok(sw.includes("'assets/data/iso639-3-mundo.tsv'"),'TSV no offline completo sob pedido');
const tsvPath=resolve(__dirname,'../assets/data/iso639-3-mundo.tsv');
if(existsSync(tsvPath)){
 const merged=mergeCatalogs(WORLD_LANGUAGES,parseIsoTsv(readFileSync(tsvPath,'utf8')));
 assert.ok(merged.length>=7000);
 const t0=performance.now(); const audit=auditLanguageMetadata(merged);
 assert.equal(audit.totalFailures,0,JSON.stringify(audit.failures).slice(0,400));
 assert.ok(performance.now()-t0<5000,'auditoria O(N) rápida');
}
console.log('passo4-catalogo-7322-11136 ok');
