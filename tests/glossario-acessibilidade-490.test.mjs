// v490: glossario do capitulo + ordem de leitura acessivel.
// Lacunas provadas no clone v489: enforceGlossaryNames trocava
// pedaco de palavra maior e ignorava variante proibida; baloes da
// visao guardavam ordem de chegada, nao ordem de leitura.
import assert from 'node:assert/strict';
import test from 'node:test';
const { enforceGlossaryNames, normalizeVisionBubbles, sortReadingOrder, listaLeituraAcessivelLocal } =
  await import('../assets/manga.js');

test('glossario: termo inteiro, sem quebrar palavra maior', () => {
  const g = [{ original: 'Smite', translation: 'Ferir' }];
  assert.equal(enforceGlossaryNames('Smite agora', g), 'Ferir agora');
  assert.equal(enforceGlossaryNames('Smiters unidos', g), 'Smiters unidos');
});

test('glossario: variante proibida vira termo certo, correcao pessoa vence', () => {
  const g = [{ original: 'Seasoned', translation: 'Experiente',
    forbidden: ['Calejado'], source: 'correcao-pessoa' }];
  assert.equal(enforceGlossaryNames('Ele e Calejado e Seasoned', g),
    'Ele e Experiente e Experiente');
});

test('glossario: termo mais longo primeiro, sem inventar', () => {
  const g = [{ original: 'Wild', translation: 'Selvagem' },
    { original: 'Wild Die', translation: 'Dado Selvagem' }];
  assert.equal(enforceGlossaryNames('Wild Die e Wild', g),
    'Dado Selvagem e Selvagem');
  assert.equal(enforceGlossaryNames('nada aqui', g), 'nada aqui');
});

const balao = (text, x0, y0) => ({ text, translation: 't-' + text,
  bbox: { x0, y0, x1: x0 + 100, y1: y0 + 60 } });

test('visao: ordem de leitura manga direita-esquerda, nao chegada', () => {
  const chegada = [balao('esquerda', 50, 10), balao('direita', 800, 10),
    balao('baixo', 800, 300)];
  const out = normalizeVisionBubbles(chegada, 1, 'rtl');
  assert.deepEqual(out.map(b => b.text), ['direita', 'esquerda', 'baixo']);
  assert.deepEqual(out.map(b => b.order), [1, 2, 3]);
  const ltr = normalizeVisionBubbles(chegada, 1, 'ltr');
  assert.deepEqual(ltr.map(b => b.text), ['esquerda', 'direita', 'baixo']);
});

test('acessivel: lista rotulada na ordem, ultimo alcancavel', () => {
  const bubbles = sortReadingOrder(
    [balao('esquerda', 50, 10), balao('direita', 800, 10)], 'rtl')
    .map((b, i) => ({ ...b, page: 4, order: i + 1 }));
  const lista = listaLeituraAcessivelLocal(bubbles, { totalPaginas: 15 });
  assert.equal(lista.length, 2);
  assert.match(lista[0].rotulo, /Página 4 de 15, balão 1 de 2/);
  assert.equal(lista[0].texto, 't-direita');
  assert.equal(lista[1].ultimo, true);
  assert.equal(lista[0].ultimo, false);
});
