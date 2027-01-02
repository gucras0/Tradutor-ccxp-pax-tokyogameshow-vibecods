import assert from 'node:assert';
import fs from 'node:fs';
const m = await import('../assets/manga.js');
const cp = await import('../assets/checkpoint-desenho.js');

function imagem(W,H,retangulos=[]){
  const d=new Uint8ClampedArray(W*H*4).fill(255);
  for(const r of retangulos) for(let y=r.y;y<r.y+r.height;y++)
    for(let x=r.x;x<r.x+r.width;x++){const i=(y*W+x)*4;d[i]=d[i+1]=d[i+2]=0;}
  return d;
}
const opcoes={linhasPorPedaço:7,ceder:async()=>{}};
for(const [nome,d,W,H,bubbles,paint] of [
  ['limpa',imagem(160,120),160,120,[{type:'fala',text:'あ',bbox:{x0:10,y0:10,x1:100,y1:70},lineBoxes:[{x0:10,y0:10,x1:100,y1:70}]}],[]],
  ['residuo',imagem(160,120,[{x:30,y:25,width:18,height:24}]),160,120,[{type:'fala',text:'あ',bbox:{x0:10,y0:10,x1:100,y1:70},lineBoxes:[{x0:10,y0:10,x1:100,y1:70}]}],[]],
  ['pintado',imagem(160,120,[{x:30,y:25,width:18,height:24}]),160,120,[{type:'fala',text:'あ',bbox:{x0:10,y0:10,x1:100,y1:70},lineBoxes:[{x0:10,y0:10,x1:100,y1:70}]}], [{x:20,y:15,width:50,height:50}]],
]) {
  assert.deepEqual(await m.mangaResiduoFinalNosBaloesAsync(d,W,H,bubbles,paint,opcoes),
    m.mangaResiduoFinalNosBaloes(d,W,H,bubbles,paint),nome);
}
for(const fundoEscuro of [false,true]){
  const d=imagem(120,90,[{x:10,y:10,width:30,height:30}]);
  if(fundoEscuro) for(let i=0;i<d.length;i+=4){d[i]=d[i+1]=d[i+2]=0;}
  const rects=[{x:0,y:0,width:80,height:70}], texto=[{x:5,y:5,width:10,height:10}];
  assert.deepEqual(await m.mangaResiduoAposLimpezaAsync(d,120,90,rects,texto,{fundoEscuro,...opcoes}),
    m.mangaResiduoAposLimpeza(d,120,90,rects,texto,{fundoEscuro}));
}
for(const [nome,d,zones,sombra] of [
  ['limpa',imagem(180,140),[],[]],
  ['tinta',imagem(180,140,[{x:40,y:30,width:20,height:28}]),[],[]],
  ['zona',imagem(180,140,[{x:40,y:30,width:20,height:28}]),[{x:30,y:20,width:50,height:50}],[]],
  ['sombra',imagem(180,140),[],[{x:1,y:2,width:3,height:4}]],
]) {
  assert.deepEqual(await m.qcPixelsAsync(d,180,140,{regioesConhecidas:zones,detectorSombra:sombra,...opcoes}),
    m.qcPixels(d,180,140,{regioesConhecidas:zones,detectorSombra:sombra}),nome);
  assert.deepEqual(await m.mangaPixelResidueQCAsync(d,180,140,{zones,...opcoes}),
    m.mangaPixelResidueQC(d,180,140,{zones}),nome);
}
// Fora da mascara: mesmo numero, fatiado por linhas.
{
  const antes=imagem(90,70), depois=imagem(90,70,[{x:70,y:50,width:5,height:5},{x:10,y:10,width:4,height:4}]);
  const zonas=[{x:0,y:0,width:30,height:30}];
  assert.equal(await m.mangaForaMascaraAlteradosAsync(antes,depois,90,70,zonas,opcoes),25);
}
// Abort no meio: erro nomeado, nenhum resultado promovido.
{
  const ctl=new AbortController(); let cedidas=0;
  await assert.rejects(()=>m.mangaPixelResidueQCAsync(imagem(300,300),300,300,{
    signal:ctl.signal,linhasPorPedaço:10,
    ceder:async()=>{if(++cedidas===2)ctl.abort();}
  }),e=>e?.code==='ERR_QC_ABORTADO');
}
// Gate checkpoint: untranslated=false nao basta se QC reprovou/nao mediu.
assert.equal(cp.avaliarGateCheckpointDesenho({qcExecutado:true,untranslated:0,
  residuoJapones:0,qcFinalResiduo:1,detectorPosRemocao:0,
  foraMascaraAlterados:0,coberturaMascara:true}).gate,'FAIL');
assert.equal(cp.avaliarGateCheckpointDesenho({qcExecutado:true,untranslated:0,
  residuoJapones:0,qcFinalResiduo:0,detectorPosRemocao:0,
  foraMascaraAlterados:null,coberturaMascara:true}).gate,'FAIL');
assert.equal(cp.avaliarGateCheckpointDesenho({qcExecutado:true,untranslated:0,
  residuoJapones:0,qcFinalResiduo:0,detectorPosRemocao:0,
  foraMascaraAlterados:0,coberturaMascara:true}).gate,'PASS');
// Producao usa async + gate derivado do QC, nao untranslated sozinho.
const src=fs.readFileSync('assets/manga.js','utf8');
assert(src.includes('await qcPixelsAsync('));
assert(src.includes('await mangaResiduoFinalNosBaloesAsync('));
assert(src.includes('await mangaForaMascaraAlteradosAsync('));
assert(src.includes('avaliarGateCheckpointDesenho('));
assert(!src.includes("gate: bubbles.some(b => b.untranslated) ? 'FAIL' : 'PASS'"));
console.log('qc-fatiado-checkpoint-12164 ok');
