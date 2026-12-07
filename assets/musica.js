// Música da banda via player oficial do YouTube (IFrame API), últimos
// álbuns Carnaval 2027, discreto, sem botões nossos de pausar/play: só a
// música rolando. O player pré-carrega (mudo) quando o app abre e o
// play com som roda SÍNCRONO no toque: carregar a API no toque e chamar
// playVideo() segundos depois, fora do gesto, é bloqueado pelo Android
// (autoplay com som exige gesto) — foi o "música não funciona".
// Faixa com menos de 2 minutos é pulada (sem royalties).
// O Deezer ficou só como reserva invisível: se a API do YouTube não
// carregar em 10s, entra o widget oficial do Deezer (prévia de 30s por
// faixa no celular para quem não está logado — regra do Deezer).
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

export function createMusic({ doc = document, win = window, rng = Math.random } = {}) {
  const playlist = pickPlaylist(rng); // álbum sorteado a cada visita
  const box = doc.createElement('div'); box.id = 'music-box';
  doc.getElementById('app')?.prepend(box);
  let frame = null, player = null, loading = false, ready = false, playing = false, skips = 0, wantPlay = true, fellBack = false, mutedAutoplay = false;

  function skipShort() {
    const d = player?.getDuration?.() || 0;
    if (d > 0 && d < MIN_TRACK_SECONDS && skips < 50) { skips++; player.nextVideo(); return true; }
    if (d >= MIN_TRACK_SECONDS) skips = 0;
    return false;
  }
  function apply() {
    if (!ready || !player) return;
    if (wantPlay) { player.unMute?.(); player.setVolume?.(100); player.playVideo(); }
    else player.pauseVideo();
  }
  // Reserva invisível: widget oficial do Deezer, só se o YouTube falhar.
  function loadDeezer() {
    if (fellBack || ready) return; fellBack = true;
    box.replaceChildren?.();
    frame = doc.createElement('iframe');
    frame.id = 'music';
    frame.title = "Rubik's Cube Human Rights — Deezer";
    frame.allow = 'autoplay; encrypted-media';
    frame.setAttribute?.('allowtransparency', 'true');
    frame.addEventListener?.('load', () => { playing = true; });
    frame.src = deezerWidgetUrl(pickDeezerAlbum(rng));
    box.append(frame);
  }
  // Principal: YouTube IFrame API oficial, player mínimo sem controles.
  function load() {
    if (player || loading) return; loading = true;
    const holder = doc.createElement('div'); holder.id = 'music';
    holder.title = "Rubik's Cube Human Rights — Carnaval 2027";
    box.append(holder);
    const initPlayer = () => {
      player = new win.YT.Player('music', {
        width: 144, height: 54,
        playerVars: { listType: 'playlist', list: playlist, autoplay: 1, mute: 0, playsinline: 1, rel: 0, controls: 0, disablekb: 1, enablejsapi: 1, origin: win.location?.origin },
        events: {
          onReady: () => {
            ready = true;
            player.setShuffle?.(true); // aleatório dentro do álbum
            player.setLoop?.(true);
            // Autoplay máximo permitido: tenta com som já na abertura
            // (loadPlaylist, não cue). Se o navegador bloquear, o
            // watchdog abaixo toca mudo e a 1ª interação desmuta.
            player.loadPlaylist?.({ list: playlist, listType: 'playlist', index: 0 });
            apply();
            win.setTimeout?.(() => {
              if (!playing && ready && player) { mutedAutoplay = true; player.mute?.(); player.playVideo(); }
            }, 2500);
          },
          onStateChange: e => {
            playing = e.data === win.YT.PlayerState.PLAYING;
            if (playing) { wantPlay = true; skipShort(); }
            // PAUSED não cancela wantPlay: autoplay bloqueado emite
            // PAUSED e o próximo toque tenta de novo (retry no gesto).
          },
          onError: loadDeezer,
        },
      });
    };
    if (win.YT?.Player) return initPlayer();
    const prev = win.onYouTubeIframeAPIReady;
    win.onYouTubeIframeAPIReady = () => { prev?.(); initPlayer(); };
    const s = doc.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.addEventListener?.('error', loadDeezer);
    doc.head.append(s);
    // API não carregou em 10s: reserva Deezer (música não fica muda).
    win.setTimeout?.(() => { if (!ready && !player) loadDeezer(); }, 20000);
  }
  function toggleMusic() { wantPlay = !wantPlay; if (!player && !frame) load(); else apply(); }
  const startOnTouch = e => {
    if (box.contains?.(e.target)) return;
    if (fellBack) return;
    if (playing && !mutedAutoplay) return;
    wantPlay = true; mutedAutoplay = false; // 1ª interação desmuta
    if (!player && !frame) load(); else apply(); // play síncrono no gesto
  };
  // Sem {once:true}: se o primeiro play for bloqueado, o próximo toque
  // tenta de novo até PLAYING confirmar.
  win.addEventListener?.('pointerdown', startOnTouch);
  win.addEventListener?.('keydown', startOnTouch);
  // Carrega já na abertura com autoplay (sem precisar de toque).
  load();
  return { load, toggle: toggleMusic, get player() { return player; }, get frame() { return frame; }, get wantPlay() { return wantPlay; }, get playing() { return playing; }, get fellBack() { return fellBack; }, get playlist() { return playlist; } };
}
