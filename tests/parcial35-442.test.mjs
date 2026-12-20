import assert from 'node:assert/strict';
import { mangaJapaneseCoverRects } from '../assets/manga.js';
let n=0; const ok=(c,m)=>{assert.ok(c,m);n++;};
const b={text:'あははははははは',bbox:{x0:28,y0:67,x1:120,y1:340}};
const r=mangaJapaneseCoverRects(b,[{x:20,y:60,width:110,height:290}]);
ok(r.length>=8,'celulas por glifo '+r.length);
ok(r.every(x=>x.height<60),'sem caixa branca inteira');
ok(r.reduce((a,x)=>a+x.width*x.height,0) < 92*273*1.2,'cobertura so letreiro');
console.log(`parcial35-442 ${n}/${n}`);
