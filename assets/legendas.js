import {createProject,finalConcordanceCheck,translateWithProvider} from './api.js';

export const isSubtitleFile = file => /\.(srt|vtt|ass|ssa)$/i.test(file?.name || '');

const TIME_RE = /(\d{1,2}:\d{2}:\d{2}[,.]\d{1,3}|\d{1,2}:\d{2}[,.]\d{1,3})\s*-->\s*(\d{1,2}:\d{2}:\d{2}[,.]\d{1,3}|\d{1,2}:\d{2}[,.]\d{1,3})(.*)$/;

export function parseSubtitles(text = '', filename = '') {
  const clean = String(text).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const ext = (filename.match(/\.(\w+)$/)?.[1] || '').toLowerCase();
  if (ext === 'ass' || ext === 'ssa' || /\[Events\]/i.test(clean)) return parseAss(clean, ext === 'ssa' ? 'ssa' : 'ass');
  if (ext === 'vtt' || /^WEBVTT/.test(clean)) return parseVtt(clean);
  return parseSrt(clean);
}

function splitSpeaker(text) {
  const voice = text.match(/^<v(?:\.[^ >]+)?\s+([^>]+)>([\s\S]*?)(<\/v>)?$/i);
  if (voice) return {speaker: voice[1].trim(), text: voice[2], voiceTag: true};
  return {speaker: '', text, voiceTag: false};
}

function parseSrt(clean) {
  const blocks = [];
  for (const chunk of clean.trim().split(/\n{2,}/)) {
    const lines = chunk.split('\n');
    const timeAt = lines.findIndex(line => TIME_RE.test(line));
    if (timeAt < 0) { if (chunk.trim()) blocks.push({type: 'raw', text: chunk}); continue; }
    const match = lines[timeAt].match(TIME_RE);
    const body = lines.slice(timeAt + 1).join('\n');
    const {speaker, text, voiceTag} = splitSpeaker(body);
    blocks.push({type: 'cue', id: timeAt ? lines.slice(0, timeAt).join('\n') : '', start: match[1], end: match[2], settings: match[3].trim(), speaker, voiceTag, text, original: text});
  }
  return {format: 'srt', blocks, cues: blocks.filter(b => b.type === 'cue')};
}

function parseVtt(clean) {
  const chunks = clean.trim().split(/\n{2,}/);
  const blocks = [];
  chunks.forEach((chunk, index) => {
    const lines = chunk.split('\n');
    const timeAt = lines.findIndex(line => TIME_RE.test(line));
    if (index === 0 && /^WEBVTT/.test(chunk) && timeAt < 0) { blocks.push({type: 'raw', text: chunk}); return; }
    if (timeAt < 0) { if (chunk.trim()) blocks.push({type: 'raw', text: chunk}); return; }
    const match = lines[timeAt].match(TIME_RE);
    const body = lines.slice(timeAt + 1).join('\n');
    const {speaker, text, voiceTag} = splitSpeaker(body);
    blocks.push({type: 'cue', id: timeAt ? lines.slice(0, timeAt).join('\n') : '', start: match[1], end: match[2], settings: match[3].trim(), speaker, voiceTag, text, original: text});
  });
  if (!blocks.some(b => b.type === 'raw' && /^WEBVTT/.test(b.text))) blocks.unshift({type: 'raw', text: 'WEBVTT'});
  return {format: 'vtt', blocks, cues: blocks.filter(b => b.type === 'cue')};
}

function parseAss(clean, format) {
  const lines = clean.split('\n');
  const blocks = [];
  let fields = null;
  let inEvents = false;
  for (const line of lines) {
    if (/^\[Events\]/i.test(line.trim())) inEvents = true;
    else if (/^\[/.test(line.trim())) inEvents = false;
    if (inEvents && /^Format\s*:/i.test(line)) {
      fields = line.replace(/^Format\s*:\s*/i, '').split(',').map(f => f.trim().toLowerCase());
      blocks.push({type: 'raw', text: line});
      continue;
    }
    if (inEvents && fields && /^Dialogue\s*:/i.test(line)) {
      const rest = line.replace(/^Dialogue\s*:\s*/i, '');
      const parts = [];
      let current = rest;
      for (let i = 0; i < fields.length - 1; i++) {
        const comma = current.indexOf(',');
        if (comma < 0) break;
        parts.push(current.slice(0, comma));
        current = current.slice(comma + 1);
      }
      parts.push(current);
      const get = name => parts[fields.indexOf(name)] || '';
      const text = get('text').replace(/\\N/g, '\n').replace(/\\n/g, '\n');
      blocks.push({type: 'cue', fields, parts, start: get('start'), end: get('end'), speaker: get('name'), text, original: text});
      continue;
    }
    blocks.push({type: 'raw', text: line});
  }
  return {format, blocks, cues: blocks.filter(b => b.type === 'cue')};
}

export function visibleLength(text = '') {
  return String(text).replace(/\{[^}]*\}/g, '').replace(/<[^>]+>/g, '').length;
}

export function wrapSubtitle(text = '', maxChars = 42, maxLines = 2) {
  const flat = String(text).replace(/\s*\n\s*/g, ' ').replace(/\s+/g, ' ').trim();
  if (!flat) return '';
  if (visibleLength(flat) <= maxChars) return flat;
  const words = flat.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (visibleLength(candidate) <= maxChars || !line) line = candidate;
    else { lines.push(line); line = word; }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines.join('\n');
  // Rebalance into maxLines choosing the split with the shortest longest line
  // (may still exceed maxChars on very long cues; caller reports those).
  if (maxLines === 2) {
    let best = null;
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' ');
      const b = words.slice(i).join(' ');
      const score = Math.max(visibleLength(a), visibleLength(b));
      if (!best || score < best.score) best = {score, lines: [a, b]};
    }
    return best.lines.join('\n');
  }
  const perLine = Math.ceil(words.length / maxLines);
  const balanced = [];
  for (let i = 0; i < maxLines; i++) balanced.push(words.slice(i * perLine, (i + 1) * perLine).join(' '));
  return balanced.filter(Boolean).join('\n');
}

export function exportSubtitles(doc) {
  if (doc.format === 'ass' || doc.format === 'ssa') {
    return doc.blocks.map(block => {
      if (block.type !== 'cue') return block.text;
      const parts = [...block.parts];
      parts[block.fields.indexOf('text')] = wrapSubtitle(block.text).replace(/\n/g, '\\N');
      return `Dialogue: ${parts.join(',')}`;
    }).join('\n') + '\n';
  }
  const chunks = doc.blocks.map(block => {
    if (block.type !== 'cue') return block.text;
    let body = wrapSubtitle(block.text);
    if (block.voiceTag && block.speaker) body = `<v ${block.speaker}>${body}</v>`;
    const timing = `${block.start} --> ${block.end}${block.settings ? ` ${block.settings}` : ''}`;
    return [block.id, timing, body].filter(part => part !== '' && part != null).join('\n');
  });
  return chunks.join('\n\n') + '\n';
}

export function parseTranslationBatch(raw, expected) {
  const text = String(raw || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```$/, '').trim();
  const start = text.indexOf('[');
  const end = text.lastIndexOf(']');
  if (start < 0 || end < start) return null;
  try {
    const parsed = JSON.parse(text.slice(start, end + 1));
    if (!Array.isArray(parsed) || parsed.length !== expected) return null;
    return parsed.map(item => typeof item === 'string' ? item : String(item?.text || ''));
  } catch { return null; }
}

export async function makeSubtitles(files, options = {}) {
  const results = [];
  for (const file of files.filter(isSubtitleFile)) {
    const doc = parseSubtitles(await file.text(), file.name);
    const cues = doc.cues;
    const failed = new Set();
    const batchSize = 40;
    const totalBatches = Math.max(1, Math.ceil(cues.length / batchSize));
    for (let batch = 0; batch < totalBatches; batch++) {
      const slice = cues.slice(batch * batchSize, (batch + 1) * batchSize);
      if (!slice.length) break;
      options.onProgress?.({phase: 'traduzindo', batch: batch + 1, total: totalBatches, file: file.name});
      const context = cues.slice(Math.max(0, batch * batchSize - 5), batch * batchSize).map(c => c.original);
      const glossaryText = (options.glossary || []).map(t => `${t.original} = ${t.translation}`).join('; ');
      const prompt = `Traduza estas falas de legenda de ${options.sourceLanguage || 'língua original'} para ${options.targetLanguage || 'português brasileiro'}. Fala curta de legenda: no máximo ~42 caracteres por linha, até 2 linhas por fala, natural e fácil de ler no tempo da cena. Mantenha nomes consistentes${glossaryText ? `. Glossário: ${glossaryText}` : ''}. NÃO traduza nem remova tags como <i>, </i>, {\\an8}; mantenha-as no mesmo lugar. Se houver nome de falante no início, mantenha. Contexto das falas anteriores (não traduza, só contexto): ${JSON.stringify(context)}. Responda SÓ um JSON array de strings com exatamente ${slice.length} itens, mesma ordem.\n${JSON.stringify(slice.map(c => c.text))}`;
      let translated = null;
      try {
        const raw = await translateWithProvider({...options, prompt});
        translated = parseTranslationBatch(raw, slice.length);
      } catch { translated = null; }
      slice.forEach((cue, i) => {
        if (translated && translated[i].trim()) cue.text = translated[i].trim();
        else failed.add(cue);
      });
    }
    options.onProgress?.({phase: 'concordancia', batch: totalBatches, total: totalBatches, file: file.name});
    const project = createProject({pages: ['legendas'], glossary: options.glossary || []});
    project.parts = cues.map(cue => ({translation: cue.text}));
    const concordance = finalConcordanceCheck(project);
    cues.forEach((cue, i) => { cue.text = project.parts[i].translation; });
    const longCues = cues.filter(cue => wrapSubtitle(cue.text).split('\n').some(line => visibleLength(line) > 42));
    const base = file.name.replace(/\.[^.]+$/, '');
    const report = [
      `# Relatório de legendas — ${file.name}`,
      '',
      `Formato: ${doc.format.toUpperCase()} · Falas: ${cues.length} · Sem tradução (conferir): ${failed.size} · Linhas longas (>42): ${longCues.length} · Correções de concordância: ${concordance.fixes}`,
      '',
      ...cues.map((cue, i) => `${i + 1}. [${cue.start} --> ${cue.end}]${cue.speaker ? ` ${cue.speaker}:` : ''}${failed.has(cue) ? ' SEM TRADUÇÃO — conferir' : ''}\n   Original: ${cue.original.replace(/\n/g, ' / ')}\n   Tradução: ${wrapSubtitle(cue.text).replace(/\n/g, ' / ')}`)
    ].join('\n') + '\n';
    results.push({name: `${base}-traduzido.${doc.format}`, text: exportSubtitles(doc), reportName: `relatorio-legendas-${base}.md`, report, cues: cues.length, failed: failed.size});
  }
  if (!results.length) throw new Error('Nenhum arquivo de legenda (.srt, .vtt, .ass) marcado Traduzir.');
  return {files: results, cues: results.reduce((n, r) => n + r.cues, 0), failed: results.reduce((n, r) => n + r.failed, 0)};
}
