import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {matrizGargalos,auditarSessaoExterna,registroMedicaoModelo}
  from '../assets/vlm-layout.js';
// Externas 25/12 11:55 autoria nao nomeada: gargalos motivo
// nota/preservado, categoria, caixa, legenda, hash, estudo G15,
// tickets, Qwen; sessao cortada A5 auditando A1-A4, truncado nao
// avanca; diario proposta cortada Qwen 8/8.
test('matriz categoria destino exige motivo de nota e preservado',()=>{
 const r=matrizGargalos([
  {tipo:'fala',destinoFinal:'pintado'},
  {tipo:'legenda',destinoFinal:'nota',motivo:'caixa-deslocada'},
  {tipo:'fala',destinoFinal:'preservado'},
  {tipo:'onomatopeia',destinoFinal:'nota',motivo:'desenhada-legenda-rodape'}]);
 assert.equal(r.total,4);assert.equal(r.matriz.fala.pintado,1);
 assert.equal(r.matriz.legenda.nota,1);
 assert.deepEqual(r.semMotivo,['fala:preservado']);
 assert.equal(r.ok,false);});
test('sessao externa truncada nao avanca contador nem vira lida',()=>{
 const r=auditarSessaoExterna({partes:[
  {id:'A1',declaradoLido:true,totalDeclarado:100,totalLido:100},
  {id:'A2',declaradoLido:true,totalDeclarado:100,totalLido:100},
  {id:'A3',declaradoLido:true,totalDeclarado:100,totalLido:100},
  {id:'A4',declaradoLido:true,totalDeclarado:100,totalLido:100},
  {id:'A5',cortado:true,totalDeclarado:100,totalLido:37}]});
 assert.equal(r.avancouAte,'A4');assert.equal(r.contador,4);
 assert.deepEqual(r.truncadas,['A5']);assert.equal(r.estado,'sessao-cortada');
 const mentira=auditarSessaoExterna({partes:[
  {id:'A1',declaradoLido:true,totalDeclarado:100,totalLido:40}]});
 assert.equal(mentira.contador,0);
 assert.ok(mentira.falhas.some(f=>f.includes('lido-sem-total')));});
test('medicao G15 sem hash e arquivo nao identificado, nao prova',()=>{
 assert.equal(registroMedicaoModelo({msBalao:16832}).estado,
  'arquivo-nao-identificado');
 const ok=registroMedicaoModelo({msBalao:16832,bytes:396705472,
  sha256:'ac2d97712095a558e31573f62f466a3f9d93990898b0ec79d7c974c1780d524a',
  contexto:512,quantizacao:'Q4_K_M',aceitos:8,total:8});
 assert.equal(ok.estado,'identificado');assert.equal(ok.qwen,'8/8');});
test('tutorial registra gargalos, sessao A1-A5 e v1.2.60 publicada',()=>{
 const s=readFileSync(new URL(
  '../docs/tutorial-terminar-projeto-negligencias.md',import.meta.url),'utf8');
 for(const t of ['matrizGargalos','motivo de nota','A5','truncado não avança',
  'arquivo não identificado','Qwen 8/8','v1.2.60 publicada',
  'autoria externa não nomeada'])assert.ok(s.includes(t),t);});
