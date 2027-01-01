import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { UPSCALE_IA } from '../assets/upscale-ia.js';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
test('pergunta2 respondida manter animevideov3; fila avanca japones zero', () => {
  assert.equal(UPSCALE_IA.bytes, 2491196);
  assert.equal(UPSCALE_IA.sha256, 'f43fbc900e8900300e1a6948a402c04d318b24a5a1de476d6dc84ab77aa7e25e');
  const forja = read('forja.html');
  assert.match(forja, /1\. Mesa Livre multi-jogador: RESPONDIDA \/ AGUARDANDO PROVA DE CAMPO/);
  assert.match(forja, /proxima da fila: Pergunta 3 perfil do jogador e rolagem/);
  assert.doesNotMatch(forja, /upscale na chegada em seis paginas sem travar nem esquentar: qual modulo e qual medida\? \(atual\)/);
});
