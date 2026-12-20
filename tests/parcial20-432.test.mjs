import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitMangaSpeechExactAnchor, fitMangaPaintBox } from '../assets/manga.js';
const measure=(t,s)=>t.length*s*0.55;
const W=1179,H=1724;
// Parcial20: 80 caixas OCR sobrepostas; vizinho lixo sobre a ancora
// vetava fala curta traduzida (18 medicina,23 Tambem,52 encontro)
// virando nota com residuo japones.
for(const [n,trad,b] of [[18,'medicina',{x0:690,y0:570,x1:725,y1:582}],
 [23,'Também',{x0:943,y0:543,x1:974,y1:562}],
 [52,'encontro',{x0:766,y0:1113,x1:803,y1:1143}],
 [28,'E',{x0:594,y0:670,x1:675,y1:692}]]){
 test(`parcial20 balao ${n} pinta ancora exata apesar vizinho OCR sobreposto`,()=>{
  const anchor={x:b.x0,y:b.y0,width:b.x1-b.x0,height:b.y1-b.y0};
  const box={x:b.x0-6,y:b.y0-6,width:anchor.width+12,height:anchor.height+12};
  const lixo=[{x:b.x0-40,y:b.y0-30,width:160,height:90},
              {x:b.x0-10,y:b.y0-10,width:anchor.width+20,height:anchor.height+20}];
  const r=fitMangaSpeechExactAnchor(box,trad,W,H,[],measure,{anchor,avoidRects:lixo});
  assert.ok(r,`balao ${n} sem fit`);
  assert.ok(Math.abs((r.textRect.x+r.textRect.width/2)-(anchor.x+anchor.width/2))<anchor.width);
 });
}
test('vizinho real fora da ancora continua vetando texto fora dela',()=>{
 const anchor={x:500,y:500,width:40,height:20};
 const box={x:494,y:494,width:52,height:32};
 const vizinho={x:560,y:480,width:200,height:80};
 const r=fitMangaSpeechExactAnchor(box,'medicina',W,H,[],measure,{anchor,avoidRects:[vizinho]});
 // pode caber centrado sem invadir vizinho ou nao caber; nunca invadir
 if(r) assert.ok(r.textRect.x+r.textRect.width<=vizinho.x+1 || r.textRect.y+r.textRect.height<=vizinho.y+1);
});
import { classifyMangaBubbleType, mangaLeituraCompletaQC,
  mangaMergeShortFragments, planSegundaLeituraRegioes } from '../assets/manga.js';
test('diagnostico1 kanji lexical coracao nao e onomatopeia rodape',()=>{
 assert.notEqual(classifyMangaBubbleType({type:'onomatopeia',text:'心',translation:'coração'}),'onomatopeia');});
test('diagnostico2 kanji lexical caixa nao e onomatopeia rodape',()=>{
 assert.notEqual(classifyMangaBubbleType({type:'onomatopeia',text:'匣',translation:'caixa'}),'onomatopeia');});
test('diagnostico3 fragmento simbolo+kana hum nao vai rodape',()=>{
 assert.notEqual(classifyMangaBubbleType({type:'onomatopeia',text:'/ ふ 、',translation:'hum'}),'onomatopeia');});
test('diagnostico4 mimese katakana repetida segue onomatopeia JBC',()=>{
 assert.equal(classifyMangaBubbleType({type:'fala',text:'キョロキョロ',translation:'olhando ao redor'}),'onomatopeia');});
test('diagnostico5 CJK sem correspondente obriga leitura-incompleta',()=>{
 const r=mangaLeituraCompletaQC({cjkSemCorrespondente:3});
 assert.equal(r.estado,'leitura-incompleta'); assert.equal(r.ok,false);});
test('diagnostico6 fragmentos curtos vizinhos fundem para segunda leitura',()=>{
 const r=mangaMergeShortFragments([
  {text:'ぃが',bbox:{x0:690,y0:570,x1:710,y1:582},page:1},
  {text:'く',bbox:{x0:712,y0:570,x1:725,y1:582},page:1},
  {text:'遠い話です',bbox:{x0:100,y0:100,x1:300,y1:160},page:1}]);
 assert.equal(r.length,2); assert.match(r[0].text,/ぃがく/);
 assert.equal(r[0].bbox.x1,725);});
test('diagnostico7 recortes segunda leitura limitados em 4GB',()=>{
 const missed=Array.from({length:10},(_,i)=>({bbox:{x:i*10,y:i*10,width:900,height:900}}));
 const r=planSegundaLeituraRegioes(missed,1179,1724,{memoriaGB:4});
 assert.ok(r.length<=4); assert.ok(r.every(p=>p.crop.width<=640&&p.crop.height<=640));});
