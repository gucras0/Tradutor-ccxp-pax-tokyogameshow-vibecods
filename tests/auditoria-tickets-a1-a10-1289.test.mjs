import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {auditarTicketA1A10} from '../assets/vlm-layout.js';
// Auditoria tickets A1-A10: formulario campo frio, paginas, total
// atual, hash, tempos, labels, relato, checkpoint, throttle,
// formato e correcao. Ticket e registro, nunca fecha pela IA.
const completo={numero:185,campoFrio:true,paginas:36,totalAtual:127,
 hashModelo:'ac2d97712095a558e31573f62f466a3f9d93990898b0ec79d7c974c1780d524a',
 temposMs:{total:134652,porBalao:16832},labels:['campo','visao'],
 relato:'palavra de Gustavo registrada',checkpoint:'grupo-guardado',
 throttle:'nao-medido',formatoCaixa:'box_2d',
 correcao:'teste vermelho depois verde',prova:'campo novo nao provado'};
test('A1-A10 completo nomeia cada eixo e nao fecha ticket',()=>{
 const r=auditarTicketA1A10(completo);
 assert.equal(r.ok,true);assert.deepEqual(r.faltantes,[]);
 assert.equal(r.eixos.length,10);assert.equal(r.fechaTicket,false);
 assert.equal(r.estado,'auditado-registro');});
test('faltante e nomeado eixo a eixo, sem fingir completo',()=>{
 const r=auditarTicketA1A10({numero:50,paginas:0,labels:[]});
 assert.equal(r.ok,false);
 for(const eixo of ['A1-campo-frio','A3-hash','A4-tempos','A5-labels',
  'A6-relato','A7-checkpoint','A8-throttle','A9-formato','A10-correcao-prova'])
  assert.ok(r.faltantes.includes(eixo),eixo);});
test('tutorial registra formulario A1-A10',()=>{
 const s=readFileSync(new URL(
  '../docs/tutorial-terminar-projeto-negligencias.md',import.meta.url),'utf8');
 for(const t of ['A1-A10','campo frio','total atual','throttle',
  'formato da caixa','correção e prova'])assert.ok(s.includes(t),t);});
