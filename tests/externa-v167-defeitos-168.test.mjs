// Externa v167: hash canonico, mascara honesta, espera IA por
// causa, salvar chave opt-in. Musica = banda, nao nome Muse.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { criarFilaLeve, executarJanelaPaginas, hashConcluidasIds }
  from '../assets/manga-fila-leve.js';
import { mascaraTracoInterno } from '../assets/manga-balao-rede.js';
import { classificarEsperaIa } from '../assets/sensores-ticket.js';

// 1. Mesmo conjunto, ordem diferente = mesmo hash nas duas filas.
assert.equal(hashConcluidasIds(['b', 'a']), hashConcluidasIds(['a', 'b']));
assert.notEqual(hashConcluidasIds(['ab', 'c']), hashConcluidasIds(['a', 'bc']),
  'separador impede colisao de fronteira');
const ck1 = [], ck2 = [];
const fila = criarFilaLeve({ total: 2, checkpoint: e => ck1.push(e) });
await fila.rede({ id: 'p2', executar: async () => ({}) });
await fila.rede({ id: 'p1', executar: async () => ({}) });
await executarJanelaPaginas([{ id: 'p1' }, { id: 'p2' }],
  { total: 2, checkpoint: e => ck2.push(e) });
assert.equal(ck1.at(-1).hashConcluidas, ck2.at(-1).hashConcluidas,
  'fila e janela concordam no hash do mesmo conjunto');
assert.deepEqual(ck2.at(-1).concluidasIds, ['p1', 'p2']);

// 2. Mascara define rects; contorno/fora so medem com depois.
const W = 20, H = 20, data = new Uint8Array(W * H * 4).fill(255);
for (let y = 8; y < 12; y++) for (let x = 8; x < 12; x++) {
  const i = (y * W + x) * 4; data[i] = data[i + 1] = data[i + 2] = 0; }
const m = mascaraTracoInterno({ data, width: W, height: H },
  { x0: 2, y0: 2, x1: 18, y1: 18 });
assert.ok(m.pixelsTraco > 0);
assert.equal(m.contornoAlterado, null, 'sem depois nao finge zero');
assert.equal(m.foraMascaraAlterados, null);
assert.match(m.estado, /nao-medido/);

// 3. Espera IA: causas separadas, sem inventar.
assert.equal(classificarEsperaIa({ statusCode: 429 }).causa, 'lotada');
assert.equal(classificarEsperaIa({ statusCode: 429, code: 'quota-diaria' }).causa,
  'quota-diaria');
assert.equal(classificarEsperaIa({ message: 'RESOURCE_EXHAUSTED quota PerDay' }).causa,
  'quota-diaria');
assert.equal(classificarEsperaIa({ statusCode: 401 }).causa, 'auth');
assert.equal(classificarEsperaIa({ statusCode: 403 }).causa, 'auth');
assert.equal(classificarEsperaIa({ message: 'model is overloaded, high demand' }).causa,
  'modelo-ocupado');
assert.equal(classificarEsperaIa({ message: 'model not found' }).causa,
  'modelo-fora-lista');
assert.equal(classificarEsperaIa({ statusCode: 404, code: 'model-not-found' }).causa,
  'modelo-fora-lista');
assert.doesNotMatch(classificarEsperaIa({ statusCode: 401 }).rotulo, /lotad/i);
assert.equal(classificarEsperaIa({ failures: [{ status: 401 }, { status: 429 }] }).causa,
  'mista');

// 4. Salvar chave nasce desligado (opt-in); restaurada liga no JS.
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
assert.doesNotMatch(html, /id="salvar-chaves" type="checkbox" checked/,
  'salvar chaves nao vem marcado');
assert.match(html, /id="salvar-chaves" type="checkbox"/);
// Botao de musica da banda continua musica (nao e nome do Muse).
assert.match(html, /id="musica"[^>]*aria-label="Música"/);
console.log('externa-v167-defeitos-168 ok');
