import assert from 'node:assert/strict';
import { planMangaRedraw, mangaTituloVerticalLayout } from '../assets/manga.js';
let n=0; const ok=(c,m)=>{assert.ok(c,m);n++;};
const bubble={type:'titulo',vision:true,text:'東西混成落語!!',
 translation:'Rakugo Híbrido Ocidental-Oriental!!',
 bbox:{x0:923.157,y0:51.72,x1:1046.952,y1:924.064},
 lineBoxes:[{x0:923.157,y0:51.72,x1:1046.952,y1:924.064}]};
const plan=planMangaRedraw(bubble,{pageWidth:1179,pageHeight:1724,targetLanguage:'português brasileiro'});
ok(plan.action==='paint','titulo pinta, nao nota '+plan.reason);
ok(plan.titleVertical,'classe titulo vertical');
ok(plan.maskRects[0].width<180&&plan.maskRects[0].height>850,'mascara so titulo+respiro');
ok(plan.box.x>880,'lugar exato direita');
const measure=(t,s)=>t.length*s*0.55;
const layout=mangaTituloVerticalLayout(bubble.translation,plan.box,measure);
ok(layout.fits,'layout cabe');
ok(layout.size>=36,'fonte grande titulo '+layout.size);
ok(layout.rotacao===-Math.PI/2,'vertical ao longo faixa');
ok(layout.lines.join(' ')==='Rakugo Híbrido Ocidental-Oriental!!','palavra inteira hifen legitimo');
// painel largo continua nota; capa titulo vertical tambem pinta
ok(planMangaRedraw({...bubble,bbox:{x0:100,y0:100,x1:900,y1:900},lineBoxes:[{x0:100,y0:100,x1:900,y1:900}]},{pageWidth:1179,pageHeight:1724}).action==='note','painel largo nota');
ok(planMangaRedraw(bubble,{pageWidth:1179,pageHeight:1724,cover:true}).action==='paint','capa titulo vertical pinta');
console.log(`parcial24-436 ${n}/${n}`);
