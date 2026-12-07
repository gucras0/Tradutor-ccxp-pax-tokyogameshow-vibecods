export const PLAYLISTS = [
  'OLAK5uy_mXbMQyDNyUSP-72ESQAX5FAA2FlO5fBEo', // Carnaval 2027 stingray first responders
  'OLAK5uy_mVBM5zKXIdI09c7vXqo_Rowvt45oLJoSI', // Carnaval 2027 DEFCON stingray
  'OLAK5uy_k28qjCC4zFdS9VVwLF751aZ5HzD_COLC8', // Carnaval 2027 social assistant
];
export const MIN_TRACK_SECONDS = 120;
// Sorteio a cada visita só entre os últimos 3 álbuns.
export function pickPlaylist(rng = Math.random) {
  return PLAYLISTS[Math.min(PLAYLISTS.length - 1, Math.floor(rng() * PLAYLISTS.length))];
}
// Reserva invisível: Deezer (21 álbuns reais, artista 298489131).
export const DEEZER_ARTIST_ID = 298489131; // Rubik's Cube Human Rights
export const DEEZER_ALBUMS = [
  1140508301, // CARNAVAL 2027 stingray first responders (2026-09-19)
  1125531792, // Carnaval 2027 DEFCON stingray (2026-09-14)
  1034471432, // Carnaval 2027 social assistant (2026-06-02)
  858394782, // Carnaval 2026 Vol. 5 neuralink (2025-10-04)
  839122462, // Carnaval 2026 Vol. 4 Marlboro (2025-09-21)
  839714812, // Carnaval 2026 Vol. 3 blindsight (2025-09-21)
  838465362, // Carnaval 2026 Vol. 2 (2025-09-20)
  838480382, // Carnaval 2026 Vol. 1 Civil War (2025-09-18)
  717795221, // Carnaval 2025 Vol. 1 Time paradoxes
  717798421, // Carnaval 2025 Vol. 2 Repeat Button
  698605201, // Carnaval 2024 Vol. 1
  760931381, // Hemp flower is the best medicine
  759738421, // The mysterious substance 47d
  753177791, // Roux method sub-60 cuber
  750886651, // Amargosa - Bahia - Brazil
  750888231, // La Grange - USA
  750889341, // Now you can be a brain in a jar!
  750886801, // São Paulo
  717796651, // Carnaval 2025 Vol. 3 Blink
  760946911, // District of columbia be sharp!
  755478531, // Use this as your ringtone
];
export const DEEZER_ROTATION = DEEZER_ALBUMS.slice(0, 3);
export function pickDeezerAlbum(rng = Math.random) {
  return DEEZER_ROTATION[Math.min(DEEZER_ROTATION.length - 1, Math.floor(rng() * DEEZER_ROTATION.length))];
}
export const deezerWidgetUrl = albumId => `https://widget.deezer.com/widget/dark/album/${albumId}?autoplay=true`;

// Player oficial do YouTube (IFrame API), últimos 3 álbuns sorteados,
// bolha discreta, sem botões nossos. Autoplay MUDO toca na abertura
// (permitido pelo Chrome); a primeira interação natural só DESMUTA:
// unMute + setVolume + playVideo — NUNCA loadPlaylist/cue/reload, que
// paravam o player e voltavam o botão vermelho (bug Android). PWA
// instalado na tela inicial: autoplay com som liberado, entra desmutado.
export function createMusic({ doc = document, win = window, rng = Math.random } = {}) {
  const playlist = pickPlaylist(rng);
  const box = doc.createElement('div'); box.id = 'music-box';
  doc.getElementById('app')?.prepend(box);
  const standalone = !!win.matchMedia?.('(display-mode: standalone)')?.matches || win.navigator?.standalone === true;
  let player = null, ready = false, playing = false, skips = 0;
  let interacted = standalone || !!win.__interacted;

  function skipShort() {
    const d = player?.getDuration?.() || 0;
    if (d > 0 && d < MIN_TRACK_SECONDS && skips < 50) { skips++; player.nextVideo(); }
    else if (d >= MIN_TRACK_SECONDS) skips = 0;
  }
  // Só desmuta. Nada de recarregar a playlist: isso parava o player.
  function unmute() {
    if (!ready || !player) return;
    player.unMute?.(); player.setVolume?.(100); player.playVideo();
  }
  function load() {
    if (player) return;
    const holder = doc.createElement('div'); holder.id = 'music';
    holder.title = "Rubik's Cube Human Rights — Carnaval 2027";
    box.append(holder);
    const initPlayer = () => {
      player = new win.YT.Player('music', {
        width: 144, height: 54,
        playerVars: { listType: 'playlist', list: playlist, autoplay: 1,
          mute: interacted ? 0 : 1, playsinline: 1, rel: 0, controls: 0,
          disablekb: 1, enablejsapi: 1, origin: win.location?.origin },
        events: {
          onReady: () => {
            ready = true;
            player.setShuffle?.(true); player.setLoop?.(true);
            if (interacted) unmute();
            else { player.mute?.(); player.playVideo(); } // mudo tocando
          },
          onStateChange: e => {
            playing = e.data === win.YT.PlayerState.PLAYING;
            if (playing) skipShort();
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
  // Qualquer interação natural desmuta síncrono, sem botão de música.
  // Listeners no window (capture) sobrevivem a qualquer render.
  const onInteract = () => { interacted = true; unmute(); };
  for (const ev of ['pointerdown','touchstart','click','keydown','wheel','scroll'])
    win.addEventListener?.(ev, onInteract, { capture: true, passive: true });
  load(); // já tocando mudo na abertura, sem precisar de toque
  return { load, playlist,
    get player() { return player; }, get ready() { return ready; },
    get playing() { return playing; }, get interacted() { return interacted; } };
}
