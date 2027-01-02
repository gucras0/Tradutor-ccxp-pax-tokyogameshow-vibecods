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
const src = readFileSync(new URL('../assets/musica.js', import.meta.url), 'utf8');
assert.doesNotMatch(src, /playBtn|nextBtn|⏸ Música|▶ Música/, 'sem botões nossos');
assert.doesNotMatch(src, /spotify.*iframe-api|createController|IntersectionObserver/, 'sem segundo player Spotify');
assert.match(src, /4FcsvqnYYddP4p4T5T4K4C/, 'link playlist do Gustavo');
assert.match(src, /autoplay: 1,\s*\n?\s*mute: interacted \? 0 : 1/, 'autoplay mudo na abertura');
assert.doesNotMatch(src, /\.loadPlaylist|\.cuePlaylist/, 'desmutar nunca recarrega playlist (bug botão vermelho)');
assert.match(src, /player\.unMute\?\.\(\); player\.setVolume\?\.\(100\); player\.playVideo\(\);/, 'toque só desmuta');
assert.match(src, /pointerdown/, 'primeira interação desmuta');
assert.match(src, /if \(enabled && \(consent \|\| interacted\)\) load\(\);/, 'música sempre: consentimento carrega, sem ele espera 1o toque, desligada nunca carrega');
assert.doesNotMatch(src, /DEEZER|deezer/, 'sem Deezer morto');
assert.doesNotMatch(src, /'scroll'|'wheel'/, 'sem listener de scroll/wheel');
assert.doesNotMatch(src, /requestIdleCallback/, 'sem idle: clique antes do ready perdia o gesto e o som');
assert.match(src, /removeEventListener/, 'listeners saem após desmutar');
assert.equal((src.match(/pauseVideo/g)||[]).length,1,'só o ON/OFF da música pausa o fundo');assert.match(src,/setEnabled/,'música opcional ON/OFF');
assert.match(src, /music-bg/, 'bolha fundo');
console.log('deezer.test.mjs OK — um player só: fundo YouTube automático, últimos 3 álbuns');
// Bolha do player: canto discreto, menor, não cobre diálogo/botões (retrato).
const css = readFileSync(new URL('../assets/app.css', import.meta.url), 'utf8');
assert.doesNotMatch(css, /#music-box|#music\{/, 'sem player Spotify nos créditos');
const appSrc2 = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
assert.match(appSrc2, /Playlist no Spotify/, 'link playlist nos créditos');
assert.doesNotMatch(appSrc2, /createMusic\(\{mount/, 'sem segundo player montado nos créditos');
assert.match(css, /#credits-end\{order:60;flex:0 0 auto;max-height:148px;display:flex/, 'créditos+player em rodapé persistente fora do diálogo');
assert.match(css, /#music-bg\{position:relative;flex:0 0 124px;width:124px[^}]*pointer-events:none/, 'player compacto nos créditos, intocável'); assert.match(css,/#music-bg iframe\{width:200px;height:200px[^}]*transform:scale\(\.62\)/,'iframe 200x200 p/ autoplay, escala só visual');
assert.match(appSrc2, /bgMount:\$\('credits-end'\)/, 'player montado fora do diálogo re-renderizado');
assert.doesNotMatch(appSrc2, /bgMount:\$\('dialogue'\)/, 'player nunca dentro do diálogo');
assert.match(appSrc2, /scrollTop=dlg\.scrollTop/, 'render guarda scroll do diálogo');
assert.match(appSrc2, /dlg\.scrollTop=scrollTop/, 'render restaura scroll — cena não reseta');
assert.doesNotMatch(css, /#music-bg\{position:absolute/, 'sem bolha no canto');
assert.match(css, /#music-bg iframe\{[^}]*pointer-events:none/, 'iframe da bolha não recebe toque (não pausa)');
assert.match(src, /bg\.style\.pointerEvents = 'none'/, 'bolha inline pointer-events none');
assert.match(src, /fr\.style\.pointerEvents = 'none'/, 'iframe inline pointer-events none');
console.log('player OK — um só, incorporado nos créditos, intocável');
assert.match(css, /orientation:portrait\)\{[\s\S]*#dialogue\{flex:1 1 auto;min-height:0;max-height:none\}/, 'diálogo rolável em faixa própria no retrato');
assert.match(css, /#dialogue\{[^}]*overflow-y:auto;overscroll-behavior:contain[^}]*touch-action:pan-y/, 'diálogo scrolla no Android');
assert.match(css, /video\.film-img\{touch-action:pan-y/, 'vídeo não captura gesto de scroll');
assert.doesNotMatch(css, /depois do link Estatísticas\): fluxo/, 'sem fragmento CSS inválido quebrando #dialogue');
assert.match(css, /#language-box\{order:50;[^}]*display:flex/, 'seletor de língua em faixa própria com rótulo, sem cobrir texto');
assert.match(css, /\.uploads\{position:relative;order:0/, 'uploads no fluxo, fora do texto');
assert.match(css, /#dialogue\{[^}]*padding:16px;/, 'diálogo sem respiro de player — player fora dele');
console.log('layout retrato OK — vídeo/diálogo/botões sem sobreposição');
// Próxima/voltar: só muda cena — nunca pausa, troca faixa ou move player.
assert.equal((appSrc2.match(/createMusic\(/g)||[]).length,1,'createMusic uma vez só — navegação não recria player');
assert.match(appSrc2, /\$\('back'\)\.onclick=\(\)=>go\(state\.scene-1\);/,'voltar só muda cena');
assert.match(appSrc2, /\$\('next'\)\.onclick=\(\)=>state\.scene===4\?start\(\):go\(state\.scene\+1\);/,'próxima só muda cena');
assert.doesNotMatch(appSrc2, /music\.(pause|next|load)|pauseVideo|nextVideo/,'navegação/render sem pausa nem troca de faixa');
console.log('navegação OK — próxima/voltar não mexe na música');

assert.doesNotMatch(src, /unmuted = true/,'sem trava única que impedia retry do som');
assert.match(src, /player\.isMuted\?\.\(\) === false/,'só confirma som com isMuted false tocando');
assert.match(src, /PlayerState\.PAUSED.*ensurePlaying/,'se algo pausar querendo som, retoma');
assert.match(src, /startWatchdog/,'watchdog retenta autoplay/som');
console.log('clique OK — YouTube rola independente, desmuta até confirmar som');
