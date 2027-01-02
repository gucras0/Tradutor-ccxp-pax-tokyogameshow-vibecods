import assert from 'node:assert'; import fs from 'node:fs';
const {contextoQwenPagina,aplicarDecisaoContextualQwen,promptLotePagina,traduzirPaginaEmLote}=await import('../assets/manga-page-pipeline.js');
const regs=[{id_regiao:'p49-r1',order:1,type:'fala',text:'あなたはただ',translation:'You are merely',bbox:{x0:0,y0:0,x1:10,y1:10},lineBoxes:[{x0:1}],maskRects:[{x0:2}]},
{id_regiao:'p49-r2',order:2,type:'onomatopeia',text:'ドン',bbox:{x0:20,y0:0,x1:30,y1:10},lineBoxes:[],maskRects:[]},
{id_regiao:'p49-r3',order:3,type:'legenda',text:'弱',confidence:0.3,bbox:{x0:40,y0:0,x1:50,y1:10},lineBoxes:[],maskRects:[]}];
const ctx=contextoQwenPagina(regs);
assert.equal(ctx[0].kind,'dialogue'); assert.equal(ctx[1].kind,'SFX'); assert.equal(ctx[2].kind,'caption');
assert.equal(ctx[1].previousRegion,'p49-r1'); assert.equal(ctx[1].nextRegion,'p49-r3');
assert.equal(ctx[1].continuidade,true); assert.equal(ctx[2].fraca,true);
const prompt=promptLotePagina(regs.map(r=>r.text),{contextos:ctx});
assert.match(prompt,/\[2\] SFX/); assert.doesNotMatch(prompt,/bbox=|prev=|next=/); assert.doesNotMatch(prompt,/weak=1|continuity=1/);
assert.match(prompt,/do not break a sentence/);
// uncertain nunca remove, geometria congelada mesmo se decisao tentar mover
const r=aplicarDecisaoContextualQwen(regs,[{id_regiao:'p49-r3',status:'uncertain',confidence:0.2,bbox:{x0:999},detected:false,reason:'fraca'}]);
assert.equal(r.totalRegioes,3); assert.equal(r.regioes[2].status,'needs_review');
assert.equal(r.regioes[2].detected,true); assert.equal(r.regioes[2].bbox.x0,40);
assert.equal(r.qcReady,false); assert.equal(r.pronto,false);
assert.equal(r.regioes[2].qwenContexto.tokensIn,null); assert.equal(r.regioes[2].qwenContexto.prefillMs,null);
// lote: contexto chega ao motor, invalido vira needs_review sem sumir
let visto=null; const lote=await traduzirPaginaEmLote(regs.map(x=>({...x})),{
 traduzirLote:async(ts,o)=>{visto=o.contextos;return ['a','','c'];},
 traduzirUm:async()=>'', validar:(b,t)=>!!t});
assert.equal(visto.length,3); assert.equal(lote.stats.needsReview,1);
const manga=fs.readFileSync('assets/manga.js','utf8'), modelo=fs.readFileSync('assets/modelo-local.js','utf8'), motor=fs.readFileSync('assets/motor-sequencia.js','utf8');
assert.match(manga,/qwen_contexto=\$\{localPagina\.lotes > 0 \? 1 : 0\}/); assert.match(manga,/Math\.max\(localPagina\.needsReview/); assert.match(manga,/tokens_in=\$\{localPagina\.tokensIn/);
assert.match(modelo,/contextos: opts\.contextos/); assert.match(modelo,/tokensIn: r\.tokensIn \?\? null/);
assert.match(motor,/contextos = \[\]/);
const ruim=aplicarDecisaoContextualQwen(regs,[{id_regiao:'p49-r1',kind:'balao-magico'}]);
assert.equal(ruim.regioes[0].status,'needs_review'); assert.equal(ruim.qcReady,false);
assert.doesNotMatch(manga,/modelo_sha256=nao-fixado-nomeado/); assert.match(manga,/modelo_sha256=\$\{\/\^\[0-9a-f\]\{64\}\$/); assert.match(modelo,/sha256: 'ac2d97712095a558e31573f62f466a3f9d93990898b0ec79d7c974c1780d524a'/);
console.log('qwen-contexto-1235 ok');
