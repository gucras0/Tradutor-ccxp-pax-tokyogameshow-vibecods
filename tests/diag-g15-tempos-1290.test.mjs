import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {diagAparelhoG15} from '../assets/vlm-layout.js';
// Externa aparelho G15 explicito ms calor campo origem + Gustavo:
// nao medido tem que estar medido, instrumentar tempos motor OCR
// desenho pagina balao, calor pressao throttle sem inventar temp.
test('DIAG G15 explicito com origem, tempos por etapa e null honesto',()=>{
 const r=diagAparelhoG15({origem:'campo-zip-25-12',campoFrio:true,
  temposMs:{motor:134652,ocr:null,desenho:1200,pagina:140000,balao:16832},
  bateriaPct:76,longTasks:100,heapMB:8});
 assert.equal(r.aparelho,'Moto G15');assert.equal(r.origem,'campo-zip-25-12');
 assert.equal(r.temposMs.motor,134652);assert.equal(r.temposMs.ocr,null);
 assert.ok(r.faltantes.includes('tempo-ocr'));
 assert.equal(r.temperaturaC,null);assert.equal(r.calor,'nao-medido');
 assert.equal(r.pressao,'nao-medido');assert.equal(r.throttle,'nao-medido');
 assert.equal(r.inventouTemperatura,false);});
test('sem origem e sem tempos, DIAG nomeia tudo que falta medir',()=>{
 const r=diagAparelhoG15({});
 assert.equal(r.ok,false);
 for(const f of ['origem','tempo-motor','tempo-ocr','tempo-desenho',
  'tempo-pagina','tempo-balao','calor','pressao','throttle'])
  assert.ok(r.faltantes.includes(f),f);});
test('tutorial registra DIAG G15 e instrumentacao',()=>{
 const s=readFileSync(new URL(
  '../docs/tutorial-terminar-projeto-negligencias.md',import.meta.url),'utf8');
 for(const t of ['DIAG','Moto G15','sem inventar temperatura',
  'tempo de motor','throttle'])assert.ok(s.includes(t),t);});
