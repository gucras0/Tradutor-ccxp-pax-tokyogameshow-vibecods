// LIC-285 (tickets MOBI gerando + igual foto/mangá): MOBI de livro
// grande não pode congelar o celular (PalmDOC era O(n²) por bloco:
// 301 páginas de texto variado = 22s no desktop, muito mais no
// Moto G15, tela parada em "gerando MOBI"); caixa reconstruída não
// pode alargar por cima da foto/quadro vizinho; cor da faixa do
// título não pode se perder quando a tradução traz o título.
import assert from 'node:assert/strict';
import { exportMobi, palmdocCompress } from '../assets/exportar.js';
import { reconstructBoxes } from '../assets/layout.js';

// Roundtrip PalmDOC: descomprimir tem que devolver o bloco exato.
function palmdocDecompress(buf) {
  const out = [];
  for (let i = 0; i < buf.length;) {
    const b = buf[i++];
    if (b === 0 || (b >= 0x09 && b <= 0x7F)) out.push(b);
    else if (b >= 0x01 && b <= 0x08) { for (let k = 0; k < b; k++) out.push(buf[i++]); }
    else if (b >= 0xC0) out.push(0x20, b & 0x7F);
    else {
      const value = ((b & 0x3F) << 8) | buf[i++];
      const dist = value >> 3, len = (value & 7) + 3;
      for (let k = 0; k < len; k++) out.push(out[out.length - dist]);
    }
  }
  return new Uint8Array(out);
}
let seed = 42;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const words = Array.from({ length: 4000 }, () =>
  Array.from({ length: 5 }, () => 'abcdefghijklmnoprstuv'[Math.floor(rnd() * 22)]).join(''));
const block = new TextEncoder().encode(
  ('A porta azul está aberta. ' + words.join(' ')).slice(0, 4096));
assert.deepEqual(palmdocDecompress(palmdocCompress(block)), block,
  'PalmDOC roundtrip exato com acento e texto variado');

const page = { blocks: [{ type: 'paragraph', text: words.join(' ') }], images: [] };
const doc = { title: 'Livro grande', pages: Array.from({ length: 301 }, () => page) };
const t0 = Date.now();
const mobi = exportMobi(doc);
const ms = Date.now() - t0;
assert.ok(mobi.length > 100000, `MOBI gerado: ${mobi.length} bytes`);
assert.ok(ms < 12000, `MOBI 301p rápido p/ celular: ${ms}ms (antes ~22s desktop)`);

// Foto à direita da legenda: caixa da legenda não invade a foto.
const ocrLines = [
  { text: 'CHAPTER ONE', x: 0.11, y: 0.08, width: 0.30, height: 0.02, bgColor: '#1e5aa0', color: '#ffffff' },
  { text: 'The blue door is open.', x: 0.11, y: 0.30, width: 0.25, height: 0.016 },
  { text: 'Photo: the green door.', x: 0.11, y: 0.60, width: 0.25, height: 0.016 },
];
const photo = [{ x: 0.55, y: 0.55, width: 0.34, height: 0.30 }];
const boxes = reconstructBoxes(ocrLines, 595.2, 841.92, 3, photo);
assert.equal(boxes.length, 3, 'três caixas');
assert.equal(boxes[0].color, '#1e5aa0', 'cor da faixa do título preservada');
assert.equal(boxes[0].textColor, '#ffffff', 'título branco preservado');
const caption = boxes[2];
assert.ok(caption.x + caption.width <= 0.55 * 595.2 - 6,
  `legenda não invade a foto: fim=${caption.x + caption.width}`);
// Mangá: balão estreito à esquerda, quadro à direita na mesma faixa.
const balloon = reconstructBoxes([
  { text: 'The blue door is open!', x: 0.08, y: 0.20, width: 0.20, height: 0.016 },
  { text: 'BOOM', x: 0.08, y: 0.70, width: 0.12, height: 0.03 },
], 595.2, 841.92, 2, [{ x: 0.42, y: 0.12, width: 0.50, height: 0.40 }]);
assert.ok(balloon[0].x + balloon[0].width <= 0.42 * 595.2 - 6,
  `balão não invade o quadro vizinho: fim=${balloon[0].x + balloon[0].width}`);
console.log(`tickets-mobi-foto-manga-310 ok (mobi ${ms}ms)`);
