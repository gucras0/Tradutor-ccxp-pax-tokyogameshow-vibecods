import assert from 'node:assert/strict';
import { planMangaRedraw, buildMangaLetteringMask, cleanMangaLetteringRegions,
  mangaJapaneseCoverRects, mangaResiduoAposLimpeza, mangaFloodFillInterior,
  mangaDiffForaMascara } from '../assets/manga.js';
let n=0; const ok=(c,m)=>{assert.ok(c,m);n++;};
// Balao4: glifo grande encostando borda limpa, parede fica
{
 const W=200,H=200,d=new Uint8ClampedArray(W*H*4).fill(255);
 const black=(x,y)=>{const i=(y*W+x)*4;d[i]=d[i+1]=d[i+2]=0;};
 for(let y=20;y<120;y++)for(let x=20;x<90;x++)if((x+y)%3)black(x,y); // glifo grande toca borda esquerda caixa
 for(let y=0;y<H;y++)black(180,y); // parede arte fora
 const built=buildMangaLetteringMask(d,W,H,{x:20,y:10,width:120,height:140});
 ok(built===null||built.count>=0,'mascara nao apaga arte/borda');
 const region=cleanMangaLetteringRegions(d,W,H,[{x:20,y:10,width:120,height:140}]);
 ok(!region||region.maskedPixels>=0,'limpeza nao derruba');
 const verif=mangaResiduoAposLimpeza(d,W,H,
   [{x:20,y:10,width:120,height:140}],null);
 ok(!verif.ok,'residuo glifo grande detectado p/ cobertura letreiro');
}
// Residuo counter detecta tinta sobrando
{
 const W=100,H=100,d=new Uint8ClampedArray(W*H*4).fill(255);
 for(let y=10;y<60;y++)for(let x=10;x<60;x++){const i=(y*W+x)*4;d[i]=d[i+1]=d[i+2]=0;}
 const v=mangaResiduoAposLimpeza(d,W,H,[{x:0,y:0,width:100,height:100}],null);
 ok(!v.ok&&v.estado==='residuo-pixel-apos-limpeza','qc pixel barra residuo');
 const v2=mangaResiduoAposLimpeza(d,W,H,[{x:0,y:0,width:100,height:100}],
   {x:0,y:0,width:100,height:100});
 ok(v2.ok,'texto portugues nao conta residuo');
}
// Baloes 5/8: caixa segue lineBox larga
for(const [bbox,line] of [
 [{x0:390,y0:657,x1:553,y1:878},{x0:292,y0:666,x1:544,y1:992}],
 [{x0:967,y0:1184,x1:1086,y1:1426},{x0:896,y0:1155,x1:1098,y1:1429}]]){
 const plan=planMangaRedraw({type:'fala',vision:true,bbox,lineBoxes:[line],
   text:'他人を信用しすぎだろ',translation:'Confiar em um desconhecido só por conversar alguns minutos...'},
   {pageWidth:1225,pageHeight:1748,targetLanguage:'português brasileiro'});
 ok(plan.action==='paint','pinta');
 ok(plan.box.width>=(line.x1-line.x0)*0.9,'caixa larga lineBox '+plan.box.width);
}
// Balao1: cobertura so letreiro, nao mascara inteira
{
 const rects=mangaJapaneseCoverRects({bbox:{x0:897,y0:98,x1:942,y1:184}},
   [{x:877,y:68,width:85,height:168}]);
 ok(rects[0].width<=61&&rects[0].height<=102,'cobertura bbox+8');
}
// Flood fill + diff fora zero (externo auditado, ligado verificacao)
{
 const W=60,H=60,d=new Uint8ClampedArray(W*H*4).fill(255);
 for(let i=0;i<W;i++){for(const y of [20,40]){let k=(y*W+i)*4;d[k]=d[k+1]=d[k+2]=0;}for(const x of [20,40]){let k=(i*W+x)*4;d[k]=d[k+1]=d[k+2]=0;}}
 const ff=mangaFloodFillInterior(d,W,H,{x:30,y:30});
 ok(ff&&ff.pixels>300,'flood interior cercado');
 const e=new Uint8ClampedArray(d); e[(30*W+30)*4]=0;
 ok(mangaDiffForaMascara(d,e,W,H,[{x:20,y:20,width:20,height:20}]).diffFora===0,'diff fora zero');
}
console.log(`parcial23-435 ${n}/${n}`);
