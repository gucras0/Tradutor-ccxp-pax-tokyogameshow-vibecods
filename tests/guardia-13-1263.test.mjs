import test from 'node:test'; import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { guardiaoGeometriaLicencaDecisao } from '../assets/manga-page-pipeline.js';
test('guardia congela geometria real sem inventar tamanho', () => {
  const r = guardiaoGeometriaLicencaDecisao({ largura: 800, altura: 1200,
    regioes: [{ id_regiao: 'a', bbox: { x0: 1, y0: 2, x1: 30, y1: 40 } }],
    ator: 'ia', comando: 'executar' });
  assert.equal(r.geometria.ok, true);
  assert.ok(Object.isFrozen(r.geometria.regioes[0].bbox));
  assert.equal(guardiaoGeometriaLicencaDecisao({}).geometria.ok, false);
  assert.equal(guardiaoGeometriaLicencaDecisao({}).geometria.largura, null);
});
test('licenca declarativa, sem aceite bloqueando uso', () => {
  const r = guardiaoGeometriaLicencaDecisao({ largura: 10, altura: 10 });
  assert.equal(r.licenca.codigo, 'AGPL-3.0-only');
  assert.equal(r.licenca.qwen, 'Apache-2.0');
  assert.equal(r.licenca.wllama, 'MIT');
  assert.match(r.licenca.nllb, /CC-BY-NC/);
  assert.equal(r.licenca.aceiteExigidoParaUsar, false);
  assert.equal(r.licenca.usoBloqueadoPorAceite, false);
});
test('decisao: IA nao fecha ticket nem libera pronto', () => {
  for (const comando of ['fechar-ticket', 'liberar-pronto']) {
    const r = guardiaoGeometriaLicencaDecisao({ largura: 10, altura: 10, ator: 'ia', comando, ticketAberto: true });
    assert.equal(r.decisao.permitido, false, comando);
    assert.equal(r.decisao.ticketAberto, true);
    assert.equal(r.decisao.fechamentoBloqueado, true);
  }
  const g = guardiaoGeometriaLicencaDecisao({ largura: 10, altura: 10, ator: 'gustavo', comando: 'decidir', ticketAberto: true });
  assert.equal(g.decisao.permitido, true);
});
test('diario entrada guardia 1-3', () => {
  const d = readFileSync(new URL('../docs/diario-de-desenvolvimento.md', import.meta.url), 'utf8');
  assert.ok(d.includes('Guardiã níveis 1–3'));
  assert.ok(d.includes('aceite'));
});
