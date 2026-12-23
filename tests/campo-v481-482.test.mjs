import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizeVisionBubbles, mangaJbcQc } from '../assets/manga.js';

const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');

// Campo v481: capa legenda 800x193 em 2 linhas virava mascara
// gigante -> cobertura-apagaria-arte -> nota com japones vivo.
test('lineBoxes estimadas por linha, nao bbox inteiro disfarcado', () => {
  const [b] = normalizeVisionBubbles([{ type: 'legenda',
    text: 'TVアニメ第2期2027年\n放送決定！',
    bbox: { x0: 11, y0: 16, x1: 812, y1: 210 } }], 1);
  assert.equal(b.lineBoxes.length, 2);
  for (const box of b.lineBoxes) assert.ok(box.y1 - box.y0 < 120, JSON.stringify(box));
  assert.equal(b.lineBoxesEstimadas, true);
});

test('coluna vertical estima colunas, nao bbox inteiro', () => {
  const [b] = normalizeVisionBubbles([{ type: 'fala', text: 'あいう\nえおか',
    bbox: { x0: 100, y0: 100, x1: 220, y1: 700 } }], 1);
  assert.equal(b.lineBoxes.length, 2);
  for (const box of b.lineBoxes) assert.ok(box.x1 - box.x0 < 90);
});

test('lineBoxes reais da visao sao preservadas', () => {
  const real = [{ x0: 1, y0: 2, x1: 50, y1: 20 }];
  const [b] = normalizeVisionBubbles([{ type: 'fala', text: 'x',
    bbox: { x0: 0, y0: 0, x1: 100, y1: 100 }, lineBoxes: real }], 1);
  assert.deepEqual(b.lineBoxes, real);
  assert.notEqual(b.lineBoxesEstimadas, true);
});

// QC chamava legenda em nota de fala-em-nota (capa v481).
test('nota nomeada pelo tipo real', () => {
  const qc = mangaJbcQc([{ type: 'legenda', text: 'x', translation: 'y', action: 'note' }]);
  assert.ok(qc.problemas.some(p => p.motivo === 'legenda-em-nota-fora-do-lugar'), JSON.stringify(qc));
  const qc2 = mangaJbcQc([{ type: 'fala', text: 'x', translation: 'y', action: 'note' }]);
  assert.ok(qc2.problemas.some(p => p.motivo === 'fala-em-nota-fora-do-balao'));
});

// Log 20:34: Parar as 20:34:23 e desenho seguiu ate 20:34:57.
test('desenho confere Parar por pagina e por balao', () => {
  const draw = manga.slice(manga.indexOf('// 3) Desenho página a página'));
  assert.match(draw, /options\.signal\?\.aborted/);
  assert.ok((draw.match(/signal\?\.aborted/g) || []).length >= 2);
});

// Smol escolhido nunca chegava ao manga: so Hy era passado.
// v484: os dois juntos em sequencia, confirmacoes separadas.
test('basico passa motor local escolhido ao manga', () => {
  assert.match(basico, /localMotores:\{smolId:/);
  assert.match(basico, /smolConfirmado:!!\(localOnManga&&localConfirmed\)/);
  assert.match(basico, /hyConfirmado:!!hyAtivo/);
});

test('manga aceita Smol e Hy, um residente, mede desempenho', () => {
  assert.match(manga, /prepararSequenciaDoisMotores/);
  assert.match(manga, /options\.localMotores/);
  assert.match(manga, /tempoLocalMs/);
  assert.match(manga, /localCalls/);
  assert.doesNotMatch(manga, /localCalls \|\| 0\} local Hy-MT3/);
});
