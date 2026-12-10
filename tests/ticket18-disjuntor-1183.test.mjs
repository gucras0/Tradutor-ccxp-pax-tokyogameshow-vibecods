import assert from 'node:assert/strict';
import { createProject, automateTranslation, isFatalProviderError } from '../assets/api.js';
// Ticket #18: página velha 1.1.81 despachou 75 partes, todas 400
// + 429 martelado. Erro determinístico tem que parar o despacho.
assert.equal(isFatalProviderError({status:400,message:'Request contains an invalid argument.'}), true);
assert.equal(isFatalProviderError({status:400,message:'trecho recusado'}), false);
assert.equal(isFatalProviderError({status:401}), true);
assert.equal(isFatalProviderError({status:429}), false);
assert.equal(isFatalProviderError({status:500}), false);
const book = Array.from({length:20},(_,i)=>`Pagina ${i+1} texto suficiente para traduzir e conferir a parte. `.repeat(80));
let calls=0;
const fetchImpl=async()=>{calls++;return{ok:false,status:400,headers:{get:()=>null},
 json:async()=>({error:{message:'Request contains an invalid argument.'}})}};
await assert.rejects(
 automateTranslation(createProject({pages:book,glossary:[]}),
  {provider:'gemini',apiKey:'x',targetLanguage:'português brasileiro',concurrency:4,fetchImpl,maxFixRounds:0,maxRetries:0}),
 /Parei o despacho.*Recarrega a página/);
assert.ok(calls<=4, `disjuntor falhou: ${calls} chamadas (livro inteiro seria ~20)`);
console.log('ticket18 disjuntor ok, chamadas=',calls);
