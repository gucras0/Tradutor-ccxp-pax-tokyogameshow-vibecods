import test from 'node:test';
import assert from 'node:assert/strict';
import { planMangaRedraw, planMangaEspelhoOnu, summarizeMangaAudit,
  mangaPixelResidueQC, MANGA_ENGINES } from '../assets/manga.js';
import { finalReadyDecision } from '../assets/gate.js';

const fala = { type:'fala', text:'こんにちは世界', translation:'Olá mundo todo',
  bbox:{x0:100,y0:100,x1:300,y1:260}, refinedBox:true,
  interiorBox:{x0:90,y0:90,x1:310,y1:270} };

test('plan usa quadro interno 90% e cleaner tinta', () => {
  const p = planMangaRedraw(fala,{pageWidth:1000,pageHeight:1400});
  assert.equal(p.action,'paint');
  assert.ok(p.innerFrame && p.box.width <= p.innerFrame.width+1);
  assert.ok(p.box.x >= 90 && p.box.x+p.box.width <= 310);
  assert.match(p.cleaner,/flat-fill|inpaint/);
  assert.equal(p.maskMode,'tinta');
});
test('espelho nao colide: margem estendida', () => {
  const p = planMangaEspelhoOnu(fala,{pageWidth:1000,pageHeight:1400,
    obstacles:[{x:308,y:100,width:200,height:160},{x:0,y:100,width:92,height:160}]});
  assert.ok(p.action.startsWith('espelho'));
  assert.ok(p.box.x >= 1000 || p.extendedWidth > 1000);
});
test('QC pixel acha tinta perdida fora das zonas', () => {
  const W=200,H=200,data=new Uint8ClampedArray(W*H*4).fill(255);
  for(let y=20;y<60;y++)for(let x=20;x<28;x++){const i=(y*W+x)*4;data[i]=data[i+1]=data[i+2]=0;}
  const qc=mangaPixelResidueQC(data,W,H,{zones:[{x:100,y:100,width:50,height:50}]});
  assert.equal(qc.ok,false); assert.ok(qc.sobrou.length);
  const limpo=new Uint8ClampedArray(W*H*4).fill(255);
  assert.equal(mangaPixelResidueQC(limpo,W,H,{zones:[]}).ok,true);
});
test('summarize+gate barram print16:47 e liberam limpa', () => {
  const ruim=summarizeMangaAudit({stats:{pages:1,outputPages:1,
    pixelQc:[{page:1,ok:false,sobrou:[{x:10,y:10,motivo:'tinta-sem-balao'}]}]},
    pageBubbles:[[{...fala,redraw:'note',redrawReason:'tipografia',page:1}]]});
  assert.equal(ruim.complete,false);
  assert.ok(ruim.falhas.some(f=>/página 1|pagina 1/i.test(f)));
  assert.equal(finalReadyDecision({outs:[{name:'x.cbz',data:new Uint8Array([1]),mangaAudit:ruim}]}).ready,false);
  const boa=summarizeMangaAudit({stats:{pages:1,outputPages:1,pixelQc:[{page:1,ok:true,sobrou:[]}]},
    pageBubbles:[[{...fala,redraw:'paint',maskApplied:true,page:1}]]});
  assert.equal(boa.complete,true, boa.falhas.join(';'));
});
test('licencas panelglass e manga-ocr conferidas', () => {
  assert.match(MANGA_ENGINES.find(e=>e.id==='panelglass').licenca,/nao-encontrado/);
  assert.equal(MANGA_ENGINES.find(e=>e.id==='manga-ocr').licenca,'Apache-2.0');
});
