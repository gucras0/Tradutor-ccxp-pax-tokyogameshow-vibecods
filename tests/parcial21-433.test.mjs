import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planSegundaLeituraRegioes, mergeSegundaLeituraBubbles,
  mangaLeituraCompletaQC } from '../assets/manga.js';
import { provaLocalPlan } from '../assets/modelo-local.js';
// Parcial21 v432: 0 sem traducao, sem residuo, segunda leitura
// 3 regioes/3 falhas/0 novos + 5 fracas nunca relidas.
test('fracas entram na segunda leitura agrupadas teto 4GB', () => {
  const fortes = [0,1,2].map(i=>({bbox:{x:100+i*40,y:100,width:30,height:30}}));
  const fracas = [0,1,2,3,4].map(i=>({bbox:{x:120+i*40,y:160,width:25,height:25}}));
  const r = planSegundaLeituraRegioes(fortes, 1179, 1724,
    { fracas, memoriaGB: 4 });
  assert.ok(r.length <= 4);
  assert.equal(r.reduce((a,p)=>a+p.regioes,0), 8);
  assert.equal(r.reduce((a,p)=>a+p.fracas,0), 5);
  assert.ok(r.every(p=>p.crop.width<=640&&p.crop.height<=640));
});
test('duplicado ja traduzido confirma, nao falha', () => {
  const ex=[{text:'ola',bbox:{x0:100,y0:100,x1:200,y1:160}}];
  const r=mergeSegundaLeituraBubbles(ex,
    [{text:'ola',bbox:{x0:102,y0:102,x1:198,y1:158}}],1);
  assert.equal(r.adicionados,0); assert.equal(r.duplicados,1);
});
test('balao novo segunda leitura lugar exato', () => {
  const r=mergeSegundaLeituraBubbles([],
    [{text:'看板',bbox:{x0:500,y0:600,x1:560,y1:700}}],1);
  assert.equal(r.adicionados,1);
  assert.equal(r.bubbles[0].bbox.x0,500);
  assert.equal(r.bubbles[0].segundaLeitura,true);
});
test('QC completa so sem falha nem fraca sem correspondente', () => {
  assert.equal(mangaLeituraCompletaQC({regioesSemBalao:8,
    regioesRelidas:8,fracosSemCorrespondente:0}).estado,'leitura-completa');
  assert.equal(mangaLeituraCompletaQC({regioesSemBalao:3,
    regioesRelidas:0,fracosSemCorrespondente:5}).estado,'leitura-incompleta');
});
test('prova local sem baixar criterios licenca tamanho 4GB', () => {
  const p=provaLocalPlan({deviceMemoryGB:4,webgpuOk:false,shaderF16:false});
  assert.equal(p.baixouAlgo,false);
  assert.match(p.criterios[0].estado,/risco-4gb/);
  assert.equal(p.criterios[0].licenca,'MIT+Apache-2.0');
  assert.match(p.criterios[1].estado,/sem-webgpu/);
  assert.equal(p.criterios[1].downloadMB,198);
  assert.match(p.campoFrio,/nao-provado/);
});
import { mangaRenderedTextQC, layoutMangaLegendText,
  planMangaSfxFootnotes } from '../assets/manga.js';
test('renderizado hifen residuo fragmento barrado', () => {
  for (const l of ['correspond-','concentra-','desonhec-','し熟睡','S-SI-p'])
    assert.equal(mangaRenderedTextQC([l]).ok,false,l);
  assert.equal(mangaRenderedTextQC(['corresponder']).ok,true);
  assert.equal(mangaLeituraCompletaQC({renderizado:['correspond-']}).ok,false);
});
test('legenda nunca hifeniza meio palavra', () => {
  const r=layoutMangaLegendText('corresponder concentração desconhecido',
    {x:0,y:0,width:120,height:200},(t,s)=>t.length*s*0.55);
  assert.ok(!r.lines.some(l=>/-$/.test(l)));
});
test('rodape JBC indice unico sem duplicado', () => {
  const nota=(x)=>({text:'ドド',translation:'rumor',
    bbox:{x0:x,y0:100,x1:x+50,y1:160}});
  const r=planMangaSfxFootnotes([nota(100),nota(300),
    {text:'バン',translation:'baque',bbox:{x0:500,y0:100,x1:560,y1:160}}],
    1000,1400);
  assert.equal(r.items.length,3,'cada onomatopeia marcador');
  assert.deepEqual(r.items.map(i=>i.marker),['*1','*1','*2'],'repetida compartilha legenda');
  assert.equal(new Set(r.footer.lines.map(l=>l.text)).size,
    r.footer.lines.length);
});
