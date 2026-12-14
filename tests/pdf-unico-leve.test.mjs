import assert from 'node:assert';import fs from 'node:fs';
import {buildSinglePdf,lightenPdf,estimateSinglePdf,lightenLevelForUse} from '../assets/multilingue.js';
assert.equal(lightenLevelForUse('mandar no WhatsApp'),'bemleve');
assert.equal(lightenLevelForUse('imprimir na gráfica'),'leve');
const est=estimateSinglePdf({pages:100,languages:386,fileBytes:5_000_000});
assert.equal(est.totalPages,386*101+Math.ceil(386/12));
assert.ok(est.warning.includes('gigante'));assert.ok(est.tooBigForPhone);
let pdfLib=null;try{pdfLib=await import('/tmp/pdf-lib.esm.min.js')}catch{}
if(pdfLib){
 const mk=async label=>{const d=await pdfLib.PDFDocument.create();
  const f=await d.embedFont(pdfLib.StandardFonts.Helvetica);
  d.addPage([595,842]).drawText(label,{x:50,y:800,size:14,font:f});
  d.addPage([595,842]).drawText(label+' 2',{x:50,y:800,size:14,font:f});
  return d.save();};
 const done=[];
 for(const [code,ptName] of [['pt-BR','português'],['gn','guarani'],['en','inglês']])
  done.push({item:{lang:{code,ptName}},result:{pdfBytes:await mk(ptName),delivery:{status:'VERIFIED'}}});
 const single=await buildSinglePdf(pdfLib,{bookName:'livro.pdf',done,report:'# relatorio\nlinha'});
 const back=await pdfLib.PDFDocument.load(single.bytes);
 assert.equal(back.getPageCount(),3*3+1,'divisória+2 páginas por língua + relatório');
 assert.equal(single.bookmarks,4);
 assert.ok(back.catalog.get(pdfLib.PDFName.of('Outlines')),'marcadores no catálogo');
 // bem leve reduz de verdade em PDF com imagem pesada
 let srcBytes;
 if(fs.existsSync('/tmp/noise.jpg')){
   const d=await pdfLib.PDFDocument.create();
   const img=await d.embedJpg(fs.readFileSync('/tmp/noise.jpg'));
   d.addPage([595,842]).drawImage(img,{x:0,y:0,width:595,height:842});
   srcBytes=await d.save();
 } else srcBytes=done[0].result.pdfBytes;
 const tinyJpg=Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==','base64');
 const light=await lightenPdf(pdfLib,srcBytes,{level:'bemleve',grayscale:true,
   renderPage:async()=>({bytes:new Uint8Array(tinyJpg)})});
 assert.ok(light.after<light.before,`reduziu: ${light.before} -> ${light.after}`);
 assert.match(light.loss,/tons de cinza/);
 const leve=await lightenPdf(pdfLib,srcBytes,{level:'leve'});
 assert.match(leve.loss,/selecionável/);
}
console.log('pdf-unico-leve.test OK');
