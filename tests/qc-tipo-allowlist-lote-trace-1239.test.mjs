import assert from 'node:assert';
const m=await import('../assets/manga-page-pipeline.js');
// QC por tipo (ZIP: fala/legenda/titulo/onomatopeia)
const qc=m.qcPorTipo([
 {tipo:'fala',destino:'balao'},{tipo:'fala',destino:'nao-pintado'},
 {tipo:'onomatopeia',destino:'nota'},{tipo:'legenda',destino:'balao',residuo:true},
 {tipo:'titulo',destino:'nota'}]);
assert.equal(qc.porTipo.fala.total,2);assert.equal(qc.porTipo.onomatopeia.nota,1);
assert.equal(qc.pronto,false);assert(qc.motivos.includes('fala:nao-pintado'));assert(qc.motivos.includes('legenda:residuo'));
// Swarm14e: onomatopeia em nota so e pronto com politica registrada
assert.equal(m.qcPorTipo([{tipo:'fala',destino:'balao'},{tipo:'onomatopeia',destino:'nota',politicaSfx:'legenda'}]).pronto,true);
assert.equal(m.qcPorTipo([{tipo:'fala',destino:'balao'},{tipo:'onomatopeia',destino:'nota'}]).pronto,false);
// allowlist positiva: constroi so campos permitidos
assert.deepEqual(m.filtrarAllowlistQwen({id_regiao:'r1',texto:'ola',bbox:{},pronto:true,kind:'dialogue'}),
 {id_regiao:'r1',texto:'ola',kind:'dialogue'});
// lote ctx: contexto prev/next/kind por item, teto itens
const regs=Array.from({length:10},(_,i)=>({id_regiao:'r'+i,text:'t'+i,type:'fala',order:i+1,bbox:{x0:i,y0:0,x1:i+1,y1:1}}));
const lotes=m.montarLoteContexto(regs);
assert.equal(lotes.length,4);assert.equal(lotes[0].length,3);
assert.equal(lotes[0][1].ctx.previousRegion,'r0');assert.equal(lotes[0][1].ctx.kind,'dialogue');
// trace regressao: qwen_contexto mentiroso e needs_review<falhas
const reg=m.compararTraceV6({translate_batches:0,qwen_contexto:1,needs_review:0,falhas:13,etapas:['detect','plan']});
assert.equal(reg.ok,false);assert(reg.motivos.includes('qwen-contexto-sem-lote'));
assert(reg.motivos.includes('needs-review-menor-que-falhas'));assert(reg.motivos.includes('etapas-faltando'));
assert.equal(m.compararTraceV6({translate_batches:1,qwen_contexto:1,needs_review:2,falhas:2,
 etapas:['detect','merge','plan','translate','retry','freeze','clean1','reconstruct1','letter1','QC1','checkpoint']}).ok,true);
console.log('qc-tipo-allowlist-lote-trace-1239 ok');
