import assert from 'node:assert/strict';
import { createProject, automateTranslation } from '../assets/api.js';
import { AI_PROVIDERS, providerFastProfile } from '../assets/providers.js';
assert.equal(AI_PROVIDERS.openrouter.defaultModel, 'openrouter/free');
assert.equal(providerFastProfile('openrouter').model, 'openrouter/free');
const mk = () => { const pr = createProject({ pages: ['<!-- página 1 -->\nThe hero opens the old door and walks into the dark hall slowly.'], glossary: [] });
  pr.parts = [{ index:0,start:1,end:1,source:'<!-- página 1 -->\nThe hero opens the old door and walks into the dark hall slowly.',translation:'',status:'pendente' }]; return pr; };
let calls=0; const waits=[];
const fetchImpl = async () => { calls++;
  if (calls<=2) return { ok:false,status:503,headers:{get:()=>null},json:async()=>({error:{message:'This model is currently experiencing high demand.'}}) }; // 1.1.174: sem retry na mesma chave; quem repete é a onda

  return { ok:true,status:200,headers:{get:()=>null},json:async()=>({candidates:[{content:{parts:[{text:'<!-- página 1 -->\nO herói abre a porta velha e entra no salão escuro devagar.'}]},finishReason:'STOP'}]}) }; };
const pr=mk();
await automateTranslation(pr,{targetLanguage:'português brasileiro',provider:'gemini',apiKey:'x',keyPool:[{provider:'gemini',apiKey:'x'}],fetchImpl,maxFixRounds:0,highDemandWaitMs:10,sleepImpl:async()=>{},onProgress:p=>{if(p.phase==='esperando-limite')waits.push(p.status)}});
assert.ok(pr.parts[0].translation.includes('herói'),'retomou sozinho depois do 503');
assert.ok(waits.some(w=>/retomando sozinho/.test(w)),'contagem visível');
console.log('high-demand 1.1.174 OK',calls);
