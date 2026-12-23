import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizeVisionBubbles, planMangaCleanRects, cleanMangaLetteringRegions } from '../assets/manga.js';
import { ESCRITAS_UNICODE, detectarEscritas, contagemJapones, temJapones } from '../assets/escritas-unicode.js';
import { residuoCjkNaTraducao } from '../assets/manga-hibrido.js';
import { erroEhPerdaWebGPU } from '../assets/modelo-local.js';

const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');

// Campo v482: visao guardada traz lineBoxes=[bbox] de versao velha;
// estimativa nunca entrava e a mascara era o bbox inteiro.
test('lineBox disfarcada de bbox e reestimada, bboxOriginal volta', () => {
  const bbox = { x0: 11, y0: 16, x1: 812, y1: 210 };
  const [b] = normalizeVisionBubbles([{ type: 'legenda',
    text: 'TVアニメ第2期2027年\n放送決定！', bbox, lineBoxes: [{ ...bbox }] }], 1);
  assert.equal(b.lineBoxes.length, 2);
  assert.equal(b.lineBoxesEstimadas, true);
  assert.deepEqual(b.bboxOriginal, bbox);
});

test('lineBoxes reais diferentes do bbox sao preservadas', () => {
  const real = [{ x0: 1, y0: 2, x1: 50, y1: 20 }];
  const [b] = normalizeVisionBubbles([{ type: 'fala', text: 'x',
    bbox: { x0: 0, y0: 0, x1: 100, y1: 100 }, lineBoxes: real }], 1);
  assert.deepEqual(b.lineBoxes, real);
});

// Prints 21:12: coluna vertical de kanji grande ficava viva ao lado
// do ingles: glifo encostando na borda da caixa de limpeza era
// rejeitado como arte. Caixa de limpeza ganha folga; filtrarSoLetra
// (caixa do texto) segue protegendo desenho fora do letreiro.
test('caixa de limpeza tem folga para glifo na borda', () => {
  const rects = planMangaCleanRects({ text: '漢字', bboxOriginal: { x0: 100, y0: 100, x1: 180, y1: 400 } }, { maskRects: [{ x: 100, y: 100, width: 80, height: 300 }] }, 1000, 1400);
  assert.ok(rects[0].x < 100 && rects[0].y < 100);
  assert.ok(rects[0].width > 80 && rects[0].height > 300);
});

test('kanji grande encostado na borda do bbox e apagado', () => {
  const W = 200, H = 200;
  const data = new Uint8ClampedArray(W * H * 4).fill(255);
  // glifo 60x60 encostado na borda esquerda do rect de limpeza
  const tintaPx = (x, y) => { const i = (y * W + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = 0; };
  for (let y = 70; y < 130; y++) for (let x = 50; x < 110; x++)
    if (x < 58 || x > 101 || y < 78 || y > 121 ||
        (x > 76 && x < 84) || (y > 96 && y < 104)) tintaPx(x, y);
  const rects = planMangaCleanRects({ text: '漢', bboxOriginal: { x0: 50, y0: 70, x1: 110, y1: 130 } },
    { maskRects: [{ x: 50, y: 70, width: 60, height: 60 }] }, W, H);
  const region = cleanMangaLetteringRegions(data, W, H, rects,
    { x0: 50, y0: 70, x1: 110, y1: 130 });
  assert.ok(region, 'regiao limpa existe');
  let tinta = 0;
  for (let p = 0; p < region.width * region.height; p++)
    if (region.data[p * 4] < 100) tinta++;
  assert.equal(tinta, 0);
});

// Gustavo 21:15: todas as listas de codigos de todas as linguas,
// todas as codificacoes, sem mentir. Catalogo Unicode Script +
// faixas japonesas completas (hiragana/katakana/kanji e extensoes).
test('catalogo de escritas Unicode e amplo e compila', () => {
  assert.ok(ESCRITAS_UNICODE.length >= 150, String(ESCRITAS_UNICODE.length));
  for (const e of ESCRITAS_UNICODE) {
    assert.ok(e.codigo && e.nome, JSON.stringify(e));
    assert.doesNotThrow(() => new RegExp(`\\p{Script=${e.script}}`, 'u'), e.script);
  }
  const codigos = new Set(ESCRITAS_UNICODE.map(e => e.codigo));
  for (const c of ['Hira', 'Kana', 'Hani', 'Hang', 'Latn', 'Arab', 'Cyrl', 'Deva', 'Hebr', 'Thai'])
    assert.ok(codigos.has(c), c);
});

test('japones completo: kana, meio-largura, kanji ext, iteracao', () => {
  assert.equal(temJapones('あ'), true);        // hiragana
  assert.equal(temJapones('ア'), true);        // katakana
  assert.equal(temJapones('ｱ'), true);        // katakana meia-largura
  assert.equal(temJapones('㌀'), true);        // katakana compat
  assert.equal(temJapones('漢'), true);        // kanji
  assert.equal(temJapones('𠀀'), true);        // kanji extensao B
  assert.equal(temJapones('々'), true);        // marca de iteracao
  assert.equal(temJapones('ー'), true);        // prolongamento
  assert.equal(temJapones('abc'), false);
  const c = contagemJapones('あア漢ｱ');
  assert.equal(c.total, 4);
  assert.ok(c.hiragana >= 1 && c.katakana >= 2 && c.kanji >= 1);
});

test('detectarEscritas nomeia a escrita de cada texto', () => {
  assert.ok(detectarEscritas('こんにちは').includes('Hira'));
  assert.ok(detectarEscritas('Привет').includes('Cyrl'));
  assert.ok(detectarEscritas('مرحبا').includes('Arab'));
  assert.ok(detectarEscritas('한국어').includes('Hang'));
});

test('residuo CJK pega kanji extensao e kana meia-largura', () => {
  assert.equal(residuoCjkNaTraducao('hello 𠀀', 'inglês'), true);
  assert.equal(residuoCjkNaTraducao('hello ｱ', 'inglês'), true);
});

// Campo v482: Smol "Object has already been disposed" repetido em
// 147 baloes; motor morto nao pode ser chamado balao a balao.
test('disposed e perda de aparelho nomeada', () => {
  assert.equal(erroEhPerdaWebGPU(new Error('The current Object has already been disposed')), true);
});

test('motor local morto desliga na primeira falha, sem repetir', () => {
  // v484: quem desliga e a sequencia (mortos), manga nomeia a
  // tentativa sem repetir motor morto balao a balao.
  const seq = readFileSync(new URL('../assets/motor-sequencia.js', import.meta.url), 'utf8');
  assert.match(seq, /mortos\.add\(motor\.id\)/);
  assert.match(seq, /morto-desligado/);
  assert.match(manga, /sem repetir motor morto/);
});
