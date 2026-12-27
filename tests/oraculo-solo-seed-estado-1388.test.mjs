import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
// 27/12/2026 pergunta 4: oraculo solo integrado, seed deterministica,
// estado pequeno guardado, tabelas proprias, campo NAO PROVADO.
test('oraculo solo seed deterministica estado e tabelas proprias', async () => {
  const V = await import('../assets/vtt-dados.js');
  // seed: mesma seed, mesma sequencia; seed diferente diverge
  const a = V.aleatorioDeSeed('mesa-1'), b = V.aleatorioDeSeed('mesa-1'), c = V.aleatorioDeSeed('mesa-2');
  const seqA = [a(), a(), a()], seqB = [b(), b(), b()];
  assert.deepEqual(seqA, seqB);
  assert.notDeepEqual(seqA, [c(), c(), c()]);
  for (const v of seqA) assert.ok(v >= 0 && v < 1);
  // jogada completa deterministica a partir da seed+passo
  const j1 = V.jogadaOraculo({ seed: 'mesa-1', passo: 0, caos: 5, pergunta: 'A porta abre?' });
  const j2 = V.jogadaOraculo({ seed: 'mesa-1', passo: 0, caos: 5, pergunta: 'A porta abre?' });
  assert.deepEqual(j1, j2);
  assert.match(j1.resposta, /^(SIM|NÃO)/);
  assert.match(j1.significado, / \+ /);
  assert.ok(j1.rolagem >= 1 && j1.rolagem <= 100);
  // estado pequeno: normaliza lixo, guarda caos/cena/historico limitado
  const e0 = V.normalizarEstadoOraculo(null);
  assert.equal(e0.caos, 5); assert.equal(e0.cenaAberta, false); assert.deepEqual(e0.historico, []);
  let e = V.registrarJogadaOraculo(e0, j1);
  e = V.registrarJogadaOraculo({ ...e, caos: 7, cenaAberta: true }, { tipo: 'cena', cena: 'alterada' });
  assert.equal(e.caos, 7); assert.equal(e.cenaAberta, true); assert.equal(e.historico.length, 2);
  assert.equal(e.passo, 2);
  // historico nunca cresce sem teto nem carrega imagem/canvas
  let grande = e;
  for (let i = 0; i < 80; i++) grande = V.registrarJogadaOraculo(grande, { tipo: 'sim-nao', resposta: 'SIM', src: 'data:image/png;base64,AAAA' });
  assert.ok(grande.historico.length <= 50);
  assert.ok(!JSON.stringify(grande).includes('data:image'));
  // tabelas proprias presentes
  assert.ok(V.ACOES_ORACULO.length >= 20 && V.TEMAS_ORACULO.length >= 20);
  // mesa integrada: guarda estado, seed visivel, sem depender de livro
  const mesa = read('mesa-livre.html');
  assert.match(mesa, /mesa-livre-oraculo/);
  assert.match(mesa, /rSeedOraculo/);
  assert.match(mesa, /jogadaOraculo/);
  const forja = read('forja.html');
  assert.match(forja, /4\. Or[aá]culo de RPG solo/);
  assert.match(forja, /CAMPO NAO PROVADO/);
});
