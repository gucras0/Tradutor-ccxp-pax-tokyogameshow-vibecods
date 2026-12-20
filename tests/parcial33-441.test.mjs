import assert from 'node:assert/strict';
import { planMangaRedraw, mangaSfxRodapePt } from '../assets/manga.js';
let n=0; const ok=(c,m)=>{assert.ok(c,m);n++;};
const b={type:'fala',text:'は、はぁ…？わ、私に告白とか正気すか…？',translation:'Ha, ha...? Confessar para mim, ta falando serio...?',confidence:95,orientation:'vertical',bbox:{x0:468,y0:53,x1:545,y1:655},lineBoxes:[{x0:468,y0:53,x1:545,y1:655}]};
const plan=planMangaRedraw(b,{pageWidth:720,pageHeight:1024});
ok(plan.action==='paint','coluna vertical alta pinta sem nota overlay '+plan.action+'/'+plan.reason);
ok(plan.maskRects.length>0,'mascara coluna');
ok(mangaSfxRodapePt('thump')==='tum','SFX rodape PT');
console.log(`parcial33-441 ${n}/${n}`);
