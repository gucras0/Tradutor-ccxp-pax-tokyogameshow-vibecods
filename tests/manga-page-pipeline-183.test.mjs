import assert from 'node:assert';import fs from 'node:fs';
const {planoPaginaManga,traduzirPaginaEmLote,agruparLotesPagina,parseLoteNumerado}=await import('../assets/manga-page-pipeline.js');
for(const n of [10,20,40]){
  const bubbles=Array.from({length:n},(_,i)=>({page:1,order:i+1,type:'fala',text:'t'+i,bbox:{x0:i,y0:0,x1:i+1,y1:1},lineBoxes:[],translation:'ok'+i,vision:true}));
  const plano=planoPaginaManga(bubbles,1);
  assert.equal(plano.ciclosComposicao,1,n+' regioes = 1 composicao');
  assert.deepEqual(plano.fases,['limpeza','reconstrucao','lettering','qc','checkpoint']);
  assert.equal(agruparLotesPagina(bubbles).flat().length,n);
}
let chamadasLote=0,retries=[];
const regioes=Array.from({length:5},(_,i)=>({page:1,text:'orig'+i,type:'fala'}));
const r=await traduzirPaginaEmLote(regioes,{
  traduzirLote:async ts=>{chamadasLote++;return ts.map((t,i)=>i===3?'':('trad'+i));},
  traduzirUm:async t=>{retries.push(t);return {texto:'retry-ok'};},
  validar:(b,t)=>!!t&&t!==b.text});
assert.equal(chamadasLote,1);assert.deepEqual(retries,['orig3']);
assert.equal(r.items[3].text,'retry-ok');assert.equal(r.stats.retriesIndividuais,1);
assert.deepEqual(parseLoteNumerado('1: a\n[2] b\n3. c',3),['a','b','c']);
const manga=fs.readFileSync('assets/manga.js','utf8');
assert(manga.includes('traduzirPaginaEmLote'));assert(!manga.includes('setTimeout(r, 25)'));
assert(manga.includes('localPuladosVisaoValida'),'visao valida nao retraduz');
const ml=fs.readFileSync('assets/modelo-local.js','utf8');
assert(ml.includes('traduzirQwenGgufBatch'));assert(ml.includes('prefillMs: null'));
console.log('manga-page-pipeline-183 ok');
const {unirDeteccoesPagina}=await import('../assets/manga-page-pipeline.js');
// Jump vertical/pequeno/SFX/titulo capa: uniao dedup, nada some
const unidas=unirDeteccoesPagina({
 ocr:[{text:'vertical',bbox:{x0:900,y0:0,x1:950,y1:400},type:'fala'}],
 ppocr:[{text:'vertical longo',bbox:{x0:902,y0:2,x1:952,y1:402},type:'fala'},{text:'pequeno',bbox:{x0:10,y0:10,x1:40,y1:30},type:'fala'}],
 visao:[{text:'ドン',translation:'BUM',bbox:{x0:100,y0:100,x1:300,y1:200},type:'onomatopeia'},{text:'TITULO',bbox:{x0:0,y0:0,x1:1000,y1:120},type:'titulo'}]});
assert.equal(unidas.length,4);assert.deepEqual(unidas[0].fontes,['ocr','ppocr']);
const planoCapa=planoPaginaManga([{text:'TITULO',type:'titulo',bbox:{x0:0,y0:0,x1:9,y1:9},untranslated:true}],1,{capaEditorial:true});
assert.equal(planoCapa.capaEditorial,true);assert.equal(planoCapa.regioes[0].estado,'sem-traducao');
assert.equal(planoCapa.totalRegioes,1,'regiao nao some se traducao falhar');
console.log('v6-deteccao-uniao ok');
const {tracePaginaV6}=await import('../assets/manga-page-pipeline.js');
const tr=tracePaginaV6({pagina:1,detectadas:10,aposMerge:9,lotes:2,retries:1,falhas:1,ms:{total:5000,translate:4000}});
assert.deepEqual(tr.etapas,[],'sem fases concluidas declaradas, trace nao inventa etapa');
assert.deepEqual(tr.etapasPrevistas,['detect','merge','plan','translate','retry','freeze','clean1','reconstruct1','letter1','QC1','checkpoint']);
assert.equal(tr.pronto,false,'regiao falha continua mascara QC Pronto falso');
assert.equal(tr.mascaraMantidaEmFalha,true);assert.equal(tr.msEtapa.clean1,null);
console.log('trace-v6 ok');
