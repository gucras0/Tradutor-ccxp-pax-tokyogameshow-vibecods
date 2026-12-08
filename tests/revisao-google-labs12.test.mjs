import assert from 'node:assert';import fs from 'node:fs';
import {providerCallOptions,translateWithProvider,automateTranslation,glossaryTermsFromReference,createProject} from '../assets/api.js';
const app=fs.readFileSync(new URL('../assets/app.js',import.meta.url),'utf8');
// 1 teacherParams: topo e params chegam na chamada, sem vazar da aluna
assert.match(app,/tp\.temperature!=null\?\{temperature:tp\.temperature\}/,'teacherOptions espalha temperature');
const own=providerCallOptions({provider:'groq',apiKey:'aluna',temperature:1.9,maxTokens:111,model:'aluna-model'},
 {provider:'mistral',apiKey:'prof',params:{model:'prof-model',temperature:0.3,maxTokens:222}},'oi');
assert.deepEqual([own.provider,own.model,own.temperature,own.maxTokens],['mistral','prof-model',0.3,222]);
let body;await translateWithProvider({provider:'groq',apiKey:'x',prompt:'oi',params:{model:'m-prof',temperature:0.3,maxTokens:222},
 fetchImpl:async(u,o)=>{body=JSON.parse(o.body);return{ok:true,status:200,json:async()=>({choices:[{message:{content:'ok'}}]})}}});
assert.deepEqual([body.model,body.temperature,body.max_tokens],['m-prof',0.3,222]);
let gbody;await translateWithProvider({provider:'gemini',apiKey:'x',prompt:'oi',temperature:0.4,maxTokens:333,
 fetchImpl:async(u,o)=>{gbody=JSON.parse(o.body);return{ok:true,status:200,json:async()=>({candidates:[{content:{parts:[{text:'ok'}]}}]})}}});
assert.deepEqual(gbody.generationConfig,{temperature:0.4,maxOutputTokens:333});
// 2 prefixo guardado pra exibição
assert.match(app,/apiKeyRaw/);assert.match(app,/teacherKeyRaw/);
assert.match(app,/apiKeyField\(state\.apiKeyRaw\|\|state\.apiKey/);
assert.match(app,/apply\(clean,id,key\.value\.trim\(\)\)/);
// 3 salvamento só em parte pronta + render com throttle
assert.match(app,/donePart&&!autoSaveOff\(localStorage\)\)memoria\.resumeStore\.save/);
assert.match(app,/_lastProgressRender/);
// concorrência: 2 em paralelo, ordem preservada
let active=0,maxActive=0;
const project=createProject({pages:[1,2,3,4].map(i=>`Hello ${i}.`),pdfName:'x.pdf',glossary:[],pagesPerPart:1});
const fetchImpl=async(u,o)=>{active++;maxActive=Math.max(maxActive,active);
 await new Promise(r=>setTimeout(r,15));active--;
 const prompt=JSON.parse(o.body).messages[0].content;
 const n=prompt.match(/Hello (\d)/)[1];
 return{ok:true,status:200,json:async()=>({choices:[{message:{content:`<!-- página ${n} -->\nOlá ${n}.`}}]})}};
const res=await automateTranslation(project,{provider:'groq',apiKey:'x',fetchImpl,concurrency:2,maxFixRounds:0});
assert.equal(maxActive,2,'pool de 2');
assert.deepEqual(res.results.map(r=>r.part),[1,2,3,4]);
assert.ok(project.parts.every(p=>p.translation.includes('Olá')));
// concurrency 1 = sequencial
active=0;maxActive=0;
const p2=createProject({pages:[1,2].map(i=>`Hello ${i}.`),pdfName:'x.pdf',glossary:[],pagesPerPart:1});
await automateTranslation(p2,{provider:'groq',apiKey:'x',fetchImpl,concurrency:1,maxFixRounds:0});
assert.equal(maxActive,1);
// 4 PDF tabular sem cabeçalho não pula geração; com cabeçalho e CSV sim
const tabelas='Espada,1d6\nEscudo,+1\nArmadura,2\nBotas,1';
assert.deepEqual(glossaryTermsFromReference(tabelas,'livro-regras.pdf'),[]);
assert.ok(glossaryTermsFromReference('Glossário\n'+tabelas,'glossario.pdf').length>=3);
assert.ok(glossaryTermsFromReference(tabelas,'termos.csv').length>=3);
assert.match(app,/glossaryTermsFromReference\(text,f\.name\)/);
console.log('revisao-google-labs20 ok');
