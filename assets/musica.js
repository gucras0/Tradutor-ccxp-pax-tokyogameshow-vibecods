// Música da banda: playlist Spotify do Gustavo no embed oficial
// (IFrame API), no final da página junto aos créditos (depois do
// link Estatísticas), sem botões nossos e sem cobrir texto. Primeira interação
// natural chama play() síncrono no gesto. Ressalva: deslogado toca
// prévia de 30s por faixa; logado Premium, inteiro. Se a API do
// Spotify não responder em 10s, reserva YouTube (autoplay mudo na
// abertura, toque só desmuta: unMute+setVolume+playVideo, nunca
// recarregar playlist — bug do botão vermelho no Android).
export const SPOTIFY_PLAYLIST = '4FcsvqnYYddP4p4T5T4K4C'; // RUBIK'S CUBE HUMAN RIGHTS
export const spotifyEmbedUrl = id => `https://open.spotify.com/embed/playlist/${id}?utm_source=generator&theme=0`;
export const PLAYLISTS = [
  'OLAK5uy_mXbMQyDNyUSP-72ESQAX5FAA2FlO5fBEo', // Carnaval 2027 stingray first responders
  'OLAK5uy_mVBM5zKXIdI09c7vXqo_Rowvt45oLJoSI', // Carnaval 2027 DEFCON stingray
  'OLAK5uy_k28qjCC4zFdS9VVwLF751aZ5HzD_COLC8', // Carnaval 2027 social assistant
];
export const MIN_TRACK_SECONDS = 120;
export function pickPlaylist(rng = Math.random) {
  return PLAYLISTS[Math.min(PLAYLISTS.length - 1, Math.floor(rng() * PLAYLISTS.length))];
}
// Reserva: Deezer (21 álbuns reais, artista 298489131).
export const DEEZER_ARTIST_ID = 298489131;
export const DEEZER_ALBUMS = [
  1140508301, 1125531792, 1034471432, 858394782, 839122462, 839714812,
  838465362, 838480382, 717795221, 717798421, 698605201, 760931381,
  759738421, 753177791, 750886651, 750888231, 750889341, 750886801,
  717796651, 760946911, 755478531,
];
export const DEEZER_ROTATION = DEEZER_ALBUMS.slice(0, 3);
export function pickDeezerAlbum(rng = Math.random) {
  return DEEZER_ROTATION[Math.min(DEEZER_ROTATION.length - 1, Math.floor(rng() * DEEZER_ROTATION.length))];
}
export const deezerWidgetUrl = albumId => `https://widget.deezer.com/widget/dark/album/${albumId}?autoplay=true`;

export function createMusic({ doc = document, win = window, rng = Math.random, mount = null } = {}) {
  const box = doc.createElement('div'); box.id = 'music-box';
  // Final da página, junto aos créditos: app.js cria a música depois
  // do parágrafo de créditos (que termina no link Estatísticas).
  (mount || doc.getElementById('dialogue') || doc.getElementById('app'))?.append(box);
  const standalone = !!win.matchMedia?.('(display-mode: standalone)')?.matches || win.navigator?.standalone === true;
  let interacted = standalone || !!win.__interacted;
  let controller = null, ready = false, playing = false, fellBack = false;

  // Principal: Spotify embed API, playlist do Gustavo.
  function loadSpotify() {
    const holder = doc.createElement('div'); holder.id = 'music';
    holder.title = "Rubik's Cube Human Rights — Spotify";
    box.append(holder);
    const init = IFrameAPI => {
      IFrameAPI.createController(holder,
        { uri: `spotify:playlist:${SPOTIFY_PLAYLIST}`, width: '100%', height: 80 },
        c => {
          controller = c;
          c.addListener('ready', () => { ready = true; c.play(); }); // autoplay máximo: PWA instalado/interação prévia toca; navegador comum pode segurar até a 1ª interação, que chama play() de novo no gesto
          c.addListener('playback_update', e => { playing = !e.data.isPaused; });
        });
    };
    if (win.SpotifyIframeApi) return init(win.SpotifyIframeApi);
    const prev = win.onSpotifyIframeApiReady;
    win.onSpotifyIframeApiReady = api => { win.SpotifyIframeApi = api; prev?.(api); init(api); };
    const s = doc.createElement('script');
    s.src = 'https://open.spotify.com/embed/iframe-api/v1';
    s.addEventListener?.('error', loadYouTube);
    doc.head.append(s);
    win.setTimeout?.(() => { if (!ready) loadYouTube(); }, 10000);
  }
  // Reserva YouTube: mudo tocando, toque só desmuta.
  let ytPlayer = null, ytReady = false, skips = 0;
  function loadYouTube() {
    if (fellBack) return; fellBack = true;
    box.replaceChildren?.();
    const holder = doc.createElement('div'); holder.id = 'music';
    box.append(holder);
    const initPlayer = () => {
      ytPlayer = new win.YT.Player('music', {
        width: 144, height: 54,
        playerVars: { listType: 'playlist', list: pickPlaylist(rng), autoplay: 1,
          mute: interacted ? 0 : 1, playsinline: 1, rel: 0, controls: 0,
          disablekb: 1, enablejsapi: 1, origin: win.location?.origin },
        events: {
          onReady: () => {
            ytReady = true;
            ytPlayer.setShuffle?.(true); ytPlayer.setLoop?.(true);
            if (interacted) unmuteYouTube();
            else { ytPlayer.mute?.(); ytPlayer.playVideo(); }
          },
          onStateChange: e => {
            playing = e.data === win.YT.PlayerState.PLAYING;
            const d = ytPlayer?.getDuration?.() || 0;
            if (playing && d > 0 && d < MIN_TRACK_SECONDS && skips < 50) { skips++; ytPlayer.nextVideo(); }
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
  function unmuteYouTube() {
    if (!ytReady || !ytPlayer) return;
    ytPlayer.unMute?.(); ytPlayer.setVolume?.(100); ytPlayer.playVideo();
  }
  // Qualquer interação natural: Spotify play() / YouTube desmuta,
  // síncrono no gesto, sem botão de música. Sobrevive a render.
  const onInteract = () => {
    interacted = true;
    if (fellBack) unmuteYouTube();
    else controller?.play?.();
  };
  for (const ev of ['pointerdown','touchstart','click','keydown','wheel','scroll'])
    win.addEventListener?.(ev, onInteract, { capture: true, passive: true });
  loadSpotify();
  return { load: loadSpotify, playlist: SPOTIFY_PLAYLIST,
    get ready() { return ready; }, get playing() { return playing; },
    get interacted() { return interacted; }, get fellBack() { return fellBack; } };
}
