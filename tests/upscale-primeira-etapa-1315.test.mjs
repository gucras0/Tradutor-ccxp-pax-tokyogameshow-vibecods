// Print campo: upscale aparecia no desenho pagina 1 a 89%,
// etapa trocada. Upscale e primeira etapa: na chegada, primeira
// leitura (antes de visao/OCR), pagina guardada ja ampliada para
// desenho usar as mesmas coordenadas; desenho nao e a estreia.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(manga, /upscale-chegada-primeira-leitura/);
assert.match(manga, /_upscaleBlob/);
const chegada = manga.indexOf('aplicarUpscaleChegada');
const visao = manga.indexOf('reduzirPagina');
assert.ok(chegada > 0 && chegada < visao, 'upscale antes da visao');
assert.match(manga, /page\._upscaleBlob \|\| page\.blob/);
console.log('upscale-primeira-etapa-1315 ok');
