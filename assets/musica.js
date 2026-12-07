// Música de fundo automática + player Spotify nos créditos, sem duplicar áudio.
//
// Fundo (principal, rolando sozinho): YouTube IFrame API com um dos
// últimos 3 álbuns Carnaval 2027 sorteado, shuffle, loop, faixa <2min
// pulada. Carrega já na abertura com autoplay MUDO (regra do Chrome:
// som sem interação é bloqueado; mudo sempre toca). A primeira
// interação natural (escolher tipo, botão, tecla) só DESMUTA —
// unMute+setVolume+playVideo síncrono no gesto, nunca recarregar
// playlist/cue (bug do botão vermelho no Android). PWA instalado na
// tela inicial (standalone) ou interação prévia: som direto.
//
// Spotify (playlist do Gustavo) incorporado no final da página, junto
// aos créditos depois do link Estatísticas: NÃO dá play sozinho nem
// na interação (senão duplicava com o fundo). Se a pessoa der play
// nele, o fundo pausa na hora (playback_update) e não volta sozinho.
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
// Reserva histórica: Deezer (21 álbuns reais, artista 298489131).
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

export function createMusic({ doc = document, win = window, rng = Math.random, mount = null, bgMount = null } = {}) {
  const standalone = !!win.matchMedia?.('(display-mode: standalone)')?.matches || win.navigator?.standalone === true;
  let interacted = standalone || !!win.__interacted;
  let spotifyPlaying = false, spotifyTookOver = false;

  // --- Fundo YouTube: bolha pequena no canto, sobre a cena, sem cobrir texto.
  const bg = doc.createElement('div'); bg.id = 'music-bg';
  bg.title = "Rubik's Cube Human Rights — música de fundo";
  (bgMount || doc.getElementById('app') || doc.body)?.append(bg);
  let ytPlayer = null, ytReady = false, ytPlaying = false, skips = 0;
  function unmuteYouTube() {
    if (!ytReady || !ytPlayer || spotifyTookOver) return;
    ytPlayer.unMute?.(); ytPlayer.setVolume?.(100); ytPlayer.playVideo();
  }
  function loadYouTube() {
    const holder = doc.createElement('div'); holder.id = 'music-bg-player';
    bg.append(holder);
    const initPlayer = () => {
      ytPlayer = new win.YT.Player('music-bg-player', {
        width: 128, height: 48,
        playerVars: { listType: 'playlist', list: pickPlaylist(rng), autoplay: 1,
          mute: interacted ? 0 : 1, playsinline: 1, rel: 0, controls: 0,
          disablekb: 1, enablejsapi: 1, origin: win.location?.origin },
        events: {
          onReady: () => {
            ytReady = true;
            ytPlayer.setShuffle?.(true); ytPlayer.setLoop?.(true);
            if (interacted) unmuteYouTube();
            else { ytPlayer.mute?.(); ytPlayer.playVideo(); }
            win.setTimeout?.(() => {
              if (!ytPlaying && !spotifyTookOver) {
                if (!interacted) ytPlayer.mute?.();
                ytPlayer.playVideo();
              }
            }, 2500);
          },
          onStateChange: e => {
            ytPlaying = e.data === win.YT.PlayerState.PLAYING;
            const d = ytPlayer?.getDuration?.() || 0;
            if (ytPlaying && d > 0 && d < MIN_TRACK_SECONDS && skips < 50) { skips++; ytPlayer.nextVideo(); }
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

  // --- Spotify nos créditos: incorporado, sem autoplay (não duplica).
  const box = doc.createElement('div'); box.id = 'music-box';
  (mount || doc.getElementById('dialogue') || doc.getElementById('app'))?.append(box);
  let controller = null, ready = false;
  function loadSpotify() {
    const holder = doc.createElement('div'); holder.id = 'music';
    holder.title = "Rubik's Cube Human Rights — Spotify";
    box.append(holder);
    const init = IFrameAPI => {
      IFrameAPI.createController(holder,
        { uri: `spotify:playlist:${SPOTIFY_PLAYLIST}`, width: '100%', height: 80 },
        c => {
          controller = c;
          c.addListener('ready', () => { ready = true; }); // sem play(): fundo é o YouTube
          c.addListener('playback_update', e => {
            spotifyPlaying = !e.data.isPaused;
            if (spotifyPlaying) {
              spotifyTookOver = true;
              ytPlayer?.pauseVideo?.();
            }
          });
        });
    };
    if (win.SpotifyIframeApi) return init(win.SpotifyIframeApi);
    const prev = win.onSpotifyIframeApiReady;
    win.onSpotifyIframeApiReady = api => { win.SpotifyIframeApi = api; prev?.(api); init(api); };
    const s = doc.createElement('script');
    s.src = 'https://open.spotify.com/embed/iframe-api/v1';
    doc.head.append(s);
  }

  const onInteract = () => { interacted = true; unmuteYouTube(); };
  for (const ev of ['pointerdown','touchstart','click','keydown','wheel','scroll'])
    win.addEventListener?.(ev, onInteract, { capture: true, passive: true });

  loadYouTube();
  loadSpotify();
  return { load: loadYouTube, playlist: SPOTIFY_PLAYLIST,
    get ready() { return ready; }, get playing() { return ytPlaying || spotifyPlaying; },
    get interacted() { return interacted; }, get fellBack() { return false; },
    get spotifyPlaying() { return spotifyPlaying; } };
}
