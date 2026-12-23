import test from 'node:test';
import assert from 'node:assert/strict';
import { planoSaidaImagem } from '../assets/saida-imagem.js';

test('PNG pagina por pagina alta qualidade sem perda', () => {
  const p = planoSaidaImagem(3, { formato: 'png' });
  assert.deepEqual(p.map(x => x.nome), ['pagina-001.png', 'pagina-002.png', 'pagina-003.png']);
  assert.ok(p.every(x => x.mime === 'image/png' && x.qualidade === 1));
});
test('JPG pagina por pagina alta qualidade', () => {
  const p = planoSaidaImagem(2, { formato: 'jpg' });
  assert.deepEqual(p.map(x => x.nome), ['pagina-001.jpg', 'pagina-002.jpg']);
  assert.ok(p.every(x => x.mime === 'image/jpeg' && x.qualidade >= 0.95));
});
test('formato invalido erro nomeado', () => {
  assert.throws(() => planoSaidaImagem(1, { formato: 'gif' }), /SAIDA_IMAGEM_FORMATO_INVALIDO/);
});
