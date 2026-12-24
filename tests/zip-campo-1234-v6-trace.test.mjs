import assert from 'node:assert';
const m = await import('../assets/manga.js');
// duplicado campo p2: mesma traducao, caixa alta contida parcial
const dup = m.mangaMergeShortFragments([
 {page:2,type:'fala',text:'a',translation:'In other words...',bbox:{x0:158,y0:178,x1:354,y1:265}},
 {page:2,type:'fala',text:'b',translation:'In other words...',bbox:{x0:107,y0:190,x1:245,y1:522}}]);
assert.equal(dup.length,1); assert.equal(dup[0].bbox.y1,265);
assert.equal(m.isDuplicateDraw({x0:107,y0:190,x1:245,y1:522},[{bbox:{x0:158,y0:178,x1:354,y1:265}}]),true);
// QC agrega componentes por regiao, nao infla regioes
const W=200,H=200,data=new Uint8ClampedArray(W*H*4).fill(255);
for(const [x,y] of [[20,20],[60,20],[100,20]]) for(let j=0;j<20;j++)for(let i=0;i<10;i++){const k=((y+j)*W+x+i)*4;data[k]=data[k+1]=data[k+2]=0;}
const qc=m.mangaResiduoFinalNosBaloes(data,W,H,[{type:'fala',text:'あ',bbox:{x0:10,y0:10,x1:150,y1:60},lineBoxes:[{x0:10,y0:10,x1:150,y1:60}]}],[]);
assert.equal(qc.regioes,1); assert.equal(qc.componentes,3);
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../assets/manga.js',import.meta.url),'utf8');
assert.match(src,/V6_TRACE pagina=/); assert.match(src,/localPorPagina/);
console.log('zip-campo-1234-v6-trace ok');
