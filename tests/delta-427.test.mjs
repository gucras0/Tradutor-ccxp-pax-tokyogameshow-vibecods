import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { qcJbc, qcRecompilada, qcOk, isArtePreservada, mangaNoteBox } from '../assets/manga.js';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
test('delta: nota fallback revisaoPendente barra qc e complete', () => {
  const b = [{ text: 'ア お', type: 'fala', translation: 'a', action: 'note', redrawReason: 'tipografia-nao-coube-ou-fundo-variado', maskApplied: true }];
  assert.equal(isArtePreservada('tipografia-nao-coube-ou-fundo-variado'), false);
  assert.equal(qcJbc(b).ok, false);
  assert.equal(qcJbc(b).revisaoPendente.length, 1);
  assert.equal(qcRecompilada(b).ok, false);
  assert.equal(qcRecompilada(b).estado, 'revisao-pendente-nota-fallback');
  assert.equal(qcOk({ residuo: { ok: true }, jbc: qcJbc(b), recompilada: qcRecompilada(b) }).ok, false);
  assert.match(read('assets/manga.js'), /complete = qcOk && !\(jbcQc\.revisaoPendente/);
  assert.match(read('assets/manga.js'), /bubble\.noteBox = mangaNoteBox/);
  assert.equal(read('versao.txt').trim(), '1.1.486');
});
