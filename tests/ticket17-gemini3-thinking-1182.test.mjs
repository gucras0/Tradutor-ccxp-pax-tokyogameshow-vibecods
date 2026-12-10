import assert from 'node:assert/strict';
import { geminiThinkingConfig, translateWithProvider } from '../assets/api.js';
import { geminiOcrChunk } from '../assets/ia-labs-documentos.js';
// Ticket #17: 75/75 HTTP 400 no gemini-3.5-flash-lite (thinkingBudget)
assert.deepEqual(geminiThinkingConfig('gemini-3.5-flash-lite'),{thinkingLevel:'MINIMAL'});
assert.deepEqual(geminiThinkingConfig('models/gemini-3.1-pro'),{thinkingLevel:'LOW'});
assert.deepEqual(geminiThinkingConfig('gemini-2.5-flash'),{thinkingBudget:0});
assert.deepEqual(geminiThinkingConfig('gemini-2.5-pro'),{thinkingBudget:128});
let body; await translateWithProvider({provider:'gemini',apiKey:'x',prompt:'oi',temperature:0.4,
 fetchImpl:async(u,o)=>{body=JSON.parse(o.body);return{ok:true,status:200,json:async()=>({candidates:[{content:{parts:[{text:'ok'}]}}]})}}});
assert.deepEqual(body.generationConfig.thinkingConfig,{thinkingLevel:'MINIMAL'});
assert.equal('temperature' in body.generationConfig,false);
let obody; await geminiOcrChunk({apiKey:'x',model:'gemini-3.5-flash-lite',chunkBytes:new Uint8Array([1]),count:1,
 fetchImpl:async(u,o)=>{obody=JSON.parse(o.body);return{ok:true,status:200,json:async()=>({candidates:[{content:{parts:[{text:'=== PÁGINA 1 ===\nOlá'}]}}]})}}});
assert.deepEqual(obody.generationConfig,{mediaResolution:'MEDIA_RESOLUTION_HIGH',thinkingConfig:{thinkingLevel:'MINIMAL'}});
console.log('ticket17 gemini3 thinking ok');
