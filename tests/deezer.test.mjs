// Deezer: 21 álbuns reais, sorteio a cada visita, widget oficial,
// sem botões nossos, YouTube de reserva. Rodar: node tests/deezer.test.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const m = await import('../assets/musica.js');
assert.equal(m.DEEZER_ARTIST_ID, 298489131);
assert.equal(m.DEEZER_ALBUMS.length, 21, '21 álbuns');
assert.equal(new Set(m.DEEZER_ALBUMS).size, 21, 'sem repetido');
assert.ok(m.DEEZER_ALBUMS.includes(1140508301), 'álbum mais recente na lista');
assert.equal(m.pickDeezerAlbum(() => 0), m.DEEZER_ALBUMS[0]);
assert.deepEqual(m.DEEZER_ROTATION, [1140508301, 1125531792, 1034471432], 'rodízio só últimos 3');
assert.equal(m.pickDeezerAlbum(() => 0.999), 1034471432);
for (let i=0;i<200;i++) assert.ok(m.DEEZER_ROTATION.includes(m.pickDeezerAlbum()));
assert.match(m.deezerWidgetUrl(1140508301), /^https:\/\/widget\.deezer\.com\/widget\/dark\/album\/1140508301\?autoplay=true$/);
const src = readFileSync(new URL('../assets/musica.js', import.meta.url), 'utf8');
assert.doesNotMatch(src, /playBtn|nextBtn|⏸ Música|▶ Música/, 'sem botões nossos');
assert.match(src, /loadYouTube/, 'reserva YouTube se widget não carregar');
assert.match(src, /prévia[\s\S]{0,20}30s/, 'ressalva prévia 30s no celular documentada');
console.log('deezer.test.mjs OK — 21 álbuns, sorteio entre últimos 3 por visita, widget oficial');
