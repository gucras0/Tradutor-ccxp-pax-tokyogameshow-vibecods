import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('fonte unica v175 local publicada v174 CI417 Pages2039 nao lido',()=>{
 const e=JSON.parse(read('estado-publicacao.json'));
 assert.equal(e.localVersion,'1.2.175');
 assert.equal(e.publishedVersion,'1.2.174');
 assert.equal(e.publishedCommit,'1b01eab407ee790121eeb8c49315498b48e798fd');
 assert.equal(e.ciRun,417); assert.equal(e.pagesRun,2039);
 assert.equal(e.sameCommit,true); assert.equal(e.finalStatus,'CI_PAGES_NAO_LIDO');
 assert.equal(e.rollbackVersion,'1.2.174');
 assert.equal(e.rollbackCommit,'1b01eab407ee790121eeb8c49315498b48e798fd');
 assert.equal(e.field,'NAO_PROVADO'); assert.equal(e.ticketClosedByAi,false);
 assert.equal(read('versao.txt').trim(),'1.2.175');
 assert.equal(JSON.parse(read('package.json')).version,'1.2.175');
 const frase='v1.2.175 local preparada (publicada v1.2.174 1b01eab, CI #417 e Pages #2039 conclusão NÃO LIDA)';
 for(const p of ['README.md','swarm.html','forja.html','campo/STATUS.md'])
  assert.ok(read(p).includes(frase),p+' sem frase canonica da fonte unica');
});

test('swarm e forja sem estado operacional stale da v169/v170',()=>{
 for(const p of ['swarm.html','forja.html']){
  const t=read(p);
  assert.ok(!t.includes('publicada v1.2.169'),p+' ainda diz publicada v1.2.169');
  assert.ok(!t.includes('publicar v1.2.170'),p+' ainda manda publicar v1.2.170');
  assert.ok(!t.includes('publicação da v1.2.170'),p+' ainda aprova publicacao v1.2.170');
  assert.ok(!t.includes('repetir na v1.2.170'),p+' item 21 stale');
  assert.ok(!t.includes('CI #405 e Pages #2027 mesmo commit, status final NÃO LIDO'),p+' runs velhos como estado atual');
  assert.ok(t.includes('v1.2.174'),p+' sem v173');
 }
});
