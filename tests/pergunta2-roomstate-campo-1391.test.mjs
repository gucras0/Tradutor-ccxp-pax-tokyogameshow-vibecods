import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// 27/12/2026: auditoria externa no GitHub da Pergunta 2 (RoomState
// revisao/hash/reconexao): IMPLEMENTADO no codigo (v1.2.132, quatro
// commits), testes locais provam o contrato, campo em dois aparelhos
// fisicos segue NAO PROVADO. Proxima da fila: Pergunta 3 perfil+rolagem.
const ler = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
test('pergunta2: RoomState implementado testado local, campo nao provado, proxima e a 3', () => {
  for (const pagina of ['forja.html', 'swarm.html']) {
    const h = ler(pagina);
    assert.match(h, /Pergunta 2|item 2/i, pagina);
    assert.match(h, /RoomState/, pagina);
    assert.match(h, /IMPLEMENTADO/, pagina);
    assert.match(h, /CAMPO NAO PROVADO|CAMPO NÃO PROVADO/, pagina);
    assert.match(h, /v1\.2\.158/, pagina);
  }
  const forja = ler('forja.html');
  assert.match(forja, /2\. RoomState revision\/hash\/reconexao: IMPLEMENTADO \(v1\.2\.132\), TESTADO LOCAL, CAMPO NAO PROVADO/);
  assert.match(forja, /proxima da fila: Pergunta 3/i);
  assert.doesNotMatch(forja, /Pergunta 2[^<]*PROVADO NO CAMPO/);
});
test('pergunta2: prova fisica nomeada sem fechar ticket', () => {
  const forja = ler('forja.html');
  assert.match(forja, /dois aparelhos fisicos/);
  assert.match(forja, /revisao mais nova/);
  assert.match(forja, /nenhum fechado/);
});
