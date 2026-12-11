// Tickets #56/#57 (11/12/2026): 62% e 188 páginas guardadas, Retomar
// mostrava 0% durante reextração/OCR. Piso de retomada não zera.
import assert from 'node:assert/strict';
import { resumeProgress } from '../assets/basico.js';

const parts = (done, total) =>
  Array.from({ length: total }, (_, i) => i < done ? '<!-- página 1 -->\ntexto traduzido' : '');

// caso do ticket: dois jobs 37+75, prontas somando 73/112
const r = resumeProgress([parts(23, 37), parts(50, 75)]);
assert.equal(r.done, 73);
assert.equal(r.total, 112);
assert.ok(r.bar >= 60 && r.bar <= 65, 'barra perto dos 62% anteriores, não 0: ' + r.bar);

// sem guardado, zero honesto; tudo guardado nunca finge 100
assert.deepEqual(resumeProgress([]), { done: 0, total: 0, frac: 0, bar: 0 });
assert.equal(resumeProgress([parts(0, 10)]).bar, 0);
assert.equal(resumeProgress([parts(10, 10)]).bar, 92);
assert.ok(resumeProgress([parts(10, 10)]).bar < 100);
// marcador-só não conta como pronta
assert.equal(resumeProgress([['<!-- página 1 -->', 'texto']]).done, 1);
console.log('ticket56-57-retomar-progresso-11163 ok');
