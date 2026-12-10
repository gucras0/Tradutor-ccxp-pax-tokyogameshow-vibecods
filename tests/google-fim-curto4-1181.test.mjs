import assert from 'node:assert/strict';
import { geminiUsage, geminiThinkingConfig, sseDelta, buildPrompt } from '../assets/api.js';
assert.deepEqual(geminiThinkingConfig('gemini-2.5-flash'),{thinkingBudget:0});
assert.deepEqual(geminiThinkingConfig('gemini-2.5-pro'),{thinkingBudget:128});
const u=geminiUsage({promptTokenCount:100,candidatesTokenCount:50,cachedContentTokenCount:80,thoughtsTokenCount:0,totalTokenCount:150});
assert.equal(u.cachedTokens,80); assert.equal(u.thinkingTokens,0);
const d=sseDelta('gemini',{candidates:[{content:{parts:[{text:'pensando',thought:true},{text:'Olá'}]},finishReason:'STOP'}],usageMetadata:{promptTokenCount:10,cachedContentTokenCount:9}});
assert.equal(d.text,'Olá'); assert.equal(d.usage.cachedTokens,9);
// prefixo fixo primeiro = cache implícito; dinâmico depois
const a=buildPrompt({source:'Hello'},[],{}), b=buildPrompt({source:'World'},[],{});
assert.equal(a.slice(0,200),b.slice(0,200));
console.log('google fim-curto4 ok');
