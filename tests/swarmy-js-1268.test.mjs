import test from 'node:test'; import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { matrizSwarmyInstitucionalExterna }
  from '../assets/manga-page-pipeline.js';

// Swarm JS institucional/externa auditada (externa 24/12 19:00):
// mesma matriz 7x14 ja adaptada em swarmy-institucional-1267,
// agora em JavaScript, com tradutor placeholder, cache 48
// inventado e funcao vazia devolvendo MISSING. Nada disso vira
// produto: placeholder nao traduz, funcao vazia nao implementa,
// cache real e o exato validado teto 128 de modelo-local.js.
test('stub JS nao vira traducao nem cache inventado', () => {
  const m = matrizSwarmyInstitucionalExterna({ celulas: [] });
  assert.equal(m.traducaoPlaceholder, false);
  assert.equal(m.cacheInventado, false);
  assert.equal(m.medido, null);
  assert.equal(m.decisaoPendente, true);
  assert.equal(m.fechamentoBloqueado, true);
  const modelo = readFileSync(new URL('../assets/modelo-local.js',
    import.meta.url), 'utf8');
  assert.ok(modelo.includes('tetoEntradas: 128'));
  assert.ok(modelo.includes('cacheQwenGguf.size > 128'));
  assert.ok(!modelo.includes('maxCache = 48'));
  assert.ok(!modelo.includes('missingTranslatorImplementation'));
});

test('diario entrada swarm JS placeholder funcao vazia', () => {
  const d = readFileSync(new URL('../docs/diario-de-desenvolvimento.md',
    import.meta.url), 'utf8');
  assert.ok(d.includes('Swarm JS institucional e externa'));
  assert.ok(d.includes('função vazia não implementa'));
  assert.ok(d.includes('mesma matriz já adaptada'));
});
