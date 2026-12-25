import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {vereditoGargalos14} from '../assets/vlm-layout.js';
// Externa 14 gargalos: veredito, contorno, cobertura, centro,
// residuo, categoria, legenda, fixture, custo, tokens, hash,
// formulario, tickets, custodia.
const ok={contornoDiff:0,coberturaLetra:0.98,erroCentroMedio:8,
 erroCentroMax:15,residuoJapones:0,categoriaMinimo:5,legendaNumerada:true,
 fixture:'sintetica-classes',custoFichinhas:0,tokens:{entrada:100,saida:80},
 hash:'ac2d97712095a558e31573f62f466a3f9d93990898b0ec79d7c974c1780d524a',
 formulario:'A1-A10',ticketsAbertos:127,custodia:'hash-e-cadeia'};
test('14 gargalos com veredito por eixo, sem fechar ticket',()=>{
 const r=vereditoGargalos14(ok);
 assert.equal(r.total,14);assert.equal(r.ok,true);
 assert.deepEqual(r.falhas,[]);assert.equal(r.fechaTicket,false);});
test('gargalo fora do criterio e faltante sao nomeados',()=>{
 const r=vereditoGargalos14({...ok,contornoDiff:3,residuoJapones:2,
  coberturaLetra:0.5,hash:null});
 assert.equal(r.ok,false);
 for(const f of ['contorno','residuo','cobertura','hash'])
  assert.ok(r.falhas.includes(f),f);});
test('tutorial registra 14 gargalos e custodia',()=>{
 const s=readFileSync(new URL(
  '../docs/tutorial-terminar-projeto-negligencias.md',import.meta.url),'utf8');
 for(const t of ['14 gargalos','custódia','fixture','custo e tokens'])
  assert.ok(s.includes(t),t);});
