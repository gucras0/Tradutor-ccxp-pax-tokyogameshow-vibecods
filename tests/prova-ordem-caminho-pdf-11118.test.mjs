// 1.1.118: prova da ordem simula página por página; PDF pode sair
// pelo fluxo contínuo. Caminho gravado no projeto, na prova, na
// tela e no log do ticket (pdfPath=fluxo|pagina|nao-gerado).
import assert from 'node:assert'; import fs from 'node:fs';
import { exportPdfBook, orderProof } from '../assets/api.js';
import { createUnifiedLog, unifiedLogText } from '../assets/terminal.js';
let pdfLib=null;
for(const c of ['pdf-lib', '/tmp/pdf-lib.esm.min.js',process.env.HOME+'/workspace/ts-spaces/botao-de-traduzir-livro/node_modules/pdf-lib/dist/pdf-lib.esm.min.js'])
  try{pdfLib=await import(c);break}catch{}
assert.ok(pdfLib,'pdf-lib local');
const pages=Array.from({length:83},(_,i)=>'INTRODUCTION page '+(i+1)+' '+'Hello brave world. '.repeat(80));
const parts=[];for(let s=1;s<=83;s+=8){const e=Math.min(83,s+7);
 parts.push({start:s,end:e,translation:'<!-- página 83 -->\n# INTRODUÇÃO\n\n'+'Olá mundo novo corajoso, esta é a tradução pronta. '.repeat(90)});}
const flow={pdfName:'livro.pdf',targetLanguage:'português brasileiro',pages,parts,
 pageSizes:pages.map(()=>({width:612,height:792})),
 layoutPages:pages.map((_,i)=>({width:612,height:792,columns:2,items:[],images:[],boxes:[],fonts:[],fontFiles:[],number:i+1}))};
assert.equal(orderProof(flow).pdfPath,'nao-gerado');
flow.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
await exportPdfBook(flow,{pdfLib});
assert.equal(flow.pdfPath,'fluxo','fluxo forçado grava caminho');
assert.equal(orderProof(flow).pdfPath,'fluxo');
const normal={pdfName:'livro.pdf',targetLanguage:'português brasileiro',
 pages:['introduction welcome brave heroes adventure world '.repeat(20)],
 parts:[{start:1,end:1,translation:'<!-- página 1 -->\nintroducao bem-vindos herois corajosos aventura mundo novo '.repeat(20)}]};
normal.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
await exportPdfBook(normal,{pdfLib});
assert.equal(normal.pdfPath,'pagina','normal grava pagina');
const log=createUnifiedLog();
log.push('order-proof',{what:'PDF saiu pelo fluxo contínuo',pages:83,ready:11,parts:11,pdfPath:'fluxo'});
assert.ok(unifiedLogText(log,'pt').includes('pdfPath=fluxo'));
const basico=fs.readFileSync('assets/basico.js','utf8');
assert.ok(fs.readFileSync('assets/diagrama.js','utf8').includes('Este PDF saiu pelo fluxo contínuo; a prova acima é da montagem por página'), 'frase mora em proofText (1.1.119)');
assert.ok(basico.includes('api.proofText(proof)'));
assert.ok(basico.includes('pdfPath:project.pdfPath'));
console.log('prova-ordem-caminho-pdf-11118 ok');
