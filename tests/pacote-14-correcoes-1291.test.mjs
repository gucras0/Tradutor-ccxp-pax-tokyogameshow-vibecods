import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pacoteCorrecoes14} from '../assets/vlm-layout.js';
// Pacote externo 14 correcoes: formulario, paginas, hash, tempos,
// etiquetas, relato, versao, checkpoint, throttle, aparelho,
// formato, motivo, categoria, legenda.
const completo={formulario:'A1-A10',paginas:36,
 hash:'ac2d97712095a558e31573f62f466a3f9d93990898b0ec79d7c974c1780d524a',
 temposMs:{motor:134652,balao:16832},etiquetas:['campo'],
 relato:'registrado',versao:'1.2.60',checkpoint:'grupo-guardado',
 throttle:'nao-medido',aparelho:'Moto G15',formato:'box_2d',
 motivo:'caixa-deslocada',categoria:'legenda',legenda:'numerada-rodape'};
test('14 correcoes presentes, pacote auditavel sem fechar ticket',()=>{
 const r=pacoteCorrecoes14(completo);
 assert.equal(r.ok,true);assert.equal(r.total,14);
 assert.deepEqual(r.faltantes,[]);assert.equal(r.fechaTicket,false);});
test('faltante nomeado entre as 14, sem fingir pacote completo',()=>{
 const r=pacoteCorrecoes14({paginas:36,versao:'1.2.60'});
 assert.equal(r.ok,false);assert.ok(r.faltantes.includes('hash'));
 assert.ok(r.faltantes.includes('motivo'));
 assert.ok(r.faltantes.includes('legenda'));assert.equal(r.presentes,2);});
test('tutorial registra pacote de 14 correcoes',()=>{
 const s=readFileSync(new URL(
  '../docs/tutorial-terminar-projeto-negligencias.md',import.meta.url),'utf8');
 for(const t of ['14 correções','etiquetas','aparelho','categoria e legenda'])
  assert.ok(s.includes(t),t);});
