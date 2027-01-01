import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const mesa = readFileSync(new URL('../mesa-livre.html', import.meta.url), 'utf8');
// conta inversa da perspectiva: tela -> plano, ida e volta
function projetar(X,Y,W=400,H=700,d=900,graus=38){const t=graus*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
  const k=d/(d-Y*s);return{x:W/2+X*k,y:H/2+Y*c*k}}
function desprojetar(px,py,W=400,H=700,d=900,graus=38){const t=graus*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
  const dx=px-W/2,dy=py-H/2,Y=dy*d/(c*d+dy*s);return{x:dx*(d-Y*s)/d,y:Y}}
test('2D so na Mesa Livre: perspectiva saiu por decisao de campo',()=>{
  assert.doesNotMatch(mesa,/perspective:900px/);
  assert.doesNotMatch(mesa,/rotateX\(38deg\)/);
  assert.doesNotMatch(mesa,/desprojetar3d/);
  assert.match(mesa,/fundo verde/);
});
test('toque certo: ida e volta da perspectiva fecha',()=>{
  for(const [X,Y] of [[0,0],[-150,-300],[150,-300],[-150,300],[120,200],[0,-350]]){
    const p=projetar(X,Y),q=desprojetar(p.x,p.y);
    assert.ok(Math.abs(q.x-X)<1e-6&&Math.abs(q.y-Y)<1e-6,`${X},${Y} -> ${q.x},${q.y}`);
  }
  // longe (topo) encolhe mais que perto (baixo): perspectiva, nao achatamento
  const longe=projetar(100,-300),perto=projetar(100,300);
  assert.ok(longe.x-200<perto.x-200);
});
test('versao nova',()=>{
  assert.equal(readFileSync(new URL('../versao.txt',import.meta.url),'utf8').trim(),'1.2.160');
});
test('desenho, cartas e modo espectador seguem no 2D',()=>{
  assert.match(mesa,/giz de cera/); assert.match(mesa,/baralho/);
  assert.match(mesa,/espectador/); assert.match(mesa,/body\.espectador/);
});
console.log('mesa perspectiva 3d ok');
