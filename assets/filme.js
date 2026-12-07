// Filme de vídeo real em loop do tour de Moema, clima Lofi Girl.
// Cada cena é animação IA de verdade (personagens respiram/piscam, luz da
// tela), arquivo de loop de 15s exatos: movimento sempre pra frente, câmera
// passando pelos rostos e voltando ao enquadramento inicial, crossfade
// dos últimos 2s nos primeiros 2s — começa e termina no mesmo lugar.
// No site cada cena toca em loop por ~30s; 6 cenas = ~3min e repete.
// Sem som: único som do site é a música da banda.
// Vídeo é a imagem principal de cada página; imagem estática é o poster/
// fallback (pausa, aba oculta, prefers-reduced-motion, erro ou sem dados).
export const FILM_IMAGES = ['moema-1-chegada', 'moema-2-sala', 'moema-3-cozinha', 'moema-4-quarto', 'moema-5-saida', 'moema-estatisticas'];
export const FILM_SCENE_MS = 30000;

export function createFilm({ stage, img, images = FILM_IMAGES, src = name => `assets/${name}.svg`, sceneMs = FILM_SCENE_MS, doc = document, win = window } = {}) {
  if (!stage || !img || !images.length) return null;
  const reduced = !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const video = doc.createElement('video');
  video.id = 'film-video';
  video.className = 'film-img on';
  video.muted = true; video.loop = true; video.playsInline = true;
  video.setAttribute('muted', ''); video.setAttribute('playsinline', '');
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

  let scene = 0, manualPause = reduced, failed = false;
  let timer = null, startedAt = 0, remaining = sceneMs;
  const paused = () => manualPause || doc.hidden || failed;

  const cache = new Map();
  async function loadVideo(i) {
    video.poster = src(images[i]);
    try {
      if (!cache.has(i)) cache.set(i, (await import(`./video-${images[i]}.js?v=moema-video`)).default);
      if (scene !== i) return;
      video.src = cache.get(i);
      video.load();
      if (!paused()) video.play?.().catch(() => { failed = true; paint(); });
    } catch { failed = true; paint(); }
  }
  function paint() {
    const showVideo = !paused();
    video.classList.toggle('on', showVideo);
    img.classList.toggle('on', !showVideo);
    stage.classList.toggle('film-paused', paused());
    toggle.textContent = manualPause ? '▶ Filme' : '⏸ Filme';
    toggle.setAttribute('aria-pressed', String(manualPause));
    toggle.setAttribute('aria-label', manualPause ? 'Retomar o filme das cenas de Moema' : 'Pausar o filme das cenas de Moema');
    if (showVideo) video.play?.().catch(() => {}); else video.pause?.();
  }
  function schedule() {
    clearTimeout(timer); paint();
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
    // preload leve da próxima cena (só metadados/poster via link prefetch)
    schedule();
  }
  video.addEventListener?.('error', () => { failed = true; paint(); }, true);
  toggle.onclick = () => { manualPause = !manualPause; manualPause ? freeze() : schedule(); };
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
