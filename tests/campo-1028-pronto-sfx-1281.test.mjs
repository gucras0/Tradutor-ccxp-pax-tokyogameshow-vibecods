import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
import {resumoCampoPagina, checklistP0Pagina} from '../assets/manga-page-pipeline.js';
import {limparTraducaoOnomatopeia} from '../assets/manga-hibrido.js';
// Campo 25/12 10:29 v1.2.60: RESUMO/CHECKLIST pronto=true em pagina
// com QC final japones vivo e detector pos-remocao barrando; SFX
// vazou metadado interno continuity=1 e prefixo SFX: para a nota.
test('pronto nao contradiz QC final nem detector',()=>{
 const b=[{id_regiao:'p2-b1',text:'x',translation:'y',redraw:'paint',destino:'balao'}];
 const r=resumoCampoPagina(b,{qcFinalResiduo:2,detectorPosRemocao:2});
 assert.equal(r.pronto,false); assert.equal(r.qcFinalResiduo,2); assert.equal(r.detectorPosRemocao,2);
 const c=checklistP0Pagina(b,{glossarioCheckpoint:true,painelSpreadRtl:true,qcFinalResiduo:2,detectorPosRemocao:1});
 assert.equal(c.pronto,false); assert.ok(c.motivos.includes('pagina:qc-final-japones-vivo'));
 assert.ok(c.motivos.includes('pagina:detector-pos-remocao'));});
test('SFX sem metadado interno nem prefixo',()=>{
 assert.equal(limparTraducaoOnomatopeia('SFX continuity=1 G A S G A S'),'G A S G A S');
 assert.equal(limparTraducaoOnomatopeia('SFX: Crac'),'Crac');
 assert.equal(limparTraducaoOnomatopeia('SFX'),'');
 assert.equal(limparTraducaoOnomatopeia('dialogue weak=1 Bum'),'Bum');});
test('fiacao manga passa QC pixel ao resumo e checklist',()=>{
 const s=readFileSync(new URL('../assets/manga.js',import.meta.url),'utf8');
 assert.match(s,/resumoCampoPagina\(bubbles, \{ qcFinalResiduo:/);
 assert.match(s,/qcFinalResiduo: residuoBaloes\.sobrou\.length/);});
