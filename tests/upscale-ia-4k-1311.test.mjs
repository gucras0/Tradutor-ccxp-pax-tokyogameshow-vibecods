import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { UPSCALE_IA, planoTilesUpscale, nitidezPixels } from '../assets/upscale-ia.js';
assert.equal(UPSCALE_IA.bytes, 2491196);
assert.equal(UPSCALE_IA.sha256, 'f43fbc900e8900300e1a6948a402c04d318b24a5a1de476d6dc84ab77aa7e25e');
assert.match(UPSCALE_IA.licenca, /BSD-3-Clause/);
const tiles = planoTilesUpscale(800, 1200, 256, 16);
assert.ok(tiles.length > 1); assert.ok(tiles.every(t => t.w <= 256 && t.h <= 256));
const liso = new Uint8ClampedArray(10*10*4).fill(128);
const borda = new Uint8ClampedArray(10*10*4);
for (let i=0;i<borda.length;i+=4){ const v=((i/4)%10<5)?0:255; borda[i]=borda[i+1]=borda[i+2]=v; borda[i+3]=255; }
assert.ok(nitidezPixels(borda,10,10) > nitidezPixels(liso,10,10));
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url),'utf8');
assert.match(manga, /upscale-chegada-primeira-leitura/); assert.doesNotMatch(manga, /upscale-ia-obrigatorio pagina/);
assert.match(manga, /bytesAntes/); assert.match(manga, /nitidezDepois/);
console.log('upscale-ia-4k-1311 ok');
