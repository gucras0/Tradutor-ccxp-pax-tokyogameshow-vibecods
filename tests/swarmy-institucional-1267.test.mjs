import test from 'node:test'; import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { ESTADOS_GUARDIAO_AUDITORIA, VOZES_SWARMY,
  matrizSwarmyInstitucionalExterna } from '../assets/manga-page-pipeline.js';

// Swarm institucional/externa auditada: Python externo com matriz
// 7x14, guardias 13-15, tradutor placeholder e cache 48 inventado
// nao vira arquitetura do site JavaScript. Util: matriz de estados
// das sete vozes nos catorze niveis com cobertura nomeada e
// decisao pendente. Placeholder nao traduz; cache real e o exato
// validado teto 128 de modelo-local.js, nao 48 inventado.
const estados = [...ESTADOS_GUARDIAO_AUDITORIA];

test('matriz: sete vozes reais, 98 celulas, cobertura nomeada', () => {
  assert.deepEqual([...VOZES_SWARMY], ['guardiao', 'trabalhadora',
    'revisora', 'adversaria', 'bibliotecaria', 'observador',
    'integradora']);
  const parcial = matrizSwarmyInstitucionalExterna({ celulas: [
    { voz: 'guardiao', nivel: 13, estados },
    { voz: 'guardiao', nivel: 14, estados },
    { voz: 'integradora', nivel: 15, estados },
    { voz: 'inventada', nivel: 1, estados },
    { voz: 'revisora', nivel: 2, estados: ['certo'] },
  ] });
  assert.equal(parcial.totalCelulas, 98);
  assert.equal(parcial.preenchidas, 2);
  assert.equal(parcial.completa, false);
  assert.equal(parcial.faltantes.length, 96);
  assert.ok(parcial.faltantes.includes('guardiao:1'));
  assert.ok(!parcial.faltantes.includes('guardiao:13'));
  // nivel 15 e voz inventada nao existem: invalidas nomeadas,
  // nunca celula fingida; celula com estado faltante nao preenche.
  assert.deepEqual([...parcial.invalidas].sort(),
    ['integradora:15', 'inventada:1', 'revisora:2']);
  assert.equal(parcial.decisaoPendente, true);
  assert.equal(parcial.fechamentoBloqueado, true);
  assert.equal(parcial.ticketAberto, true);
  assert.equal(parcial.medido, null);
  assert.equal(parcial.traducaoPlaceholder, false);
  assert.equal(parcial.cacheInventado, false);
});

test('matriz completa nao decide pela IA; so Gustavo encerra', () => {
  const celulas = VOZES_SWARMY.flatMap(voz =>
    Array.from({ length: 14 }, (_, i) => ({ voz, nivel: i + 1, estados })));
  const ia = matrizSwarmyInstitucionalExterna({ celulas, ator: 'ia',
    decisao: 'fechar', ticketAberto: true });
  assert.equal(ia.completa, true);
  assert.equal(ia.preenchidas, 98);
  assert.deepEqual([...ia.faltantes], []);
  assert.equal(ia.decisaoPendente, true);
  assert.equal(ia.fechamentoBloqueado, true);
  const gustavo = matrizSwarmyInstitucionalExterna({ celulas,
    ator: 'gustavo', decisao: 'continuar', ticketAberto: true });
  assert.equal(gustavo.decisaoPendente, false);
  assert.equal(gustavo.fechamentoBloqueado, true);
  assert.equal(gustavo.ticketAberto, true);
});

test('diario entrada swarm institucional externa', () => {
  const d = readFileSync(new URL('../docs/diario-de-desenvolvimento.md',
    import.meta.url), 'utf8');
  assert.ok(d.includes('Swarm institucional e externa'));
  assert.ok(d.includes('placeholder não traduz'));
  assert.ok(d.includes('cache quarenta e oito inventado'));
});
