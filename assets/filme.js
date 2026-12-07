// Filme em loop do tour de Moema, clima Lofi Girl: loop ambiente calmo,
// movimento sutil contínuo de estudo/música, cenas passando devagar como
// filme ambiente — crossfade longo + Ken Burns quase imperceptível entre as
// 6 cenas, atrás da cena principal de cada tela. Leve de propósito:
// preload progressivo (só a próxima cena, depois que a atual aparece),
// pausa com aba oculta, prefers-reduced-motion e botão manual.
export const FILM_IMAGES = ['moema-1-chegada', 'moema-2-sala', 'moema-3-cozinha', 'moema-4-quarto', 'moema-5-saida', 'moema-estatisticas'];
export const FILM_INTERVAL_MS = 12000; // ritmo Lofi Girl: cena longa, troca devagar

export function createFilm({ stage, images = FILM_IMAGES, src = name => `assets/${name}.svg`, interval = FILM_INTERVAL_MS, doc = document, win = window } = {}) {
  if (!stage || !images.length) return null;
  const reduced = !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const box = doc.createElement('div');
  box.id = 'film';
  box.setAttribute('aria-hidden', 'true');
  const layers = [0, 1].map(() => {
    const layer = doc.createElement('div');
    layer.className = 'film-layer';
    box.append(layer);
    return layer;
  });
  stage.prepend(box);

  const toggle = doc.createElement('button');
  toggle.id = 'film-toggle';
  toggle.type = 'button';
  toggle.className = 'secondary';
  stage.append(toggle);

  let index = 0;          // cena do filme agora
  let front = 0;          // camada visível (0/1)
  let manualPause = reduced;
  let timer = null;
  let generation = 0;     // invalida preloads de cenas trocadas no meio
  const loaded = new Map();

  const loadImage = i => {
    if (!loaded.has(i)) {
      loaded.set(i, new Promise(resolve => {
        const img = new win.Image();
        img.onload = () => resolve(true);
        img.onerror = () => resolve(false);
        img.src = src(images[i]);
      }));
    }
    return loaded.get(i);
  };

  const paused = () => manualPause || doc.hidden;
  const paintToggle = () => {
    toggle.textContent = manualPause ? '▶ Filme' : '⏸ Filme';
    toggle.setAttribute('aria-pressed', String(manualPause));
    toggle.setAttribute('aria-label', manualPause ? 'Retomar o filme das cenas de Moema' : 'Pausar o filme das cenas de Moema');
    box.classList.toggle('paused', paused());
  };

  function show(i, instant = false) {
    const next = layers[1 - front];
    next.style.backgroundImage = `url("${src(images[i])}")`;
    if (instant) next.style.transition = 'none';
    // força o navegador a registrar o estado inicial antes do crossfade
    void next.offsetWidth;
    layers[front].classList.remove('on');
    next.classList.add('on');
    if (instant) requestAnimationFrame(() => { next.style.transition = ''; });
    front = 1 - front;
    index = i;
  }

  function schedule() {
    clearTimeout(timer);
    paintToggle();
    if (paused()) return;
    const gen = ++generation;
    const nextIndex = (index + 1) % images.length;
    // Preload progressivo: baixa só a próxima cena; o loop avança quando
    // ela estiver pronta E o tempo da cena atual tiver passado.
    const wait = new Promise(resolve => { timer = setTimeout(resolve, interval); });
    Promise.all([loadImage(nextIndex), wait]).then(([ok]) => {
      if (gen !== generation || paused()) return;
      if (ok) show(nextIndex);
      schedule();
    });
  }

  toggle.onclick = () => { manualPause = !manualPause; generation++; schedule(); };
  doc.addEventListener('visibilitychange', () => { generation++; schedule(); });

  return {
    // Cada tela mantém sua cena principal: o filme recomeça nela e segue
    // o tour em loop a partir daí.
    setScene(i) {
      const target = ((i % images.length) + images.length) % images.length;
      if (target === index && layers[front].classList.contains('on')) return;
      generation++;
      loadImage(target).then(ok => { if (ok) show(target, true); schedule(); });
    },
    pause() { manualPause = true; generation++; schedule(); },
    resume() { manualPause = false; generation++; schedule(); },
    get index() { return index; },
    get paused() { return paused(); },
  };
}
