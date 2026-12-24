import test from 'node:test'; import assert from 'node:assert';
import { medidasAparelhoReal, provaPixelCompleta, checklistP0Pagina } from '../assets/manga-page-pipeline.js';
test('medidas null honesto', () => { const m = medidasAparelhoReal({ paginaMs: 1200, longTasks: 3 });
  for (const k of ['frioMs','aquecidoMs','loteMs','filaMs','leituraMs','geracaoMs','validacaoMs','retryMs','carregamentoModeloMs','memoriaMB','calorC']) assert.equal(m[k], null, k);
  assert.equal(m.paginaMs, 1200); assert.equal(m.longTasks, 3); });
test('pixel fora mascara e caixa branca', () => { const antes = new Uint8ClampedArray(4*4*4), depois = new Uint8ClampedArray(4*4*4);
  for (let i=0;i<16;i++){ antes.set([i*10%255,50,50,255], i*4); depois.set([255,255,255,255], i*4); }
  const p = provaPixelCompleta({ antes, depois, largura:4, mascara:[{x0:1,y0:1,x1:3,y1:3}], regioes:[{id_regiao:'a', destino:'balao', letterBox:{x:1,y:1,width:1,height:1}, destinoBox:{x0:0,y0:0,x1:4,y1:4}}] });
  assert.ok(p.motivos.includes('pagina:pixel-fora-mascara')); assert.ok(p.motivos.includes('pagina:caixa-branca-reconstrucao')); assert.equal(p.ok,false); });
test('letra fora e sem destino barram', () => { const p = provaPixelCompleta({ regioes:[
  {id_regiao:'a', destino:'balao', letterBox:{x:9,y:9,width:2,height:2}, destinoBox:{x0:0,y0:0,x1:4,y1:4}},
  {id_regiao:'b', text:'texto'}]});
  assert.ok(p.motivos.includes('a:lettering-fora-destino')); assert.ok(p.motivos.includes('b:texto-sem-destino')); });
test('checklist sem destino', () => { const c = checklistP0Pagina([{id_regiao:'b', text:'x'}], {glossarioCheckpoint:true, painelSpreadRtl:true});
  assert.ok(c.motivos.includes('b:texto-sem-destino')); assert.equal(c.pronto,false); });
