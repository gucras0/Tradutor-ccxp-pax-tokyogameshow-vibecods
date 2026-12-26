import assert from 'node:assert/strict';
import { mangaDedupSfxTranslation, planMangaSfxFootnotes, mangaResiduoAposLimpeza } from '../assets/manga.js';
import { buildMangaVisionPrompt } from '../assets/vlm-layout.js';
let n=0;const ok=(c,m)=>{assert.ok(c,m);n++;};
ok(mangaDedupSfxTranslation('Murmúrio\nMurmúrio')==='Murmúrio','dedup linha SFX');
ok(mangaDedupSfxTranslation('THUMP\nTHUMP\nTHUMP')==='THUMP','dedup THUMP');
const foot=planMangaSfxFootnotes([
 {bbox:{x0:0,y0:0,x1:50,y1:50},text:'ドッ',translation:'THUMP\nTHUMP'},
 {bbox:{x0:60,y0:0,x1:110,y1:50},text:'ドッ!!',translation:'THUMP'}],1179,1724);
ok(foot.items.length===2 && foot.footer.lines.length===1,'marcador por SFX, legenda sem duplicado');
// residuo sore wo fora das linhas portuguesas nao some sob caixa
const W=100,H=100,d=new Uint8ClampedArray(W*H*4).fill(255);
for(let y=5;y<35;y++)for(let x=30;x<70;x++){const i=(y*W+x)*4;d[i]=d[i+1]=d[i+2]=0;}
const v=mangaResiduoAposLimpeza(d,W,H,[{x:0,y:0,width:100,height:100}],
 [{x:20,y:50,width:60,height:15}]);
ok(!v.ok,'residuo coluna detectado fora linha PT');
ok(/never invent an official term/.test(buildMangaVisionPrompt({})),'termo oficial nao inventa');
console.log(`parcial26-436 ${n}/${n}`);
import { mangaProvaVisualRoi } from '../assets/manga.js';
const prova=mangaProvaVisualRoi({runId:'parcial26',roi:{x:0,y:0,width:200,height:200},
 componentes:[{x:10,y:10,width:20,height:20},{x:100,y:100,width:30,height:30},{x:150,y:10,width:20,height:20}],
 textoRects:[{x:90,y:90,width:60,height:60}],sfxRects:[{x:140,y:0,width:40,height:40}],
 mascaraRects:[{x:0,y:0,width:200,height:200}],sha256:'abc'});
ok(prova.contagem.residuoFala===1&&prova.contagem.sfxPreservado===1,'ROI residuo fala x SFX separado');
ok(prova.run_id==='parcial26'&&prova.sha256==='abc','prova run_id SHA');
console.log(`parcial26-roi ${n}/${n}`);
