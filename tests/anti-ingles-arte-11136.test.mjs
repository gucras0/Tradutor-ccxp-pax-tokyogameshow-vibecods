import assert from 'node:assert/strict';
import { englishResidueIssues, qaTranslation, buildFixPrompt, exportPdfBook } from '../assets/api.js';
const part={start:1,end:1,
 source:'<!-- página 1 -->\n# Setting the Scene\n\n## Players\n\nA group of heroes enters the old tavern at dusk.',
 translation:'<!-- página 1 -->\n# Setting the Scene\n\n## Players\n\nUm grupo de heróis entra na velha taverna ao anoitecer.'};
assert.ok(englishResidueIssues(part.translation,'português brasileiro',part.source).length>=1);
const qa=qaTranslation(part,[],{targetLanguage:'português brasileiro'});
assert.equal(qa.ok,false);
assert.ok(buildFixPrompt(part,qa.issues,[],{targetLanguage:'português brasileiro'})
 .includes('títulos, subtítulos e rótulos curtos que ficaram em inglês'));
assert.equal(englishResidueIssues('Se for assim, tudo bem.','português brasileiro','If so, fine.').length,0);
assert.equal(englishResidueIssues(part.translation,'English',part.source).length,0);
assert.equal(englishResidueIssues('Nella scene due.','italiano','In scene two.').length,0);
let pdfLib=null;
for(const c of ['pdf-lib','/tmp/pdf-lib.esm.min.js',process.env.HOME+'/workspace/ts-spaces/botao-de-traduzir-livro/node_modules/pdf-lib/dist/pdf-lib.esm.min.js'])
 try{pdfLib=await import(c);break}catch{}
if(pdfLib?.PDFDocument){
 const fakePng=new Uint8Array([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,0,1,0,0,0,1,8,6,0,0,0,31,21,196,137,0,0,0,10,73,68,65,84,120,156,99,0,1,0,0,5,0,1,13,10,45,180,0,0,0,0,73,69,78,68,174,66,96,130]);
 const make=(img,scannedPages=[])=>({pdfName:'teste.pdf',targetLanguage:'português brasileiro',scannedPages,
  pages:['Texto traduzido da página.'], verifyFix:{ok:true},
  parts:[{start:1,end:1,source:'Original text here.',translation:'<!-- página 1 -->\nTexto traduzido da página.'}],
  layoutPages:[{width:595,height:842,columns:1,
   originalItems:[{text:'Texto',x:40,y:100,width:80,height:12}],images:[img],
   boxes:[{x:35,y:90,width:200,height:40,stroke:[0,0,0]}]}]});
 const img={name:'fig1',format:'png',bytes:fakePng,x:350,y:300,width:120,height:120};
 // Diagramação igual: arte limpa recoloca por padrão (antes opt-in
 // que ninguém ligava + gate cobrando = livro com arte sem PDF).
 // Desligada ou scan: não embute (inglês impresso), marca a posição
 // e o gate aceita marcada — exportação não barra sem remédio.
 const pDefault=make(img); await exportPdfBook(pDefault,{pdfLib});
 assert.ok(pDefault.layoutReport.some(l=>/arte 1\/1 recolocada/.test(l)),'padrão recoloca arte limpa');
 const pOff=make(img); await exportPdfBook(pOff,{pdfLib,keepOriginalArt:false});
 assert.ok(pOff.layoutReport.every(l=>!/arte 1\/1 recolocada/.test(l)),'desligado não embute');
 assert.ok(!pOff.preflight.checks.some(c=>c.id==='diagramacao-original'&&c.level==='erro'),'desligado marca posição, gate não barra');
 const pScan=make(img,[1]); await exportPdfBook(pScan,{pdfLib,keepOriginalArt:true});
 assert.ok(pScan.layoutReport.every(l=>!/arte 1\/1 recolocada/.test(l)),'scan bloqueado');
 assert.ok(!pScan.preflight.checks.some(c=>c.id==='diagramacao-original'&&c.level==='erro'),'scan marca posição, gate não barra');
 const pClean=make(img,[]); await exportPdfBook(pClean,{pdfLib,keepOriginalArt:true});
 assert.ok(pClean.layoutReport.some(l=>/arte 1\/1 recolocada/.test(l)),'arte limpa opt-in código');
}
console.log('anti-ingles-arte-11136 ok');
