import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {metricasPaginaProvada} from '../assets/vlm-layout.js';
import {numerarLegendasSfx} from '../assets/manga-page-pipeline.js';
// Revisao externa 25/12 10:58 autoria nao nomeada: pagina sintetica.
const paginaOk=()=>metricasPaginaProvada({
 categorias:{fala:{esperados:10,detectados:10,traduzidos:10},
  legenda:{esperados:5,detectados:5,traduzidos:5},
  onomatopeia:{esperados:5,detectados:5,traduzidos:5}},
 paresCentro:[{esperada:{x0:100,y0:100,x1:200,y1:300},recebida:{x0:105,y0:105,x1:205,y1:305}}],
 paginaOriginal:{largura:1200,altura:1800},
 coberturaLetra:{cobertos:980,total:1000},contornoDiff:0,logCompleto:true,
 regioes:[{id_regiao:'p1-r1',tipo:'fala',residuoJapones:0},
  {id_regiao:'p1-r2',tipo:'onomatopeia',politica:'desenhada-legenda-rodape',numeroLegenda:1,residuoJapones:40}]});
test('formulas denominadores separados e residual exclui SFX manter',()=>{
 const r=paginaOk();assert.equal(r.estado,'provada');assert.equal(r.ok,true);
 assert.equal(r.metricas.deteccao.fala.formula,'detectados/esperadosManual');
 assert.equal(r.metricas.deteccao.fala.valor,1);
 assert.equal(r.metricas.traducao.fala.formula,'traduzidos/detectados');
 assert.equal(r.metricas.coberturaLetra.formula,'pixelsLetraCobertos/pixelsLetraTotal');
 assert.equal(r.metricas.coberturaLetra.valor,0.98);
 assert.equal(r.metricas.residualJapones.valor,0);
 assert.equal(r.metricas.residualJapones.excluidosSfxManter,1);});
test('categoria com poucos itens e nao-medido, nao aprovado',()=>{
 const r=metricasPaginaProvada({categorias:{fala:{esperados:10,detectados:10,traduzidos:10},
  onomatopeia:{esperados:2,detectados:2,traduzidos:2}},
  paresCentro:[{esperada:{x0:0,y0:0,x1:100,y1:100},recebida:{x0:0,y0:0,x1:100,y1:100}}],
  paginaOriginal:{largura:1200,altura:1800},coberturaLetra:1,contornoDiff:0,logCompleto:true,regioes:[]});
 assert.equal(r.ok,false);assert.equal(r.estado,'nao-medido');
 assert.ok(r.naoMedidos.includes('categoria:onomatopeia:minimo-5'));});
test('erro centro declara resolucao original e fracao lado menor',()=>{
 const r=paginaOk();assert.deepEqual(r.metricas.erroCentro.paginaOriginal,{largura:1200,altura:1800});
 assert.ok(r.metricas.erroCentro.medioPx<=12&&r.metricas.erroCentro.maximoPx<=20);
 assert.ok(r.metricas.erroCentro.maximoFracaoLadoMenor>0);
 const sem=metricasPaginaProvada({categorias:{},paresCentro:[{esperada:{x0:0,y0:0,x1:10,y1:10},recebida:{x0:0,y0:0,x1:10,y1:10}}]});
 assert.ok(sem.naoMedidos.includes('erro-centro:sem-resolucao-original'));});
test('legenda SFX numerada ligada a regiao, unica',()=>{
 const r=numerarLegendasSfx([{id_regiao:'a',tipo:'fala'},{id_regiao:'b',tipo:'onomatopeia'},
  {id_regiao:'c',tipo:'sfx'}]);
 assert.equal(r[0].numeroLegenda,undefined);
 assert.deepEqual(r.slice(1).map(x=>[x.id_regiao,x.numeroLegenda,x.legendaLigacao]),
  [['b',1,'b'],['c',2,'c']]);});
test('roadmap formulas mapa 40 para 16 tickets e CI SHA',()=>{
 const s=readFileSync(new URL('../docs/ROADMAP.md',import.meta.url),'utf8');
 assert.match(s,/detectados ÷ esperadosManual/);assert.match(s,/traduzidos ÷ detectados/);
 assert.match(s,/pixelsLetraCobertos ÷ pixelsLetraTotal/);
 assert.match(s,/mínimo de 5 itens por categoria/);assert.match(s,/não-medido/);
 assert.match(s,/residual.*exclui.*onomatopeia.*manter/is);
 assert.match(s,/56.*legenda 31.*fala 12.*título 11.*onomatopeia 2/is);
 assert.match(s,/legenda numerada/);assert.match(s,/Item 1–16/);
 assert.match(s,/127 abertos.*nenhum fechado pela IA/is);
 assert.match(s,/SHA completo.*run verde do mesmo SHA/is);});
