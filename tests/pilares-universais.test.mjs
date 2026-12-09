import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const cdn = await import('../assets/cdn.js');
const api = await import('../assets/api.js');

test('scriptNeeds índico/árabe/tailandês/CJK', () => {
  assert.equal(cdn.scriptNeeds('हिन्दी'), 'devanagari');
  assert.equal(cdn.scriptNeeds('বাংলা'), 'bengali');
  assert.equal(cdn.scriptNeeds('தமிழ்'), 'tamil');
  assert.equal(cdn.scriptNeeds('ไทย'), 'thai');
  assert.equal(cdn.scriptNeeds('العربية'), 'arabic');
  assert.equal(cdn.scriptNeeds('中文'), 'cjk');
  const c = readFileSync('assets/cdn.js', 'utf8');
  assert.match(c, /NotoSansDevanagari-Regular/);
  assert.match(c, /CJK entra preguiçosa/);
});

test('varredura de entidades: número/dado que some reprova', () => {
  assert.deepEqual(api.entityIssues('dano 2d6+2, CD 15', 'dano 2d6+2, CD 15'), []);
  assert.match(api.entityIssues('dano 2d6+2, CD 15', 'dano, CD 15')[0], /2d6\+2/);
  assert.match(api.entityIssues('3 vezes 3', '3 vezes')[0], /3/);
  const qa = api.qaTranslation({ start: 1, end: 1, source: '<!-- página 1 -->\nAtaque +7, dano 1d8+3 em 30 pés de distância total aqui.', translation: '<!-- página 1 -->\nAtaque, dano em pés de distância total aqui mesmo.' }, []);
  assert.ok(qa.issues.some(i => /1d8\+3/.test(i)));
});
