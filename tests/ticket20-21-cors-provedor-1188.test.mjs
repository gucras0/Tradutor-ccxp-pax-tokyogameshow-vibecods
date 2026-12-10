import assert from 'node:assert/strict';
import { createProject, automateTranslation } from '../assets/api.js';
// Tickets #20/#21 (1.1.86): 6 chaves SambaNova mortas por CORS eram
// tentadas uma a uma em cada parte antes de girar pro Gemini, e a
// parte 2/9 parou o livro. Rede/CORS é do provedor: primeira falha
// desliga o provedor nesta sessão e gira direto pra outro.
const book = Array.from({length:6},(_,i)=>`Pagina ${i+1} texto suficiente para traduzir e conferir a parte. `.repeat(200));
let samba=0, gemini=0;
const fetchImpl=async(url,init)=>{
  if(String(url).includes('sambanova')){ samba++; throw new TypeError('Failed to fetch'); }
  gemini++;
  const text=JSON.parse(init.body).contents?.[0]?.parts?.[0]?.text||'';
  const n=text.match(/Pagina (\d+)/)?.[1]||'1';
  const out=`<!-- página ${n} -->\nTraduzido `+'texto '.repeat(120);
  return {ok:true,status:200,headers:{get:()=>null},json:async()=>({candidates:[{content:{parts:[{text:out}]}}]})};
};
const keyPool=[{provider:'gemini',apiKey:'g'},
  ...Array.from({length:6},(_,i)=>({provider:'sambanova',apiKey:'s'+i}))];
const project=createProject({pages:book,glossary:[]});
const r=await automateTranslation(project,{provider:'gemini',apiKey:'g',
  targetLanguage:'português brasileiro',concurrency:4,fetchImpl,maxFixRounds:0,maxRetries:0,keyPool});
assert.ok(project.parts.every(p=>p.translation),'todas as partes traduzidas via Gemini');
assert.ok(samba<=4,`SambaNova morta tentada ${samba}x (antes: 6 por parte)`);
assert.ok(gemini>=1,'girou pro Gemini');
assert.ok(r.metrics.keyStats.filter(k=>k.provider==='sambanova').every(k=>k.disabled),'provedor CORS desligado na sessão');
console.log('ticket20/21 cors provedor ok, samba=',samba,'gemini=',gemini);
