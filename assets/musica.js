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
  const controls = doc.createElement('div'); controls.className = 'music-controls';
  const playBtn = doc.createElement('button'); playBtn.type = 'button'; playBtn.textContent = '▶ Música';
  playBtn.setAttribute('aria-label', 'Tocar ou pausar a música da banda');
  const nextBtn = doc.createElement('button'); nextBtn.type = 'button'; nextBtn.textContent = '⏭';
  nextBtn.setAttribute('aria-label', 'Próxima faixa');
  controls.append(playBtn, nextBtn);
  box.append(holder, controls);
  doc.getElementById('app')?.prepend(box);

  let player = null, loading = false, playing = false, skips = 0;
  function skipShort() {
    const d = player?.getDuration?.() || 0;
    if (d > 0 && d < MIN_TRACK_SECONDS && skips < 50) { skips++; player.nextVideo(); return true; }
    if (d >= MIN_TRACK_SECONDS) skips = 0;
    return false;
  }
  function initPlayer() {
    player = new win.YT.Player('music', {
      width: 132, height: 74,
      playerVars: { listType: 'playlist', list: PLAYLISTS[0], autoplay: 1, playsinline: 1, rel: 0 },
      events: {
        onReady: e => { e.target.playVideo(); },
        onStateChange: e => {
          playing = e.data === win.YT.PlayerState.PLAYING;
          playBtn.textContent = playing ? '⏸ Música' : '▶ Música';
          if (playing) skipShort();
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
  playBtn.onclick = () => {
    if (!player) return load();
    playing ? player.pauseVideo() : player.playVideo();
  };
  nextBtn.onclick = () => { if (!player) return load(); player.nextVideo(); };
  win.addEventListener?.('pointerdown', load, { once: true });
  return { load, get player() { return player; } };
}
