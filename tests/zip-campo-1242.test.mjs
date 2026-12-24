import assert from 'node:assert/strict';
import { resumoCampoPagina, motivoNaoPintado } from '../assets/manga-page-pipeline.js';
const r=resumoCampoPagina([
 {type:'fala',redraw:'paint',text:'a'},
 {type:'legenda',redraw:'note',redrawReason:'cobertura-apagaria-arte',text:'\u3042'},
 {type:'titulo',redraw:'preserve',redrawReason:'invariante-preservado',text:'\u3042'},
 {type:'onomatopeia',redraw:'note',redrawReason:'onomatopeia-asterisco-rodape',text:'\u30c9'}]);
assert.deepEqual([r.total,r.pintados,r.nota,r.preservados,r.residuoBarrando,r.pronto],[4,1,2,1,1,false]);
assert.equal(motivoNaoPintado({type:'legenda',paintRejectReason:'cobertura-apagaria-arte',translation:'x'}),'legenda:cobertura-apagaria-arte');
console.log('zip-campo-1242 ok');
