// Audiolivro a partir do documento traduzido: divisão em capítulos e
// trechos (puro, testável em node), roteiro de narração exportável e
// leitor com speechSynthesis do navegador (vozes do aparelho).
// MP3 real: TTS com a chave da pessoa (endpoint OpenAI-compatível
// /audio/speech), gerado trecho a trecho e concatenado. speechSynthesis
// do aparelho continua só para ouvir na tela (não é gravável).
import { assertEgressUrl } from './qualidade.js?v=1.1.183';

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
  const state = { chapter: 0, chunk: 0, playing: false, paused: false, rate, pitch, language };
  let generation = 0; // invalida onend de fala cancelada (pausa/parar)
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
    const gen = generation;
    utterance.onend = () => { if (gen === generation && state.playing && !state.paused) { state.chunk++; speakCurrent(); } };
    utterance.onerror = () => { if (gen === generation && state.playing && !state.paused) { state.chunk++; speakCurrent(); } };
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
    play() { if (!speech) return false; generation++; state.playing = true; state.paused = false; speech.cancel(); speakCurrent(); return true; },
    // speechSynthesis.pause()/resume() é falho no Android (resume muitas
    // vezes não volta). Pausa de verdade = cancelar a fala atual e
    // guardar o trecho; continuar relê o trecho atual do começo.
    pause() { if (!state.playing) return; generation++; state.paused = true; speech?.cancel(); },
    resume() { if (!speech || !state.playing) return; generation++; state.paused = false; speech.cancel(); speakCurrent(); },
    stop() { generation++; state.playing = false; state.paused = false; speech?.cancel(); },
    next: () => { generation++; speech?.cancel(); const was = state.playing && !state.paused; nextChapter(); if (was) speakCurrent(); },
    previous() {
      generation++; speech?.cancel();
      state.chapter = Math.max(0, state.chapter - 1); state.chunk = 0;
      if (state.playing && !state.paused) speakCurrent();
      else onChunk?.(state.chapter, 0, chapters[state.chapter]?.chunks[0]);
    },
    setRate(value) { state.rate = value; },
    setPitch(value) { state.pitch = value; },
    setLanguage(value) { state.language = value; }
  };
}

// Gera MP3 de verdade com a chave da pessoa. Provedores com endpoint
// OpenAI-compatível (ChatGPT/OpenAI e compatíveis); Gemini/Claude/Muse
// não têm /audio/speech aqui — erro claro em vez de promessa.
export async function synthesizeMp3(chapters, { provider, apiKey, endpoint, model = 'tts-1', voice = 'alloy', restricted, localOnly, egressMeta, fetchImpl = fetch, onProgress } = {}) {
  const endpoints = {
    chatgpt: 'https://api.openai.com/v1/audio/speech',
    openrouter: 'https://openrouter.ai/api/v1/audio/speech',
    custom: endpoint ? endpoint.replace(/\/chat\/completions$/, '/audio/speech') : ''
  };
  const url = endpoints[provider];
  if (url) assertEgressUrl(egressMeta || { restricted, localOnly }, url);
  if (!url) throw new Error('MP3 precisa de chave ChatGPT/OpenAI (ou API compatível com /audio/speech). Com Gemini/Claude/Muse, ouça na tela ou baixe o roteiro.');
  if (!apiKey) throw new Error('Falta sua chave de API para gerar o MP3.');
  const chunks = chapters.flatMap(c => c.chunks);
  if (!chunks.length) throw new Error('Nada para narrar ainda: traduza o livro primeiro.');
  const parts = [];
  for (const [i, text] of chunks.entries()) {
    onProgress?.({ chunk: i + 1, total: chunks.length });
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model, voice, input: text, response_format: 'mp3' })
    });
    if (!response.ok) throw new Error(`TTS respondeu ${response.status}: ${(await response.text().catch(() => '')).slice(0, 160)}`);
    parts.push(new Uint8Array(await response.arrayBuffer()));
  }
  const total = parts.reduce((n, part) => n + part.length, 0);
  const mp3 = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) { mp3.set(part, offset); offset += part.length; }
  return mp3;
}
export const isMp3Bytes = bytes => bytes?.length > 3 &&
  ((bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) || // ID3
   (bytes[0] === 0xFF && (bytes[1] & 0xE0) === 0xE0)); // frame sync
