import assert from 'node:assert';import fs from 'node:fs';
import {detectProvider,stripProviderHint,AI_PROVIDERS} from '../assets/providers.js';
import {buildPrompt,plausibleGlossaryTerms,translateWithProvider} from '../assets/api.js';
import {createMinetesterEnv} from '../assets/voxel.js';
// FREE_AIS: colchetes, não operador vírgula
const app=fs.readFileSync(new URL('../assets/app.js',import.meta.url),'utf8');
assert.match(app,/const FREE_AIS=\[\['Gemini','https:\/\/aistudio/,'FREE_AIS com arrays');
assert.ok(!app.includes('freePick')&&!app.includes('useAllFree'),'sem checkbox falso');
assert.ok(!app.includes('key.onpaste'),'sem disparo duplicado no paste');
assert.match(app,/paint\(\);\s*\n key\.oninput/,'montagem só pinta status');
assert.match(app,/debounce/,'busca com debounce');
assert.match(app,/state\.starting/,'trava de clique duplo');
assert.match(app,/Falta o \$\{AI_PROVIDERS\[state\.teacherProvider\]\.projectLabel\} da professora/,'mensagem Project ID professora');
// detectProvider: gratuitas novas + ambíguas com prefixo
assert.equal(detectProvider('csk-abc12345'),'cerebras');
assert.equal(detectProvider('hf_abc12345'),'huggingface');
assert.equal(detectProvider('ghp_abc12345'),'github');
assert.equal(detectProvider('github_pat_abc12345'),'github');
assert.equal(detectProvider('123e4567-e89b-12d3-a456-426614174000'),'sambanova');
assert.equal(detectProvider('A'.repeat(40)),'cloudflare');
assert.equal(detectProvider('sambanova:qualquercoisa'),'sambanova');
assert.equal(stripProviderHint('cloudflare:abc123').key,'abc123');
for(const id of ['cerebras','sambanova','github','cloudflare','huggingface'])
  assert.ok(AI_PROVIDERS[id].endpoint.startsWith('https://'),id+' endpoint');
// Cloudflare: Account ID entra no endpoint, sem ele erro claro
let seen='';await translateWithProvider({provider:'cloudflare',apiKey:'x'.repeat(40),projectId:'conta123',prompt:'oi',
  fetchImpl:async(url)=>{seen=url;return{ok:true,status:200,json:async()=>({choices:[{message:{content:'olá'}}]})}}});
assert.ok(seen.includes('/accounts/conta123/ai/v1/chat/completions'),seen);
await assert.rejects(()=>translateWithProvider({provider:'cloudflare',apiKey:'x'.repeat(40),prompt:'oi',fetchImpl:async()=>{throw new Error('não devia chamar')}}),/Account ID/);
// Minetester: sem bônus infinito, move/break validados
const env=createMinetesterEnv({seed:'t',goal:1});
assert.equal(env.step({type:'place',player:'a',x:0,y:0,z:0,excerpt:'trecho'}).done,true);
const total=env.totalReward;
assert.equal(env.step({type:'idle',player:'a'}).reward,0,'done não soma de novo');
assert.equal(env.totalReward,total);
const env2=createMinetesterEnv({seed:'t',goal:99});
assert.equal(env2.step({type:'move',player:'a',x:undefined,y:1,z:2}).reward,-0.1,'move NaN recusado');
assert.equal(env2.step({type:'move',player:'a',x:999,y:1,z:2}).reward,-0.1,'move fora do mundo recusado');
assert.equal(env2.step({type:'move',player:'a',x:1,y:1,z:2}).reward,0.01);
// prompt: só termo presente no trecho
const prompt=buildPrompt({source:'<!-- página 1 -->\nThe Wild Die explodes.'},
  [{original:'Wild Die',translation:'Dado Selvagem'},{original:'Seasoned',translation:'Experiente'}]);
assert.ok(prompt.includes('Dado Selvagem')&&!prompt.includes('Experiente'),'glossário filtrado no prompt');
// referência prosa não vira glossário falso
assert.deepEqual(plausibleGlossaryTerms('Era uma vez, numa terra distante, um herói cansado.\nEle andou muito, muito mesmo, até a montanha.'),[]);
assert.equal(plausibleGlossaryTerms('Wild Die,Dado Selvagem\nSeasoned,Experiente').length,2);
console.log('revisao-google-labs20 ok');
