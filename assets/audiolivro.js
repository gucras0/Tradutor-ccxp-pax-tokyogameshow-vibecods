// Audiolivro a partir do documento traduzido: divisão em capítulos e
// trechos (puro, testável em node), roteiro de narração exportável e
// leitor com speechSynthesis do navegador (vozes do aparelho).
// Download de áudio NÃO é prometido: speechSynthesis não é gravável de
// forma confiável via MediaRecorder; quem quiser MP3 usa o roteiro
// exportado numa API TTS com a própria chave.

const clean = text => String(text || '')
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/^#{1,6}\s+/gm, '')
  .replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1')
  .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
  .replace(/^\|.*\|$/gm, '')
  .replace(/\s+/g, ' ')
  .trim();

// Páginas traduzidas -> capítulos (corta em título nível 1/2; sem título,
// um capítulo por página agrupada). Cada capítulo: {title, text, chunks}.
export function splitChapters(pages = []) {
  const chapters = [];
  let current = null;
  const push = () => { if (current && clean(current.text)) chapters.push(current); };
  pages.forEach((page, index) => {
    for (const line of String(page || '').split('\n')) {
      const heading = line.match(/^#{1,2}\s+(.+)$/);
      if (heading) { push(); current = { title: heading[1].trim(), text: '' }; }
      else if (line.trim()) {
        if (!current) current = { title: `Página ${index + 1}`, text: '' };
        current.text += `\n${line}`;
      }
    }
  });
  push();
  return chapters.map(chapter => ({
    title: chapter.title,
    text: clean(chapter.text),
    chunks: chunkText(clean(chapter.text))
  })).filter(chapter => chapter.chunks.length);
}

// Trechos curtos para o TTS não engasgar: frases agrupadas até ~280 chars.
export function chunkText(text, maxChars = 280) {
  const sentences = clean(text).match(/[^.!?…]+[.!?…]+["')\]]*\s*|[^.!?…]+$/g) || [];
  const chunks = [];
  let current = '';
  for (const sentence of sentences.map(s => s.trim()).filter(Boolean)) {
    if (sentence.length > maxChars) {
      if (current) { chunks.push(current); current = ''; }
      for (let i = 0; i < sentence.length; i += maxChars) chunks.push(sentence.slice(i, i + maxChars));
    } else if ((current + ' ' + sentence).trim().length <= maxChars) {
      current = (current + ' ' + sentence).trim();
    } else { chunks.push(current); current = sentence; }
  }
  if (current) chunks.push(current);
  return chunks;
}

// Roteiro de narração para gravar ou mandar numa API TTS com chave própria.
export function narrationScript(chapters = [], { title = 'Livro traduzido', format = 'md' } = {}) {
  if (format === 'txt') {
    return chapters.map((chapter, i) =>
      `Capítulo ${i + 1}: ${chapter.title}\n\n${chapter.chunks.join('\n\n')}`).join('\n\n---\n\n') + '\n';
  }
  return `# Roteiro de narração — ${title}\n\n` + chapters.map((chapter, i) =>
    `## Capítulo ${i + 1}: ${chapter.title}\n\n${chapter.chunks.map((chunk, j) => `${j + 1}. ${chunk}`).join('\n')}`
  ).join('\n\n') + '\n';
}

// Leitor: speechSynthesis injetável (testável), voz pela língua escolhida,
// velocidade/tom, pausar/continuar, capítulo anterior/próximo e destaque
// do trecho atual via onChunk(chapterIndex, chunkIndex, text).
export function createAudiobookPlayer(chapters, { synth, language = 'pt-BR', rate = 1, pitch = 1, onChunk, onEnd } = {}) {
  const speech = synth || (typeof speechSynthesis !== 'undefined' ? speechSynthesis : null);
  const state = { chapter: 0, chunk: 0, playing: false, rate, pitch, language };
  const voiceFor = () => speech?.getVoices?.().find(v =>
    v.lang?.toLowerCase().startsWith(state.language.slice(0, 2).toLowerCase())) || null;
  function speakCurrent() {
    if (!speech || !chapters.length) return;
    const chapter = chapters[state.chapter];
    if (!chapter || state.chunk >= chapter.chunks.length) return nextChapter(true);
    const text = chapter.chunks[state.chunk];
    onChunk?.(state.chapter, state.chunk, text);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = state.language;
    utterance.rate = state.rate;
    utterance.pitch = state.pitch;
    const voice = voiceFor();
    if (voice) utterance.voice = voice;
    utterance.onend = () => { if (state.playing) { state.chunk++; speakCurrent(); } };
    utterance.onerror = () => { if (state.playing) { state.chunk++; speakCurrent(); } };
    speech.speak(utterance);
  }
  function nextChapter(auto = false) {
    if (state.chapter + 1 >= chapters.length) {
      state.playing = false;
      if (auto) onEnd?.();
      return;
    }
    state.chapter++; state.chunk = 0;
    if (state.playing) speakCurrent();
    else onChunk?.(state.chapter, 0, chapters[state.chapter].chunks[0]);
  }
  return {
    state,
    play() { if (!speech) return false; state.playing = true; speech.cancel(); speakCurrent(); return true; },
    pause() { state.playing = false; speech?.pause(); },
    resume() { state.playing = true; speech?.resume(); },
    stop() { state.playing = false; speech?.cancel(); },
    next: () => { speech?.cancel(); nextChapter(); if (state.playing) speakCurrent(); },
    previous() {
      speech?.cancel();
      state.chapter = Math.max(0, state.chapter - 1); state.chunk = 0;
      if (state.playing) speakCurrent();
      else onChunk?.(state.chapter, 0, chapters[state.chapter]?.chunks[0]);
    },
    setRate(value) { state.rate = value; },
    setPitch(value) { state.pitch = value; },
    setLanguage(value) { state.language = value; }
  };
}
