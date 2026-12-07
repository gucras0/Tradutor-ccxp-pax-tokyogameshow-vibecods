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
export const FILM_VERSION = 'moema-webm';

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
  video.preload = 'auto';
  img.classList.add('film-img');
  stage.append(video);
  const light = doc.createElement('div');
  light.className = 'film-light';
  light.setAttribute('aria-hidden', 'true');
  stage.append(light);
  const toggle = doc.createElement('button');
  toggle.id = 'film-toggle'; toggle.type = 'button'; toggle.className = 'secondary';
  stage.append(toggle);

  let scene = 0, manualPause = reduced, failed = false, blocked = false;
  let timer = null, startedAt = 0, remaining = sceneMs;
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
    const showVideo = !paused();
    video.classList.toggle('on', showVideo);
    img.classList.toggle('on', !showVideo);
    stage.classList.toggle('film-paused', paused());
    toggle.textContent = manualPause ? '▶ Filme' : blocked ? '▶ Toque: filme' : '⏸ Filme';
    toggle.setAttribute('aria-pressed', String(manualPause));
    toggle.setAttribute('aria-label', manualPause || blocked ? 'Tocar o filme das cenas de Moema' : 'Pausar o filme das cenas de Moema');
    if (!showVideo) video.pause?.();
  }
  function schedule() {
    clearTimeout(timer); paint(); tryPlay();
    if (paused()) return;
    startedAt = Date.now();
    timer = setTimeout(() => { setScene(scene + 1); }, remaining);
  }
  function freeze() {
    if (timer && startedAt) remaining = Math.max(500, remaining - (Date.now() - startedAt));
    clearTimeout(timer); timer = null; paint();
  }
  function setScene(i) {
    scene = ((i % images.length) + images.length) % images.length;
    remaining = sceneMs;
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
  // Toque em qualquer lugar destrava autoplay bloqueado no Android.
  const unlock = () => { if (blocked && !manualPause) { blocked = false; tryPlay(); } };
  doc.addEventListener?.('pointerdown', unlock);
  doc.addEventListener?.('touchend', unlock);
  stage.addEventListener?.('click', e => { if (e.target !== toggle && blocked) unlock(); });
  toggle.onclick = () => {
    if (blocked && !manualPause) { unlock(); return; }
    manualPause = !manualPause; manualPause ? freeze() : schedule();
  };
  doc.addEventListener('visibilitychange', () => doc.hidden ? freeze() : schedule());
  setScene(0);

  return {
    setScene,
    pause() { manualPause = true; freeze(); },
    resume() { manualPause = false; schedule(); },
    get index() { return scene; },
    get paused() { return paused(); },
  };
}
