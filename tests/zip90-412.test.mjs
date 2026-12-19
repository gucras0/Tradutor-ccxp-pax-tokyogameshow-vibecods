import test from 'node:test';
import assert from 'node:assert/strict';
import { fitMangaPaintBox, layoutMangaShapeText } from '../assets/manga.js';
const measure=(t,s)=>t.length*s*0.52;
test('ZIP90 fala vertical estreita cabe sem nota',()=>{
  const box={x:100,y:100,width:92,height:300};
  const f=fitMangaPaintBox(box,'Não dá, nem dá pra olhar pra fora!!',1000,1400,[],measure,{shape:true,anchor:box});
  assert.ok(f,'fala deve caber na caixa exata');
  assert.ok(f.layout.size>=12 && f.layout.fits);
});
test('ZIP90 legenda longa fundo variado cabe no lugar',()=>{
  const box={x:80,y:80,width:300,height:118};
  const txt='Ela é sempre tratada como criança por Midori-kun, o namorado de sua irmã, o que a irrita um pouco. Através dos estudos para os exames, ela acaba percebendo a gentileza de Midori, mas...';
  const f=fitMangaPaintBox(box,txt,1000,1400,[],measure,{legend:true});
  assert.ok(f,'legenda deve caber sem nota branca');
  assert.ok(f.layout.size>=10 && f.layout.fits);
});
test('ZIP90 palavra longa em balao estreito nao condena nota',()=>{
  const l=layoutMangaShapeText('Infortúnio desproporcional!!',{x:0,y:0,width:86,height:220},measure,{});
  assert.equal(l.fits,true,JSON.stringify(l));
  assert.ok(l.size>=12);
});
import { mangaPixelResidueQC, summarizeMangaAudit } from '../assets/manga.js';
test('ZIP90 QC pixel barra glifo fora de zona e libera arte limpa',()=>{
  const W=200,H=200, mk=()=>{const d=new Uint8ClampedArray(W*H*4).fill(255);return d};
  const paint=(d,x0,y0,w,h)=>{for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++){const i=(y*W+x)*4;d[i]=d[i+1]=d[i+2]=0}};
  const suja=mk(); paint(suja,20,20,14,24);
  assert.equal(mangaPixelResidueQC(suja,W,H,{zones:[]}).ok,false);
  const limpa=mk(); paint(limpa,0,90,W,3); // linha de painel/arte longa
  assert.equal(mangaPixelResidueQC(limpa,W,H,{zones:[]}).ok,true);
  const a=summarizeMangaAudit({stats:{pages:1,outputPages:1,pixelQc:[{page:1,ok:false,sobrou:[{motivo:'regiao-cercada-com-tinta-sem-balao-na-saida'}]}]},
    pageBubbles:[[{type:'fala',text:'ねぇ',translation:'Ei!!',redraw:'note',page:1}]]});
  assert.equal(a.complete,false);
});
