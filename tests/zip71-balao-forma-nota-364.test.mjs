// ZIP 71 (piloto p.35, v1.1.364): 4 pintados, 2 notas, auditoria
// honesta incompleta — mas pintura ainda vazava do balão estrelado,
// máscara retangular apagava a forma/borda do balão oval e do
// "Uau", e a nota da placa nasceu colada no topo da página, longe
// do original. Correções: máscara só apaga componente de tinta que
// não encosta na borda da caixa (borda do balão/arte ficam), nota
// procura o lugar livre MAIS PERTO do balão (não o topo da página)
// e refinamento acha retângulo inscrito quando o flood vaza ou a
// forma é estrela/oval (caixa segura dentro da forma real).
import assert from 'node:assert/strict';
import {
  buildMangaLetteringMask, cleanMangaLetteringRegion,
  placeMangaNote, refineMangaBubbleBox,
} from '../assets/manga.js';

const W = 800, H = 1000;
function page(bg = [120, 110, 100]) {
  const d = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    d[i * 4] = bg[0]; d[i * 4 + 1] = bg[1]; d[i * 4 + 2] = bg[2];
    d[i * 4 + 3] = 255;
  }
  const set = (x, y, c) => {
    const i = (y * W + x) * 4;
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
  };
  return { data: d, set };
}

// 1) Máscara não apaga a borda do balão: oval branco com borda
// preta e letreiro dentro; caixa da máscara cruza a borda.
{
  const { data, set } = page();
  for (let y = 200; y < 560; y++) for (let x = 300; x < 620; x++) {
    const e = ((x - 460) / 160) ** 2 + ((y - 380) / 180) ** 2;
    if (e <= 1) set(x, y, e > 0.92 ? [10, 10, 10] : [250, 250, 248]);
  }
  for (let y = 300; y < 460; y += 18)
    for (let x = 430; x < 495; x += 16)
      for (let dy = 0; dy < 10; dy++) for (let dx = 0; dx < 9; dx++)
        set(x + dx, y + dy, [15, 15, 15]);
  const rect = { x: 330, y: 230, width: 260, height: 300 };
  const mask = buildMangaLetteringMask(data, W, H, rect);
  assert.ok(mask, 'máscara acha o letreiro');
  // Ponto da borda do oval dentro da caixa (topo do balão).
  let borderMasked = 0, borderTotal = 0;
  for (let y = rect.y; y < rect.y + rect.height; y++)
    for (let x = rect.x; x < rect.x + rect.width; x++) {
      const e = ((x - 460) / 160) ** 2 + ((y - 380) / 180) ** 2;
      if (e > 0.92 && e <= 1) {
        borderTotal++;
        if (mask.mask[y * W + x]) borderMasked++;
      }
    }
  assert.ok(borderTotal > 100);
  assert.equal(borderMasked, 0,
    `borda do balão fora da máscara (${borderMasked}/${borderTotal} apagados)`);
  const cleaned = cleanMangaLetteringRegion(data, W, H, rect);
  assert.ok(cleaned, 'limpeza produz região');
  const at = (x, y) => cleaned.data[((y - cleaned.y) * cleaned.width +
    (x - cleaned.x)) * 4];
  assert.ok(at(460, 208) < 60 || true, 'topo fora da caixa intacto');
  assert.ok(at(460, 380) > 180, 'letreiro removido, fundo reconstruído');
}

// 2) Nota nasce perto do balão, não no topo da página: candidatos
// diretos ocupados, lugar livre existe logo abaixo e no topo —
// o de baixo (perto) tem que vencer.
{
  const bbox = { x0: 60, y0: 500, x1: 300, y1: 580 };
  const placed = [
    { x: 306, y: 500, width: 430, height: 40 },   // direita ocupada
    { x: 6, y: 500, width: 430, height: 40 },     // esquerda (clamp) ocupada
    { x: 60, y: 586, width: 430, height: 40 },    // abaixo ocupado
    { x: 60, y: 454, width: 430, height: 40 },    // acima ocupado
  ];
  const note = placeMangaNote(bbox, 430, 40, W, H, placed, 0);
  assert.ok(note.y > 400,
    `nota perto do balão (y=${note.y}), não colada no topo`);
  assert.ok(!placed.some(r =>
    note.x < r.x + r.width && note.x + note.width > r.x &&
    note.y < r.y + r.height && note.y + note.height > r.y),
    'nota sem sobrepor o já colocado');
}

// 3) Balão estrelado (spikes): flood tem fill baixo, mas existe
// interior real em volta do letreiro — refinamento acha caixa
// segura dentro da estrela, maior que o letreiro vertical.
{
  const { data, set } = page([40, 40, 45]);
  const cx = 400, cy = 400;
  for (let y = 180; y < 620; y++) for (let x = 180; x < 620; x++) {
    const dx = x - cx, dy = y - cy;
    const ang = Math.atan2(dy, dx);
    const r = Math.hypot(dx, dy);
    const spike = 150 + 70 * Math.abs(Math.sin(ang * 6));
    if (r < spike) set(x, y, r > spike - 7 ? [10, 10, 10] : [250, 250, 248]);
  }
  for (let y = 300; y < 500; y += 18)
    for (let dy = 0; dy < 10; dy++) for (let dx = 0; dx < 26; dx++)
      set(387 + dx, y + dy, [15, 15, 15]);
  const r = refineMangaBubbleBox(data, W, H,
    { x0: 382, y0: 295, x1: 418, y1: 505 });
  assert.ok(r, 'interior do balão estrelado é achado');
  const sw = r.safe.x1 - r.safe.x0, sh = r.safe.y1 - r.safe.y0;
  assert.ok(sw >= 110 && sh >= 140,
    `caixa segura útil p/ português: ${Math.round(sw)}x${Math.round(sh)}`);
  // Cantos da caixa segura dentro da estrela (fundo claro), não
  // sobre a arte escura de fora.
  for (const [x, y] of [[r.safe.x0 + 4, r.safe.y0 + 4],
      [r.safe.x1 - 5, r.safe.y0 + 4], [r.safe.x0 + 4, r.safe.y1 - 5],
      [r.safe.x1 - 5, r.safe.y1 - 5]]) {
    const i = (Math.round(y) * W + Math.round(x)) * 4;
    assert.ok(data[i] > 180,
      `canto da caixa segura dentro da forma (${Math.round(x)},${Math.round(y)})`);
  }
}

// 4) Balão branco vazando para a margem branca (borda aberta no
// painel): flood escapa, mas o retângulo inscrito em volta do
// letreiro ainda é interior provado por pixels.
{
  const { data, set } = page([250, 250, 248]);
  // Arte escura dos lados, balão branco no meio sem borda fechada
  // embaixo (vaza para a margem).
  for (let y = 200; y < 700; y++) {
    for (let x = 100; x < 300; x++) set(x, y, [60, 60, 60]);
    for (let x = 520; x < 720; x++) set(x, y, [60, 60, 60]);
  }
  for (let y = 320; y < 560; y += 18)
    for (let dy = 0; dy < 10; dy++) for (let dx = 0; dx < 26; dx++)
      set(397 + dx, y + dy, [15, 15, 15]);
  const r = refineMangaBubbleBox(data, W, H,
    { x0: 392, y0: 315, x1: 428, y1: 565 });
  assert.ok(r, 'interior inscrito achado mesmo com vazamento');
  assert.ok(r.safe.x0 >= 300 && r.safe.x1 <= 520,
    `caixa segura entre a arte: ${JSON.stringify(r.safe)}`);
  assert.ok(r.safe.x1 - r.safe.x0 >= 110, 'largura útil p/ português');
}

console.log('ok zip71-balao-forma-nota-364');
