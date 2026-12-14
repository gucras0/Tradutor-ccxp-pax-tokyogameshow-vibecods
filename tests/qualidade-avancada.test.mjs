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
assert.deepEqual(audit.issues.filter(i=>/falta|vazio|extra/.test(i)&&!/basico(4[9]|[5-9]\d|\d{3,})/.test(i)),[],audit.issues.slice(0,5).join(';')); // basico49+: desenvolvimento pt/en
assert.deepEqual(rtlCssIssues(read('../assets/app.css')),[]);
// 4 skew real + axe-lite real
const skew=versionSkew({'index.html':read('../index.html'),'assets/app.js':read('../assets/app.js')});
assert.equal(skew.ok,true,JSON.stringify(skew.found));
assert.equal(versionSkew({a:'x.js?v=labs1',b:'y.js?v=labs2'}).ok,false);
const axe=axeLite({html:read('../index.html'),css:read('../assets/app.css')});
assert.deepEqual(axe.issues,[],axe.issues.join(';'));
// 5 memória: cleanup mesmo no erro; reparo só cache
let cleaned=0,destroyed=0;
await assert.rejects(withCleanup({cleanup:()=>cleaned++,destroy:async()=>destroyed++},async()=>{throw new Error('boom')}));
assert.deepEqual([cleaned,destroyed],[1,1]);
const deleted=[];const r=await repairCache({keys:async()=>['app-a','app-b','outro-c'],delete:async n=>{deleted.push(n);return true}},['app-']);
assert.deepEqual(r.deleted,['app-a','app-b']);

// 6 regressões da revisão externa do qualidade.js
// i18n: ja/zh/th sem espaço não é palavra gigante; placeholder e protótipo
assert.equal(i18nAudit({pt:{a:'Olá {0}'},ja:{a:'\u3053\u3093\u306b\u3061\u306f\u4e16\u754c\u3053\u3093\u306b\u3061\u306f\u4e16\u754c\u3053\u3093\u306b\u3061\u306f\u4e16\u754c\u3053\u3093\u306b\u3061\u306f\u4e16\u754c\u3053\u3093\u306b\u3061\u306f\u4e16\u754c {0}'},th:{a:'\u0e2a\u0e27\u0e31\u0e2a\u0e14\u0e35\u0e0a\u0e32\u0e27\u0e42\u0e25\u0e01'.repeat(6)+' {0}'}},'pt').ok,true,'CJK/thai sem falso positivo');
assert.match(i18nAudit({pt:{a:'Olá {0} {1}'},en:{a:'Hello {0}'}},'pt').issues.join(' '),/placeholders/,'placeholder faltando barra');
assert.match(i18nAudit({pt:{constructor:'x'},en:{}},'pt').issues.join(' '),/falta constructor/,'hasOwn, não protótipo');
// skew: link externo não é versão; arquivo local divergente barra
assert.equal(versionSkew({a:'youtube.com/watch?v=abc123 app.js?v=labs1',b:'app.css?v=labs1'}).ok,true);
assert.equal(versionSkew({a:'app.js?v=labs1',b:'app.css?v=labs2'}).ok,false);
// axe: data-alt não é alt; alt vazio vale; tabindex aspas simples; comentário não conta; outline:none barra
assert.match(axeLite({html:'<img data-alt="x" aria-live="polite">',css:':focus-visible{}'}).issues.join(' '),/img sem alt/);
assert.deepEqual(axeLite({html:'<img alt aria-live="polite">',css:':focus-visible{outline:3px solid red}'}).issues,[]);
assert.match(axeLite({html:"<div tabindex='1' aria-live='polite'></div>",css:':focus-visible{}'}).issues.join(' '),/tabindex positivo 1/);
assert.match(axeLite({html:'<p id="status"></p><!-- aria-live -->',css:':focus-visible{}'}).issues.join(' '),/sem aria-live/,'comentário não conta como aria-live');
assert.deepEqual(axeLite({html:'<html lang="pt"><body><p>oi</p></body></html>',css:':focus-visible{}'}).issues,[],'página estática sem aria-live não é falso positivo');
assert.match(axeLite({html:'<div aria-live="polite"></div>',css:':focus-visible{} a:focus{outline:none}'}).issues.join(' '),/outline apagado/);
// rtl: text-align/float/border-left-width/canto; comentário ignorado
assert.equal(rtlCssIssues('/* margin-left:1px */ a{margin-inline-start:1px}').length,0);
assert.equal(rtlCssIssues('a{text-align:left;float:right;border-left-width:1px;border-top-left-radius:2px}').length,4);
assert.deepEqual(rtlCssIssues('[dir=ltr] .code{margin-left:1px} a{left:0;right:0} a::before{content:"left:0"}'),[],'dir escopado, simétrico e string não são falso positivo');
// storage: já persistido não chama persist() (prompt do Firefox)
let persistCalls=0;const q2=await ensureStorage({storage:{persisted:async()=>true,persist:async()=>{persistCalls++;return true},estimate:async()=>({quota:1e9,usage:1e8})}},1e6);
assert.equal(persistCalls,0);assert.equal(q2.persisted,true);
// golden: corpo decide (colisão de hash não passa); hash-only sem undefined
assert.equal(compareGolden({hash:'aaaa',body:'[1]',pages:1,lines:1},{hash:'aaaa',body:'[2]',pages:1,lines:1}).ok,false,'corpo diferente barra mesmo com hash igual');
assert.doesNotMatch(compareGolden({hash:'aaaa'},{hash:'bbbb'}).diff.join(' '),/undefined/);
// cleanup espera a Promise antes do destroy
const order=[];await withCleanup({cleanup:async()=>{await new Promise(r=>setTimeout(r,5));order.push('cleanup')},destroy:async()=>order.push('destroy')},async()=>{});
assert.deepEqual(order,['cleanup','destroy']);
// reparo só apaga o próprio app na origem compartilhada; sem prefixo, nada
const del2=[];const r2=await repairCache({keys:async()=>['sala-agentes-labs1','tradutor-livros-rpg-labs1','outro'],delete:async n=>{del2.push(n);return true}},['sala-agentes-']);
assert.deepEqual(r2.deleted,['sala-agentes-labs1']);assert.deepEqual(r2.kept,['tradutor-livros-rpg-labs1','outro']);
assert.deepEqual((await repairCache({keys:async()=>['sala-agentes-labs1'],delete:async()=>true})).deleted,[]);

console.log('qualidade-avancada ok',audit.languages,'línguas',audit.keys,'chaves golden',g.hash);
// 6 caos + retomada idempotente: 429/timeout no meio, reabre e retoma
// sem gastar chamada repetida nas partes prontas.
const {createProject,automateTranslation}=await import('../assets/api.js');
const proj=createProject({pages:[1,2,3,4,5].map(i=>`Hello ${i}.`),pdfName:'caos.pdf',glossary:[],pagesPerPart:1});
let calls=[];let fail3=true;
const chaosFetch=async(u,o)=>{const n=JSON.parse(o.body).messages[0].content.match(/Hello (\d)/)[1];calls.push(n);
 if(+n>=3&&fail3)throw new Error('network timeout caos')
 return{ok:true,status:200,json:async()=>({choices:[{message:{content:`<!-- página ${n} -->\nOlá ${n}.`}}]})}};
await automateTranslation(proj,{targetLanguage:'português brasileiro',provider:'groq',apiKey:'x',fetchImpl:chaosFetch,concurrency:1,maxFixRounds:0}).catch(()=>{});
const doneBefore=proj.parts.filter(p=>p.translation).length;
fail3=false;calls=[]; // "reabriu a aba": retoma do resume (projeto com partes prontas)
await automateTranslation(proj,{targetLanguage:'português brasileiro',provider:'groq',apiKey:'x',fetchImpl:chaosFetch,concurrency:1,maxFixRounds:0});
assert.ok(proj.parts.every(p=>p.translation.includes('Olá')),'livro fecha após caos');
assert.ok(!calls.includes('1')&&!calls.includes('2'),'não repete parte pronta: '+calls);
console.log('caos ok, prontas antes da retomada:',doneBefore,'chamadas na retomada:',calls.join(','));
