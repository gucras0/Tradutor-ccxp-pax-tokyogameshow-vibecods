import test from 'node:test';import assert from 'node:assert/strict';
import {diagAparelhoG15} from '../assets/vlm-layout.js';
import {medidasAparelhoReal,planoTermicoQwen} from '../assets/manga-page-pipeline.js';
// Externa latencia/temperatura G15: navegador nao le temperatura;
// externa so com fonte nomeada; ms negativo/infinito nao e medicao.
test('temperatura sem fonte ou invalida nunca vira medido',()=>{
 for(const temperaturaC of ['quente',NaN,Infinity,42]){
  const r=diagAparelhoG15({origem:'campo',temperaturaC,
   temposMs:{motor:1,ocr:1,desenho:1,pagina:1,balao:1}});
  assert.equal(r.calor,'nao-medido',String(temperaturaC));
  assert.equal(r.temperaturaC,null);assert.ok(r.faltantes.includes('calor'));}
 const ok=diagAparelhoG15({origem:'campo',temperaturaC:42,
  temperaturaFonte:'aida64-manual',
  temposMs:{motor:1,ocr:1,desenho:1,pagina:1,balao:1}});
 assert.equal(ok.calor,'medido-externo');assert.equal(ok.temperaturaC,42);
 assert.equal(ok.temperaturaFonte,'aida64-manual');});
test('latencia invalida vira null/faltante, nao zero inventado',()=>{
 const r=diagAparelhoG15({origem:'campo',temposMs:
  {motor:-1,ocr:Infinity,desenho:'',pagina:true,balao:10}});
 for(const f of ['tempo-motor','tempo-ocr','tempo-desenho','tempo-pagina'])
  assert.ok(r.faltantes.includes(f),f);
 assert.equal(r.temposMs.balao,10);
 const m=medidasAparelhoReal({frioMs:-5,aquecidoMs:Infinity,
  paginaMs:100,calorC:42});
 assert.equal(m.frioMs,null);assert.equal(m.aquecidoMs,null);
 assert.equal(m.paginaMs,100);assert.equal(m.calorC,null);
 const m2=medidasAparelhoReal({calorC:42,calorFonte:'adb-thermalservice'});
 assert.equal(m2.calorC,42);assert.equal(m2.calorFonte,'adb-thermalservice');});
test('pressao termica: bateria invalida nao inventa pressao, temp null',()=>{
 const p=planoTermicoQwen({userAgent:'Android',deviceMemoryGB:4,
  battery:{level:-1,charging:false}});
 assert.equal(p.bateriaNivel,null);assert.equal(p.temperatura,null);
 assert.equal(p.gpuUtil,null);assert.equal(p.calorEstado,'sem-api-web-nao-medido');});
