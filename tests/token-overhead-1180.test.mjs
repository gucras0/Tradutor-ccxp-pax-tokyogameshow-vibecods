import assert from 'node:assert/strict';
import { buildPrompt, shadowContext } from '../assets/api.js';
const src='Seasoned heroes roll 2d6. '.repeat(600); // ~16k
const gloss=Array.from({length:200},(_,i)=>({original:'term'+i,translation:'termo'+i,source:'livro oficial traduzido capítulo '+i,forbidden:[]}));
gloss.push({original:'Seasoned',translation:'Experiente',source:'SWADE PT-BR',forbidden:['Calejado']});
const prompt=buildPrompt({source:src},gloss,{shadowContext:shadowContext([{source:'x '.repeat(1000)},{source:src}],1)});
assert.ok(!prompt.includes('[fonte:'),'fonte fora do prompt');
assert.ok(prompt.includes('Experiente'));
assert.ok(!prompt.includes('termo199'),'glossário só presente');
const overhead=prompt.length-src.length;
console.log('sintético: fonte',src.length,'prompt',prompt.length,'overhead',overhead,Math.round(overhead/src.length*100)+'%');
assert.ok(overhead<1600,'overhead enxuto: '+overhead);
console.log('token-overhead ok');
