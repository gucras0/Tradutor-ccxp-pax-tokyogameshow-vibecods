import test from 'node:test';
import assert from 'node:assert/strict';
import { compareDetectorCoverage, shadowCandidateWeakness } from '../assets/manga-hibrido.js';
import { mangaNoteCleanPlan, mangaTextBackdropPlan, mangaAnchorRecord, mangaFirstReadSnapshot, mangaRecompiledPageQC, summarizeMangaAudit } from '../assets/manga.js';

const cand=(over={})=>({bbox:{x0:100,y0:100,x1:260,y1:220},fill:.82,inkRatio:.08,coreInkRatio:.06,inkRuns:{col:4,row:5},pageWidth:1000,pageHeight:1400,...over});

test('ZIP91 detector: arte sem padrao de letreiro e fraca nomeada, fala forte vira revisao',()=>{
  assert.ok(shadowCandidateWeakness(cand({inkRuns:{col:1,row:1}})).includes('tinta-sem-padrao-de-letreiro'));
  const cov=compareDetectorCoverage([cand()],[]);
  assert.equal(cov.missed.length,1);
  assert.equal(cov.missed[0].revisao,'revisar-ou-reler-regiao');
});

test('ZIP91 QC final: zona ja pintada/rodape cobre candidato, resíduo fora continua barrando',()=>{
  const zone={x:90,y:90,width:190,height:150};
  assert.equal(compareDetectorCoverage([cand()],[],{zones:[zone]}).missed.length,0);
  assert.equal(compareDetectorCoverage([cand()],[],{zones:[{x:0,y:0,width:10,height:10}]}).missed.length,1);
});

test('ZIP91 overlay nota: remove japones do letreiro antes da nota, sem apagar sem traducao',()=>{
  const b={type:'fala',text:'ねぇ聞いて',translation:'Ei, escuta',bbox:{x0:100,y0:100,x1:180,y1:220},lineBoxes:[{x0:110,y0:110,x1:150,y1:210}]};
  const plan=mangaNoteCleanPlan(b,1000,1400);
  assert.equal(plan.removeOriginal,true); assert.ok(plan.maskRects.length);
  const qc=mangaRecompiledPageQC([{...b,action:'note',maskApplied:true,maskRects:plan.maskRects}]);
  assert.equal(qc.overlay.length,0); assert.equal(qc.revisaoPendente.length,1); assert.equal(qc.ok,false);
  assert.equal(mangaNoteCleanPlan({...b,translation:'',untranslated:true},1000,1400).removeOriginal,false);
});

test('transparencia: legenda/nota sobre arte sem caixa opaca, balao limpo recompilado',()=>{
  const art=mangaTextBackdropPlan({type:'legenda',sobreArte:true});
  assert.equal(art.opaque,false); assert.equal(art.alpha,0); // v448 sem fundo branco assert.equal(art.contrast,'halo-legivel');
  const note=mangaTextBackdropPlan({type:'fala',action:'note'});
  assert.equal(note.opaque,false);
  const balloon=mangaTextBackdropPlan({type:'fala',refinedBox:true});
  assert.equal(balloon.mode,'balao-recompilado');
});

test('ZIP91 auditoria: detector forte barra nomeando revisao, fraco nao libera resíduo forte',()=>{
  const a=summarizeMangaAudit({stats:{pages:49,bubbles:493,detectorSemBalao:87,detectorRevisao:[{page:43,bbox:{x0:1,y0:2,x1:3,y1:4}}]},pageBubbles:[[]]});
  assert.equal(a.complete,false);
  assert.ok(a.falhas.some(f=>/revisão nomeada|revisao nomeada/i.test(f)));
});

test('ancora e primeira leitura guardadas reusam sem nova chamada',()=>{
  const b={type:'legenda',text:'日本語',translation:'Portugues',bbox:{x0:10,y0:20,x1:110,y1:80},lineBoxes:[{x0:15,y0:25,x1:100,y1:70}],maskRects:[{x:5,y:15,width:110,height:70}]};
  const a=mangaAnchorRecord(b,43,1);
  assert.equal(a.pagina,43); assert.equal(a.balao,2); assert.deepEqual(a.bboxOriginal,b.bbox);
  const snap=mangaFirstReadSnapshot([b],43);
  assert.equal(snap.reusarSemNovaChamada,true); assert.equal(snap.ancoras[0].traducao,'Portugues');
  const audit=summarizeMangaAudit({stats:{pages:1,bubbles:1},pageBubbles:[[{...b,page:43,redraw:'note'}]]});
  assert.equal(audit.metricas.ancoras[0].pagina,43);
});
