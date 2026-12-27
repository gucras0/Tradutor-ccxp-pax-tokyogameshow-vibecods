import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const mesa = readFileSync(new URL('../mesa-livre.html', import.meta.url), 'utf8');
test('mesa se atualiza sozinha furando cache velho', () => {
  assert.match(mesa, /versao\.txt\?t=/); assert.match(mesa, /cache:'no-store'/);
  assert.match(mesa, /mesa-atualizou/); assert.match(mesa, /skip-waiting/);
  assert.match(mesa, /updateViaCache:'none'/);
});
test('streaming da mesa: arrasto envia coalescido, fim envia final', () => {
  assert.match(mesa, /agendarEnvioMesa/); assert.match(mesa, /80/);
  assert.match(mesa, /__mesaStreaming/);
});
console.log('mesa cache streaming ok');
test('botao discord streaming', () => {
  assert.match(mesa, /mDiscord/); assert.match(mesa, /discord\.com\/app/);
  assert.match(mesa, /Transmitir tela/);
});
test('streaming feedback youtube google transcricoes', () => {
  assert.match(mesa, /mYoutube/); assert.match(mesa, /actual play/);
  assert.match(mesa, /mGoogle/); assert.match(mesa, /mTranscricao/);
  assert.match(mesa, /Abrir transcricao/);
});
