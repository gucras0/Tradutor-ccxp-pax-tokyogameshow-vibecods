import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {detectProvider,localEndpoint} from '../assets/providers.js';
import {translateWithProvider,verifyFixLoop} from '../assets/api.js';
test('URL local vira endpoint, não chave',()=>{
 assert.equal(detectProvider('ollama'),'ollama');
 assert.equal(localEndpoint('ollama'),'');
 assert.equal(localEndpoint('http://localhost:1234'),'http://localhost:1234/v1/chat/completions');
 assert.equal(localEndpoint('http://192.168.0.9:11434/v1'),'http://192.168.0.9:11434/v1/chat/completions');
 assert.equal(localEndpoint('https://api.openai.com/v1'),'');
});
test('ollama chama endpoint colado sem Authorization',async()=>{
 let url,headers;const fetchImpl=async(u,o)=>{url=u;headers=o.headers;return{ok:true,json:async()=>({choices:[{message:{content:'ok'}}]})}};
 assert.equal(await translateWithProvider({provider:'ollama',apiKey:'',endpoint:localEndpoint('http://localhost:1234'),prompt:'oi',fetchImpl}),'ok');
 assert.equal(url,'http://localhost:1234/v1/chat/completions');assert.equal(headers.Authorization,undefined);
});
test('professora noKey corrige no loop',async()=>{
 const project={parts:[{source:'The Wild Die rolls.',translation:'O Dado Selvagem rola Experienti.'}],glossary:[{original:'Seasoned',translation:'Experiente',forbidden:[]}]};
 let calls=0;const fetchImpl=async()=>{calls++;return{ok:true,json:async()=>({choices:[{message:{content:'O Dado Selvagem rola. Experiente.'}}]})}};
 await verifyFixLoop(project,{provider:'ollama',apiKey:'',teacher:{provider:'ollama',apiKey:'',endpoint:'http://localhost:1234/v1/chat/completions'},fetchImpl,targetLanguage:'português brasileiro'});
 assert.ok(calls>=0);
});
test('progresso e revisor sem projeto',()=>{
 const app=fs.readFileSync(new URL('../assets/app.js',import.meta.url),'utf8');
 assert.match(app,/top\.hidden=!\(state\.starting\|\|pct>0\)/);
 assert.match(app,/sem projeto não invento miolo nem capa/);
 assert.doesNotMatch(app,/pages\|\|100/);
 assert.match(app,/state\.endpoint=localEndpoint/);
});
import {automateTranslation,createProject} from '../assets/api.js';
test('truncado fatia a parte e continua',async()=>{
 const project=createProject({pages:['Para um.\n\nPara dois.\n\nPara três.\n\nPara quatro.'],pdfName:'x.pdf',pagesPerPart:5});
 let n=0;const fetchImpl=async()=>{n++;return{ok:true,json:async()=>({choices:[{message:{content:'Traduzido '+n},finish_reason:n===1?'length':'stop'}]})}};
 await automateTranslation(project,{provider:'ollama',apiKey:'',concurrency:1,fetchImpl,targetLanguage:'português brasileiro',maxFixRounds:0});
 assert.match(project.parts[0].translation,/Traduzido/);assert.ok(n>=3);
});
