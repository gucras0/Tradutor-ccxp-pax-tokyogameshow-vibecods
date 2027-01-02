import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('fonte unica v171 local publicada v170 commit real CI409 vermelho Pages2031 verde',()=>{
 const e=JSON.parse(read('estado-publicacao.json'));
 assert.equal(e.localVersion,'1.2.172');
 assert.equal(e.publishedVersion,'1.2.171');
 assert.equal(e.publishedCommit,'adceb6388e4bb4092e92c4b76fef5bd6a55e7965');
 assert.equal(e.ciRun,409); assert.equal(e.pagesRun,2031);
 assert.equal(e.sameCommit,true); assert.equal(e.finalStatus,'CI_FAILURE_PAGES_SUCCESS');
 assert.equal(e.rollbackVersion,'1.2.171');
 assert.equal(e.rollbackCommit,'adceb6388e4bb4092e92c4b76fef5bd6a55e7965');
 assert.equal(e.field,'NAO_PROVADO'); assert.equal(e.ticketClosedByAi,false);
 assert.equal(read('versao.txt').trim(),'1.2.172');
 assert.equal(JSON.parse(read('package.json')).version,'1.2.172');
 const frase='v1.2.172 local preparada (publicada v1.2.171 adceb63, CI #409 vermelho e Pages #2031 verde mesmo commit)';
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
  assert.ok(t.includes('v1.2.172'),p+' sem v172');
 }
});
