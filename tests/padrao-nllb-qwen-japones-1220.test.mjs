import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const neuro = readFileSync(new URL('../assets/neuro-ui.js', import.meta.url), 'utf8');
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
test('padrao: NLLB+Qwen3 escolhido, origem japones', () => {
  assert.match(neuro, /metodo\.value = 'hybrid'/);
  assert.match(neuro, /origem\.value = 'japonês'/);
  assert.match(basico, /translationEngine: \['neural','hybrid'\]\.includes\(form\.translationEngine\) \? form\.translationEngine : 'hybrid'/);
  assert.match(basico, /sourceLanguage: String\(form\.sourceLanguage \|\| 'japonês'\)/);
  assert.match(manga, /: 1200/);
});
