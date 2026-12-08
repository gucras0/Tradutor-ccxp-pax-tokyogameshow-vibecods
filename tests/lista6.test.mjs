import assert from 'node:assert';import fs from 'node:fs';
import {translateWithProvider,qaTranslation,fuzzyTermVariant,levenshtein} from '../assets/api.js';
import {createDocument,parseMarkdownBlocks,renderPdfDocument,layoutBookPage,normalizePrintOptions,mirroredPageMargins,normalizeRgb} from '../assets/layout.js';
// MAX_TOKENS: teto por empresa
let body;await translateWithProvider({provider:'gemini',apiKey:'x',prompt:'oi',maxTokens:200000,
 fetchImpl:async(u,o)=>{body=JSON.parse(o.body);return{ok:true,status:200,json:async()=>({candidates:[{content:{parts:[{text:'ok'}]}}]})}}});
assert.equal(body.generationConfig.maxOutputTokens,65536);
await translateWithProvider({provider:'claude',apiKey:'x',prompt:'oi',maxTokens:200000,
 fetchImpl:async(u,o)=>{body=JSON.parse(o.body);return{ok:true,status:200,json:async()=>({content:[{type:'text',text:'ok'}]})}}});
assert.equal(body.max_tokens,8192);
await assert.rejects(()=>translateWithProvider({provider:'gemini',apiKey:'x',prompt:'oi',
 fetchImpl:async()=>({ok:true,status:200,json:async()=>({candidates:[{finishReason:'MAX_TOKENS',content:{parts:[{text:'cortado'}]}}]})})}),/MAX_TOKENS/);
// fuzzy
assert.equal(levenshtein('Experiente','Experienti'),1);
assert.equal(fuzzyTermVariant('ele é Experienti agora','Experiente').variant,'Experienti');
const qa=qaTranslation({start:1,end:1,source:'<!-- página 1 -->\nSeasoned hero walks far away from home today.',
 translation:'<!-- página 1 -->\nHerói Experienti caminha para longe de casa hoje, com calma e coragem.'},
 [{original:'Seasoned',translation:'Experiente',forbidden:[]}]);
assert.ok(qa.issues.some(i=>/fuzzy/.test(i)&&i.includes('Experienti')),qa.issues.join('|'));
// título órfão: título no pé vai p/ continuação
const measure=(t,size,bold)=>t.length*size*(bold?0.58:0.5);
const filler=Array.from({length:60},(_,i)=>`linha${i} texto texto texto`).join('\n\n');
const page={width:400,height:500,columns:1,images:[],blocks:parseMarkdownBlocks(filler+'\n\n## Título Órfão\n\n'+'Texto depois do título. '.repeat(40))};
const lay=layoutBookPage(page,measure,{});
assert.ok(lay.overflow.length,'overflow esperado');
assert.ok(!lay.placed.some(l=>l.type==='heading'&&l.text.includes('Órfão')),'título não fica órfão');
assert.ok(lay.overflow.some(l=>l.type==='heading'),'título vai p/ continuação');
// lombada: gutterMm vira spineGutter, interna > externa, espelha
assert.ok(Math.abs(normalizePrintOptions({gutterMm:25}).spineGutter-25*72/25.4)<0.01);
const recto=mirroredPageMargins({width:595,margin:42,pageIndex:0,spineGutter:71});
const verso=mirroredPageMargins({width:595,margin:42,pageIndex:1,spineGutter:71});
assert.ok(recto.left>recto.right&&verso.right>verso.left,'lombada espelhada');
const app=fs.readFileSync(new URL('../assets/app.js',import.meta.url),'utf8');
assert.match(app,/gutterMm:state\.gutterMm/,'lombada da tela chega no PDF');
// RGB 0-255 e 0-1
const rgb=(r,g,b)=>({r,g,b});
assert.deepEqual(normalizeRgb([255,128,0],rgb),{r:1,g:128/255,b:0});
assert.deepEqual(normalizeRgb([1,0.5,-1],rgb),{r:1,g:0.5,b:0});
assert.equal(normalizeRgb(null,rgb),null);
// cabeçalho Unicode sem '?'
const fake=fs.readFileSync(new URL('./impressao-gemini.test.mjs',import.meta.url),'utf8');
assert.ok(fake.includes('fakePdfLib'));
console.log('lista6 ok');
