// Controles de pausa/play: filme (toque na tela, sem botão flutuante),
// música (intenção vale mesmo com API carregando) e audiolivro
// (pausa cancela e continuar relê o trecho — Android).
// Rodar: node tests/pausa.test.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';

globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
const { createAudiobookPlayer } = await import('../assets/audiolivro.js');
const spoken = [];
let cancels = 0;
const synth = { speak: u => spoken.push(u), cancel: () => cancels++, pause() {}, resume() {}, getVoices: () => [] };
const chapters = [{ title: 'C1', chunks: ['um.', 'dois.'] }];
const player = createAudiobookPlayer(chapters, { synth });
player.play();
assert.equal(spoken.length, 1);
player.pause();
assert.equal(player.state.paused, true);
assert.ok(cancels >= 2, 'pausa cancela a fala atual');
spoken[0].onend?.(); // onend tardio da fala cancelada não avança
assert.equal(spoken.length, 1);
player.resume();
assert.equal(player.state.paused, false);
assert.equal(spoken.length, 2, 'continuar relê o trecho atual');
assert.equal(spoken[1].text, 'um.');
player.stop();
assert.equal(player.state.playing, false);

// Filme/música: regras que quebravam o toque no Android.
const filme = readFileSync(new URL('../assets/filme.js', import.meta.url), 'utf8');
assert.doesNotMatch(filme, /film-toggle|▶ Filme|⏸ Filme/, 'sem botão flutuante Filme');
assert.match(filme, /film-icon/, 'ícone momentâneo discreto');
assert.match(filme, /stage\.addEventListener\?\.\('click'/, 'toque na tela do vídeo alterna pausa');
assert.match(filme, /stage\.contains\?\.\(e\?\.target\)/, 'toque no palco não passa pelo destrava-autoplay');
assert.match(filme, /const showVideo = !failed/, 'pausado continua visível congelado');
const musica = readFileSync(new URL('../assets/musica.js', import.meta.url), 'utf8');
assert.match(musica, /wantPlay/, 'intenção de tocar/pausar separada do player');
assert.doesNotMatch(musica, /playBtn|nextBtn|⏸ Música|▶ Música/, 'música sem botões de pausar/play');
assert.match(musica, /controls: 0/, 'player mínimo sem controles');
assert.match(musica, /autoplay: 1/, 'autoplay na abertura, sem precisar de toque');
assert.match(musica, /iframe_api/, 'YouTube principal');
assert.match(musica, /widget\.deezer\.com\/widget\/dark\/album/, 'Deezer só reserva invisível');
assert.match(musica, /pickPlaylist/, 'álbum sorteado a cada visita');
const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
assert.match(app, /state\.audioPlayer/, 'player do audiolivro persiste entre renders');
const stats = readFileSync(new URL('../assets/estatisticas.js', import.meta.url), 'utf8');
assert.doesNotMatch(stats, /⏸ Filme|▶ Filme/, 'estatísticas sem botão Filme');
assert.match(stats, /film-icon/);
console.log('pausa.test.mjs OK — filme/música/audiolivro pausam e retomam');
