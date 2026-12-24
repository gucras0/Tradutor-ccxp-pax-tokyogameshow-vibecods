// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LINGUAS_TELA, rotaLingua, coberturaCatalogo } from '../assets/rota-linguas.js';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
for (const l of LINGUAS_TELA) assert.ok(html.includes(`value=${l}`) || html.includes(`value="${l}"`), 'tela sem ' + l);
for (const l of LINGUAS_TELA) {
  const r = rotaLingua(l);
  assert.ok(r.motorPrimario && r.fallback && r.estado, l);
  assert.ok(r.codigoNllb, 'UI sem codigo NLLB declarado: ' + l);
  assert.notEqual(r.estado, 'provado', 'sem campo nao e provado: ' + l);
}
assert.equal(rotaLingua('hebraico').rtl, true);
assert.equal(rotaLingua('árabe').rtl, true);
const sem = rotaLingua('klingon');
assert.equal(sem.codigoNllb, null); assert.equal(sem.estado, 'nao-provado');
assert.ok(sem.fallback.includes('qwen'));
const cov = coberturaCatalogo([{code:'por',ptName:'português'},{code:'xyz',ptName:'desconhecida'}]);
assert.equal(cov.total, 2); assert.equal(cov.comNllb, 1); assert.equal(cov.semNllb, 1);
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.ok(basico.includes('hybrid:hybridOn') && basico.includes("hybrid:$('metodo-traducao')?.value==='hybrid'"), 'cascata fora do caminho principal');
console.log('rota-linguas-cobertura-1231: ok');
