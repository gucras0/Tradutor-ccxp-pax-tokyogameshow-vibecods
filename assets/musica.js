// Música de fundo: UM player só (YouTube IFrame API), um dos últimos
// 3 álbuns Carnaval 2027 sorteado, shuffle/loop, faixa <2min pulada.
// Autoplay mudo na abertura em player visível 200x200 no rodapé
// persistente (menor que isso o YouTube pausa); primeira interação
// só desmuta (unMute+setVolume+playVideo, nunca recarrega playlist),
// repetindo até confirmar isMuted()===false tocando. Watchdog
// permanente: se pausar a qualquer hora, retoma (mudo antes do
// clique, com som depois). PWA instalado: som direto. Spotify é só
// link nos créditos — segundo player quebrava o autoplay.
import { randomFloatSync, primeRandomOrg } from './aleatorio-random-org.js?v=1.2.175';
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
  const standalone = !!win.matchMedia?.('(display-mode: standalone)')?.matches || win.navigator?.standalone === true;
  let interacted = standalone || !!win.__interacted;

  const bg = doc.createElement('div'); bg.id = 'music-bg';
  bg.style.pointerEvents = 'none'; // toque passa à página: só desmuta, nunca pausa o player
  bg.title = "Rubik's Cube Human Rights — música de fundo";
  (bgMount || doc.getElementById('credits-end') || doc.body)?.append(bg); // rodapé persistente fora do diálogo re-renderizado
  let player = null, ready = false, playing = false, skips = 0, loaded = false;
  let wantSound = interacted, soundOn = false, watchdog = null, enabled = startEnabled !== false, playlist = null;
  // Música da banda sempre (Gustavo, 16/12/2026) reconciliada com
  // a pergunta 16 (zero terceiro antes do toque, Claude Forja
  // 02/01/2027): preferência 'on' guardada carrega já; sem ela,
  // nenhum script do YouTube nem random.org antes do 1º toque —
  // o primeiro toque em qualquer lugar liga com som. Desligada
  // guardada nunca carrega. YouTube não-livre: licencas-js.html.
  let consent = !!startConsent;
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
    primeRandomOrg().catch(() => {}); // lote random.org só após toque/consentimento; reserva crypto nomeada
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
          onError: () => { win.setTimeout?.(() => { try { player?.nextVideo?.(); } catch {} ensurePlaying(); }, 500); },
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
    s.onerror = () => { loaded = false; }; // toque seguinte tenta de novo
    doc.head.append(s);
  }

  // Qualquer clique/tecla: primeiro desmuta; se não confirmar, o
  // próximo clique tenta de novo. Confirmado o som, listeners saem e
  // clique nenhum pausa/troca/move a música.
  const onInteract = () => { if (!enabled) return; interacted = true; wantSound = true; consent = true; load(); unmute(); startWatchdog(); };
  for (const ev of ['pointerdown','keydown','click'])
    win.addEventListener?.(ev, onInteract, { capture: true, passive: true });

  if (enabled && (consent || interacted)) load(); // consentimento guardado ou já interagiu; senão espera o 1º toque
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
  return { load, status, setEnabled(on, explicit = false) { enabled = !!on; if (!enabled) { try { player?.pauseVideo?.(); } catch {} if (watchdog) { win.clearInterval?.(watchdog); watchdog = null; } } else { if (explicit) { interacted = true; wantSound = true; } consent = true; load(); startWatchdog(); if (ready) unmute(); else ensurePlaying(); } }, get enabled() { return enabled; }, get consent() { return consent; }, get loaded() { return loaded; },
    get ready() { return ready; }, get playing() { return playing; },
    get interacted() { return interacted; }, get soundOn() { return soundOn; } };
}

// Botão "Música sempre" das páginas Swarm/Forja: música da banda
// Rubik's Cube Human Rights (não é o nome Muse), player real acima.
// Preferência é a mesma do Tradutor ('tradutor-musica'): desligada
// guardada não carrega player nem script do YouTube; tocar liga de
// verdade e guarda; tocar de novo desliga e guarda.
export function ligarBotaoMusicaPagina({ doc = document, win = window, criarMusica = createMusic } = {}) {
  const btn = doc.getElementById?.('musica');
  if (!btn) return null;
  let pref = null;
  try { pref = win.localStorage?.getItem('tradutor-musica'); } catch {}
  let on = pref !== 'off';
  let music = null;
  const paint = erro => {
    btn.textContent = erro ? '🎵 Música da banda sempre (não abriu — tocar pra tentar de novo)'
      : on ? '🎵 Música da banda sempre (ligada)' : '🎵 Música da banda sempre (desligada por você)';
    btn.setAttribute?.('aria-pressed', String(on && !erro));
    btn.setAttribute?.('aria-label', on
      ? "Música da banda Rubik's Cube Human Rights ligada — tocar pra desligar"
      : "Música da banda Rubik's Cube Human Rights desligada — tocar pra ligar");
  };
  const garantir = () => {
    if (!music) music = criarMusica({ doc, win, enabled: on, consent: pref === 'on',
      bgMount: doc.querySelector?.('footer') || doc.body });
    return music;
  };
  let erroInicial = false;
  if (on) { try { garantir(); } catch { erroInicial = true; } }
  paint(erroInicial);
  const alternar = async () => {
    // O pointerdown ja carrega o player (onInteract), entao toggle
    // cego desligava a musica no mesmo toque que devia ligar
    // (Gustavo, 02/01/2027). Sem 'on' guardado, este toque confirma
    // ligada e guarda; so desliga quem ja tinha 'on' e estava
    // carregada.
    const alvo = on && (pref !== 'on' || !music?.loaded) ? true : !on;
    const anterior = on; on = alvo;
    try {
      garantir().setEnabled(on, true);
      pref = on ? 'on' : 'off';
      try { win.localStorage?.setItem('tradutor-musica', pref); } catch {}
      paint(false);
    } catch { on = anterior; paint(true); }
  };
  btn.addEventListener?.('click', alternar);
  return { alternar, get music() { return music; }, get on() { return on; } };
}
