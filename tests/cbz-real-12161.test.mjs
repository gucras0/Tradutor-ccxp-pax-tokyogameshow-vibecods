import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mangaDrawnPageIdentity, mangaDrawnCheckpointValido } from '../assets/checkpoint-desenho.js';
import { decisaoResiduoFail, cadeiaTraducaoHonesta } from '../assets/manga-balao-rede.js';

const id=mangaDrawnPageIdentity({name:'p.jpg',size:1},
  [{text:'JP',translation:'PT',bbox:{x0:0,y0:0,x1:9,y1:9}}],{appVersion:'1.2.164'});
const base={schema:2,identity:id,data:new Uint8Array([1]),width:10,height:10,
  bubbles:[{}],reportPage:[]};
assert.equal(mangaDrawnCheckpointValido({...base,qc:{qcExecutado:true,untranslated:0,qcFinalResiduo:0,detectorPosRemocao:0,foraMascaraAlterados:0,coberturaMascara:true,residuoJapones:0,
  redeBalaoReleitura:'ligada',japonesAvaliado:true,gate:'PASS'}},id,1),true);
assert.equal(mangaDrawnCheckpointValido({...base,qc:{qcExecutado:true,untranslated:0,qcFinalResiduo:0,detectorPosRemocao:0,foraMascaraAlterados:0,coberturaMascara:true,residuoJapones:0,
  redeBalaoReleitura:'ligada',japonesAvaliado:true,gate:'FAIL'}},id,1),false,
  'checkpoint so PASS');
assert.equal(mangaDrawnCheckpointValido({...base,qc:{qcExecutado:true,untranslated:0,qcFinalResiduo:0,detectorPosRemocao:0,foraMascaraAlterados:0,coberturaMascara:true,residuoJapones:0,
  redeBalaoReleitura:'ligada',japonesAvaliado:true}},id,1),false,'sem gate nao reaproveita');

const d=decisaoResiduoFail({residuoJapones:2,ocrFalhou:true});
assert.deepEqual(d.acoes,['reler','retraduzir','redesenhar']);
assert.equal(d.estado,'needs_review'); assert.equal(d.preservarNotaArte,false);
assert.equal(cadeiaTraducaoHonesta({translate_batches:0}).estado,'cadeia-falsa-sem-lote');
assert.equal(cadeiaTraducaoHonesta({translate_batches:2}).estado,'cadeia-com-lote');

const manga=readFileSync(new URL('../assets/manga.js',import.meta.url),'utf8');
assert.match(manga,/avaliarGateCheckpointDesenho\(/);
assert.match(manga,/cadeia-falsa-sem-lote|translate_batches=.*cadeia/);
assert.match(manga,/upscale-fallback-original.*evidence|evidence.*upscale-fallback/i);
console.log('cbz-real-12161 ok');
