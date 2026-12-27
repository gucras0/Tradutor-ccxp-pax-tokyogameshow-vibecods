import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validarEstadoMesaRemoto } from '../assets/mesa-trystero.js';
const mesa = readFileSync(new URL('../mesa-livre.html', import.meta.url), 'utf8');
test('botoes fundo miniatura foto 2d', () => {
  assert.match(mesa, /Meu fundo/); assert.match(mesa, /Minha miniatura/);
  assert.match(mesa, /Foto miniatura/); assert.doesNotMatch(mesa, /id="b3d"/);
});
test('tipos fundo e miniatura validos, svg recusado', () => {
  const img = 'data:image/png;base64,AAAA';
  assert.equal(validarEstadoMesaRemoto([{t:'fundo',x:0,y:0,src:img,w:1200,h:800,travado:true}]).ok, true);
  assert.equal(validarEstadoMesaRemoto([{t:'miniatura',x:0,y:0,src:img,w:64,h:64}]).ok, true);
  assert.equal(validarEstadoMesaRemoto([{t:'miniatura',x:0,y:0,src:'data:image/svg+xml;base64,AAAA',w:64,h:64}]).ok, false);
});
test('2d leve sem biblioteca pesada', () => {
  assert.doesNotMatch(mesa, /three|babylon|webgl/i);
  assert.doesNotMatch(mesa, /modo3d/); assert.match(mesa, /payloadFoto/);
});
test('canvas infinito botoes flutuantes', () => {
  assert.match(mesa, /id="flutuantes"/); assert.match(mesa, /id="fMais"/);
  assert.match(mesa, /id="fMenos"/); assert.match(mesa, /id="fCentro"/);
  assert.match(mesa, /position:absolute/);
});
test('gerador imagem leve celular', () => {
  assert.match(mesa, /Gerar miniatura IA/); assert.match(mesa, /gemini-2.5-flash-image/); assert.match(mesa, /api\.openai\.com/); assert.match(mesa, /mesa-ia-chave/); assert.doesNotMatch(mesa, /pollinations/);
});
test('fundo verde voltou, desenho giz de cera fica', () => {
  assert.match(mesa, /fundo verde/); assert.match(mesa, /giz de cera/);
});
console.log('mesa 3d fundo miniatura ok');
