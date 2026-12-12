// Frente B SW regra Grok + raiz português: nunca reload/ativar SW
// novo durante livro ativo; atualização espera parado/aba nova, sem
// misturar versão, sem apagar dados/progresso/pending/chave/modelo.
// CacheStorage versão atual, quota cheia honesta.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const swSrc=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
const basico=readFileSync(new URL('../assets/basico.js',import.meta.url),'utf8');
const app=readFileSync(new URL('../assets/app.js',import.meta.url),'utf8');
assert.ok(!/addEventListener\('install'[^\n]*skipWaiting/.test(swSrc),'install não pula espera');
assert.match(swSrc,/skip-waiting/,'só mensagem da página parada ativa');
assert.match(basico,/waiting/);assert.match(basico,/running/);
assert.ok(!/controllerchange[^\n]*reload/.test(basico+app),'sem reload em controllerchange');
// raiz português: headless en-US sem escolha guardada abre pt-BR;
// escolha guardada e ?lang= continuam mandando (não apaga dado).
const { basicUiLanguage } = await import('../assets/idioma.js');
assert.equal(basicUiLanguage({search:'',stored:null,languages:['en-US']}),'pt-BR');
assert.equal(basicUiLanguage({search:'?nucleo=1',stored:null,languages:['en-US']}),'pt-BR');
assert.equal(basicUiLanguage({search:'',stored:'en',languages:['pt-BR']}),'en');
assert.equal(basicUiLanguage({search:'?lang=ja',stored:null,languages:['en-US']}),'ja');
// SW em VM: install não chama skipWaiting; quota no put = ok:false honesto
{
 const handlers={};let skipped=0,claimed=0;
 const cache={match:async()=>null,put:async()=>{throw new Error('QuotaExceededError')}};
 const self={location:{href:'https://x/sw.js?v=1.1.209',origin:'https://x'},
  addEventListener:(t,f)=>handlers[t]=f,skipWaiting:async()=>skipped++,
  clients:{claim:async()=>claimed++}};
 const ctx=vm.createContext({self,caches:{open:async()=>cache,keys:async()=>['tradutor-livros-rpg-1.1.209','tradutor-livros-rpg-1.1.205','outro-app'],delete:async()=>true,match:async()=>null},
  fetch:async()=>({ok:true,status:200,clone(){return this}}),URL,Response,console,setTimeout,Promise});
 vm.runInContext(swSrc,ctx);
 let p;handlers.install({waitUntil:x=>p=x});await p;
 assert.equal(skipped,0,'install espera livro parado/aba nova');
 let msg;handlers.message({data:{type:'precache'},ports:[{postMessage:m=>msg=m}],waitUntil:x=>p=x});await p;
 assert.equal(msg.ok,false,'quota cheia honesta, não finge offline pronto');
 handlers.message({data:{type:'skip-waiting'},ports:[],waitUntil:x=>p=x});await p;
 assert.equal(skipped,1,'página parada pode ativar');
}
console.log('sw-cache-quota ok');
assert.match(app,/basicUiLanguage/,'app sem preferência abre pt-BR');
assert.match(basico,/sw\.js\?v='\+APP_VERSION/,'basico SW fonte única');
assert.match(app,/import\.meta\.url/,'app SW versão da própria URL, sem divergir');
console.log('item2 app-pt-fonte-unica ok');
