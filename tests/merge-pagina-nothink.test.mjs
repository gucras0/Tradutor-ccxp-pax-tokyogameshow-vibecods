// SPDX-License-Identifier: AGPL-3.0-only
// Balao partido tem de sumir da lista DESENHADA, nao so da lista de
// traducao; controle de prompt nunca chega ao balao. Pagina sintetica.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { limparSaidaLocal } from '../assets/motor-sequencia.js';
import { mangaFundirPorPagina } from '../assets/manga.js';

const bb = (x0, y0, x1, y1) => ({ x0, y0, x1, y1 });
const b = (text, translation, bbox, page = 1, type = 'fala') =>
  ({ page, type, text, translation, bbox });
const paginas = [[b('こんにちは', 'Olá', bb(0, 0, 100, 100)),
  b('こんにちは', 'Olá', bb(5, 5, 105, 105))],
  [b('a', 'A', bb(0, 0, 100, 100), 2)]];
const todos = mangaFundirPorPagina(paginas);
assert.equal(paginas[0].length, 1, 'gemeo saiu da lista desenhada');
assert.equal(todos.length, 2, 'outra pagina nao funde');
assert.equal(todos[0], paginas[0][0], 'mesma referencia: traducao chega ao desenho');
assert.equal(todos[0].text, 'こんにちは', 'leitura repetida nao duplica texto');
const partes = [[b('abc', 'um', bb(0, 0, 100, 100)), b('def', 'dois', bb(2, 2, 102, 102))]];
assert.equal(mangaFundirPorPagina(partes)[0].text, 'abc def');

for (const s of ['Olá/no_think', 'Olá /no think', 'Olá ／no_think', 'Olá / no_ think', 'Olá no_think.'])
  assert.equal(limparSaidaLocal(s), 'Olá', s);
for (const s of ['/ no_think.', '<think>raciocinio sem fechar'])
  assert.equal(limparSaidaLocal(s), '', s);
assert.equal(limparSaidaLocal('I have no think tank'), 'I have no think tank');
const manga = await readFile(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.ok(manga.includes('const all = mangaFundirPorPagina(pageBubbles);'));
assert.ok(manga.includes('b.translation = limparSaidaLocal(b.translation)'));
console.log('merge-pagina-nothink: ok');
