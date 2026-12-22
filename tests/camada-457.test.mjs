// v457: achados da auditoria de 3 paginas (1.1.455). Campo frio NAO PROVADO.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { camadaDiplomatica, limparProlongamento } from '../assets/manga.js';
let ok = 0; const t = (n, f) => { f(); ok++; console.log('ok', n); };
const marcas = bubbles => camadaDiplomatica(bubbles).registros.map(r => r.marcas);
t('nota ao lado vira marca em-nota', () => {
  assert.deepEqual(marcas([{ text: '降臨', translation: 'Descida', redraw: 'note' }]), [['em-nota']]);
});
t('mesmo original na mesma pagina e marcado, nada some', () => {
  const b = { page: 1, text: '待って… あのっ…！', translation: 'Espera' };
  const m = marcas([b, { ...b, translation: 'Espere' }, { ...b, page: 2 }]);
  assert.deepEqual(m, [['possivel-repetido'], ['possivel-repetido'], []]);
  const curto = { text: 'ドン', translation: 'Bum' };
  assert.deepEqual(marcas([curto, curto]), [[], []]);
});
t('traco solto sai da traducao, japones fica', () => {
  assert.equal(limparProlongamento('Uouー! Vem!'), 'Uou! Vem!');
  assert.equal(limparProlongamento('Nãoｰー'), 'Não');
  assert.equal(limparProlongamento('うおおー'), 'うおおー');
});
t('manga.js limpa antes de desenhar', () => {
  const s = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
  assert.match(s, /b\.translation = limparProlongamento\(/);
});
console.log(`camada-457 ${ok}/4`);
