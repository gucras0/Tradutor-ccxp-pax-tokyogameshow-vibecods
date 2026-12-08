import assert from 'node:assert';import fs from 'node:fs';
import {detectProvider,stripProviderHint,AI_PROVIDERS} from '../assets/providers.js';
import {buildPrompt,plausibleGlossaryTerms,translateWithProvider} from '../assets/api.js';
const app=fs.readFileSync(new URL('../assets/app.js',import.meta.url),'utf8');
assert.ok(!app.includes('freePick')&&!app.includes('useAllFree'),'sem checkbox falso');
assert.ok(!app.includes('key.onpaste'),'sem disparo duplicado no paste');
assert.match(app,/paint\(\);\s*\n key\.oninput/,'montagem só pinta status');
assert.match(app,/debounce/,'busca com debounce');
assert.match(app,/state\.starting/,'trava de clique duplo');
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
// prompt: só termo presente no trecho
const prompt=buildPrompt({source:'<!-- página 1 -->\nThe Wild Die explodes.'},
  [{original:'Wild Die',translation:'Dado Selvagem'},{original:'Seasoned',translation:'Experiente'}]);
assert.ok(prompt.includes('Dado Selvagem')&&!prompt.includes('Experiente'),'glossário filtrado no prompt');
// referência prosa não vira glossário falso
assert.deepEqual(plausibleGlossaryTerms('Era uma vez, numa terra distante, um herói cansado.\nEle andou muito, muito mesmo, até a montanha.'),[]);
assert.equal(plausibleGlossaryTerms('Wild Die,Dado Selvagem\nSeasoned,Experiente').length,2);
console.log('revisao-google-labs24 ok');
