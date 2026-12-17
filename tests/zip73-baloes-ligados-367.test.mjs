// ZIP 73 (piloto p.35, gerado na v1.1.365): 7 balões, 7
// traduzidos, redesenho 4 pintados/2 notas/1 invariante,
// auditoria honesta incompleta. O par de balões ligados de baixo
// ("Não é um rio..." + "Um banho quente...") é instável: no ZIP72
// um pintou, no ZIP73 um virou nota larga sobre a arte e o outro
// pintou em coluna estreita com fonte miúda. Causa: interiores
// refinados sobrepostos acima de 0,35 descartavam os dois
// refinamentos (regra ZIP71), e caixas seguras vizinhas
// sobrepostas faziam o desenho evitar o vizinho e encolher.
// Correção: balões ligados dividem o interior pelo meio entre os
// centros dos letreiros — cada um pinta na sua metade, caixas
// seguras disjuntas, máscara só no próprio letreiro. Duplicata
// (centros colados, mesmo balão lido duas vezes) continua sem
// refinar nenhum dos dois.
import assert from 'node:assert/strict';
import {
  layoutMangaShapeText, mangaOvalLineWidths, refineMangaPageBubbles,
} from '../assets/manga.js';

const W = 800, H = 1000;
function page(draw) {
  const d = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    d[i * 4] = 90; d[i * 4 + 1] = 85; d[i * 4 + 2] = 80; d[i * 4 + 3] = 255;
  }
  const set = (x, y, c) => {
    const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
  };
  draw(set);
  return { data: d, width: W, height: H };
}
const lettering = (set, cx) => {
  for (let y = 420; y < 600; y += 18)
    for (let dy = 0; dy < 10; dy++) for (let dx = 0; dx < 26; dx++)
      set(cx - 13 + dx, y + dy, [15, 15, 15]);
};

// Dois balões ligados: um interior branco só (sem parede entre
// eles), dois letreiros verticais. O flood de cada um acha o
// mesmo interior inteiro (IoU ~1).
const joined = page(set => {
  for (let y = 300; y < 700; y++) for (let x = 200; x < 620; x++)
    set(x, y, (x < 207 || x > 612 || y < 307 || y > 692)
      ? [10, 10, 10] : [250, 250, 248]);
  lettering(set, 310);
  lettering(set, 510);
});
const pair = [
  { text: 'a', translation: 'Um banho quente depois de um mês...!!',
    type: 'fala', vision: true, bbox: { x0: 250, y0: 380, x1: 370, y1: 620 } },
  { text: 'b', translation: 'Não é um rio... Nem uma cachoeira...',
    type: 'fala', vision: true, bbox: { x0: 450, y0: 380, x1: 570, y1: 620 } },
];
assert.equal(refineMangaPageBubbles(pair, joined, {}), 2,
  'balões ligados: os dois refinam, nenhum vira nota por briga');
assert.ok(pair.every(b => b.refinedBox), 'ambos com caixa refinada');
{
  const [a, b] = pair.map(p => p.bbox);
  const ix = Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0));
  const iy = Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
  assert.equal(ix * iy, 0,
    `caixas seguras disjuntas: ${JSON.stringify([a, b])}`);
  assert.ok(a.x1 - a.x0 >= 120 && b.x1 - b.x0 >= 120,
    `largura útil p/ português nos dois: ${a.x1 - a.x0}/${b.x1 - b.x0}`);
  assert.ok(a.x0 < 310 && a.x1 > 310 && b.x0 < 510 && b.x1 > 510,
    'cada caixa contém o centro do próprio letreiro');
  assert.ok(a.x1 <= 413 && b.x0 >= 407,
    'divisão pelo meio entre os letreiros (410)');
}

// Duplicata: mesmo balão lido duas vezes, centros colados —
// nenhum dos dois refina (não inventar duas falas num balão só).
const dup = [
  { text: 'a', translation: 'mesma fala', type: 'fala',
    vision: true, bbox: { x0: 250, y0: 380, x1: 370, y1: 620 } },
  { text: 'a', translation: 'mesma fala', type: 'fala',
    vision: true, bbox: { x0: 255, y0: 385, x1: 375, y1: 625 } },
];
assert.equal(refineMangaPageBubbles(dup, joined, {}), 0,
  'duplicata de centros colados não refina');
assert.ok(dup.every(b => !b.refinedBox));

// Balão alto e estreito (o par de baixo): a régua oval tratava o
// bloco de texto como se ocupasse a altura inteira do balão, então
// as linhas das pontas nasciam estreitas demais e a fala não
// cabia nem em caixa larga — virava nota ou fonte miúda. O bloco
// mora no centro: largura útil segue a altura real do bloco.
{
  const measure = (text, size) => text.length * size * 0.52;
  const rio = layoutMangaShapeText(
    'Não é um rio... Nem uma cachoeira...',
    { x: 290, y: 1126, width: 110, height: 200 }, measure,
    { pad: 10, maxFont: 26 });
  assert.ok(rio.fits && rio.size >= 12,
    `fala do rio cabe no balão alto (${rio.size}px, ${rio.lines.length} linhas)`);
  const widths = mangaOvalLineWidths(90, 180, rio.lines.length,
    rio.lineH);
  rio.lines.forEach((line, i) => {
    assert.ok(measure(line, rio.size) <= widths[i] + 1,
      `linha ${i} dentro da forma na sua altura`);
  });
  const banho = layoutMangaShapeText(
    'Um banho quente depois de um mês...!!',
    { x: 172, y: 1116, width: 101, height: 248 }, measure,
    { pad: 10, maxFont: 26 });
  assert.ok(banho.fits && banho.size >= 12,
    `fala do banho cabe na metade do par (${banho.size}px)`);
}

console.log('ok zip73-baloes-ligados-367');
