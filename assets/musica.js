// Música de fundo: UM player só (YouTube IFrame API), um dos últimos
// 3 álbuns Carnaval 2027 sorteado, shuffle/loop, faixa <2min pulada.
// Autoplay mudo na abertura em player visível 200x200 no rodapé
// persistente (menor que isso o YouTube pausa); primeira interação
// só desmuta (unMute+setVolume+playVideo, nunca recarrega playlist),
// repetindo até confirmar isMuted()===false tocando. Watchdog
// permanente: se pausar a qualquer hora, retoma (mudo antes do
// clique, com som depois). PWA instalado: som direto. Spotify é só
// link nos créditos — segundo player quebrava o autoplay.
import { randomFloatSync, primeRandomOrg } from './aleatorio-random-org.js?v=1.1.477';
export const SPOTIFY_PLAYLIST_URL = 'https://open.spotify.com/playlist/4FcsvqnYYddP4p4T5T4K4C';
export const PLAYLISTS = [
  'OLAK5uy_mXbMQyDNyUSP-72ESQAX5FAA2FlO5fBEo', // Carnaval 2027 stingray first responders
  'OLAK5uy_mVBM5zKXIdI09c7vXqo_Rowvt45oLJoSI', // Carnaval 2027 DEFCON stingray
  'OLAK5uy_k28qjCC4zFdS9VVwLF751aZ5HzD_COLC8', // Carnaval 2027 social assistant
];
export const MIN_TRACK_SECONDS = 120;
export function pickPlaylist(rng = randomFloatSync) {
  return PLAYLISTS[Math.min(PLAYLISTS.length - 1, Math.floor(rng() * PLAYLISTS.length))];
}
export function createMusic({ doc = document, win = window, rng = randomFloatSync, bgMount = null, enabled: startEnabled = true, consent: startConsent = false } = {}) {
  primeRandomOrg().catch(() => {}); // lote random.org p/ sorteio da playlist; reserva crypto nomeada
  const standalone = !!win.matchMedia?.('(display-mode: standalone)')?.matches || win.navigator?.standalone === true;
  let interacted = standalone || !!win.__interacted;

  const bg = doc.createElement('div'); bg.id = 'music-bg';
  bg.style.pointerEvents = 'none'; // toque passa à página: só desmuta, nunca pausa o player
  bg.title = "Rubik's Cube Human Rights — música de fundo";
  (bgMount || doc.getElementById('credits-end') || doc.body)?.append(bg); // rodapé persistente fora do diálogo re-renderizado
  let player = null, ready = false, playing = false, skips = 0, loaded = false;
  let wantSound = interacted, soundOn = false, watchdog = null, enabled = startEnabled !== false, playlist = null;
  // Decisão do Gustavo (16/12/2026): música sempre funcionando —
  // carrega na abertura (muda, som no 1º toque), sem opt-in.
  // YouTube é serviço não-livre, nomeado em licencas-js.html;
  // só não carrega se a pessoa desligar no botão.
  let consent = true;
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
  function ensurePlaying() { // nunca fica pausado (se ligada): mudo antes do clique, som depois
    if (!enabled || !ready || !player) return;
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
      player = new win.YT.Player('music-bg-player', { host: 'https://www.youtube-nocookie.com',
        width: 200, height: 200,
        playerVars: { listType: 'playlist', list: (playlist = pickPlaylist(rng)), autoplay: 1,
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
  const onInteract = () => { if (!enabled) return; interacted = true; wantSound = true; consent = true; load(); unmute(); startWatchdog(); };
  for (const ev of ['pointerdown','keydown','click'])
    win.addEventListener?.(ev, onInteract, { capture: true, passive: true });

  if (enabled) load(); // sempre funcionando na abertura; desligada no botão: nunca carrega
  function status() { // foto medida p/ plugin de teste; campo sem leitura sai nomeado
    const st = player?.getPlayerState?.();
    const nomes = { [-1]:'unstarted', 0:'ended', 1:'playing', 2:'paused', 3:'buffering', 5:'cued' };
    playing = st === win.YT?.PlayerState?.PLAYING;
    return { enabled, loaded, ready, playing, soundOn, interacted, consent,
      watchdogAtivo: !!watchdog, playlist: playlist || 'nao-escolhida-ainda',
      playerState: ready ? (nomes[st] || 'nao-medido') : 'nao-carregado',
      muted: ready && player?.isMuted ? player.isMuted() : 'nao-medido',
      duration: ready && player?.getDuration ? (player.getDuration() || 'nao-medido') : 'nao-medido' };
  }
  return { load, status, setEnabled(on, explicit = false) { enabled = !!on; if (!enabled) { try { player?.pauseVideo?.(); } catch {} if (watchdog) { win.clearInterval?.(watchdog); watchdog = null; } } else { consent = true; load(); startWatchdog(); ensurePlaying(); } }, get enabled() { return enabled; }, get consent() { return consent; }, get loaded() { return loaded; },
    get ready() { return ready; }, get playing() { return playing; },
    get interacted() { return interacted; }, get soundOn() { return soundOn; } };
}
