import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {auditarClassesPagina,vereditoMedicaoBatch,verificarFraseProva}
  from '../assets/vlm-layout.js';
// Gustavo 25/12 11:48: terminar negligencias implementando de uma vez,
// igual tutorial, ordem de dependencia e prova. Local, sem publicar
// alem da v1.2.60 aprovada.
test('classes: balao aberto/conectado, legenda, placa, lateral, SFX',()=>{
 const r=auditarClassesPagina([
  {id_regiao:'a',tipo:'fala',destino:'interior-balao',grupoConectado:'g1'},
  {id_regiao:'b',tipo:'fala',destino:'interior-balao',grupoConectado:'g1'},
  {id_regiao:'c',tipo:'balao-aberto',destino:'interior-balao'},
  {id_regiao:'d',tipo:'legenda',destino:'caixa-legenda'},
  {id_regiao:'e',tipo:'placa',destino:'sobre-placa'},
  {id_regiao:'f',tipo:'lateral',destino:'margem-lateral'},
  {id_regiao:'g',tipo:'onomatopeia',destino:'legenda-rodape',
   politica:'desenhada-legenda-rodape',numeroLegenda:1}]);
 assert.equal(r.ok,true);assert.deepEqual(r.falhas,[]);
 assert.equal(r.contagem.fala,2);assert.equal(r.contagem.onomatopeia,1);});
test('classes: agrupar conectado, destino errado e SFX sem politica barram',()=>{
 const r=auditarClassesPagina([
  {id_regiao:'a',tipo:'fala',destino:'interior-balao',grupoConectado:'g1',agrupado:true},
  {id_regiao:'d',tipo:'legenda',destino:'interior-balao'},
  {id_regiao:'g',tipo:'onomatopeia',destino:'interior-balao'}]);
 assert.equal(r.ok,false);
 assert.ok(r.falhas.some(f=>f.includes('conectado-agrupado')));
 assert.ok(r.falhas.some(f=>f.includes('destino-errado:legenda')));
 assert.ok(r.falhas.some(f=>f.includes('sfx-sem-politica')));});
test('batch: mediana, dispersao e ganho de 10 por cento decidem',()=>{
 const runs=[16,32,64,16,32,64,16,32,64].map((batch,i)=>({batch,
  msBalao:batch===32?14000+i:batch===64?14500+i:16832,retry:0,erro:null}));
 const r=vereditoMedicaoBatch({runs,baselineMsBalao:16832,batchAtual:64});
 assert.equal(r.estado,'ganho-provado');assert.equal(r.batchEscolhido,32);
 assert.ok(r.porBatch[32].mediana<16832*0.9);
 const sem=vereditoMedicaoBatch({runs:runs.map(x=>({...x,msBalao:16500})),
  baselineMsBalao:16832,batchAtual:64});
 assert.equal(sem.estado,'ganho-nao-provado');assert.equal(sem.batchEscolhido,64);});
test('frase pronto/verde/provado exige SHA, contagem e imagem na linha',()=>{
 const sem=verificarFraseProva('pronto verde provado');
 assert.equal(sem.exigeProva,true);assert.equal(sem.ok,false);
 assert.deepEqual(sem.faltantes,['sha','contagem','imagem-ou-campo']);
 const com=verificarFraseProva(
  'provado campo pagina.png 36/36 SHA e2bbcaa0e98c89cb4c9b2bbf1651321420cb5634');
 assert.equal(com.ok,true);assert.deepEqual(com.faltantes,[]);
 assert.equal(verificarFraseProva('publicado local').estado,'PUBLICADO');});
test('tutorial cobre 95 itens em ordem de dependencia com prova',()=>{
 const s=readFileSync(new URL(
  '../docs/tutorial-terminar-projeto-negligencias.md',import.meta.url),'utf8');
 for(let i=1;i<=95;i++)assert.match(s,new RegExp(`\\| ${i} \\|`),`item ${i}`);
 for(const trecho of ['Ordem de dependência','Passo 1','Passo 9',
  'NÃO PROVADO','nenhum ticket fechado','v1.2.60','celular frio',
  'balão ≠ onomatopeia','16832','batch 16'])
  assert.ok(s.includes(trecho),trecho);});
