// Rede de balao: segunda passada acha balao esquecido sem apagar
// onomatopeia sobre arte. Sintetico; campo em pagina real NAO PROVADO.
import test from 'node:test';
import assert from 'node:assert/strict';
import { detectarBaloesEsquecidos } from '../assets/manga-balao-rede.js';

function pagina(W = 200, H = 200, fundo = 120) {
  const data = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = fundo;
    data[i * 4 + 3] = 255;
  }
  const pinta = (x, y, w, h, v) => {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
      const i = (yy * W + xx) * 4;
      data[i] = data[i + 1] = data[i + 2] = v;
    }
  };
  return { img: { data, width: W, height: H }, pinta };
}

test('balao claro fechado com letra e nao coberto vira recuperado', () => {
  const { img, pinta } = pagina();
  pinta(40, 40, 80, 60, 255);       // interior claro do balao
  pinta(55, 60, 40, 6, 0);          // tracos da letra
  pinta(55, 75, 30, 6, 0);
  const achados = detectarBaloesEsquecidos(img, []);
  assert.equal(achados.length, 1);
  assert.equal(achados[0].tipo, 'balao_recuperado');
  assert.equal(achados[0].precisaReleitura, true);
  assert.ok(Math.abs(achados[0].x - 40) <= 1 && Math.abs(achados[0].y - 40) <= 1);
});

test('balao ja coberto nao duplica', () => {
  const { img, pinta } = pagina();
  pinta(40, 40, 80, 60, 255); pinta(55, 60, 40, 6, 0);
  const achados = detectarBaloesEsquecidos(img,
    [{ x: 38, y: 38, width: 84, height: 64 }]);
  assert.equal(achados.length, 0);
});

test('onomatopeia sobre arte sem fundo claro nao vira balao', () => {
  const { img, pinta } = pagina(200, 200, 90); // arte escura
  pinta(50, 80, 90, 14, 0);                    // SFX desenhado
  pinta(60, 60, 12, 50, 0);
  assert.equal(detectarBaloesEsquecidos(img, []).length, 0);
});

test('fundo claro da pagina nao vira balao', () => {
  const { img, pinta } = pagina(200, 200, 255);
  pinta(50, 80, 60, 6, 0);
  assert.equal(detectarBaloesEsquecidos(img, []).length, 0);
});
