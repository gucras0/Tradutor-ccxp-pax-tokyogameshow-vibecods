// Ticket #13: referência 287 págs ~9s/pág, barra 3%, Parar e continuou.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as basico from '../assets/basico.js';
import * as api from '../assets/api.js';
const basicoSrc = readFileSync('assets/basico.js','utf8');
const apiSrc = readFileSync('assets/api.js','utf8');
// auto-referência desligada por padrão e nunca dispara extração
assert.match(basicoSrc, /tradutor-auto-ref'\) === 'on'/);
assert.match(basicoSrc, /auto-referencia'\)\?\.checked === true/);
assert.doesNotMatch(basicoSrc, /Lendo o original como referência/);
// caminho leve: sem operadores/arte/fontes/anotações, paralelo limitado
const fast = apiSrc.slice(apiSrc.indexOf('if (textOnly)'), apiSrc.indexOf('for (const number of wanted'));
assert.doesNotMatch(fast, /getOperatorList|extractPageArt|extractPageFonts|getAnnotations|itemsToText/);
assert.match(fast, /Math\.min\(4/); assert.match(fast, /raceAbort/);
// signal chega na carga e aborta; progresso com % real
let seenSignal=null; const ctl=new AbortController();
const mock={parseGlossary:api.parseGlossary,extractPdfDocument:async(f,o)=>{seenSignal=o.signal;
  for(let n=1;n<=287;n++){ if(o.signal?.aborted) throw Object.assign(new Error('x'),{code:'aborted'});
    o.onPage('Vampire,Vampiro texto da página de referência com conteúdo suficiente.',n,287);
    o.onProgress({page:n,done:n,total:287,totalWanted:287}); if(n===15) ctl.abort(); }
  return{pages:[]}}};
const stages=[];
await assert.rejects(basico.glossaryFromTraining(mock,new File(['x'],'ref.pdf'),(s,f)=>stages.push([s,f]),{signal:ctl.signal}),/x/);
assert.equal(seenSignal,ctl.signal);
assert.ok(stages.some(([s])=>/página 15 de 287 \(5%\)/.test(s)), stages.at(-1));
// benchmark sintético do coletor: 287 págs de texto leve, sem rede
const t0=performance.now(); let pages=0;
const fastMock={parseGlossary:api.parseGlossary,extractPdfDocument:async(f,o)=>{
  await Promise.all([0,1,2,3].map(async lane=>{for(let n=lane+1;n<=287;n+=4){pages++;
    o.onPage('Glossário\nVampire,Vampiro\nMage,Mago\n'+'texto '.repeat(200),n,287);}}));
  return{pages:[]}}};
const terms=await basico.glossaryFromTraining(fastMock,new File(['x'],'ref.pdf'),()=>{});
assert.equal(pages,287); assert.ok(terms.length>=2);
console.log('ticket13 referência leve OK; sintético 287 págs em',Math.round(performance.now()-t0),'ms (Node, não Android)');
