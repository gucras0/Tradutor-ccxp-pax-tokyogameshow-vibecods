// Filme HTML5 em loop do tour de Moema, clima Lofi Girl.
// Diagnóstico da versão anterior: camadas atrás da imagem opaca, opacity
// .55 e troca a cada 12s — invisível. Agora as cenas SÃO a imagem
// principal: cada uma fica ~30s com movimento contínuo visível (câmera
// lenta pan/zoom estilo jogo Flash antigo em HTML5, respiro, luz da tela
// piscando), crossfade pra próxima, 6 cenas = ~3min e repete.
// Pausar/aba oculta congela; prefers-reduced-motion fica estático.
export const FILM_IMAGES = ['moema-1-chegada', 'moema-2-sala', 'moema-3-cozinha', 'moema-4-quarto', 'moema-5-saida', 'moema-estatisticas'];
export const FILM_SCENE_MS = 30000;

export function createFilm({ stage, img, images = FILM_IMAGES, src = name => `assets/${name}.svg`, sceneMs = FILM_SCENE_MS, doc = document, win = window } = {}) {
  if (!stage || !img || !images.length) return null;
  const reduced = !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  img.classList.add('film-img', 'on');
  const layerB = img.cloneNode();
  layerB.removeAttribute('id');
  layerB.classList.remove('on');
  layerB.setAttribute('aria-hidden', 'true');
  stage.append(layerB);
  const light = doc.createElement('div');
  light.className = 'film-light';
  light.setAttribute('aria-hidden', 'true');
  stage.append(light);
  const toggle = doc.createElement('button');
  toggle.id = 'film-toggle';
  toggle.type = 'button';
  toggle.className = 'secondary';
  stage.append(toggle);

  const layers = [img, layerB];
  let scene = 0, front = 0;
  let manualPause = reduced;
  let timer = null, startedAt = 0, remaining = sceneMs;
  const loaded = new Set();
  const paused = () => manualPause || doc.hidden;

  const preload = i => {
    if (loaded.has(i)) return;
    loaded.add(i);
    const p = new win.Image();
    p.src = src(images[i]);
  };
  function paint() {
    stage.classList.toggle('film-paused', paused());
    toggle.textContent = manualPause ? '▶ Filme' : '⏸ Filme';
    toggle.setAttribute('aria-pressed', String(manualPause));
    toggle.setAttribute('aria-label', manualPause ? 'Retomar o filme das cenas de Moema' : 'Pausar o filme das cenas de Moema');
  }
  function show(i, instant = false) {
    const next = layers[1 - front];
    next.src = src(images[i]);
    next.className = 'film-img pan-' + (i % 3) + (instant ? ' nofade' : '');
    void next.offsetWidth;
    layers[front].classList.remove('on');
    next.classList.add('on');
    front = 1 - front;
    scene = i;
    remaining = sceneMs;
    preload((i + 1) % images.length);
  }
  function schedule() {
    clearTimeout(timer);
    paint();
    if (paused()) return;
    startedAt = Date.now();
    timer = setTimeout(() => { show((scene + 1) % images.length); schedule(); }, remaining);
  }
  function freeze() {
    if (timer && startedAt) remaining = Math.max(500, remaining - (Date.now() - startedAt));
    clearTimeout(timer); timer = null; paint();
  }
  toggle.onclick = () => { manualPause = !manualPause; manualPause ? freeze() : schedule(); };
  doc.addEventListener('visibilitychange', () => doc.hidden ? freeze() : schedule());

  img.src = src(images[0]);
  img.classList.add('pan-0');
  preload(1 % images.length);
  schedule();

  return {
    setScene(i) {
      const target = ((i % images.length) + images.length) % images.length;
      if (target !== scene) show(target, true);
      schedule();
    },
    pause() { manualPause = true; freeze(); },
    resume() { manualPause = false; schedule(); },
    get index() { return scene; },
    get paused() { return paused(); },
  };
}
