import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mangaDrawnPageIdentity, mangaDrawnCheckpointValido,
  DESENHO_PIPELINE_VERSAO } from '../assets/checkpoint-desenho.js';
import { mascaraTracoInterno, contadorUnicoPaginas, esquecidasUnicas, gateNotaBalao, releituraUnica } from '../assets/manga-balao-rede.js';

const page={name:'p001.jpg',blob:{size:123}};
const bubbles=[{text:'JP',translation:'PT',type:'fala',bbox:{x0:10,y0:10,x1:90,y1:90}}];
const id=mangaDrawnPageIdentity(page,bubbles,{appVersion:'1.2.164'});
assert.equal(id.pipelineVersion,DESENHO_PIPELINE_VERSAO);
const hit={schema:2,identity:id,data:new Uint8Array([1]),width:100,height:100,
  bubbles:[{}],reportPage:[],qc:{qcExecutado:true,untranslated:0,qcFinalResiduo:0,detectorPosRemocao:0,foraMascaraAlterados:0,coberturaMascara:true,residuoJapones:0,redeBalaoReleitura:'ligada',japonesAvaliado:true,gate:'PASS'}};
assert.equal(mangaDrawnCheckpointValido(hit,id,1),true);
assert.equal(mangaDrawnCheckpointValido({...hit,schema:1},id,1),false,'guardado v158 invalida');
assert.equal(mangaDrawnCheckpointValido({...hit,qc:{residuoJapones:3}},id,1),false,'japones vivo nao reaproveita');
assert.equal(mangaDrawnCheckpointValido({...hit,qc:{}},id,1),false,'sem releitura/QC nao reaproveita');

// Mascara: so traco escuro interno, contorno e fundo fora intactos.
const W=20,H=20,data=new Uint8Array(W*H*4).fill(255);
for(let x=2;x<18;x++)for(const y of [2,17]){const i=(y*W+x)*4;data[i]=data[i+1]=data[i+2]=0;}
for(let y=2;y<18;y++)for(const x of [2,17]){const i=(y*W+x)*4;data[i]=data[i+1]=data[i+2]=0;}
for(let y=8;y<12;y++)for(let x=8;x<12;x++){const i=(y*W+x)*4;data[i]=data[i+1]=data[i+2]=0;}
const m=mascaraTracoInterno({data,width:W,height:H},{x0:2,y0:2,x1:18,y1:18});
assert.equal(m.contornoAlterado,null); assert.equal(m.foraMascaraAlterados,null); // mascara define, QC mede depois
assert.ok(m.pixelsTraco>0); assert.ok(m.rects.every(r=>r.x>2&&r.y>2&&r.x+r.width<18&&r.y+r.height<18));
assert.equal(m.caixaBranca,false);

// Contador unico: uma fonte, denominador fecha, overlap nomeado.
const c=contadorUnicoPaginas({total:55,processadas:55,sucessos:55,falhas:0,
  needsReview:0,retomadas:55,maxPreparando:1,sobreposicaoMs:0});
assert.equal(c.fecha,true); assert.match(c.log,/overlapMs=0/);
assert.match(c.log,/maxPreparando=1/);

const manga=readFileSync(new URL('../assets/manga.js',import.meta.url),'utf8');
assert.doesNotMatch(manga,/aplicarRedeBalaoPagina\(bubbles,\s*\{ data: finalPx/,
  'QC final nao chama rede sem reler');
assert.match(manga,/releitura-reaproveitado|rede-balao-qc-final/);
assert.match(manga,/contador-unico/);
assert.equal(esquecidasUnicas([{pagina:1,bbox:{x0:0,y0:0,x1:9,y1:9}},{pagina:1,bbox:{x0:0,y0:0,x1:9,y1:9}}]).length,1);
assert.equal(gateNotaBalao({type:'fala',redraw:'note'},{foraMascaraAlterados:3,japonesAvaliado:true,gate:'PASS'}).permitido,false);
assert.equal(gateNotaBalao({type:'onomatopeia',redraw:'note'},{}).permitido,true);
const rr=await releituraUnica({x:0,y:0,width:9,height:9},null,async()=>({text:'',origem:'teste'}));
assert.equal(rr.japonesAvaliado,true); assert.equal(rr.needsReview,true);
console.log('campo-zip-v158-12160 ok');
