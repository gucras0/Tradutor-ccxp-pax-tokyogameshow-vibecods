// Patches Google SWARM-31 (17/12/2026), conferidos no código:
// 1) máscara do letreiro: planos de trabalho do tamanho da caixa,
//    não da página inteira (Moto G15, 4 GB);
// 2) lote de tradução com item ausente não derruba o capítulo;
// 3) revisão manual: falas repetidas não colidem e mover o balão
//    move as lineBoxes junto;
// 4) painel AGPL: migração v2 -> v3 preservando edições da pessoa
//    e atualizando a semente (AGPL-3.0-only), v2 intacta de reserva.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  buildMangaLetteringMask, cleanMangaLetteringRegions,
  reconcileReviewedMangaBubbles,
} from '../assets/manga.js';

const mangaSrc = fs.readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
const confSrc = fs.readFileSync(new URL('../conformidade-agpl.html', import.meta.url), 'utf8');
const bootSrc = fs.readFileSync(new URL('../assets/boot.js', import.meta.url), 'utf8');
const swSrc = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

// 1) Máscara local: mesma saída, planos internos da caixa. A prova
// de memória é estrutural (nenhum plano de trabalho W*H além da
// máscara de saída) + comportamental (máscara exata na caixa).
assert.doesNotMatch(mangaSrc, /const (ink|kept|rejected|seen) = new Uint8Array\(W \* H\)/,
  'plano de trabalho da página inteira voltou');
assert.match(mangaSrc, /const ink = new Uint8Array\(rw \* rh\)/);
assert.doesNotMatch(mangaSrc, /for \(let p = 0; p < W \* H; p\+\+\)\s*\n\s*if \(built\.mask\[p\]/,
  'união de máscaras varrendo a página inteira voltou');

const W = 200, H = 200;
const img = new Uint8ClampedArray(W * H * 4);
for (let i = 0; i < img.length; i += 4) {
  img[i] = 250; img[i + 1] = 250; img[i + 2] = 250; img[i + 3] = 255;
}
for (let y = 70; y < 90; y++) for (let x = 70; x < 90; x++) {
  const i = (y * W + x) * 4;
  img[i] = 20; img[i + 1] = 20; img[i + 2] = 20;
}
// Componente encostando na borda da caixa (arte/borda) fica fora.
for (let y = 50; y < 110; y++) {
  const i = (y * W + 50) * 4;
  img[i] = 20; img[i + 1] = 20; img[i + 2] = 20;
}
const built = buildMangaLetteringMask(img, W, H,
  { x: 50, y: 50, width: 60, height: 60 });
assert.ok(built && built.count >= 400, 'máscara acha o letreiro');
assert.equal(built.mask[10 * W + 10], 0, 'fora da caixa: nada');
assert.equal(built.mask[80 * W + 50], 0,
  'componente da borda não entra na máscara');
assert.equal(built.mask[80 * W + 80], 1, 'letreiro dentro da máscara');
const cleaned = cleanMangaLetteringRegions(img, W, H,
  [{ x: 50, y: 50, width: 60, height: 60 }]);
assert.ok(cleaned && cleaned.maskedPixels >= 400, 'união limpa');

// 2) Item ausente no lote: nenhum acesso sem o segundo ?. .
assert.doesNotMatch(mangaSrc, /items\?\.\[i\]\.(text|type)/,
  'items?.[i].text sem ?. derruba o capítulo');
assert.match(mangaSrc, /items\?\.\[i\]\?\.text/);

// 3) Revisão: duas falas iguais mantêm dois balões distintos, com
// metadados próprios; mover bbox desloca lineBoxes pelo mesmo dx/dy.
const bubbles = [
  { text: 'はい', translation: 'Sim.', type: 'fala', vision: true,
    bbox: { x0: 10, y0: 10, x1: 60, y1: 90 },
    lineBoxes: [{ x0: 20, y0: 20, x1: 40, y1: 80 }] },
  { text: 'はい', translation: 'Sim!', type: 'fala', vision: true,
    bbox: { x0: 120, y0: 10, x1: 170, y1: 90 },
    lineBoxes: [{ x0: 130, y0: 20, x1: 150, y1: 80 }] },
];
const reviewed = [
  { text: 'はい', originalText: 'はい', translation: 'Sim.',
    type: 'fala', bbox: { x0: 22, y0: 16, x1: 72, y1: 96 } },
  { text: 'はい', originalText: 'はい', translation: 'Sim!',
    type: 'fala', bbox: { x0: 120, y0: 10, x1: 170, y1: 90 } },
];
const out = reconcileReviewedMangaBubbles(bubbles, reviewed);
assert.equal(out.length, 2);
assert.notEqual(out[0], out[1], 'falas iguais colidiram num objeto só');
assert.equal(out[0].bbox.x0, 22);
assert.equal(out[1].bbox.x0, 120, 'segundo balão perdeu a posição');
assert.deepEqual(out[0].lineBoxes,
  [{ x0: 32, y0: 26, x1: 52, y1: 86 }],
  'lineBoxes não acompanharam o movimento do balão');
assert.deepEqual(out[1].lineBoxes,
  [{ x0: 130, y0: 20, x1: 150, y1: 80 }]);
assert.equal(out[0].vision, true, 'metadado do balão preservado');

// 4) Migração do painel: v3 nova, v2 reserva intacta, semente
// atualizada casando pelo título, edição da pessoa preservada.
assert.match(confSrc, /OLD_STORE="tradutor-agpl-painel-v2"/);
assert.match(confSrc, /STORE="tradutor-agpl-painel-v3"/);
assert.doesNotMatch(confSrc, /AGPL-3\.0-or-later/,
  'resíduo or-later no painel');
assert.match(confSrc, /mergeSavedTasks/);
assert.match(confSrc, /localStorage\.getItem\(OLD_STORE\)/);
assert.doesNotMatch(confSrc, /localStorage\.removeItem\(OLD_STORE\)/,
  'migração apaga a reserva v2');

// Registro do SW: comentário aponta basico.js; boot sem fallback
// de versão velha inventada — APP_VERSION confere na startup.
assert.match(swSrc, /sw\.js\?v=<versão> em assets\/basico\.js/);
assert.ok(!bootSrc.includes(`'${pkg.version}'`),
  'boot com fallback de versão chumbada');
assert.match(bootSrc, /APP_VERSION/, 'boot confere APP_VERSION');

console.log('google-memoria-items-review-migracao-375 ok');
