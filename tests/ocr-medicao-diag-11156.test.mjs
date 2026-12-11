// 1.1.158 DeepSeek: medição passiva OCR por página/bloco no DIAG.
import assert from 'node:assert/strict';
import { ocrPagesWith } from '../assets/manga.js';
import { buildTicket, diagLine } from '../assets/basico.js';
import { logEvent, sanitizeLogEntry } from '../assets/terminal.js';
let t=0; const prog=[];
const res=await ocrPagesWith([1,2],{now:()=>t,renderPage:async()=>({width:1,height:1}),
 recognize:async(_i,p)=>{t+=p===1?1200:30000;return{text:'abc'};},
 ocrCache:{get:async p=>p===2?'guardado':null,set:async()=>{}},
 onProgress:p=>prog.push(p)});
assert.equal(res[0].ocrMs,1200); assert.equal(res[1].cached,true);
assert.ok(prog.some(p=>p.page===1&&p.ocrMs===1200&&p.chars===3));
const entry=sanitizeLogEntry('ocr-summary',{what:'local',pages:81,ms:25000,maxMs:43000,cached:2,failures:1});
assert.equal(entry.data.maxMs,43000);
const line=logEvent('pt','ocr-summary',entry.data);
assert.match(line,/ocr-resumo rota=local paginas=81 ocrMsAvg=25000 ocrMsMax=43000 ocrMsColdAvg=0 .*cached=2 falhas=1 parcial=0 charsHist=0\/0\/0\/0 suspeitas=0/);
const ticket=buildTicket({version:'1.1.158',browser:'Android Chrome',unifiedLog:line+'\n'+'x\n'.repeat(200)});
assert.match(ticket.body,/DIAG:.*\|ocr=81\|ocrMs=25000\/43000\|ocrCold=0\/0\/0\|ocrCache=2\|ocrFalhas=1\|ocrHist=0\/0\/0\/0\|ocrSusp=0\|ocrRotas=local:81\|/);
assert.ok(ticket.body.includes('ocr-resumo'),'resumo sobrevive corte ticket');
assert.ok(!diagLine({version:'1.1.158'}).includes('|ocr='),'sem OCR, DIAG antigo intacto');
console.log('ocr-medicao-diag-11156 ok');
