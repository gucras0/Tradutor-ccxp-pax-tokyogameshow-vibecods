// Música da banda via widget oficial do Deezer (álbum sorteado entre os últimos 3),
// discreto, sem botões nossos de pausar/play: só a música rolando.
// Lazy: o iframe só carrega no primeiro toque (autoplay com som exige
// gesto). Ressalva honesta: no celular, o widget do Deezer toca prévia
// de 30s por faixa para quem não está logado (regra do Deezer); logado
// no Deezer, toca inteiro. Se o widget não carregar, cai para o player
// oficial do YouTube (reserva), pulando faixa <2min (sem royalties).
export const DEEZER_ARTIST_ID = 298489131; // Rubik's Cube Human Rights
// Os 21 álbuns reais no Deezer (conferidos na API pública do Deezer).
// O widget não embaralha: o site sorteia um álbum a cada visita.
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
// Rodízio aleatório só entre os últimos 3 álbuns.
export const DEEZER_ROTATION = DEEZER_ALBUMS.slice(0, 3);
export function pickDeezerAlbum(rng = Math.random) {
  return DEEZER_ROTATION[Math.min(DEEZER_ROTATION.length - 1, Math.floor(rng() * DEEZER_ROTATION.length))];
}
export const deezerWidgetUrl = albumId => `https://widget.deezer.com/widget/dark/album/${albumId}?autoplay=true`;
export const PLAYLISTS = [
  'OLAK5uy_mXbMQyDNyUSP-72ESQAX5FAA2FlO5fBEo', // Carnaval 2027 stingray
  'OLAK5uy_mVBM5zKXIdI09c7vXqo_Rowvt45oLJoSI', // DEFCON stingray
  'OLAK5uy_k28qjCC4zFdS9VVwLF751aZ5HzD_COLC8', // social assistant
];
export const MIN_TRACK_SECONDS = 120;

export function createMusic({ doc = document, win = window, rng = Math.random } = {}) {
  const albumId = pickDeezerAlbum(rng); // sorteio a cada visita
  const box = doc.createElement('div'); box.id = 'music-box';
  doc.getElementById('app')?.prepend(box);
  let frame = null, player = null, loading = false, ready = false, playing = false, skips = 0, wantPlay = false, fellBack = false;

  function skipShort() {
    const d = player?.getDuration?.() || 0;
    if (d > 0 && d < MIN_TRACK_SECONDS && skips < 50) { skips++; player.nextVideo(); return true; }
    if (d >= MIN_TRACK_SECONDS) skips = 0;
    return false;
  }
  function apply() { if (ready && player) { if (wantPlay) player.playVideo(); else player.pauseVideo(); } }
  // Reserva: YouTube IFrame API oficial, player mínimo sem controles.
  function loadYouTube() {
    if (fellBack) return; fellBack = true;
    frame?.remove?.();
    const holder = doc.createElement('div'); holder.id = 'music';
    holder.title = "Rubik's Cube Human Rights — Carnaval 2027";
    box.append(holder);
    const initPlayer = () => {
      player = new win.YT.Player('music', {
        width: 260, height: 92,
        playerVars: { listType: 'playlist', list: PLAYLISTS[0], autoplay: 0, playsinline: 1, rel: 0, controls: 0, disablekb: 1 },
        events: {
          onReady: () => { ready = true; apply(); },
          onStateChange: e => {
            playing = e.data === win.YT.PlayerState.PLAYING;
            if (playing) { wantPlay = true; skipShort(); }
            if (e.data === win.YT.PlayerState.PAUSED) wantPlay = false;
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
  function load() {
    if (frame || loading) return; loading = true;
    frame = doc.createElement('iframe');
    frame.id = 'music';
    frame.title = "Rubik's Cube Human Rights — Deezer";
    frame.allow = 'autoplay; encrypted-media';
    frame.setAttribute?.('allowtransparency', 'true');
    let loaded = false;
    frame.addEventListener?.('load', () => { loaded = true; playing = true; });
    frame.addEventListener?.('error', loadYouTube);
    frame.src = deezerWidgetUrl(albumId);
    box.append(frame);
    // Sem carregar em 10s: reserva YouTube (música não fica muda).
    win.setTimeout?.(() => { if (!loaded) loadYouTube(); }, 10000);
  }
  function toggleMusic() { wantPlay = !wantPlay; if (!frame && !player) load(); else apply(); }
  const startOnTouch = e => {
    if (box.contains?.(e.target)) return;
    if (!wantPlay && !frame && !player) { wantPlay = true; load(); }
  };
  win.addEventListener?.('pointerdown', startOnTouch, { once: true });
  return { load, toggle: toggleMusic, get player() { return player; }, get frame() { return frame; }, get wantPlay() { return wantPlay; }, get playing() { return playing; }, get fellBack() { return fellBack; }, get albumId() { return albumId; } };
}
