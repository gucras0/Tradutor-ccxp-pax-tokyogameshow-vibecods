import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const neuro = readFileSync(new URL('../assets/neuro-ui.js', import.meta.url), 'utf8');
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
test('padrao: NLLB escolhido, origem detectar', () => {
  assert.match(neuro, /metodo\.value = 'neural'/);
  assert.match(neuro, /origem\.value = ''/);
  assert.match(basico, /translationEngine: \['neural','hybrid','llm'\]\.includes\(form\.translationEngine\) \? form\.translationEngine : 'neural'/);
  assert.match(basico, /sourceLanguage: String\(form\.sourceLanguage \|\| ''\)/);
  assert.match(manga, /: 1200/);
});
