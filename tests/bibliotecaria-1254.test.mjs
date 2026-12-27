import test from 'node:test'; import assert from 'node:assert';
import { readFileSync, existsSync } from 'node:fs';
import { geometriaCongeladaRegiao, provaPixelPonto } from '../assets/manga-page-pipeline.js';
test('arquivos src/leitor citados nao existem (inventados)', () => {
  for (const p of ['src/leitor/cena/pagina.js','src/leitor/regiao/controle.js','src/leitor/toque/prova.js'])
    assert.equal(existsSync(new URL('../'+p, import.meta.url)), false, p);
});
test('geometria congelada sem inventar tamanho, regiao nunca some', () => {
  const g = geometriaCongeladaRegiao({ largura: 800, altura: 1200, regioes: [
    { id_regiao: 'a', bbox: { x0: 10, y0: 20, x1: 110, y1: 220 } },
    { id_regiao: 'fraca', bbox: null } ] });
  assert.equal(g.ok, true); assert.equal(g.regioes.length, 2);
  assert.equal(g.regioes[1].needsReview, true);
  assert.ok(Object.isFrozen(g)); assert.ok(Object.isFrozen(g.regioes[0].bbox));
  assert.throws(() => { g.regioes[0].bbox.x0 = 999; }, TypeError);
  assert.equal(geometriaCongeladaRegiao({}).ok, false);
  assert.equal(geometriaCongeladaRegiao({}).motivo, 'geometria-invalida-sem-tamanho-inventado');
});
test('prova pixel ponto null honesto sem instrumento', () => {
  const r = { x0: 0, y0: 0, x1: 360, y1: 640 };
  assert.deepEqual(provaPixelPonto({ x: 10, y: 10, regiao: r }),
    { dentro: true, medido: null, instrumento: null });
  assert.equal(provaPixelPonto({ x: 999, y: 10, regiao: r, instrumento: 'toque' }).dentro, false);
  assert.equal(provaPixelPonto({ x: 10, y: 10, regiao: null }).motivo, 'regiao-ausente');
});
test('diario entrada bibliotecaria e versao 1.2.96', () => {
  const d = readFileSync(new URL('../docs/diario-de-desenvolvimento.md', import.meta.url), 'utf8');
  assert.ok(d.includes('Bibliotecária níveis 12–14'));
  assert.ok(d.includes('src/leitor'));
  assert.equal(readFileSync(new URL('../versao.txt', import.meta.url), 'utf8').trim(), '1.2.134');
});
