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
assert.match(src, /open\.spotify\.com\/embed\/iframe-api/, 'Spotify embed principal');
assert.match(src, /4FcsvqnYYddP4p4T5T4K4C/, 'playlist do Gustavo');
assert.match(src, /autoplay: 1,\s*\n?\s*mute: interacted \? 0 : 1/, 'autoplay mudo na abertura');
assert.doesNotMatch(src, /\.loadPlaylist|\.cuePlaylist/, 'desmutar nunca recarrega playlist (bug botão vermelho)');
assert.match(src, /ytPlayer\.unMute\?\.\(\); ytPlayer\.setVolume\?\.\(100\); ytPlayer\.playVideo\(\);/, 'toque só desmuta');
assert.match(src, /pointerdown/, 'primeira interação desmuta');
assert.match(src, /loadYouTube\(\);/, 'fundo YouTube carrega na abertura');
assert.match(src, /loadSpotify\(\);/, 'Spotify créditos carrega na abertura');
assert.doesNotMatch(src, /controller\?\.play|c\.play\(\)/, 'Spotify sem autoplay (não duplica com fundo)');
assert.match(src, /spotifyTookOver = true;[\s\S]*ytPlayer\?\.pauseVideo/, 'play no Spotify pausa o fundo');
assert.match(src, /music-bg/, 'bolha fundo');
console.log('deezer.test.mjs OK — fundo YouTube automático, últimos 3 álbuns, Spotify créditos sem duplicar');
// Bolha do player: canto discreto, menor, não cobre diálogo/botões (retrato).
const css = readFileSync(new URL('../assets/app.css', import.meta.url), 'utf8');
assert.match(css, /#music-box\{position:relative;[^}]*width:100%;margin-top:12px/, 'player Spotify no final, junto aos créditos, fluxo normal');
const appSrc2 = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
assert.ok(appSrc2.indexOf("id=\"stats-link\"") < appSrc2.indexOf('createMusic({mount'), 'player depois do link Estatísticas/créditos');
assert.match(src, /mount \|\| doc\.getElementById\('dialogue'\)/, 'monta no fim do diálogo');
assert.match(src, /ready = true; \}/, 'Spotify ready sem play');
assert.match(css, /#music\{height:80px\}/, 'retrato Android: embed Spotify 80px');
assert.match(css, /#music-bg\{position:absolute;top:8px;right:8px;[^}]*width:128px;height:48px[^}]*pointer-events:none/, 'bolha fundo canto sem cobrir texto');
assert.match(css, /#music\{width:100%;height:80px/, 'iframe largura total');
console.log('player OK — Spotify no final junto aos créditos, sem cobrir texto');
assert.match(css, /orientation:portrait\)\{[\s\S]*#dialogue\{flex:0 1 auto;max-height:58svh\}/, 'diálogo em faixa própria no retrato');
assert.match(css, /#language-box\{order:50;[^}]*display:flex/, 'seletor de língua em faixa própria com rótulo, sem cobrir texto');
assert.match(css, /\.uploads\{top:62px;bottom:auto/, 'uploads abaixo da bolha, longe dos botões');
assert.match(css, /#dialogue\{[^}]*padding:16px 16px calc\(92px/, 'respiro p/ nav fixa não cobrir créditos/player no fim');
console.log('layout retrato OK — vídeo/diálogo/botões sem sobreposição');
