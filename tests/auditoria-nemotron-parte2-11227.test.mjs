import assert from 'node:assert/strict';
import { exportPdfBook } from '../assets/api.js';
let pdfLib=null;
for(const c of ['pdf-lib','/tmp/pdf-lib.esm.min.js',process.env.HOME+'/workspace/ts-spaces/botao-de-traduzir-livro/node_modules/pdf-lib/dist/pdf-lib.esm.min.js'])
 try{pdfLib=await import(c);break}catch{}
assert.ok(pdfLib?.PDFDocument,'pdf-lib presente p/ mock');
const project={pdfName:'teste.pdf',targetLanguage:'português brasileiro',scannedPages:[],
 pages:['Texto traduzido da página.'],
 parts:[{start:1,end:1,source:'Original text here.',translation:'<!-- página 1 -->\nTexto traduzido da página.'}],
 layoutPages:[{width:595,height:842,columns:1,
  originalItems:[{text:'Texto',x:40,y:100,width:80,height:12}],
  images:[{name:'fig-corrompida',format:'png',bytes:new Uint8Array([1,2,3,4]),x:350,y:300,width:120,height:120}],
  boxes:[]}]};
project.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
await exportPdfBook(project,{pdfLib,keepOriginalArt:true});
assert.ok(project.layoutReport.some(l=>/arte não embutível/.test(l)),'falha de embutimento relatada');
assert.ok(project.layoutReport.some(l=>/arte 0\/1 recolocadas/.test(l)),'arte que falhou não conta como recolocada: '+project.layoutReport.join(' | '));
console.log('auditoria-nemotron-parte2-11227 ok');
import { readFileSync } from 'node:fs';
const layoutSrc = readFileSync(new URL('../assets/layout.js', import.meta.url), 'utf8');
assert.match(layoutSrc, /let capX = line\.x/, 'capitular avança entre runs');
assert.match(layoutSrc, /cx \+= line\.columnWidths\[c\]/, 'tabela avança cx por coluna');
assert.ok(!/não viram vazio\.replace/.test(layoutSrc), 'normalizeTitle colapsa espaços de verdade');
