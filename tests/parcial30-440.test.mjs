import assert from 'node:assert/strict';
import { groupBubbles, mangaLeituraVerticalDecision, mangaOcrVerticalScore, mangaSfxRodapePt, planMangaRedraw } from '../assets/manga.js';
let n=0; const ok=(c,m)=>{assert.ok(c,m);n++;};
const frag=Array.from({length:10},(_,i)=>({text:'あ い う え お か き',confidence:40,bbox:{x0:i*80,y0:0,x1:i*80+60,y1:200}}));
ok(mangaLeituraVerticalDecision(frag).reler,'fragmentacao vertical reler');
ok(mangaOcrVerticalScore(frag).fragmentados===10,'escore fragmentados');
const limpo=Array.from({length:10},(_,i)=>({text:'お母さん助けてください',confidence:92,bbox:{x0:i*80,y0:0,x1:i*80+60,y1:200}}));
ok(!mangaLeituraVerticalDecision(limpo).reler,'limpo nao reler');
// Coluna vertical fatiada em linhas curtas empilhadas
const col=groupBubbles([
 {text:'お母',bbox:{x0:300,y0:100,x1:360,y1:130},confidence:80},
 {text:'さん',bbox:{x0:300,y0:135,x1:360,y1:165},confidence:80},
 {text:'助け',bbox:{x0:300,y0:170,x1:360,y1:200},confidence:80},
 {text:'て',bbox:{x0:300,y0:205,x1:360,y1:235},confidence:80}],1000,'rtl',1400);
ok(col.length===1&&col[0].orientation==='vertical','coluna fatiada vertical');
ok(!col[0].text.includes(' '),'coluna junta sem espacos');
// Fala vertical limpa pinta, fragmento preserva nomeado
ok(planMangaRedraw({type:'fala',text:'お母さん助けて',translation:'Mae, socorro!',confidence:90,orientation:'vertical',bbox:{x0:300,y0:100,x1:380,y1:360},lineBoxes:[{x0:310,y0:110,x1:370,y1:350}]},{pageWidth:1000,pageHeight:1400}).action==='paint','fala vertical pinta');
ok(mangaSfxRodapePt('thump')==='tum','SFX rodape PT');
const curtos=Array.from({length:12},(_,i)=>({text:'あ い',confidence:50,bbox:{x0:i*60,y0:0,x1:i*60+40,y1:30}}));
ok(mangaLeituraVerticalDecision(curtos).reler,'parcial31 fragmentos curtos reler');
console.log(`parcial30-440 ${n}/${n}`);
