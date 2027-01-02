// Claude Forja: YouTube nao carrega sem toque (pergunta 16, zero
// terceiro antes do toque) e evidencia criada chega ao pacote.
// Musica da banda continua: preferencia 'on' guardada carrega ja;
// sem preferencia, primeiro toque em qualquer lugar liga.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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

// Sem consentimento guardado: zero terceiro antes do toque.
let env = fakeEnv();
const m = createMusic({ doc: env.doc, win: env.win, enabled: true, consent: false });
assert.equal(env.scripts.length, 0, 'YouTube carregou sem toque');
assert.equal(m.loaded, false);
env.fire('pointerdown');
assert.equal(env.scripts.length, 1, 'primeiro toque nao ligou a musica');
assert.match(env.scripts[0].src, /youtube\.com\/iframe_api/);

// Consentimento guardado ('on'): carrega ja, como antes.
env = fakeEnv();
createMusic({ doc: env.doc, win: env.win, enabled: true, consent: true });
assert.equal(env.scripts.length, 1, 'consentimento guardado nao carregou');

// Desligada: nunca carrega, nem interagindo.
env = fakeEnv();
createMusic({ doc: env.doc, win: env.win, enabled: false, consent: true });
env.fire('pointerdown');
assert.equal(env.scripts.length, 0, 'desligada carregou YouTube');

// Evidencia: manga.js exporta evidence.json dentro do CBZ e devolve
// os registros no retorno (antes: criava e nao exportava).
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(manga, /exportarEvidenceJson/, 'manga.js nao usa exportarEvidenceJson');
assert.match(manga, /cbzFiles\.push\(\{ name: 'evidence\.json'/,
  'evidence.json fora do CBZ');
assert.match(manga, /evidenceRecords: options\.evidenceRecords/,
  'retorno sem evidenceRecords');
console.log('forja-youtube-evidencia-169 OK');
