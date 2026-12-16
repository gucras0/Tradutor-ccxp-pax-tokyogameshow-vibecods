import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('CSP frame-src própria origem + YouTube/Google Tradutor opt-in, sem Spotify', () => {
  assert.ok(idx.includes("frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://translate.google.com;"));
  assert.ok(!/frame-src[^;"]*spotify/.test(idx), 'Spotify segue só link');
});

test('site básico: formulário estático, sem loadCss/app.js na abertura', () => {
  assert.ok(idx.includes('Adicionar o arquivo'), 'botão de arquivo no HTML puro');
  assert.ok(idx.includes('assets/boot.js'), 'boot externo carrega só o módulo básico');
  assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/.test(idx), 'sem script inline na abertura');
  assert.ok(!idx.includes('assets/app.js'), 'app gigante fora da abertura');
  assert.ok(Buffer.byteLength(idx) < 11950, 'index com formulário continua enxuto'); // teto canônico LIC-271/272 (basico-assistente), duplicados em 11400 obsoletos; medido 11914 em 16/12
});
