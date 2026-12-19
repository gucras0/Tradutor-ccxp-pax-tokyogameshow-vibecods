// Campo 19/12/2026 15:50 (2 páginas, 22 balões): placa 2-B igual
// ao original marcada SEM TRADUÇÃO; fala final duplicada/partida
// contada duas vezes; 9月 virou "9 de Setembro" (é setembro).
import test from 'node:test';
import assert from 'node:assert/strict';
import { isMangaInvariantText, mangaDuplicateSuffix, fixMangaMonthTranslation } from '../assets/manga.js';

test('placa curta dígito+letra é invariante', () => {
  assert.equal(isMangaInvariantText('2-B'), true);
  assert.equal(isMangaInvariantText('3P'), true);
  assert.equal(isMangaInvariantText('SINGLE'), false);
});

test('fala duplicada/partida: sufixo do balão anterior é duplicata', () => {
  const prev = { text: '「好きな奴\nお前だもん」', translation: '"A pessoa que eu gosto\né você, ué"' };
  const dup = { text: 'お前だもん」', translation: 'é você, ué」' };
  assert.equal(mangaDuplicateSuffix(prev, dup), true);
  assert.equal(mangaDuplicateSuffix(prev, { text: 'あ', translation: 'Ah' }), false);
});

test('N月 é mês, não dia do mês', () => {
  assert.equal(fixMangaMonthTranslation('9月', '9 de Setembro'), 'Setembro');
  assert.equal(fixMangaMonthTranslation('9月15日', '15 de Setembro'), '15 de Setembro');
});
