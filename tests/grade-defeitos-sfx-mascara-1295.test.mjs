import assert from 'node:assert/strict';
import { gerarMaskRects, mangaJapaneseCoverRects, planMangaSfxFootnotes } from '../assets/manga.js';
// Grade/ZIP: SFX repetida sem legenda, mascara duplicada, caixa branca repetida.
const box={x0:100,y0:100,x1:180,y1:260};
const masks=gerarMaskRects({bbox:box,lineBoxes:[box,{...box}]},626,900,12);
assert.equal(masks.length,1,'mascara identica uma vez');
const cover=mangaJapaneseCoverRects({bbox:box,text:'ギャア',lineBoxes:[box]},
  [{x:88,y:88,width:104,height:184},{x:88,y:88,width:104,height:184}]);
assert.equal(cover.length,1,'cobertura identica uma vez');
const sfx=[1,2].map(i=>({type:'onomatopeia',translation:'BUM',bbox:{x0:50*i,y0:100,x1:50*i+60,y1:180}}));
const plan=planMangaSfxFootnotes(sfx,626,900,(t,s)=>t.length*s*0.55,[]);
assert.equal(plan.items.length,2,'cada onomatopeia marcador proprio');
assert.deepEqual(plan.items.map(x=>x.marker),['*','*'],'repetida compartilha legenda sem duplicar');
assert.equal(plan.footer.lines.length,1,'legenda unica');
console.log('grade defeitos sfx/mascara ok');
