import test from 'node:test'; import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { ESTADOS_GUARDIAO_AUDITORIA,
  guardiaoEstadosDecisaoPendente } from '../assets/manga-page-pipeline.js';

// Guardia 10-12 auditada: Python externo nao vira arquitetura do
// site JavaScript. Util: vocabulario fechado de estados da
// auditoria swarmy e decisao pendente explicita. IA nao decide,
// nao fecha ticket e nao inventa estado/medicao.
test('estados: vocabulario fechado, faltantes e desconhecidos nomeados', () => {
  assert.deepEqual([...ESTADOS_GUARDIAO_AUDITORIA], ['certo', 'errado',
    'falta', 'arquivo-real', 'entrada', 'saida', 'erro-nomeado',
    'teste-sintetico', 'conta-nao-medida', 'codigo-corrigido']);
  const parcial = guardiaoEstadosDecisaoPendente({
    estados: ['entrada', 'saida', 'erro-nomeado', 'entrada', 'inventado'] });
  assert.equal(parcial.ok, false);
  assert.deepEqual([...parcial.estados],
    ['entrada', 'saida', 'erro-nomeado']);
  assert.deepEqual([...parcial.desconhecidos], ['inventado']);
  assert.ok(parcial.faltantes.includes('arquivo-real'));
  assert.ok(parcial.faltantes.includes('codigo-corrigido'));
  assert.equal(parcial.decisaoPendente, true);
  assert.equal(parcial.fechamentoBloqueado, true);
  assert.equal(parcial.ticketAberto, true);
  assert.equal(parcial.medido, null);
});

test('decisao: completa nao decide pela IA; so Gustavo encerra pendencia', () => {
  const estados = [...ESTADOS_GUARDIAO_AUDITORIA];
  const ia = guardiaoEstadosDecisaoPendente({ estados, ator: 'ia',
    decisao: 'fechar', ticketAberto: true,
    geometria: { largura: 800, altura: 1200 },
    licenca: { codigo: 'AGPL-3.0-only' } });
  assert.equal(ia.ok, true);
  assert.deepEqual([...ia.faltantes], []);
  assert.equal(ia.decisaoPendente, true);
  assert.equal(ia.fechamentoBloqueado, true);
  assert.equal(Object.isFrozen(ia.geometria), true);
  assert.equal(Object.isFrozen(ia.licenca), true);

  const continuar = guardiaoEstadosDecisaoPendente({ estados,
    ator: 'gustavo', decisao: 'continuar', ticketAberto: true });
  assert.equal(continuar.decisaoPendente, false);
  assert.equal(continuar.fechamentoBloqueado, true);

  const fechar = guardiaoEstadosDecisaoPendente({ estados,
    ator: 'gustavo', decisao: 'fechar', ticketAberto: true });
  assert.equal(fechar.decisaoPendente, false);
  assert.equal(fechar.fechamentoBloqueado, false);
  assert.equal(fechar.ticketAberto, true);
});

test('diario entrada guardia 10-12 swarmy', () => {
  const d = readFileSync(new URL('../docs/diario-de-desenvolvimento.md',
    import.meta.url), 'utf8');
  assert.ok(d.includes('Guardiã níveis 10–12'));
  assert.ok(d.includes('análise institucional e externa completa'));
  assert.ok(d.includes('Python externo não vira arquitetura'));
});
