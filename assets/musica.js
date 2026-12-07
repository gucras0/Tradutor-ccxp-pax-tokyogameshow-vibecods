// Música de fundo: UM player só.
//
// YouTube IFrame API com um dos últimos 3 álbuns Carnaval 2027
// sorteado, shuffle, loop, faixa <2min pulada. Autoplay MUDO já na
// abertura (regra do Chrome: som sem interação é bloqueado; mudo
// sempre toca). A primeira interação natural (escolher tipo, botão,
// tecla) só DESMUTA — unMute+setVolume(100)+playVideo síncrono no
// gesto, nunca recarregar playlist/cue (bug do botão vermelho).
// PWA instalado na tela inicial (standalone): som direto.
//
// Sem som (07/12): desmutar antes de o player estar TOCANDO era
// revertido pelo mute:1, e a trava "uma vez só" impedia retry —
// resultado: rolando mudo para sempre. Correção: só confirma o
// desmutar quando isMuted()===false tocando; até lá, cada clique
// tenta de novo síncrono, o watchdog retenta e, se algo pausar
// (estado PAUSED depois de querer som), playVideo retoma. Player
// carrega já na abertura (não no idle) para estar pronto no clique.
//
// Pausou logo que abriu (07/12): player 165x135 nos créditos é
// pequeno demais p/ autoplay do YouTube (mínimo visível 200x200) e
// o watchdog DESLIGAVA ao ver PLAYING mudo — pausa seguinte (Chrome/
// YouTube, anúncio, fora de foco) ficava sem ninguém retomar.
// Correção: player 200x200 visível no rodapé persistente, allow=
// autoplay no iframe, watchdog PERMANENTE conferindo getPlayerState
// e playVideo (mudo antes do clique, com som depois) sempre que não
// estiver PLAYING/BUFFERING; PAUSED/CUED/UNSTARTED retoma na hora.
//
// Sem segundo player: o Spotify dos créditos virou só link (app.js).
export const SPOTIFY_PLAYLIST_URL = 'https://open.spotify.com/playlist/4FcsvqnYYddP4p4T5T4K4C';
export const PLAYLISTS = [
  'OLAK5uy_mXbMQyDNyUSP-72ESQAX5FAA2FlO5fBEo', // Carnaval 2027 stingray first responders
  'OLAK5uy_mVBM5zKXIdI09c7vXqo_Rowvt45oLJoSI', // Carnaval 2027 DEFCON stingray
  'OLAK5uy_k28qjCC4zFdS9VVwLF751aZ5HzD_COLC8', // Carnaval 2027 social assistant
];
export const MIN_TRACK_SECONDS = 120;
export function pickPlaylist(rng = Math.random) {
  return PLAYLISTS[Math.min(PLAYLISTS.length - 1, Math.floor(rng() * PLAYLISTS.length))];
}
export function createMusic({ doc = document, win = window, rng = Math.random, bgMount = null } = {}) {
  const standalone = !!win.matchMedia?.('(display-mode: standalone)')?.matches || win.navigator?.standalone === true;
  let interacted = standalone || !!win.__interacted;

  const bg = doc.createElement('div'); bg.id = 'music-bg';
  bg.style.pointerEvents = 'none'; // toque passa à página: só desmuta, nunca pausa o player
  bg.title = "Rubik's Cube Human Rights — música de fundo";
  (bgMount || doc.getElementById('credits-end') || doc.body)?.append(bg); // rodapé persistente fora do diálogo re-renderizado
  let player = null, ready = false, playing = false, skips = 0, loaded = false;
  let wantSound = interacted, soundOn = false, watchdog = null;
  function confirmSound() {
    if (soundOn || !wantSound || !ready || !player) return;
    if (playing && player.isMuted?.() === false) {
      soundOn = true;
      for (const ev of ['pointerdown','keydown','click'])
        win.removeEventListener?.(ev, onInteract, { capture: true });
      // watchdog segue: se pausar depois, retoma com som
    }
  }
  function unmute() { // síncrono no gesto; repete até confirmar som tocando
    if (!ready || !player) return; // mesmo com som confirmado, retoma se pausar
    player.unMute?.(); player.setVolume?.(100); player.playVideo();
    win.setTimeout?.(confirmSound, 400);
    win.setTimeout?.(confirmSound, 1200);
  }
  function ensurePlaying() { // nunca fica pausado: mudo antes do clique, som depois
    if (!ready || !player) return;
    const st = player.getPlayerState?.();
    playing = st === win.YT?.PlayerState?.PLAYING;
    if (playing || st === win.YT?.PlayerState?.BUFFERING) { confirmSound(); return; }
    if (wantSound) unmute();
    else { player.mute?.(); player.playVideo(); }
  }
  function startWatchdog() { // permanente: pausa a qualquer hora retoma
    if (watchdog) return;
    watchdog = win.setInterval?.(ensurePlaying, 1000);
  }
  function load() {
    if (loaded) return; loaded = true;
    const holder = doc.createElement('div'); holder.id = 'music-bg-player';
    holder.style.pointerEvents = 'none';
    bg.append(holder);
    const initPlayer = () => {
      player = new win.YT.Player('music-bg-player', {
        width: 200, height: 200,
        playerVars: { listType: 'playlist', list: pickPlaylist(rng), autoplay: 1,
          mute: interacted ? 0 : 1, playsinline: 1, rel: 0, controls: 0,
          disablekb: 1, enablejsapi: 1, origin: win.location?.origin },
        events: {
          onReady: e => {
            ready = true;
            const fr = e?.target?.getIframe?.(); if (fr) { fr.style.pointerEvents = 'none'; fr.setAttribute?.('allow','autoplay; encrypted-media; picture-in-picture'); fr.setAttribute?.('playsinline',''); }
            player.setShuffle?.(true); player.setLoop?.(true);
            if (wantSound) unmute();
            else { player.mute?.(); player.playVideo(); }
            startWatchdog();
          },
          onStateChange: e => {
            playing = e.data === win.YT.PlayerState.PLAYING;
            const d = player?.getDuration?.() || 0;
            if (playing && d > 0 && d < MIN_TRACK_SECONDS && skips < 50) { skips++; player.nextVideo(); return; }
            if (playing && wantSound && !soundOn) unmute(); // desmutar só pega tocando
            if ([win.YT.PlayerState.PAUSED, win.YT.PlayerState.CUED, win.YT.PlayerState.UNSTARTED].includes(e.data)) win.setTimeout?.(ensurePlaying, 300); // pausou: retoma (mudo ou com som)
            confirmSound();
          },
        },
      });
    };
    if (win.YT?.Player) return initPlayer();
    const prev = win.onYouTubeIframeAPIReady;
    win.onYouTubeIframeAPIReady = () => { prev?.(); initPlayer(); };
    const s = doc.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    doc.head.append(s);
  }

  // Qualquer clique/tecla: primeiro desmuta; se não confirmar, o
  // próximo clique tenta de novo. Confirmado o som, listeners saem e
  // clique nenhum pausa/troca/move a música.
  const onInteract = () => { interacted = true; wantSound = true; unmute(); startWatchdog(); };
  for (const ev of ['pointerdown','keydown','click'])
    win.addEventListener?.(ev, onInteract, { capture: true, passive: true });

  load(); // já na abertura: pronto antes do primeiro clique
  return { load,
    get ready() { return ready; }, get playing() { return playing; },
    get interacted() { return interacted; }, get soundOn() { return soundOn; } };
}
