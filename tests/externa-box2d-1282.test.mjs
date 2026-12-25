import test from 'node:test';import assert from 'node:assert/strict';
import {validateMangaVisionBubbles,buildMangaVisionPrompt,validateVlmRegions,buildVlmPrompt} from '../assets/vlm-layout.js';
import {detectarCapacidadeLocal} from '../assets/modelo-local.js';
// Externa 25/12 10:32 autoria nao nomeada + docs oficiais Gemini:
// box_2d [ymin,xmin,ymax,xmax] 0-1000 e formato treinado; pedir
// x,y,w,h fora do formato desloca caixa. Pagina sintetica 1000x1400.
test('prompt pede box_2d e parser converte ymin xmin ymax xmax',()=>{
 assert.match(buildMangaVisionPrompt({}),/box_2d/);assert.match(buildVlmPrompt(),/box_2d/);
 const r=validateMangaVisionBubbles({bubbles:[{text:'あ',translation:'Ah',type:'fala',box_2d:[100,200,300,500],confidence:.95,order:1}]},1000,1400,{targetLanguage:'português'});
 assert.equal(r.bubbles.length,1);assert.deepEqual(r.bubbles[0].bbox,{x0:200,y0:140,x1:500,y1:420});});
test('legado x y w h continua aceito',()=>{
 const r=validateMangaVisionBubbles({bubbles:[{text:'あ',translation:'Ah',type:'fala',x:200,y:100,w:300,h:200,confidence:.95}]},1000,1400,{targetLanguage:'português'});
 assert.deepEqual(r.bubbles[0].bbox,{x0:200,y0:140,x1:500,y1:420});});
test('regioes livro box_2d',()=>{
 const r=validateVlmRegions({regions:[{type:'paragraph',box_2d:[100,200,300,500],confidence:.9}]},1000,1400);
 assert.equal(r.valid.length,1);assert.equal(r.valid[0].x,200);assert.equal(r.valid[0].y,140);});
test('aparelho honesto sem UA nao vira desktop',()=>{
 assert.equal(detectarCapacidadeLocal({userAgent:''}).plataforma,'nao-identificada');
 assert.equal(detectarCapacidadeLocal({userAgent:'Mozilla Android 14 Mobile'}).plataforma,'android');
 assert.equal(detectarCapacidadeLocal({userAgent:'Mozilla Windows NT 10.0'}).plataforma,'desktop');});
import {limparSaidaLocal} from '../assets/motor-sequencia.js';
test('continuity nao vaza traducao geral',()=>{assert.equal(limparSaidaLocal('SFX continuity=1 Bum'),'Bum');assert.equal(limparSaidaLocal('dialogue weak=1 Oi'),'Oi');});
