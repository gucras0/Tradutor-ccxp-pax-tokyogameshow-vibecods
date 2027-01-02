import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bundleChecklistV426 } from '../assets/manga.js';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
test('bundle final checklist, noteBox antes qcPixels, revisao separada', () => {
  const c = bundleChecklistV426();
  assert.ok(c.length >= 10 && c.every(i => i.ok), JSON.stringify(c));
  const m = read('assets/manga.js');
  assert.ok(m.indexOf('const noteBoxes') < m.indexOf('const pixelQc = await qcPixelsAsync'));
  assert.match(m, /falhasRevisao/);
  assert.equal(read('versao.txt').trim(), '1.2.174');
});
