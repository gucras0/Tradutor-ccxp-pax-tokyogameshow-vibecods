import assert from 'node:assert';
import { PROMPT_ANCHOR, estimateBookTranslation, estimateLoopCost } from '../assets/api.js';
import { IA_LABS_GEMINI_MODEL, geminiOcrChunk } from '../assets/ia-labs-documentos.js';

// Âncora curta: abaixo do piso de cache; sem enchimento.
assert.equal(PROMPT_ANCHOR.length, 939);
const est = estimateBookTranslation({ parts: [0,1].map(i=>({source:'x'.repeat(16000),start:i+1,end:i+1})) }, { provider:'gemini', model:'gemini-3.5-flash-lite' });
assert.ok(est.tokens.input.approx > 0);
// IA Labs padrão rápido
assert.equal(IA_LABS_GEMINI_MODEL, 'gemini-3.5-flash-lite');
// payload OCR página inteira: thinkingLevel MINIMAL + mediaResolution HIGH (1.1.124), sem temperature
let body;
await geminiOcrChunk({ apiKey:'AIza1234567890abc', chunkBytes:new Uint8Array([1]), startPage:1, count:1,
  fetchImpl: async (url,opts)=>{ body=JSON.parse(opts.body); assert.match(url,/gemini-3\.5-flash-lite/);
    return { ok:true, headers:{get:()=>null}, json:async()=>({candidates:[{content:{parts:[{text:'=== PÁGINA 1 ===\noi'}]}}],usageMetadata:{totalTokenCount:10}}) }; } });
assert.equal(body.generationConfig.thinkingConfig.thinkingLevel,'MINIMAL');
assert.equal(body.generationConfig.mediaResolution,'MEDIA_RESOLUTION_HIGH');
assert.ok(!('temperature' in body.generationConfig));
// fix rounds padrão 1 no loop
const loop = estimateLoopCost({ parts:[{source:'a',translation:'',start:1,end:1}], glossary:[] }, {});
assert.ok(loop.maxRounds===1);
console.log('analise-cache-ialabs-1184 ok');
