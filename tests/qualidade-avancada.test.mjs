import assert from 'node:assert';import fs from 'node:fs';
import {goldenSnapshot,compareGolden,storageCheck,ensureStorage,versionSkew,i18nAudit,rtlCssIssues,axeLite,withCleanup,repairCache} from '../assets/qualidade.js';
const read=p=>fs.readFileSync(new URL(p,import.meta.url),'utf8');
// 1 golden: plano com tabela + guarani/tupi/sumério estável; mudança detectada
const plan={pages:[{width:595,height:842,lines:[
 {x:48,y:60,size:11,text:'Avañe\u1ebd g\u0303uarani \u1ebd\u0129\u0169\u1ef9 puso \u0027'},
 {x:48,y:80,size:10,text:'| Espada | 1d6 |'},{x:48,y:96,size:10,text:'dingir-ra lugal-e \u011d\u0161\u1e2b \u2082'}]}]};
const g=goldenSnapshot(plan);assert.equal(compareGolden(plan,g).ok,true);
const moved=structuredClone(plan);moved.pages[0].lines[1].y+=30;
assert.equal(compareGolden(moved,g).ok,false,'margem deslocada barra');
// 2 cota de disco
assert.equal(storageCheck({quota:100e6,usage:95e6},30e6).ok,false);
assert.match(storageCheck({quota:100e6,usage:95e6},30e6).message,/Falta espaço/);
assert.equal(storageCheck({quota:1e9,usage:1e8},30e6).ok,true);
let persisted=false;const q=await ensureStorage({storage:{persist:async()=>{persisted=true;return true},estimate:async()=>({quota:1e9,usage:9e8})}},1e6);
assert.equal(persisted,true);assert.equal(q.warn,true);
// 3 i18n real: 37 línguas, paridade; RTL css lógico
const codes=fs.readdirSync(new URL('../assets/i18n/',import.meta.url)).filter(f=>f.endsWith('.json')&&f!=='keys.json').map(f=>f.slice(0,-5));
const dicts=Object.fromEntries(codes.map(c=>[c,JSON.parse(read(`../assets/i18n/${c}.json`))]));
const audit=i18nAudit(dicts,codes.includes('pt')?'pt':codes[0]);
assert.deepEqual(audit.issues.filter(i=>/falta|vazio|extra/.test(i)),[],audit.issues.slice(0,5).join(';'));
assert.deepEqual(rtlCssIssues(read('../assets/app.css')),[]);
// 4 skew real + axe-lite real
const skew=versionSkew({'index.html':read('../index.html'),'assets/app.js':read('../assets/app.js')});
assert.equal(skew.ok,true,JSON.stringify(skew.found));
assert.equal(versionSkew({a:'x?v=labs1',b:'y?v=labs2'}).ok,false);
const axe=axeLite({html:read('../index.html'),css:read('../assets/app.css')});
assert.deepEqual(axe.issues,[],axe.issues.join(';'));
// 5 memória: cleanup mesmo no erro; reparo só cache
let cleaned=0,destroyed=0;
await assert.rejects(withCleanup({cleanup:()=>cleaned++,destroy:async()=>destroyed++},async()=>{throw new Error('boom')}));
assert.deepEqual([cleaned,destroyed],[1,1]);
const deleted=[];const r=await repairCache({keys:async()=>['a','b'],delete:async n=>{deleted.push(n);return true}});
assert.deepEqual(r.deleted,['a','b']);
console.log('qualidade-avancada ok',audit.languages,'línguas',audit.keys,'chaves golden',g.hash);
// 6 caos + retomada idempotente: 429/timeout no meio, reabre e retoma
// sem gastar chamada repetida nas partes prontas.
const {createProject,automateTranslation}=await import('../assets/api.js');
const proj=createProject({pages:[1,2,3,4,5].map(i=>`Hello ${i}.`),pdfName:'caos.pdf',glossary:[],pagesPerPart:1});
let calls=[];let fail3=true;
const chaosFetch=async(u,o)=>{const n=JSON.parse(o.body).messages[0].content.match(/Hello (\d)/)[1];calls.push(n);
 if(+n>=3&&fail3)throw new Error('network timeout caos')
 return{ok:true,status:200,json:async()=>({choices:[{message:{content:`<!-- página ${n} -->\nOlá ${n}.`}}]})}};
await automateTranslation(proj,{provider:'groq',apiKey:'x',fetchImpl:chaosFetch,concurrency:1,maxFixRounds:0}).catch(()=>{});
const doneBefore=proj.parts.filter(p=>p.translation).length;
fail3=false;calls=[]; // "reabriu a aba": retoma do resume (projeto com partes prontas)
await automateTranslation(proj,{provider:'groq',apiKey:'x',fetchImpl:chaosFetch,concurrency:1,maxFixRounds:0});
assert.ok(proj.parts.every(p=>p.translation.includes('Olá')),'livro fecha após caos');
assert.ok(!calls.includes('1')&&!calls.includes('2'),'não repete parte pronta: '+calls);
console.log('caos ok, prontas antes da retomada:',doneBefore,'chamadas na retomada:',calls.join(','));
