import assert from 'node:assert';import fs from 'node:fs';
import {translateWithProvider} from '../assets/api.js';
import {AI_PROVIDERS,detectProvider} from '../assets/providers.js';
assert.equal(AI_PROVIDERS.ollama.noKey,true);
assert.match(AI_PROVIDERS.ollama.endpoint,/localhost:11434/);
assert.equal(detectProvider('ollama'),'ollama');
assert.equal(detectProvider('http://192.168.0.10:11434'),'ollama');
let seen;const out=await translateWithProvider({provider:'ollama',prompt:'oi',
 fetchImpl:async(u,o)=>{seen={u,headers:o.headers,body:JSON.parse(o.body)};return{ok:true,status:200,json:async()=>({choices:[{message:{content:'ok local'}}]})}}});
assert.equal(out,'ok local');assert.match(seen.u,/localhost:11434/);
assert.equal(seen.headers.Authorization,undefined,'sem chave, sem Authorization');
const sw=fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8');
assert.match(sw,/install.*precache\(false\)/s,'instalação leve; completo em segundo plano');
const man=JSON.parse(fs.readFileSync(new URL('../manifest.webmanifest',import.meta.url),'utf8'));
assert.ok(man.icons.every(i=>i.src.startsWith('assets/')),'ícones PWA locais');
assert.equal(man.display,'standalone');
console.log('ollama-offline ok');
