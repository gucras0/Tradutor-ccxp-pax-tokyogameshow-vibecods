import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { mangaResiduoFinalNosBaloes } from '../assets/manga.js';
// ZIP campo 35p: qc-final somou 26s; pintado por pixel virou
// intervalos por linha, mesmo resultado.
const W=100,H=100,data=new Uint8Array(W*H*4).fill(255);
for(let y=20;y<40;y++)for(let x=20;x<30;x++){const i=(y*W+x)*4;data[i]=data[i+1]=data[i+2]=0;}
const bubbles=[{type:'fala',text:'\u3042',bbox:{x0:10,y0:10,x1:90,y1:90},lineBoxes:[{x0:15,y0:15,x1:60,y1:60}]}];
const semPintura=mangaResiduoFinalNosBaloes(data,W,H,bubbles,[]);
assert.equal(semPintura.ok,false);
const comPintura=mangaResiduoFinalNosBaloes(data,W,H,bubbles,[{x:15,y:15,width:50,height:50}]);
assert.equal(comPintura.ok,true);
const manga=await readFile(new URL('../assets/manga.js',import.meta.url),'utf8');
assert.match(manga,/pintadoLinha/);
console.log(JSON.stringify({qcRapido:true,residuo:1,coberto:0}));
