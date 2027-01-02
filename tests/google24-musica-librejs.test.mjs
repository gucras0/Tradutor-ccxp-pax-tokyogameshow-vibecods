// Música da banda sempre (Gustavo, 16/12/2026) + pergunta 16
// (zero terceiro antes do toque): sem preferência guardada o
// YouTube espera o 1º toque; 'on' guardado carrega já. YouTube
// não-livre nomeado em licencas-js.html.
import assert from 'node:assert/strict';
import { createMusic } from '../assets/musica.js';

function fakeEnv() {
  const scripts = [], listeners = {};
  const el = () => ({ style: {}, children: [], append(c) { this.children.push(c); },
    setAttribute() {}, title: '' });
  const doc = { createElement: el, getElementById: () => null,
    body: el(), head: { append(s) { scripts.push(s); } } };
  const win = { matchMedia: () => ({ matches: false }), navigator: {},
    location: { origin: 'https://example.invalid' },
    addEventListener: (ev, fn) => { (listeners[ev] ||= []).push(fn); },
    removeEventListener() {}, setTimeout: () => 0, setInterval: () => 1,
    clearInterval() {} };
  return { doc, win, scripts, fire: ev => (listeners[ev] || []).forEach(f => f()) };
}

// Sem preferência guardada: zero terceiro antes do toque.
let env = fakeEnv();
createMusic({ doc: env.doc, win: env.win, enabled: true, consent: false });
assert.equal(env.scripts.length, 0, 'YouTube carregou sem toque');
env.fire('pointerdown');
assert.equal(env.scripts.length, 1, 'primeiro toque não ligou a música');
assert.match(env.scripts[0].src, /youtube\.com\/iframe_api/);

// Preferência guardada 'on' = consentimento anterior: carrega já.
env = fakeEnv();
createMusic({ doc: env.doc, win: env.win, enabled: true, consent: true });
assert.equal(env.scripts.length, 1, 'consentimento guardado não carregou');

// Desligada: nunca carrega, nem interagindo.
env = fakeEnv();
createMusic({ doc: env.doc, win: env.win, enabled: false, consent: true });
env.fire('pointerdown');
assert.equal(env.scripts.length, 0, 'desligada carregou YouTube');
console.log('google24-musica-librejs OK');
