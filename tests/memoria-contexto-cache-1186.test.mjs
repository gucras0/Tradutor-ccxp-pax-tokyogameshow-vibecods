import assert from 'node:assert/strict';
import { segmentId, segmentsFromProject, applyMemory, parseMemoryImport, exportMemory, glossarySignature } from '../assets/memoria.js';
import { nonAiParts, geminiUsage } from '../assets/api.js';
import { geminiUsage as usageProviders } from '../assets/providers.js';

// língua + modo + glossário na chave
const glossA=[{original:'Seasoned',translation:'Experiente',source:'SWADE'}];
const glossB=[{original:'Seasoned',translation:'Calejado',source:'outro'}];
assert.notEqual(segmentId('Seasoned hero','pt',{mode:'normal',glossary:glossA}),segmentId('Seasoned hero','pt',{mode:'juramentado',glossary:glossA}));
assert.notEqual(segmentId('Seasoned hero','pt',{glossary:glossA}),segmentId('Seasoned hero','pt',{glossary:glossB}));
assert.notEqual(segmentId('Seasoned hero','pt'),segmentId('Seasoned hero','en'));
assert.equal(glossarySignature(glossA),glossarySignature([...glossA].reverse()));
const project={sworn:false,glossary:glossA,parts:[{source:'Seasoned hero rolls.',translation:'Herói Experiente rola.'}]};
const segs=segmentsFromProject(project,'pt');
assert.equal(segs[0].mode,'normal');assert.ok(segs[0].glossaryHash);
const same={sworn:false,glossary:glossA,parts:[{source:'Seasoned hero rolls.',translation:''}]};
assert.equal(applyMemory(same,segs,'pt'),1);
const sworn={sworn:true,glossary:glossA,parts:[{source:'Seasoned hero rolls.',translation:''}]};
assert.equal(applyMemory(sworn,segs,'pt'),0,'memória normal não entra em juramentado');
const otherGloss={sworn:false,glossary:glossB,parts:[{source:'Seasoned hero rolls.',translation:''}]};
assert.equal(applyMemory(otherGloss,segs,'pt'),0,'glossário diferente não reusa');
const legacy=[{source:'Seasoned hero rolls.',translation:'legado',target:'pt'}];
assert.equal(applyMemory({parts:[{source:'Seasoned hero rolls.',translation:''}]},legacy,'pt'),1,'legado casa normal sem glossário');
assert.equal(applyMemory(sworn,legacy,'pt'),0,'legado sem contexto nunca casa juramentado');
assert.equal(parseMemoryImport(exportMemory(segs))[0].glossaryHash,segs[0].glossaryHash);

// cabeçalho curto de seção não pula; marca repetida pula
const mk=(n,text)=>({index:n-1,start:n,end:n,source:`<!-- página ${n} -->\n${text}`,translation:''});
const notas=[mk(1,'Notas'),mk(2,'Notas'),mk(3,'Notas'),mk(4,'Savage Worlds'),mk(5,'Savage Worlds'),mk(6,'Savage Worlds')];
assert.deepEqual([...nonAiParts(notas).keys()],[3,4,5]);

// cached tokens: os dois nomes
assert.equal(geminiUsage({cachedContentTokenCount:80}).cachedTokens,80);
assert.equal(geminiUsage({total_cached_tokens:81}).cachedTokens,81);
assert.equal(usageProviders({totalCachedTokens:82,thoughts_token_count:3}).cachedTokens,82);
assert.equal(usageProviders({totalCachedTokens:82,thoughts_token_count:3}).thinkingTokens,3);
assert.equal(geminiUsage({}),null); // LIC-255: ausente nao vira 0
console.log('memoria-contexto-cache-1186 ok');
