// Auditoria Frankenstein 1.1.106: sem piadinha, número conferido,
// versão uma verdade só. Trava a recaída.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { WORLD_LANGUAGES, PROJECT_LANGUAGES } from '../assets/multilingue.js';

const read = f => readFileSync(f, 'utf8');
const V = JSON.parse(readFileSync('package.json', 'utf8')).version; // pin vivo: package.json é a verdade única da versão, sem apodrecer a cada bump
const product = ['index.html', 'README.md', 'README.en.md', 'agpl.html', 'licenca.html',
  ...readdirSync('assets').filter(f => f.endsWith('.js')).map(f => 'assets/' + f)];

test('números reais: 604 no catálogo, 37 do projeto, sem ISO 7000', () => {
  assert.equal(WORLD_LANGUAGES.length, 604);
  assert.equal(PROJECT_LANGUAGES.length, 37);
  for (const f of product) assert.doesNotMatch(read(f), /ISO\s*7000/i, f);
});

test('sem piadinha escondida nem unicode oculto no produto', () => {
  const hidden = /[\u200b\u200d\u2060\ufeff\u202a-\u202e\u2066-\u2069\u{e0000}-\u{e007f}]/u;
  for (const f of product) {
    const t = read(f);
    assert.doesNotMatch(t, hidden, f);
    assert.doesNotMatch(t, /rickroll|dQw4w9WgXcQ|lorem ipsum/i, f);
  }
  assert.doesNotMatch(read('assets/app.js'), /FSB|Pablo Escobar/);
  assert.doesNotMatch(read('assets/terminal.js'), /Botão do folgado da IA —/);
  assert.match(read('assets/terminal.js'), /Montar com sua IA/);
});

test('versão uma verdade só: rodapé casa com o package.json', () => {
  assert.ok(read('index.html').includes('v' + V), 'rodapé sem v' + V);
  for (const f of ['README.md', 'README.en.md']) {
    assert.match(read(f), /1.1.246/, f);
    assert.doesNotMatch(read(f), /versão 1\.1\.7\*\*|version 1\.1\.7[^0-9]|versão 1\.1 final —|Version 1\.1 final —/, f);
  }
  assert.equal(existsSync('ordem.html'), false, 'reconstrução cortada fora do produto');
});
