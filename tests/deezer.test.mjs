// Música: YouTube principal (últimos 3 álbuns sorteados, pula <2min,
// sem botões nossos), Deezer só reserva invisível (21 álbuns reais).
// Rodar: node tests/deezer.test.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const m = await import('../assets/musica.js');
assert.equal(m.PLAYLISTS.length, 3, 'últimos 3 álbuns no YouTube');
assert.equal(m.pickPlaylist(() => 0), m.PLAYLISTS[0]);
assert.equal(m.pickPlaylist(() => 0.999), m.PLAYLISTS[2]);
for (let i = 0; i < 200; i++) assert.ok(m.PLAYLISTS.includes(m.pickPlaylist()));
assert.equal(m.MIN_TRACK_SECONDS, 120, 'pula faixa <2min');
assert.equal(m.DEEZER_ARTIST_ID, 298489131);
assert.equal(m.DEEZER_ALBUMS.length, 21, '21 álbuns de reserva');
assert.equal(new Set(m.DEEZER_ALBUMS).size, 21, 'sem repetido');
assert.deepEqual(m.DEEZER_ROTATION, [1140508301, 1125531792, 1034471432], 'reserva só últimos 3');
assert.match(m.deezerWidgetUrl(1140508301), /^https:\/\/widget\.deezer\.com\/widget\/dark\/album\/1140508301\?autoplay=true$/);
const src = readFileSync(new URL('../assets/musica.js', import.meta.url), 'utf8');
assert.doesNotMatch(src, /playBtn|nextBtn|⏸ Música|▶ Música/, 'sem botões nossos');
assert.match(src, /iframe_api/, 'YouTube IFrame API principal');
assert.match(src, /setShuffle/, 'aleatório dentro do álbum');
assert.match(src, /loadDeezer/, 'Deezer só se o YouTube falhar');
assert.ok(src.indexOf('function load()') < src.indexOf('loadDeezer(); }, 20000'), 'YouTube carrega primeiro');
assert.match(src, /autoplay: 1/, 'autoplay já na abertura, sem toque');
assert.match(src, /loadPlaylist/, 'loadPlaylist, não cue parado');
assert.match(src, /mutedAutoplay/, 'bloqueou som: toca mudo e desmuta na 1ª interação');
assert.match(src, /player\.unMute/, 'som destrava no gesto');
assert.doesNotMatch(src, /\{ once: true \}/, 'retry a cada toque até tocar');
assert.doesNotMatch(src, /PlayerState\.PAUSED\) wantPlay = false/, 'PAUSED não cancela a intenção');
console.log('deezer.test.mjs OK — YouTube principal, últimos 3 álbuns, Deezer reserva invisível');
// Bolha do player: canto discreto, menor, não cobre diálogo/botões (retrato).
const css = readFileSync(new URL('../assets/app.css', import.meta.url), 'utf8');
assert.match(css, /#music-box\{position:absolute;top:6px;right:6px;[^}]*width:144px;max-width:38vw;[^}]*pointer-events:none\}/, 'player pequeno no canto, toque passa');
assert.match(css, /#music-box\{width:128px;max-width:34vw\}#music\{height:48px\}/, 'retrato Android: 128x48');
assert.match(src, /width: 144, height: 54/, 'player YouTube no mesmo tamanho da bolha');
console.log('bolha player OK — 128x48 no retrato, canto superior, sem cobrir diálogo/botões');
assert.match(css, /orientation:portrait\)\{[\s\S]*#dialogue\{flex:0 1 auto;max-height:58svh\}/, 'diálogo em faixa própria no retrato');
assert.match(css, /#language\{position:static;flex:0 0 auto;width:100%/, 'seletor de língua sem cobrir texto/botões');
assert.match(css, /\.uploads\{top:62px;bottom:auto/, 'uploads abaixo da bolha, longe dos botões');
console.log('layout retrato OK — vídeo/diálogo/botões sem sobreposição');
