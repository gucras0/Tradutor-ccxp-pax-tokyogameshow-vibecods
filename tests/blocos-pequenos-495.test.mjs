import test from 'node:test';
import assert from 'node:assert/strict';
import { planejarBlocos, renderizarEmBlocos, LIMITE_BLOCO_PADRAO } from '../assets/blocos-pequenos.js';

test('5000 itens viram blocos pequenos na ordem, sem perder nenhum', () => {
  const itens = Array.from({ length: 5000 }, (_, i) => i);
  const blocos = planejarBlocos(itens);
  assert.equal(blocos.flat().length, 5000);
  assert.deepEqual(blocos.flat(), itens);
  assert.ok(blocos.every(b => b.length <= LIMITE_BLOCO_PADRAO));
  assert.equal(blocos.length, Math.ceil(5000 / LIMITE_BLOCO_PADRAO));
});

test('grupo de ritmo nao fragmenta: mesmo grupo fica no mesmo bloco', () => {
  const itens = [{ g: 'a', n: 1 }, { g: 'a', n: 2 }, { g: 'b', n: 3 }, { g: 'b', n: 4 }];
  const blocos = planejarBlocos(itens, { limite: 3, grupoDe: i => i.g });
  assert.deepEqual(blocos.map(b => b.map(i => i.n)), [[1, 2], [3, 4]]);
});

test('renderiza bloco a bloco com respiro, idioma escolhido preservado', async () => {
  const vistos = []; let respiros = 0;
  const r = await renderizarEmBlocos([1, 2, 3, 4, 5], {
    limite: 2, idioma: 'gn',
    renderizar: (bloco, ctx) => vistos.push([bloco, ctx.idioma]),
    respirar: async () => { respiros++; },
  });
  assert.deepEqual(vistos, [[[1, 2], 'gn'], [[3, 4], 'gn'], [[5], 'gn']]);
  assert.equal(respiros, 2);
  assert.deepEqual(r, { blocos: 3, itens: 5, idioma: 'gn' });
});

test('limite invalido e erro nomeado, nao trava silencioso', () => {
  assert.throws(() => planejarBlocos([1], { limite: 0 }), /TRAVA_EXCESSO_INFORMACAO_UMA_VEZ/);
});
