import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const cdn = await import('../assets/cdn.js');
const api = await import('../assets/api.js');
const layout = await import('../assets/layout.js');

test('scriptNeeds: etiópico, cirílico, latin-ext, latino', () => {
  assert.equal(cdn.scriptNeeds('ሀ ለ ሐ'), 'ethiopic');
  assert.equal(cdn.scriptNeeds('Є І Ї Ґ'), 'cyrillic');
  assert.equal(cdn.scriptNeeds('ẹ ọ ṣ'), 'latin-ext');
  assert.equal(cdn.scriptNeeds('texto simples'), 'latin');
  assert.ok(cdn.needsUnicodeFont('Є'));
});

test('fonte etiópica preguiçosa e no precache completo do SW', () => {
  const c = readFileSync('assets/cdn.js', 'utf8');
  assert.match(c, /NotoSansEthiopic-Regular/);
  assert.match(c, /scriptNeeds\(text\) === 'ethiopic'/);
  assert.match(readFileSync('sw.js', 'utf8'), /NotoSansEthiopic-Bold/);
  assert.match(readFileSync('assets/api.js', 'utf8'), /loadUnicodeFonts\(exportMarkdown\(project\)\)/);
});

test('NFC na extração: iorubá decomposto compõe e casa', () => {
  const decomposed = 'e\u0323\u0301'; // ẹ́ decomposto
  const { text } = layout.itemsToText([{ text: decomposed, x: 10, y: 10, width: 20, height: 10 }], 595);
  assert.equal(text, decomposed.normalize('NFC'));
  assert.equal([...text].length, 2); // ẹ composto + agudo combinante
});

test('chunking por peso: cirílico parte menor que latino', () => {
  assert.ok(api.weightedChars('Є'.repeat(100)) > 100);
  const cyr = api.makeParts(Array.from({ length: 20 }, () => 'Є'.repeat(2000)));
  const lat = api.makeParts(Array.from({ length: 20 }, () => 'e'.repeat(2000)));
  assert.ok(cyr.length > lat.length, `${cyr.length} > ${lat.length}`);
  assert.ok(api.estimateTokenRange('Є'.repeat(400)).approx > api.estimateTokenRange('e'.repeat(400)).approx);
});

test('transliteração oficial ucraniana', () => {
  assert.equal(api.transliterateUkrainian('Григорій'), 'Hryhorii');
  assert.equal(api.transliterateUkrainian('Харків'), 'Kharkiv');
  assert.equal(api.transliterateUkrainian('Юрій'), 'Yurii');
  assert.equal(api.transliterateUkrainian('Щербак'), 'Shcherbak');
  const prompt = api.buildPrompt({ source: '<!-- página 1 -->\nГригорій', start: 1, end: 1 }, [], { targetLanguage: 'ucraniano' });
  assert.match(prompt, /transliteração oficial/);
});
