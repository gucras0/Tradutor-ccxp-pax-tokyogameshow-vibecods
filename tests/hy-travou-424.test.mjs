import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pararHyMt3, estadoBotaoHyMt3, registroQuemTrabalhouAudit } from '../assets/modelo-local.js';
import { isOcrGarbage, fitMangaSpeechExactAnchor, mangaSemanticQC } from '../assets/manga.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Hy em Worker, pagina nunca trava, Parar e timeout nomeado',()=>{
  const worker=read('assets/hy-mt3-worker.js');
  assert.match(worker,/loadModel\(\[arquivo\]/); assert.doesNotMatch(worker,/loadModelFromUrl\(/); assert.match(worker,/SHA-256 Hy-MT3 divergiu/); assert.match(read('assets/download-retomavel.js'),/bytes divergem/); assert.match(worker,/postMessage/);
  const src=read('assets/modelo-local.js');
  assert.doesNotMatch(src,/new mod\.Wllama/);
  assert.match(src,/hy-mt3-worker\.js/); assert.match(src,/timeout nomeado/);
  assert.match(src,/sem retry infinito/); assert.match(src,/terminate/);
  assert.match(read('index.html'),/tencent-hy-mt3-parar[^>]*>Parar Hy-MT3/);
  assert.match(read('assets/basico.js'),/pararHyMt3/);
  assert.equal(pararHyMt3().estado,'parado');
  assert.match(estadoBotaoHyMt3('erro',{erro:'timeout'}).texto,/Gemini le japones, Smol\/local-balao/);
});
test('parcial11: kana/kanji solto nao e lixo, vai traduzir',()=>{
  for(const t of ['い','區','ン','三','に','り“ が','マン悪']) assert.equal(isOcrGarbage({text:t,confidence:10}),false,t);
  assert.equal(isOcrGarbage({text:'|'}),true);
  const measure=(t,size)=>t.length*size*0.6;
  const fit=fitMangaSpeechExactAnchor({x:400,y:400,width:60,height:40},'Malvado',1000,1400,[],measure,{anchor:{x:400,y:400,width:60,height:40}});
  assert.ok(fit,'ancora exata cabe');
  const src=read('assets/manga.js');
  assert.match(src,/bubble\.type !== 'onomatopeia'/);
});
test('quem trabalhou de verdade parcial11',()=>{
  const r=registroQuemTrabalhouAudit({provider:'gemini',model:'gemini-3.5-flash-lite',localOn:true,localModelId:'smollm2-360m',parts:[]});
  assert.equal(r.modeloLocal.usadoDeVerdade,false);
  assert.match(r.quemTrabalhou.join(' '),/gemini/);
  assert.equal(read('versao.txt').trim(),'1.1.494');
});

test('QC semantico numero negacao',()=>{assert.equal(mangaSemanticQC([{text:'80年ない',translation:'80 anos nao'}]).ok,true);assert.equal(mangaSemanticQC([{text:'80年ない',translation:'anos'}]).ok,false);});
