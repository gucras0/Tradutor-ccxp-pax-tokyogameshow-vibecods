import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('fonte unica v173 local publicada v172 commit real Actions Pages NAO LIDO',()=>{
 const e=JSON.parse(read('estado-publicacao.json'));
 assert.equal(e.localVersion,'1.2.173');
 assert.equal(e.publishedVersion,'1.2.172');
 assert.equal(e.publishedCommit,'609f99f761ba990e6eb34625c6c9e8a7f7f25749');
 assert.equal(e.ciRun,null); assert.equal(e.pagesRun,null);
 assert.equal(e.sameCommit,null); assert.equal(e.finalStatus,'NAO_LIDO');
 assert.equal(e.rollbackVersion,'1.2.172');
 assert.equal(e.rollbackCommit,'609f99f761ba990e6eb34625c6c9e8a7f7f25749');
 assert.equal(e.field,'NAO_PROVADO'); assert.equal(e.ticketClosedByAi,false);
 assert.equal(read('versao.txt').trim(),'1.2.173');
 assert.equal(JSON.parse(read('package.json')).version,'1.2.173');
 const frase='v1.2.173 local preparada (publicada v1.2.172 609f99f, Actions/Pages mesmo commit status final NÃO LIDO)';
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
  assert.ok(t.includes('v1.2.173'),p+' sem v173');
 }
});
