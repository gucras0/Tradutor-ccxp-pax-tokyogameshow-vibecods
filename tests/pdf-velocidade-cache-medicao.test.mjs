// Agilizar PDF: medição 408 págs sintéticas render 30,8s -> 17,1s
// (desktop, pdf-lib real, mesmos bytes/placedChars). Aqui trava o
// comportamento: safeText rápido = caminho completo, wrapInlineRuns
// mede espaço/palavra uma vez, hifenização repetida igual.
import assert from 'node:assert/strict';
import { safeText, wrapInlineRuns, hyphenationPoints } from '../assets/layout.js';

// WinAnsi puro volta igual; especial/decomposto/fora continua saneado.
assert.equal(safeText('Ação coração — já'), 'Ação coração — já'.replace('—', '-'));
assert.equal(safeText('texto simples com acento áéíóú ç ãõ'), 'texto simples com acento áéíóú ç ãõ');
assert.equal(safeText('a\u0301'), 'á'); // decomposto -> NFC
assert.equal(safeText('“aspas” • seta →'), '"aspas" · seta ->');
assert.equal(safeText('grego α'), 'grego ?');
assert.equal(safeText('linha1\nlinha2'), 'linha1\nlinha2');

// Espaço medido uma vez por estilo; palavra que não coube, uma vez.
let spaceCalls = 0; const wordCalls = new Map();
const measureRun = (t, run) => {
  if (t === ' ') spaceCalls++;
  else wordCalls.set(t, (wordCalls.get(t) || 0) + 1);
  return t.length * (run?.bold ? 6 : 5);
};
const runs = [{ text: 'alfa beta gama delta epsilon zeta eta theta iota kappa lambda mu', bold: false, italic: false }];
const lines = wrapInlineRuns(runs, 60, measureRun, { language: 'português' });
assert.ok(lines.length > 1);
assert.equal(spaceCalls, 1, `espaço medido ${spaceCalls}x`);
for (const [w, n] of wordCalls) assert.ok(n <= 2, `${w} medida ${n}x`);
// Mesmo resultado de antes: nenhuma palavra perdida.
assert.equal(lines.map(l => l.text).join(' ').replace(/- /g, ''), runs[0].text);

// Hifenização: repetida igual à primeira (cache não muda resultado).
const a = hyphenationPoints('aventureiro', 'pt');
const b = hyphenationPoints('aventureiro', 'pt');
assert.deepEqual(b, a);
assert.ok(a.length > 0);
console.log('pdf-velocidade-cache-medicao ok');
