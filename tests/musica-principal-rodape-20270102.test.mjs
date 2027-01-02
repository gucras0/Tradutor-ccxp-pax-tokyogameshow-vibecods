// SPDX-License-Identifier: AGPL-3.0-only
// Gustavo 02/01/2027: "Negativa a musica principal." Auditoria:
// a pagina principal escondia o player em #music-bg 1x1px opacity
// .01 (o proprio musica.js avisa: menor que 200x200 visivel o
// YouTube pausa), o 1o toque esperava 1200 ms (ativacao do gesto
// expira), capas/random derrubavam a musica no mesmo Promise.all e
// setEnabled explicito nao marcava wantSound (ligava mudo).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMusic } from '../assets/musica.js';
const root = new URL('../', import.meta.url);
const index = readFileSync(new URL('index.html', root), 'utf8');
const basico = readFileSync(new URL('assets/basico.js', root), 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// Player visivel 200x200 no rodape da principal, nunca 1px invisivel.
ok(!/#music-bg\{[^}]*width:1px/.test(index), 'player principal nao e 1px');
ok(!/#music-bg\{[^}]*opacity:\.01/.test(index), 'player principal nao e invisivel');
ok(/#music-bg\{[^}]*width:200px[^}]*height:200px/.test(index),
  'player principal visivel 200x200 no rodape');
ok(/<button id="musica"[^>]*aria-pressed=/.test(index),
  'botao do rodape declara aria-pressed');
ok(/<button id="musica"[^>]*>🎵 Música<\/button>/.test(index),
  'botao do rodape diz Musica, nao so o emoji');

// Basico: monta no rodape, 1o toque chama ja (sem 1200 ms), musica
// nao depende de capas/random, botao pinta a preferencia guardada.
ok(basico.includes("bgMount: document.querySelector('footer')"),
  'musica da principal monta no rodape');
ok(!basico.includes('setTimeout(startBackground, 1200)'),
  '1o toque nao espera 1200 ms pra chamar a musica');
ok(basico.indexOf("import('./musica.js") < basico.indexOf("import('./capas.js"),
  'musica importa antes e separada das capas');
ok(!basico.includes('const [{ CAPAS }, { createMusic }'),
  'capas/random nao derrubam a musica no mesmo Promise.all');
ok(basico.includes("musicBtn.setAttribute('aria-pressed'"),
  'botao da principal pinta aria-pressed conforme a preferencia');

// setEnabled explicito (toque no botao) liga COM SOM mesmo se o
// player nasceu desligado/mudo: wantSound/interacted marcados.
function fakeEl() {
  return { id: '', style: {}, children: [], title: '',
    append(c) { this.children.push(c); },
    setAttribute() {} };
}
const listeners = {};
const calls = [];
let playerOpts = null;
const player = {
  unMute: () => calls.push('unMute'),
  setVolume: v => calls.push('volume' + v),
  playVideo: () => calls.push('play'),
  pauseVideo: () => calls.push('pause'),
  mute: () => calls.push('mute'),
  isMuted: () => false,
  getPlayerState: () => 1,
  getDuration: () => 300,
  setShuffle() {}, setLoop() {},
};
const win = {
  matchMedia: () => ({ matches: false }),
  navigator: {},
  location: { origin: 'https://example.invalid' },
  YT: { PlayerState: { PLAYING: 1, BUFFERING: 3, PAUSED: 2, CUED: 5, UNSTARTED: -1 },
    Player: function (id, opts) { playerOpts = opts; return player; } },
  addEventListener: (ev, fn) => { (listeners[ev] ||= []).push(fn); },
  removeEventListener: () => {},
  setTimeout: (fn) => { fn(); return 0; },
  setInterval: () => 1,
  clearInterval: () => {},
};
const doc = { createElement: () => fakeEl(), getElementById: () => null,
  querySelector: () => null, body: fakeEl(), head: fakeEl() };
const music = createMusic({ doc, win, rng: () => 0, enabled: false, consent: false });
ok(music.loaded === false, "desligada guardada nao carrega YouTube");
music.setEnabled(true, true); // toque explicito no botao do rodape
ok(music.loaded === true, 'toque no botao carrega o player');
ok(music.interacted === true, 'toque explicito marca interacao');
playerOpts.events.onReady({ target: { getIframe: () => fakeEl() } });
ok(calls.includes('unMute') && calls.includes('play'),
  'toque explicito desmuta e toca, nao liga mudo: ' + calls.join(','));
ok(!calls.includes('mute'), 'toque explicito nunca muta');

console.log(`musica-principal-rodape: ${n}/${n} ok`);
