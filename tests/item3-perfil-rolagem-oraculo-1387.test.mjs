import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
// 27/12/2026: item 3 perfil+rolagem implementado v1.2.134, campo pendente,
// prova M1 dois aparelhos. Gustavo: adicionar oraculo RPG solo ao roadmap da Mesa.
test('item 3 implementado campo pendente prova M1 e oraculo solo no roadmap', () => {
  const forja = read('forja.html');
  assert.match(forja, /3\. Perfil do jogador e rolagem na sala: IMPLEMENTADO \(v1\.2\.134\), CAMPO NAO PROVADO/);
  assert.match(forja, /PROVA M1/);
  assert.match(forja, /makeUserState/);
  assert.match(forja, /makeAction\("rolagem"\)|makeAction\('rolagem'\)/);
  assert.match(forja, /sem duplicacao|sem duplicação/i);
  assert.match(forja, /or[aá]culo.*solo|solo.*or[aá]culo/i);
  assert.match(forja, /DECISAO-GUSTAVO: vazia/);
  const swarm = read('swarm.html');
  assert.match(swarm, /item 3/i);
  assert.match(swarm, /CAMPO.*NAO PROVADO|CAMPO.*NÃO PROVADO/);
  assert.match(swarm, /or[aá]culo.*solo|solo.*or[aá]culo/i);
  // Oraculo ja existe na Mesa; roadmap registra, nao inventa prova.
  const mesa = read('mesa-livre.html');
  assert.match(mesa, /Oráculo solo/);
});
