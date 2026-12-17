// ZIP 74 (piloto p.35, gerado na v1.1.367): 7 balões, 7
// traduzidos, redesenho 5 pintados/1 nota/1 invariante,
// auditoria honesta incompleta. Traduções corretas e o par de
// baixo pintou nos dois, mas sobrou japonês dentro de balão
// pintado: a coluna じゃぞ no oval de cima e の/! e pontinhos
// no par de baixo, ao lado do português.
//
// Causa: drawBubble aplicava cada retângulo de máscara com
// putImageData da região INTEIRA a partir do retrato original.
// O segundo retângulo ressuscitava o resíduo que o primeiro
// tinha apagado (glifo encostando na borda de um retângulo é
// rejeitado nele, mas limpo no outro — e a aplicação em série
// devolvia a tinta). Correção: máscaras de todos os retângulos
// unidas, inpainting uma vez só sobre a união. Retângulo de
// balão refinado ainda expande 18px preso ao interior provado,
// para o glifo cortado pela borda da caixa segura entrar
// inteiro na máscara sem alcançar a arte vizinha.
import assert from 'node:assert/strict';
import {
  cleanMangaLetteringRegions, planMangaCleanRects,
} from '../assets/manga.js';

const W = 400, H = 300;
function page() {
  const d = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    d[i * 4] = 250; d[i * 4 + 1] = 250; d[i * 4 + 2] = 248;
    d[i * 4 + 3] = 255;
  }
  const set = (x, y) => {
    const i = (y * W + x) * 4;
    d[i] = 15; d[i + 1] = 15; d[i + 2] = 15;
  };
  // Borda do balão: retângulo oco.
  for (let x = 40; x < 300; x++) { set(x, 40); set(x, 41); set(x, 258); set(x, 259); }
  for (let y = 40; y < 260; y++) { set(40, y); set(41, y); set(298, y); set(299, y); }
  // Glifo A cruza a borda esquerda do retângulo 2, inteiro no 1.
  for (let y = 90; y < 112; y++) for (let x = 95; x < 117; x++) set(x, y);
  // Glifo B cruza a borda direita do retângulo 1, inteiro no 2.
  for (let y = 160; y < 182; y++) for (let x = 185; x < 207; x++) set(x, y);
  return d;
}
const darkIn = (data, x0, y0, x1, y1) => {
  let n = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++)
    if (data[(y * W + x) * 4] < 110) n++;
  return n;
};

{
  const data = page();
  const rects = [
    { x: 50, y: 60, width: 150, height: 180 },
    { x: 100, y: 60, width: 150, height: 180 },
  ];
  assert.ok(darkIn(data, 90, 85, 220, 190) > 800, 'glifos presentes');
  const region = cleanMangaLetteringRegions(data, W, H, rects);
  assert.ok(region, 'união limpa');
  const out = new Uint8ClampedArray(data);
  for (let py = 0; py < region.height; py++)
    for (let px = 0; px < region.width; px++) {
      const s = (py * region.width + px) * 4;
      const d = ((region.y + py) * W + region.x + px) * 4;
      out[d] = region.data[s]; out[d + 1] = region.data[s + 1];
      out[d + 2] = region.data[s + 2];
    }
  assert.equal(darkIn(out, 90, 85, 220, 190), 0,
    'nenhum glifo ressuscita: união apaga A e B inteiros');
  assert.ok(darkIn(out, 40, 40, 300, 42) > 400,
    'borda do balão continua desenhada');
}

// Expansão presa ao interior: caixa segura recuada cortava a
// coluna da esquerda do oval (じゃぞ); expandir sem sair do
// interior provado põe o glifo inteiro dentro da máscara.
{
  const bubble = { refinedBox: true,
    bbox: { x0: 711, y0: 80, x1: 863, y1: 264 },
    interiorBox: { x0: 692, y0: 62, x1: 882, y1: 282 } };
  const plan = { maskRects: [
    { x: 725, y: 96, width: 124, height: 152 },
    { x: 710, y: 66, width: 150, height: 188 },
  ] };
  const rects = planMangaCleanRects(bubble, plan, 959, 1400);
  for (const r of rects) {
    assert.ok(r.x >= 693 && r.y >= 63 &&
      r.x + r.width <= 881 && r.y + r.height <= 281,
      `retângulo preso ao interior: ${JSON.stringify(r)}`);
  }
  assert.ok(rects.some(r => r.x <= 716 && r.x + r.width >= 732),
    'coluna da esquerda (x716-731) inteira dentro de um retângulo');
  // Sem refinamento, retângulos não expandem sobre a arte.
  const plain = planMangaCleanRects({ refinedBox: false },
    { maskRects: [{ x: 10, y: 10, width: 50, height: 50 }] },
    959, 1400);
  assert.deepEqual(plain, [{ x: 10, y: 10, width: 50, height: 50 }]);
}

console.log('ok zip74-residuo-uniao-368');
