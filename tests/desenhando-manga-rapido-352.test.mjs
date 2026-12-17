import assert from 'node:assert/strict';
import { fitMangaPaintBox, createMangaPageSampler } from '../assets/manga.js';
import { layoutBubble } from '../assets/layout.js';

// Campo 16/12 23:34: "desenhando — página 13 de 52" muito lento.
// Causa medida: um balão com vizinho sobreposto fazia 678.230
// chamadas de measureText (840 combinações × fontes 40→12 em
// varredura linear). No Moto G15 isso é segundo por balão.

// layoutBubble: busca binária devolve o MESMO tamanho da varredura.
const measure = (t, s) => t.length * s * 0.55;
for (const [text, box] of [
  ['Espera um pouco, por favor', { x: 0, y: 0, width: 180, height: 420 }],
  ['Não acredito que você fez isso comigo de novo', { x: 0, y: 0, width: 300, height: 200 }],
  ['Oi', { x: 0, y: 0, width: 120, height: 120 }],
  ['Uma explicação bem longa da cena inteira para todo mundo entender',
    { x: 0, y: 0, width: 420, height: 360 }],
]) {
  const got = layoutBubble(text, box, measure, { pad: 12, maxFont: 40 });
  // Referência: maior tamanho que cabe, varrendo de cima para baixo
  // com a mesma regra de quebra (palavra inteira).
  const words = text.split(' ');
  const innerW = box.width - 24, innerH = box.height - 24;
  let want = null;
  for (let size = 40; size >= 12 && !want; size--) {
    const lines = []; let line = ''; let ok = true;
    for (const w of words) {
      if (measure(w, size) > innerW) { ok = false; break; }
      const trial = line ? `${line} ${w}` : w;
      if (measure(trial, size) <= innerW) line = trial;
      else { lines.push(line); line = w; }
    }
    if (ok && line) lines.push(line);
    if (ok && lines.length * size * 1.25 <= innerH) want = size;
  }
  assert.equal(got.size, want ?? 12, `tamanho igual ao da varredura: ${text}`);
  assert.equal(got.fits, want != null);
}

// Balão livre: fonte máxima proporcional à página (ZIP70: 40px em
// página de 959px vazava do balão; teto = 2,8% da largura) sem
// varrer o grid inteiro.
let calls = 0;
const counting = (t, s) => { calls++; return t.length * s * 0.55; };
const free = fitMangaPaintBox({ x: 600, y: 240, width: 180, height: 420 },
  'Espera um pouco, por favor', 1350, 1920, [], counting);
assert.equal(free.layout.size, 38);
assert.ok(calls < 3000, `balão livre mede pouco (${calls})`);

// Balão difícil (vizinho cobrindo a caixa): busca continua achando
// saída ou desistindo, mas sem centenas de milhares de medições.
calls = 0;
const placed = [{ x: 600, y: 240, width: 420, height: 360 }];
const hard = fitMangaPaintBox({ x: 600, y: 240, width: 180, height: 420 },
  'Espera um pouco, por favor, eu já volto para te explicar tudo direitinho',
  1350, 1920, placed, counting);
assert.ok(calls < 30000, `balão difícil mede pouco (${calls})`);
if (hard) assert.equal(hard.layout.fits, true);

// Cor de fundo: uma leitura de pixels por página, não por candidato.
// getImageData força sincronização com a GPU no celular.
let reads = 0;
const W = 200, H = 200;
const data = new Uint8ClampedArray(W * H * 4);
for (let i = 0; i < data.length; i += 4) {
  data[i] = 240; data[i + 1] = 230; data[i + 2] = 120; data[i + 3] = 255;
}
const fakeCtx = { canvas: { width: W, height: H },
  getImageData: (x, y, w, h) => { reads++; return { data, width: W, height: H }; } };
const sampler = createMangaPageSampler(fakeCtx);
for (let i = 0; i < 30; i++) {
  const c = sampler(20 + i, 20, 60, 60);
  assert.equal(c.css, 'rgb(240,230,120)');
}
assert.equal(reads, 1, 'uma leitura de pixels por página');

console.log('desenhando manga rapido 352: ok');
