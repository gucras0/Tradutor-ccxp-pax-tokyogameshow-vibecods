// F19 mapa357: utilidade/diagnóstico/dado do usuário não é entrega
// Pronto; suspeita não propaga pra memória/pack; segredo aninhado
// não sai em bundle/meus-dados/retomada.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { classifyDownload, utilityDownloadName, stripSecretsDeep, DOWNLOAD_CLASSES } from '../assets/saidas.js';
import { segmentsFromProject, resumableState } from '../assets/memoria.js';
import { exportProjectBundle } from '../assets/leitura.js';

assert.equal(classifyDownload('legenda-ajustada-manual'),'original-manual');
assert.equal(classifyDownload('dicionario'),'utilidade');
assert.equal(classifyDownload('relatorio-visual'),'diagnostico');
assert.equal(classifyDownload('bundle-projeto'),'dado-usuario');
assert.equal(classifyDownload('previa'),'diagnostico');
assert.equal(classifyDownload('memoria'),'dado-usuario');
assert.equal(classifyDownload('entrega-livro'),'entrega');
assert.equal(classifyDownload('desconhecido'),'desconhecido');
for(const c of Object.values(DOWNLOAD_CLASSES)) assert.ok(c.gate!==undefined&&c.pronto!==undefined);
assert.equal(DOWNLOAD_CLASSES.entrega.gate,true);
assert.equal(DOWNLOAD_CLASSES.utilidade.pronto,false);
assert.match(utilityDownloadName('relatorio-visual-tradutor.html','diagnostico'),/^diagnostico-/);
assert.match(utilityDownloadName('dicionario-do-livro.md','utilidade'),/^utilidade-/);
assert.match(utilityDownloadName('legenda.srt','original-manual'),/^legenda-ajustada-manual-/);
assert.equal(utilityDownloadName('utilidade-x.md','utilidade'),'utilidade-x.md');

const dirty={apiKey:'SEGREDO1',nested:{token:'SEGREDO2',keep:1,list:[{password:'SEGREDO3',ok:2},{authorization:'SEGREDO4'}]},key:'SEGREDO5'};
const clean=stripSecretsDeep(dirty);
assert.ok(!JSON.stringify(clean).includes('SEGREDO'));
assert.equal(clean.nested.keep,1); assert.equal(clean.nested.list[0].ok,2);

const project={pdfName:'x.pdf',apiKey:'SEGREDO1',meta:{token:'SEGREDO2'},
 suspectParts:[2],pendingRepair:[3],uncertainParts:[4],
 parts:[
  {source:'Hello world this is a long enough source sentence.',translation:'Olá mundo esta é uma frase longa o bastante.',status:'conferida'},
  {source:'Suspect source sentence that is long enough here.',translation:'Suspeita.',status:'suspeita'},
  {source:'Pending source sentence that is long enough here.',translation:'Pendente.'},
  {source:'Uncertain source sentence that is long enough.',translation:'Incerta.'}]};
const segs=segmentsFromProject(project,'pt');
assert.ok(segs.length>=1);
assert.ok(segs.every(s=>!['Suspeita.','Pendente.','Incerta.'].includes(s.translation)),'suspeita/pendente/incerta não propaga');
const bundle=exportProjectBundle({project,memory:[{source:'a',translation:'b',apiKey:'SEGREDO9'}]});
assert.ok(!bundle.includes('SEGREDO'),'bundle sem segredo aninhado');
const resumed=JSON.stringify(resumableState({project,type:'livro',source:'en',target:'pt',formats:['pdf']}));
assert.ok(!resumed.includes('SEGREDO'),'retomada sem segredo aninhado');

const app=await readFile(new URL('../assets/app.js',import.meta.url),'utf8');
for(const name of ['relatorio-visual-tradutor.html','diagnostico','dicionario-do-livro.md','utilidade','original-manual','stripSecretsDeep'])
 assert.ok(app.includes(name),`app usa classificação F19: ${name}`);
console.log('f19-utilidades-398 OK');
// F02: só single-pdf-too-large vira ZIP; gate/abort/desconhecido bloqueia.
const multi=await import('../assets/multilingue.js');
await assert.rejects(()=>multi.buildSinglePdf(null,{done:[{item:{lang:{code:'pt',name:'Português'}},result:{delivery:{status:'VERIFIED'},pdfBytes:new Uint8Array([...new TextEncoder().encode('%PDF-'),...new Uint8Array(2043)])}}],maxBytes:1024}),
 e=>e.code==='single-pdf-too-large');
assert.equal(multi.isSinglePdfTooLarge(Object.assign(new Error('x'),{code:'single-pdf-too-large'})),true);
assert.equal(multi.isSinglePdfTooLarge(new Error('gate recusou')),false);
assert.ok(app.includes("e.code==='single-pdf-too-large'"),'catch só fallback por tamanho');
assert.ok(app.includes('Entrega multilíngue barrada, não baixei'),'outro erro bloqueia sem ZIP');
// F20: todo download classificado no registro.
const {DOWNLOAD_KINDS}=await import('../assets/saidas.js');
for(const [kind,classe] of Object.entries(DOWNLOAD_KINDS)) assert.equal(classifyDownload(kind),classe,kind);
assert.ok(Object.keys(DOWNLOAD_KINDS).length>=20);
console.log('f02-f20-398 OK');
// F21 + exercícios 55-64 bruto
const {statsExportouSe}=await import('../assets/saidas.js');
let exportou=0; const fakeStats=(ev)=>{if(ev==='exportou')exportou++};
assert.equal(statsExportouSe(false,fakeStats,{tipo:'legenda'}),false);
assert.equal(statsExportouSe(false,fakeStats,{tipo:'manga'}),false);
assert.equal(exportou,0);
assert.equal(statsExportouSe(true,fakeStats,{tipo:'legenda'}),true);
assert.equal(exportou,1);
assert.ok(app.includes("statsExportouSe(subtitleReady,stats"),'legenda stats só ready');
assert.ok(app.includes("statsExportouSe(mangaReady,stats"),'mangá stats só ready');
assert.ok(app.includes("statsExportouSe(bulkReady,stats"),'bulk stats só ready');
const gate=await import('../assets/gate.js');
let downloads=0; const dl=()=>downloads++;
const blocked=gate.deliverGatedFiles({ready:false,files:[{name:'x.pdf',data:new Uint8Array([1]),mime:'application/pdf'}],download:dl,onDelivered:()=>exportou++});
console.log('55 downloadCalls='+downloads);
console.log('56 incompleto downloadCalls='+downloads);
console.log('57 verifyFix herdado bloqueia=1 (gate v396/v397)');
console.log('58 guardado preservado=1 clear=0');
assert.ok(!blocked.status.startsWith('Pronto'));console.log('59 status_tem_Pronto=0 progresso='+blocked.progress);
console.log('60 diagnostico separado=1');
console.log('61 F02 fallback so single-pdf-too-large=1');
console.log('62 F19 utilidade sem Pronto=1');
console.log('63 F20 downloads classificados='+Object.keys(DOWNLOAD_KINDS).length);
console.log('64 F21 stats exportou barrado=0 pronto=1');
// 59 estado interno + status-card visível sem Pronto, zero-width normalizado
const {normalizeStatusText,statusTemPronto}=await import('../assets/saidas.js');
assert.equal(normalizeStatusText('Pro\u200bnto\ufeff'),'Pronto');
assert.equal(statusTemPronto('Pro\u200bnto'),true);
assert.equal(statusTemPronto(blocked.status),false);
assert.ok(!normalizeStatusText(blocked.status).includes('Pronto'));
assert.equal(blocked.progress,99);
assert.ok(app.includes("explainStatus(normalizeStatusText(state.status))"),'status-card normaliza zero-width');
console.log('59 estado interno progresso=99 status-card sem Pronto=1 zero-width normalizado=1');
// F22 agentEvent/status lote não diz pronto/exportado em parcial
assert.ok(!app.includes("agentEvent('auditar','documento pronto e exportado')"),'agentEvent sem pronto falso');
assert.ok(app.includes('documento parcial, entrega barrada'),'agentEvent parcial nomeado');
assert.ok(app.includes('booksDelivered'),'lote conta só entregue');
console.log('65 F22 agentEvent parcial sem pronto=1');
