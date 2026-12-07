// Filme de vídeo real em loop do tour de Moema, clima Lofi Girl.
// Cada cena é animação IA, arquivo de loop de 15s exatos: movimento sempre
// pra frente, câmera passando pelos rostos e voltando ao enquadramento
// inicial, crossfade dos últimos 2s nos primeiros 2s — começa e termina
// no mesmo lugar. No site cada cena toca em loop por ~30s; 6 cenas = ~3min.
// Sem som: único som do site é a música da banda.
// Android: arquivo direto (nada de base64 em JS, que travava no celular),
// WebM VP9 como fonte principal + MP4 H.264 yuv420p faststart de reserva,
// muted/playsinline/autoplay/loop, poster de reserva, toque para tocar se
// o autoplay for bloqueado (bloqueio NÃO marca falha permanente).
export const FILM_IMAGES = ['moema-1-chegada', 'moema-2-sala', 'moema-3-cozinha', 'moema-4-quarto', 'moema-5-saida', 'moema-estatisticas'];
export const FILM_SCENE_MS = 30000;
export const FILM_VERSION = 'musica16';

export const FILM_BASE = 'https://tradutor-livros-rpg-api.guca0.workers.dev/videos/';
export function filmSources(name, base = FILM_BASE) {
  return [
    { src: `${base}${name}.webm?v=${FILM_VERSION}`, type: 'video/webm; codecs="vp9"' },
    { src: `${base}${name}.mp4?v=${FILM_VERSION}`, type: 'video/mp4; codecs="avc1.64001e"' },
  ];
}

export function createFilm({ stage, img, images = FILM_IMAGES, src = name => `assets/${name}.svg`, sceneMs = FILM_SCENE_MS, doc = document, win = window } = {}) {
  if (!stage || !img || !images.length) return null;
  const reduced = !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const video = doc.createElement('video');
  video.id = 'film-video';
  video.className = 'film-img on';
  video.muted = true; video.defaultMuted = true;
  video.loop = true; video.autoplay = true; video.playsInline = true;
  video.setAttribute('muted', ''); video.setAttribute('playsinline', '');
  video.setAttribute('autoplay', ''); video.setAttribute('loop', '');
  video.setAttribute('disablepictureinpicture', '');
  video.setAttribute('aria-hidden', 'true');
  video.preload = 'metadata'; // autoplay busca o resto; 'auto' disputava rede com a música
  img.classList.add('film-img');
  stage.append(video);
  const light = doc.createElement('div');
  light.className = 'film-light';
  light.setAttribute('aria-hidden', 'true');
  stage.append(light);
  // Sem botão flutuante: pausa/retoma tocando na tela do vídeo, com
  // ícone discreto que aparece por um instante como confirmação.
  const toggle = doc.createElement('div');
  toggle.id = 'film-icon'; toggle.className = 'film-icon';
  toggle.setAttribute('aria-hidden', 'true');
  stage.append(toggle);
  video.setAttribute('role', 'button');
  video.setAttribute('tabindex', '0');
  video.setAttribute('aria-label', 'Filme das cenas de Moema: toque para pausar ou retomar');

  let scene = 0, manualPause = reduced, failed = false, blocked = false;
  let timer = null;
  const paused = () => manualPause || doc.hidden || failed;

  function tryPlay() {
    if (paused()) return;
    const p = video.play?.();
    if (p?.catch) p.catch(() => { blocked = true; paint(); });
  }
  function loadVideo(i) {
    failed = false; blocked = false;
    video.poster = src(images[i]);
    video.replaceChildren(...filmSources(images[i]).map(s => {
      const el = doc.createElement('source'); el.src = s.src; el.type = s.type; return el;
    }));
    video.load();
    tryPlay();
  }
  function paint() {
    // Pausado manualmente: o vídeo continua visível congelado no quadro
    // atual (antes sumia e voltava a imagem estática — parecia que o
    // botão não tinha feito nada). Imagem só se o vídeo falhar de vez.
    const showVideo = !failed;
    video.classList.toggle('on', showVideo);
    img.classList.toggle('on', !showVideo);
    stage.classList.toggle('film-paused', paused());
    video.setAttribute('aria-pressed', String(manualPause));
    if (blocked && !manualPause) { toggle.textContent = '▶'; toggle.classList.add('show'); }
    if (paused()) video.pause?.();
  }
  // Sem avanço automático: a cena acompanha a página/texto atual e o
  // vídeo de 15s gira em loop nela. Trocar sozinho dessincronizava a legenda.
  function schedule() { paint(); tryPlay(); }
  function freeze() { paint(); }
  let loadedScene = -1;
  function setScene(i) {
    const next = ((i % images.length) + images.length) % images.length;
    if (next === loadedScene && !failed) { schedule(); return; } // render() repete: não recarregar
    scene = next; loadedScene = next;
    img.src = src(images[scene]);
    loadVideo(scene);
    schedule();
  }
  // Só é falha de verdade se nem WebM nem MP4 carregarem (erro na última fonte).
  video.addEventListener?.('error', e => {
    if (e.target === video || e.target === video.lastElementChild) { failed = true; paint(); }
  }, true);
  video.addEventListener?.('playing', () => { blocked = false; failed = false; paint(); });
  video.addEventListener?.('canplay', tryPlay);
  // Toque fora do palco destrava autoplay bloqueado no Android. O toque
  // NO botão ou NO vídeo não pode passar por aqui: antes o pointerdown
  // destravava e o click seguinte pausava de novo no mesmo toque —
  // o botão parecia morto.
  const unlock = e => {
    if (e?.target === toggle || e?.target === video || stage.contains?.(e?.target)) return;
    if (blocked && !manualPause) { blocked = false; tryPlay(); }
  };
  doc.addEventListener?.('pointerdown', unlock);
  let iconTimer = null;
  function flashIcon(symbol) {
    toggle.textContent = symbol;
    toggle.classList.add('show');
    clearTimeout(iconTimer);
    iconTimer = setTimeout(() => { if (!blocked) toggle.classList.remove('show'); }, 750);
  }
  function toggleFilm() {
    if (blocked && !manualPause) { blocked = false; flashIcon('▶'); schedule(); return; }
    manualPause = !manualPause;
    flashIcon(manualPause ? '⏸' : '▶');
    if (manualPause) { video.pause?.(); freeze(); }
    else schedule();
  }
  video.addEventListener?.('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault?.(); toggleFilm(); }
  });
  // Tocar/clicar na tela do vídeo pausa; tocar de novo retoma.
  video.style.cursor = 'pointer';
  video.title = 'Toque para pausar ou retomar o filme';
  let downX = 0, downY = 0;
  stage.addEventListener?.('pointerdown', e => { downX = e.clientX || 0; downY = e.clientY || 0; }, { passive: true });
  stage.addEventListener?.('click', e => {
    if (e.target === toggle || toggle.contains?.(e.target)) return;
    if (Math.hypot((e.clientX || 0) - downX, (e.clientY || 0) - downY) > 10) return; // arrastar p/ scrollar não pausa
    toggleFilm();
  });
  doc.addEventListener('visibilitychange', () => doc.hidden ? freeze() : schedule());
  setScene(0);

  return {
    setScene,
    toggle: toggleFilm,
    get blocked() { return blocked; },
    get manualPause() { return manualPause; },
    pause() { manualPause = true; freeze(); },
    resume() { manualPause = false; schedule(); },
    get index() { return scene; },
    get paused() { return paused(); },
  };
}
