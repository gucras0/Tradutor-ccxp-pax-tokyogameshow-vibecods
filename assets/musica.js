// Música da banda via YouTube IFrame API oficial (não existe plugin
// oficial do YouTube Music para embutir). Player visível e discreto,
// play/pause/próxima, lazy: a API só carrega no primeiro toque/clique.
// Faixa com menos de 2 minutos é pulada (não rende royalties), usando a
// duração informada pela própria API.
export const PLAYLISTS = [
  'OLAK5uy_mXbMQyDNyUSP-72ESQAX5FAA2FlO5fBEo', // Carnaval 2027 stingray
  'OLAK5uy_mVBM5zKXIdI09c7vXqo_Rowvt45oLJoSI', // DEFCON stingray
  'OLAK5uy_k28qjCC4zFdS9VVwLF751aZ5HzD_COLC8', // social assistant
];
export const MIN_TRACK_SECONDS = 120;

export function createMusic({ doc = document, win = window } = {}) {
  const box = doc.createElement('div'); box.id = 'music-box';
  const holder = doc.createElement('div'); holder.id = 'music';
  holder.title = "Rubik's Cube Human Rights — Carnaval 2027";
  // Sem botões de pausar/play/próxima: só a música rolando, player
  // mínimo e discreto. Pular faixa <2min continua interno.
  box.append(holder);
  doc.getElementById('app')?.prepend(box);

  let player = null, loading = false, ready = false, playing = false, skips = 0;
  // Sem controles: wantPlay só marca que o primeiro toque já pediu
  // música, para aplicar quando a API ficar pronta.
  let wantPlay = false;
  function paint() { /* sem controles visíveis */ }
  function skipShort() {
    const d = player?.getDuration?.() || 0;
    if (d > 0 && d < MIN_TRACK_SECONDS && skips < 50) { skips++; player.nextVideo(); return true; }
    if (d >= MIN_TRACK_SECONDS) skips = 0;
    return false;
  }
  function apply() {
    if (!ready || !player) return;
    if (wantPlay) player.playVideo(); else player.pauseVideo();
  }
  function initPlayer() {
    player = new win.YT.Player('music', {
      width: 96, height: 54,
      playerVars: { listType: 'playlist', list: PLAYLISTS[0], autoplay: 0, playsinline: 1, rel: 0, controls: 0, disablekb: 1 },
      events: {
        onReady: () => { ready = true; apply(); },
        onStateChange: e => {
          playing = e.data === win.YT.PlayerState.PLAYING;
          if (playing) { wantPlay = true; skipShort(); }
          if (e.data === win.YT.PlayerState.PAUSED) wantPlay = false;
          paint();
        },
      },
    });
  }
  function load() {
    if (player || loading) return; loading = true;
    if (win.YT?.Player) return initPlayer();
    const prev = win.onYouTubeIframeAPIReady;
    win.onYouTubeIframeAPIReady = () => { prev?.(); initPlayer(); };
    const s = doc.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    doc.head.append(s);
  }
  function toggleMusic() {
    wantPlay = !wantPlay;
    paint();
    if (!player) load(); else apply();
  }
  // Primeiro toque começa a música (autoplay com som exige gesto).
  const startOnTouch = e => {
    if (box.contains?.(e.target)) return;
    if (!wantPlay && !player) { wantPlay = true; paint(); load(); }
  };
  win.addEventListener?.('pointerdown', startOnTouch, { once: true });
  paint();
  return { load, toggle: toggleMusic, get player() { return player; }, get wantPlay() { return wantPlay; }, get playing() { return playing; } };
}
