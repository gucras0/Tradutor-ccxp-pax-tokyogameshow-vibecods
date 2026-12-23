import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planChapters } from '../assets/manga.js';
import { exportEpub, mobiHtml } from '../assets/exportar.js';

// Pasta 400-600: caminho da subpasta manda na ordem, nao so o nome
// repetido da imagem (cap2/p1 nao entra antes de cap1/p2).
const imgs = Array.from({length: 130}, (_, i) => ({
  name: `p${(i % 65) + 1}.png`, type: 'image/png',
  webkitRelativePath: `revista/cap${i < 65 ? 1 : 2}/p${(i % 65) + 1}.png`,
})).reverse();
const chapters = planChapters(imgs);
assert.deepEqual(chapters.map(c => c.files.length), [60, 60, 10]);
assert.equal(chapters[0].files[0].webkitRelativePath, 'revista/cap1/p1.png');
assert.equal(chapters[1].files[5].webkitRelativePath, 'revista/cap2/p1.png');

// Lote pronto baixa e marca guardado na hora: falha/skipped de outro
// lote nao segura todos os CBZ/PDF na memoria nem apaga o pronto.
const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
assert.ok(app.includes('baixarLotePronto491'), 'download+markDone por lote');
assert.ok(!app.includes('pendingBulk.push'), 'sem segurar lote inteiro na memoria');
assert.ok(!app.includes('&&!result.skipped.length'), 'retomada com skipped entrega o resto');

// EPUB/MOBI pagina por pagina: marcador de pagina com numero da
// pagina original em toda pagina, fonte base legivel (1em).
const doc = { title: 'Livro', pages: [10, 11, 12].map(n => ({
  number: n, blocks: [{ type: 'heading', text: 'Cap ' + n },
    { type: 'paragraph', text: 'Texto ' + n }] })) };
const epub = new TextDecoder().decode(exportEpub(doc));
for (const n of [10, 11, 12])
  assert.ok(epub.includes(`epub:type="pagebreak"`) && epub.includes(`aria-label="${n}"`), 'pagebreak ' + n);
assert.ok(epub.includes('font-size:1em'), 'fonte base legivel');
const { html } = mobiHtml(doc);
for (const n of [10, 11, 12])
  assert.ok(html.includes(`<a name="pagina-${n}"></a>`), 'ancora MOBI pagina ' + n);
console.log('revista-kindle-491 ok');
