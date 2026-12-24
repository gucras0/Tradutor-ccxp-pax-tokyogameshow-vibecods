import assert from 'node:assert'; import fs from 'node:fs';
const p=await import('../assets/manga-page-pipeline.js');
const gloss='勇者 = herói; 魔王 = rei demônio; 村 = aldeia';
assert.equal(p.filtrarGlossarioRelevante(['勇者は村へ行く'],gloss),'勇者 = herói; 村 = aldeia');
assert.equal(p.filtrarGlossarioRelevante(['こんにちは'],gloss),'');
const prompt=p.promptLotePagina(['勇者は村へ行く','ドン'],{glossario:gloss,contextos:[
 {ordem:1,kind:'dialogue',bbox:{x0:1,y0:2,x1:3,y1:4},previousRegion:'p1-r9',nextRegion:'p1-r2',fraca:false,continuidade:true},
 {ordem:2,kind:'SFX',bbox:{x0:5,y0:6,x1:7,y1:8},previousRegion:'p1-r1',nextRegion:null,fraca:true,continuidade:false}]});
assert.doesNotMatch(prompt,/bbox=|prev=|next=|魔王/);
assert.match(prompt,/\[1\] dialogue continuity=1 勇者/);
assert.match(prompt,/Glossary: 勇者 = herói; 村 = aldeia/);
const d=p.planoDedupeLoteQwen(['ドン','ドン','バン'],[{kind:'SFX'},{kind:'SFX'},{kind:'SFX'}]);
assert.deepEqual(d.unicos,['ドン','バン']); assert.deepEqual(d.mapa,[0,0,1]); assert.equal(d.evitadas,1);
const modelo=fs.readFileSync('assets/modelo-local.js','utf8');
const worker=fs.readFileSync('assets/qwen-gguf-worker.js','utf8');
assert.match(modelo,/planoDedupeLoteQwen/); assert.match(modelo,/cacheQwenGguf/);
assert.match(modelo,/tokensIn: r\.tokensIn \?\? null/);
assert.match(worker,/tokensIn: r\?\.usage\?\.prompt_tokens \?\? null/);
assert.match(worker,/tokensOut: tokensSaida/);
console.log('qwen-otimizacao-1260 ok');
