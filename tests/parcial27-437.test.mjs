import assert from 'node:assert/strict';
import { planMangaRedraw, mangaQcCapaFragmentos } from '../assets/manga.js';
import { buildMangaVisionPrompt } from '../assets/vlm-layout.js';
let n=0;const ok=(c,m)=>{assert.ok(c,m);n++;};
for(const b of [
 {type:'fala',text:'でRe',translation:'Re',bbox:{x0:776,y0:2,x1:810,y1:10}},
 {type:'fala',text:'問う3Y',translation:'3Y',bbox:{x0:591,y0:17,x1:692,y1:49}}]){
 const plan=planMangaRedraw(b,{pageWidth:1179,pageHeight:1724});
 ok(plan.action==='preserve'&&plan.reason==='fragmento-capa-nao-pintar','fragmento capa nao pinta/nota');
}
ok(mangaQcCapaFragmentos([{type:'fala',text:'でRe',translation:'Re',bbox:{x0:0,y0:0,x1:30,y1:8}}]).fragmentos===1,'QC capa fragmentos');
ok(/group each callout/.test(buildMangaVisionPrompt({})),'capa agrupar chamada papel');
console.log(`parcial27-437 ${n}/${n}`);
