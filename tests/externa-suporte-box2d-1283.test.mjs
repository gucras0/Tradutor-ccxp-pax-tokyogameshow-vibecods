import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {validateMangaVisionBubbles,escalaVisaoPagina,erroCentroCaixas} from '../assets/vlm-layout.js';
import {promptLotePagina} from '../assets/manga-page-pipeline.js';
import {logsPorBalao} from '../assets/manga-hibrido.js';
// Externa suporte 25/12 10:38 autoria nao nomeada, pagina sintetica.
test('prompt lote sem weak continuity na origem',()=>{
 const p=promptLotePagina(['あ','い'],{contextos:[{kind:'dialogue',fraca:true,continuidade:true},{kind:'sfx',continuidade:true}]});
 assert.doesNotMatch(p,/weak=1|continuity=1/);});
test('formato recebido e bruto no balao e log',()=>{
 const r=validateMangaVisionBubbles({bubbles:[{text:'あ',translation:'Ah',type:'fala',box_2d:[100,200,300,500],confidence:.95}]},1000,1400,{targetLanguage:'português'});
 assert.equal(r.bubbles[0].formatoCaixa,'box_2d');assert.deepEqual(r.bubbles[0].caixaBruta,[100,200,300,500]);
 const log=logsPorBalao([{...r.bubbles[0],page:17,localIndex:1,redraw:'paint'}],{});
 assert.equal(log.registros[0].formatoCaixa,'box_2d');assert.deepEqual(log.registros[0].caixaBruta,[100,200,300,500]);});
test('escala resize 1080 eixos nomeados',()=>{
 const e=escalaVisaoPagina({srcW:720,srcH:1008,pageWidth:1440,pageHeight:2016});
 assert.equal(e.fatorX,2);assert.equal(e.fatorY,2);assert.equal(e.srcW,720);});
test('criterio erro centro sintetico vertical e deslocado',()=>{
 const ok=erroCentroCaixas([{esperada:{x0:800,y0:100,x1:860,y1:400},recebida:{x0:805,y0:105,x1:865,y1:405}}]);
 assert.ok(ok.medio<=12&&ok.maximo<=20&&ok.aceita);
 const mau=erroCentroCaixas([{esperada:{x0:100,y0:100,x1:200,y1:200},recebida:{x0:140,y0:100,x1:240,y1:200}}]);
 assert.equal(mau.aceita,false);});
test('fiacao escala no relatorio manga',()=>{
 const s=readFileSync(new URL('../assets/manga.js',import.meta.url),'utf8');
 assert.match(s,/VISAO_ESCALA/);assert.match(s,/srcW=/);});
import {checklistP0Pagina} from '../assets/manga-page-pipeline.js';
test('tres numeros cobertura residuo traducao cobriu',()=>{
 const b=[{id_regiao:'a',text:'x',translation:'y',destino:'balao'}];
 const mau=checklistP0Pagina(b,{glossarioCheckpoint:true,painelSpreadRtl:true,detectados:8,manual:10,residuoJapones:3,traducaoCobriuLetra:false});
 assert.equal(mau.pronto,false);assert.ok(mau.motivos.includes('pagina:cobertura-detectados-menor-manual'));
 assert.ok(mau.motivos.includes('pagina:japones-residual-apagamento'));assert.ok(mau.motivos.includes('pagina:traducao-nao-cobriu-letra'));
 assert.deepEqual(mau.tresNumeros,{detectados:8,manual:10,residuoJapones:3,traducaoCobriuLetra:false});
 const bom=checklistP0Pagina(b,{glossarioCheckpoint:true,painelSpreadRtl:true,detectados:10,manual:10,residuoJapones:0,traducaoCobriuLetra:true,qcFinalResiduo:0,detectorPosRemocao:0,foraMascaraAlterados:0,contornoAlterado:0,coberturaMascara:true,denominador:5});
 assert.equal(bom.pronto,true);});
test('fonte leitura contagem visao tesseract ppocr nenhuma',()=>{
 const s=readFileSync(new URL('../assets/manga.js',import.meta.url),'utf8');
 assert.match(s,/FONTE_LEITURA visao=/);assert.match(s,/tesseract=/);assert.match(s,/ppocrv5=/);assert.match(s,/nenhuma=/);});
import {tabelaDebugCaixa} from '../assets/vlm-layout.js';
test('centro detectado log e tabela debug sintetica',()=>{
 const r=validateMangaVisionBubbles({bubbles:[{text:'あ',translation:'Ah',type:'fala',box_2d:[100,200,300,500],confidence:.95}]},1000,1400,{targetLanguage:'português'});
 assert.deepEqual(r.bubbles[0].centroDetectado,{x:350,y:280});
 const log=logsPorBalao([{...r.bubbles[0],page:17,localIndex:1,redraw:'paint'}],{});
 assert.deepEqual(log.registros[0].centroDetectado,{x:350,y:280});
 const t=tabelaDebugCaixa([{formatoRecebido:'box_2d',caixaBruta:[100,200,300,500],centroDetectado:{x:350,y:280},centroReal:{x:355,y:275},textoDetectado:'あ',textoReal:'あ',coberturaMascara:1}]);
 assert.equal(t[0].deltaX,-5);assert.equal(t[0].deltaY,5);assert.equal(t[0].sucesso,true);});
import {validacaoCaixaPagina} from '../assets/vlm-layout.js';
test('validacao barata ordem 4 3 6 9 5 grok',()=>{
 const bom=validacaoCaixaPagina({erroCentroMedio:5,erroCentroMax:10,formatoCaixa:'box_2d',detectados:19,manual:20,residuoCjk:0,escala:{fatorX:2,fatorY:2},coberturaMascara:.95,fonte:'visao',traducao:'Oi'});
 assert.equal(bom.ok,true);
 const mau=validacaoCaixaPagina({erroCentroMedio:30,erroCentroMax:40,formatoCaixa:'legado-xywh',detectados:10,manual:20,residuoCjk:3,escala:{fatorX:2,fatorY:1},coberturaMascara:.5,fonte:'nenhuma',traducao:'continuity=1 Oi'});
 assert.equal(mau.ok,false);assert.ok(mau.motivos.length>=6);});
import {gerarMaskRects,margemAdaptativaMask} from '../assets/manga.js';
test('margem adaptativa cobre deslocado sem sair destino',()=>{
 const b={bbox:{x0:100,y0:100,x1:160,y1:300},interiorBox:{x0:80,y0:80,x1:200,y1:340}};
 assert.ok(margemAdaptativaMask(b)>=12&&margemAdaptativaMask(b)<=24);
 const r=gerarMaskRects(b,1000,1400,margemAdaptativaMask(b))[0];
 assert.ok(r.x>=80&&r.y>=80&&r.x+r.width<=200&&r.y+r.height<=340);});
import {planoDilatacaoMascara} from '../assets/manga-reconstrucao-textura.js';
test('dilatacao proporcional fonte presa interior',()=>{
 assert.equal(planoDilatacaoMascara({fontePx:20}).dilatacaoPx,2);
 assert.equal(planoDilatacaoMascara({fontePx:40}).dilatacaoPx,5);
 const p=planoDilatacaoMascara({fontePx:30,interior:{x0:0,y0:0,x1:100,y1:200}});
 assert.ok(p.interiorSeguro.x0>=1&&p.interiorSeguro.x1<=99);});
import {politicaOnomatopeia} from '../assets/manga-page-pipeline.js';
test('onomatopeia padrao Gustavo desenhada legenda rodape',()=>{
 assert.equal(politicaOnomatopeia({tipo:'onomatopeia'}).politica,'desenhada-legenda-rodape');
 assert.equal(politicaOnomatopeia({tipo:'onomatopeia',fundoLiso:true}).politica,'desenhada-legenda-rodape');
 assert.equal(politicaOnomatopeia({tipo:'fala'}).politica,'interior-balao');});
import {planoLetterboxSegmentador} from '../assets/vlm-layout.js';
test('letterbox 1600 cinza114 escala pad proprio',()=>{
 const p=planoLetterboxSegmentador({largura:800,altura:1200});
 assert.equal(p.tamanho,1600);assert.equal(p.cinza,114);assert.ok(p.escala>1);assert.ok(p.padY>=0);});
import {reconciliarContagens,classificarErroVisao,verificarFraseProva} from '../assets/vlm-layout.js';
test('negligencias 41-50 reconcilia classifica frase',()=>{
 const r=reconciliarContagens({detectados:353,regioes:351,residuoBarrando:56,qcRegioes:58});
 assert.equal(r.diferencaDetectadosRegioes,2);assert.equal(r.instrumentosSeparados,true);
 assert.equal(classificarErroVisao({status:429}).classe,'cota-ou-ritmo');
 assert.equal(classificarErroVisao({status:503}).classe,'servico-indisponivel');
 assert.equal(verificarFraseProva('pronto verde provado').exigeProva,true);
 assert.equal(verificarFraseProva('publicado local').estado,'PUBLICADO');});
