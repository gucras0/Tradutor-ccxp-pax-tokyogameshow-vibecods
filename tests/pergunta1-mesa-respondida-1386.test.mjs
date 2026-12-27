import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
// 27/12/2026: pergunta 1 ja respondida na analise anterior; nao repetir.
// Estado: RESPONDIDA / AGUARDANDO PROVA DE CAMPO. Codigo nao fecha ticket.
test('pergunta 1 Mesa respondida aguardando campo, sem repetir analise', () => {
  const forja = read('forja.html');
  assert.match(forja, /RESPONDIDA \/ AGUARDANDO PROVA DE CAMPO/);
  assert.match(forja, /aparelho do Mestre/);
  assert.match(forja, /Trystero/);
  assert.match(forja, /makeState/);
  assert.match(forja, /makeUserState/);
  assert.match(forja, /makeAction/);
  assert.match(forja, /IndexedDB/);
  assert.match(forja, /dois aparelhos/);
  assert.match(forja, /CAMPO = NÃO PROVADO|CAMPO = NAO PROVADO/);
  assert.match(forja, /DECISAO-GUSTAVO: vazia/);
  // A pergunta respondida nao volta como pergunta atual a analisar.
  assert.doesNotMatch(forja, /quem hospeda a sala sem servidor pago, qual produto pronto/);
  assert.doesNotMatch(forja, /1\. Mesa Livre multi-jogador: quem hospeda e qual produto pronto copiar\? \(atual\)/);
  assert.match(forja, /2\. RoomState revision\/hash\/reconexao: IMPLEMENTADO/);
  assert.match(forja, /3\. Perfil do jogador e rolagem na sala: IMPLEMENTADO/);
  const swarm = read('swarm.html');
  assert.match(swarm, /RESPONDIDA \/ AGUARDANDO PROVA DE CAMPO/);
  assert.doesNotMatch(swarm, /Sala multi-jogador precisa de servidor ou produto pronto: decisão do Gustavo/);
  assert.doesNotMatch(swarm, /Bloqueado ou decisão sua: sala multi-jogador e quem hospeda/);
});
