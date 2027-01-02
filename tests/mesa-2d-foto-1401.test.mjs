import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const mesa = readFileSync(new URL('../mesa-livre.html', import.meta.url), 'utf8');
const together = readFileSync(new URL('../togetherness.html', import.meta.url), 'utf8');
test('2D so: sem botao 3D, sem perspectiva, fundo verde',()=>{
  assert.doesNotMatch(mesa,/id="f3d"/); assert.doesNotMatch(mesa,/id="b3d"/);
  assert.doesNotMatch(mesa,/perspective:900px/); assert.doesNotMatch(mesa,/rotateX\(38deg\)/);
  assert.doesNotMatch(mesa,/desprojetar3d/);
  assert.match(mesa,/fundo verde/); assert.match(mesa,/#166534/);
  assert.match(mesa,/2D/);
});
test('foto na hora: camera vira miniatura ou fundo',()=>{
  assert.match(mesa,/capture="environment"/);
  assert.match(mesa,/Foto miniatura/); assert.match(mesa,/Foto fundo/);
});
test('payload pequeno: foto reduzida em jpeg com teto e KB no log',()=>{
  assert.match(mesa,/payloadFoto/);
  assert.match(mesa,/image\/jpeg/);
  assert.match(mesa,/KB/);
  assert.doesNotMatch(mesa,/toDataURL\("image\/png"\)/);
});
test('versao nova e abertura 2D',()=>{
  assert.equal(readFileSync(new URL('../versao.txt',import.meta.url),'utf8').trim(),'1.2.163');
  assert.match(together,/mesa-livre\.html\?v=1\.2\.163"/);
  assert.doesNotMatch(together,/&3d=1/);
});
console.log('mesa 2d foto ok');
test('escudo do mestre Savage completo em palavras proprias',()=>{
  assert.match(mesa,/Escudo do Mestre/); assert.match(mesa,/id="sEscudo"/); assert.match(mesa,/id="rEscudo"/);
  const dados=readFileSync(new URL('../assets/vtt-dados.js',import.meta.url),'utf8');
  assert.match(dados,/ESCUDO_MESTRE/);
  for(const t of ['Alvo 4','Aparar','Resistência','Ampliação','Falha Crítica','Benes','Iniciativa','Curinga','Absorção','Penetração de Armadura','Distraído','Vulnerável','Abalado','Perseguição','Tarefa Dramática','Batalha em Massa']) assert.match(dados+mesa,new RegExp(t));
});
test('dois tres escudos: SWADE, Savage Pathfinder e generos, todas opcoes',()=>{
  const dados=readFileSync(new URL('../assets/vtt-dados.js',import.meta.url),'utf8');
  assert.match(dados,/ESCUDOS_MESTRE/);
  for(const t of ['Savage Pathfinder','Horror','Ficção Científica','Super-Poderes','Cobertura','Iluminação','Ações múltiplas','Apoio','Teste','Truque','Mirar','Defesa total','Ataque localizado','Agarrado','Caído','Atordoado','Conflito Social','Interlúdio','Veículo','Poderes','Pontos de Poder']) assert.match(dados+mesa,new RegExp(t));
  assert.match(mesa,/id="escSwade"/); assert.match(mesa,/id="escPathfinder"/); assert.match(mesa,/id="escGeneros"/);
});
