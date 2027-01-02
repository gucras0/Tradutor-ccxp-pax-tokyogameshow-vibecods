import assert from 'node:assert';import fs from 'node:fs';
const app=fs.readFileSync(new URL('../assets/app.js',import.meta.url),'utf8');
const multi=fs.readFileSync(new URL('../assets/multilingue.js',import.meta.url),'utf8');
// toggleSkin valida resposta e estrutura; falha volta skinLoaded=false
assert.ok(app.includes("if(!res.ok)throw new Error('HTTP '+res.status);"));
assert.ok(app.includes("if(!main)throw new Error('missing main');"));
assert.ok(app.includes('skinLoaded=false'),'falha permite tentar de novo');
assert.ok(app.indexOf("if(!main)")<app.indexOf("main.querySelector('.langbox')"),'valida antes de anexar');
// ordenação determinística + contagem travada
assert.ok(multi.includes("{ sensitivity: 'base' }) || a.code.localeCompare(b.code)"));
const {WORLD_LANGUAGES}=await import('../assets/multilingue.js');
assert.equal(WORLD_LANGUAGES.length,604);
const rest=WORLD_LANGUAGES.slice(37);
const sorted=[...rest].sort((a,b)=>a.ptName.localeCompare(b.ptName,'pt-BR',{sensitivity:'base'})||a.code.localeCompare(b.code));
assert.deepEqual(rest.map(l=>l.code),sorted.map(l=>l.code),'ordem estável');
console.log('revisao-gemini-rodada.test OK');
// 4 riscos do Gemini validados no código inteiro:
// (1) retenção de PDFs prontos: liberados após a saída
assert.ok(app.includes('multi.donePdfs.clear()'),'donePdfs liberado após ZIP/PDF único');
// (2) isolamento por língua: glossário só na língua dele, projeto novo por língua
assert.ok(app.includes('const glossary=multiGlossaryMatches(item.lang)?cache.glossary:[]'));
assert.ok(app.includes('const project=api.createProject('));
// (3) parar não marca interrompida como concluída
const {runMultiQueue}=await import('../assets/multilingue.js');
const ctl=new AbortController();
const q=await runMultiQueue([{id:'a'},{id:'b'}],async item=>{
  if(item.id==='a'){ctl.abort();const e=new Error('aborted');e.code='aborted';throw e;}
  return{pdfBytes:new Uint8Array([1])};},{signal:ctl.signal});
assert.equal(q.done.length,0,'interrompida não vira pronta');
assert.equal(q.stopped,true);
// (4) revokeObjectURL aguarda 60s no Android (4s cancelava download grande)
assert.ok(app.includes('revokeObjectURL(a.href),60000'));
console.log('4 riscos validados');
