import test from 'node:test';
import assert from 'node:assert/strict';
import { planMangaRedraw, fitMangaPaintBox, summarizeMangaAudit,
  mangaJapaneseResidueQC, mangaJbcQc } from '../assets/manga.js';
const measure=(t,s)=>t.length*s*0.52;
test('ZIP89 legenda longa sobre foto cabe no lugar sem nota',()=>{
  const box={x:100,y:100,width:340,height:150};
  const txt='Estudante universitário que cursa veterinária. Ele namora Momo desde o colégio e ajuda a irmã de Momo, Sui, a estudar para os exames de admissão. Seu animal de estimação é um hamster.';
  const f=fitMangaPaintBox(box,txt,1200,1700,[],measure,{legend:true});
  assert.ok(f,'legenda longa deve caber com quebra/fonte legível');
  assert.ok(f.layout.size>=10 && f.layout.fits);
  assert.ok(f.textRect.x>=box.x-1 && f.textRect.x+f.textRect.width<=box.x+box.width+1);
});
test('ZIP89 caixa gigante com linhas separadas pinta no letreiro',()=>{
  const b={type:'fala',giantBox:true,vision:true,text:'何の力なの!?ビョルンたそく',translation:'Que poder é esse!? Bjorn está solto!!',
    bbox:{x0:100,y0:100,x1:900,y1:700},
    lineBoxes:[{x0:180,y0:180,x1:300,y1:420},{x0:340,y0:240,x1:430,y1:460}]};
  const p=planMangaRedraw(b,{pageWidth:1200,pageHeight:1700});
  assert.equal(p.action,'paint',p.reason);
  assert.ok(p.box.width<500 && p.box.x>=150);
});
test('ZIP89 invariante 27 nao barra QC e indice e por pagina',()=>{
  const inv={type:'legenda',text:'27',translation:'27',invariant:true,redraw:'preserve',page:2};
  assert.equal(mangaJapaneseResidueQC([inv]).ok,true);
  assert.equal(mangaJbcQc([{...inv,action:'preserve'}]).ok,true);
  const a=summarizeMangaAudit({stats:{pages:2,outputPages:2,detectorSemBalao:2},
    pageBubbles:[[{type:'fala',text:'こん',translation:'Oi',redraw:'paint',maskApplied:true,page:1}],
      [inv,{type:'fala',text:'ねぇ',translation:'Ei, todo mundo escuta!!',redraw:'note',page:2}]]});
  assert.equal(a.complete,false);
  assert.ok(a.falhas.some(f=>/página 2, balão 2/.test(f)),a.falhas.join(';'));
  assert.ok(!a.falhas.some(f=>/balão 27|página 2, balão 3/.test(f)));
  assert.ok(a.falhas.some(f=>/detector.*2|2.*detector/i.test(f)),a.falhas.join(';'));
});
import { colorizeMangaPixels, runProviderCascade, isMangaInvariant } from '../assets/manga.js';
test('colorido local sai colorido e cascata avanca', async () => {
  const d=new Uint8ClampedArray([0,0,0,255, 200,200,200,255]);
  colorizeMangaPixels(d,2,1);
  assert.deepEqual([...d.slice(0,3)],[0,0,0]);
  assert.ok(d[4]!==d[5]||d[5]!==d[6]);
  const r=await runProviderCascade([{id:'a',run:async()=>{throw new Error('429 cota')}},{id:'local-colorir',run:async()=>'ok'}]);
  assert.equal(r.ok,true); assert.equal(r.id,'local-colorir');
  assert.equal(isMangaInvariant({text:'27',type:'legenda'}),true);
  assert.equal(isMangaInvariant({text:'ONE PIECE',type:'legenda'}),true);
});
