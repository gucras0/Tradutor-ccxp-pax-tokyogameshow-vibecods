import assert from 'node:assert/strict';
import { isMangaCoverLikePage, mangaFragmentoOcrDecision, mangaQcCapaNotaOverlay, planMangaRedraw, groupBubbles, mangaSfxRodapePt, mangaFontePorTipo, planMangaSfxFootnotes, mangaQcOitoPontos, mangaRoiLegitimoDecision } from '../assets/manga.js';
let n=0; const ok=(c,m)=>{assert.ok(c,m);n++;};
const W=1179,H=1724;
// Pagina manga comum titulo=0 nao vira capa (parcial29)
const manga=Array.from({length:30},(_,i)=>({type:i%3?'fala':'legenda',text:'あ',translation:'Ei',bbox:{x0:0,y0:i*50,x1:400,y1:i*50+80}}));
ok(!isMangaCoverLikePage('035.jpg',manga,W,H),'manga comum nao capa');
// Capa real titulo editorial segue capa
const capa=Array.from({length:12},(_,i)=>({type:i<5?'titulo':'legenda',text:'題',translation:'Chamada',bbox:{x0:0,y0:i*100,x1:400,y1:i*100+80}}));
ok(isMangaCoverLikePage('001.jpg',capa,W,H),'capa titulo editorial');
// Fragmento OCR lixo palavra solta nao pinta nem nota
for(const [text,translation] of [['① 母 ん ち !ゥ や','Mãe!'],['こ| 山へ','Montanha'],['どみ','Domi'],['pフト','Soft'],['ビ','Bi'],['ー 会 レ ー','Re'],['な 外ミタ ア/ い も メ っ覗$だ ケ け','Olhar']]){
  const b={type:'fala',text,translation,bbox:{x0:100,y0:100,x1:300,y1:220}};
  // Domi/Bi limpos curtos: so fragmento com confianca baixa/marcador; aqui testa decisao direta nos marcados
  if(text.includes('①')||text.includes('|')||text.includes('p')||text.includes('$')||text.includes('ー 会'))
    ok(mangaFragmentoOcrDecision(b).fragmento,'fragmento '+translation);
  const plan=planMangaRedraw(b,{pageWidth:W,pageHeight:H,cover:true});
  ok(plan.action!=='note','capa nunca nota '+translation+' '+plan.action+'/'+plan.reason);
}
// Capa chamada baixa confianca preserva nomeado, sem nota overlay
const baixa={type:'fala',text:'映画もアニメも実写もGO',translation:'Filme anime e live-action tambem vao',confidence:50,bbox:{x0:900,y0:100,x1:1150,y1:800}};
const pBaixa=planMangaRedraw(baixa,{pageWidth:W,pageHeight:H,cover:true});
ok(pBaixa.action==='preserve'&&pBaixa.reason==='capa-chamada-preservada-nomeada','capa baixa confianca preserva nomeado');
// Capa chamada limpa confiante pinta no lugar (mascara glifo)
const chamada={type:'legenda',text:'連載30周年イヤー突入',translation:'Entrando no ano dos 30 anos de serializacao',confidence:92,bbox:{x0:300,y0:400,x1:700,y1:560},lineBoxes:[{x0:320,y0:420,x1:680,y1:540}]};
const pChamada=planMangaRedraw(chamada,{pageWidth:W,pageHeight:H,cover:true});
ok(pChamada.action==='paint'&&pChamada.maskRects.length>0,'capa chamada confiante pinta mascara');
// Marca topo grande diff zero
const marca={type:'titulo',text:'週刊少年ジャンプ',translation:'Weekly Shonen Jump',bbox:{x0:0,y0:0,x1:700,y1:200}};
ok(planMangaRedraw(marca,{pageWidth:W,pageHeight:H,cover:true}).reason==='marca-logo-diff-zero-preservar','marca diff zero');
// Fala limpa frase inteira pinta pagina normal
const fala={type:'fala',text:'お母さん助けて',translation:'Mae, socorro!',confidence:90,bbox:{x0:100,y0:100,x1:350,y1:260},lineBoxes:[{x0:120,y0:120,x1:330,y1:240}]};
ok(planMangaRedraw(fala,{pageWidth:W,pageHeight:H}).action==='paint','fala limpa pinta');
// Agrupar fala: colunas verticais vizinhas viram um balao
const agrupado=groupBubbles([
 {text:'お母',bbox:{x0:300,y0:100,x1:340,y1:220},confidence:90},
 {text:'さん',bbox:{x0:250,y0:100,x1:290,y1:220},confidence:90}],W,'rtl',H);
ok(agrupado.length===1&&agrupado[0].text.includes('お母'),'agrupar fala vertical');
// QC capa nota overlay
ok(mangaQcCapaNotaOverlay([{coverPage:true,redraw:'note',type:'fala'}]).notas===1,'QC nota overlay');
ok(mangaQcCapaNotaOverlay([{coverPage:true,redraw:'note',type:'onomatopeia'},{coverPage:true,redraw:'preserve',type:'fala'}]).ok,'QC SFX rodape ok');
ok(mangaFragmentoOcrDecision({type:'fala',text:'ビ',translation:'Bi'}).fragmento,'silaba SFX isolada');
ok(!mangaFragmentoOcrDecision({type:'fala',text:'ビ',translation:'Bi',refinedBox:true}).fragmento,'balao provado pinta');
ok(mangaSfxRodapePt('thump')==='tum'&&mangaSfxRodapePt('momomomo')==='murmúrio','rodape PT');
const foot=planMangaSfxFootnotes([{translation:'thump',bbox:{x0:0,y0:0,x1:50,y1:50}},{translation:'Tum',bbox:{x0:0,y0:60,x1:50,y1:110}}],1179,1724);
ok(foot.footer.lines.length===1,'rodape duplicado PT some');
ok(mangaFontePorTipo('titulo')!==mangaFontePorTipo('fala')&&mangaFontePorTipo('legenda')!==mangaFontePorTipo('fala'),'fonte por tipo');
ok(mangaQcOitoPontos([{coverPage:true,redraw:'preserve',type:'fala',text:'あい',translation:'Oi'}]).ok,'QC oito ok');
ok(!mangaQcOitoPontos([{coverPage:true,redraw:'note',type:'fala',text:'映画',translation:'Filme'}]).ok,'QC oito barra nota capa');
ok(mangaRoiLegitimoDecision(pChamada,chamada,{pageWidth:W,pageHeight:H}).legitimo,'ROI letreiro legitimo');
ok(!mangaRoiLegitimoDecision({action:'paint',maskRects:[{width:W,height:H}]},{},{pageWidth:W,pageHeight:H}).legitimo,'ROI painel ilegitimo');
console.log(`parcial29-439 ${n}/${n}`);
