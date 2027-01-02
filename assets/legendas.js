import {applyConcordance, correctionsReport,parseJsonArray,translateWithProvider,providerCallOptions} from './api.js?v=1.2.172';
import {isRtlLanguage,layoutSubtitle,visibleLength} from './layout.js?v=1.2.172';
export {visibleLength};

import { isSubtitleFile } from './tipos.js?v=1.2.172';
export { isSubtitleFile };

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

export const wrapSubtitle = layoutSubtitle;

export function exportSubtitles(doc, options = {}) {
  const wrap = text => layoutSubtitle(text, 42, 2, { rtl: options.rtl });
  if (doc.format === 'ass' || doc.format === 'ssa') {
    return doc.blocks.map(block => {
      if (block.type !== 'cue') return block.text;
      const parts = [...block.parts];
      parts[block.fields.indexOf('text')] = wrap(block.text).replace(/\n/g, '\\N');
      return `Dialogue: ${parts.join(',')}`;
    }).join('\n') + '\n';
  }
  const chunks = doc.blocks.map(block => {
    if (block.type !== 'cue') return block.text;
    let body = wrap(block.text);
    if (block.voiceTag && block.speaker) body = `<v ${block.speaker}>${body}</v>`;
    const timing = `${block.start} --> ${block.end}${block.settings ? ` ${block.settings}` : ''}`;
    return [block.id, timing, body].filter(part => part !== '' && part != null).join('\n');
  });
  return chunks.join('\n\n') + '\n';
}

export function parseTranslationBatch(raw, expected) {
  const parsed = parseJsonArray(raw, expected);
  return parsed ? parsed.map(item => typeof item === 'string' ? item : String(item?.text || '')) : null;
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
      if (options.signal?.aborted) throw Object.assign(new Error('Tradução cancelada.'), { code: 'aborted' });
      const slice = cues.slice(batch * batchSize, (batch + 1) * batchSize);
      if (!slice.length) break;
      options.onProgress?.({phase: 'traduzindo', batch: batch + 1, total: totalBatches, file: file.name});
      const context = cues.slice(Math.max(0, batch * batchSize - 5), batch * batchSize).map(c => c.original);
      const glossaryText = (options.glossary || []).map(t => `${t.original} = ${t.translation}`).join('; ');
      const prompt = `Traduza estas falas de legenda de ${options.sourceLanguage || 'língua original'} para ${options.targetLanguage || 'português brasileiro'}. Fala curta de legenda: no máximo ~42 caracteres por linha, até 2 linhas por fala, natural e fácil de ler no tempo da cena. Se o destino for hebraico/RTL, escreva em ordem lógica, sem marcas de direção. ${options.sworn ? 'MODO JURAMENTADO: fidelidade integral, nada omitir/acrescentar; número/data/nome conferidos; erro do original mantido com [sic]; termo do glossário obrigatório. ' : ''}Mantenha nomes consistentes${glossaryText ? `. Glossário: ${glossaryText}` : ''}. NÃO traduza nem remova tags como <i>, </i>, {\\an8}; mantenha-as no mesmo lugar. Se houver nome de falante no início, mantenha. Contexto das falas anteriores (não traduza, só contexto): ${JSON.stringify(context)}. Responda SÓ um JSON array de strings com exatamente ${slice.length} itens, mesma ordem.\n${JSON.stringify(slice.map(c => c.text))}`;
      let translated = null;
      try {
        if (options.nllbLocal) {
          const [localIa, botao] = await Promise.all([
            import('./local-ia.js?v=1.2.172'), import('./botao-unico.js?v=1.2.172')]);
          if (!options._nllbPipe) {
            const confirmDownload = typeof options.confirmFn === 'function'
              ? options.confirmFn('Baixar o NLLB-200 local (~600 MB, uma vez, licença CC-BY-NC-4.0)? Cancelar não baixa nada e o guardado fica.') : false;
            options._nllbPipe = await localIa.loadNllb({ signal: options.signal,
              checkStorage: true, confirmDownload });
            options._nllb = localIa; options._detectar = botao.detectarLinguaOrigem;
          }
          translated = [];
          for (const cue of slice) {
            const origem = options.sourceLanguage || options._detectar(cue.text).lingua;
            const src = options._nllb.nllbCode(origem);
            const tgt = options._nllb.nllbCode(options.targetLanguage || 'português brasileiro');
            translated.push(src && tgt ? await options._nllbPipe(cue.text, { src, tgt }) : '');
          }
        } else {
        const raw = await translateWithProvider({...options, prompt, part: batch + 1, total: totalBatches});
        translated = parseTranslationBatch(raw, slice.length); }
      } catch (e) { if (e?.code === 'aborted' || options.signal?.aborted) throw e; translated = null; }
      slice.forEach((cue, i) => {
        if (translated && translated[i].trim()) cue.text = translated[i].trim();
        else failed.add(cue);
      });
    }
    options.onProgress?.({phase: 'concordancia', batch: totalBatches, total: totalBatches, file: file.name});
    const concordance = applyConcordance(cues.map(cue => cue.text), options.glossary || []);
    cues.forEach((cue, i) => { cue.text = concordance.texts[i]; });
    const longCues = cues.filter(cue => wrapSubtitle(cue.text).split('\n').some(line => visibleLength(line) > 42));
    const base = file.name.replace(/\.[^.]+$/, '');
    const report = [
      `# Relatório de legendas — ${file.name}`,
      '',
      `Formato: ${doc.format.toUpperCase()} · Falas: ${cues.length} · Sem tradução (conferir): ${failed.size} · Linhas longas (>42): ${longCues.length} · Correções de concordância: ${concordance.fixes}`,
      '',
      correctionsReport(concordance.corrections),
      '',
      ...cues.map((cue, i) => `${i + 1}. [${cue.start} --> ${cue.end}]${cue.speaker ? ` ${cue.speaker}:` : ''}${failed.has(cue) ? ' SEM TRADUÇÃO — conferir' : ''}\n   Original: ${cue.original.replace(/\n/g, ' / ')}\n   Tradução: ${wrapSubtitle(cue.text).replace(/\n/g, ' / ')}`)
    ].join('\n') + '\n';
    results.push({name: `${base}-traduzido.${doc.format}`, text: exportSubtitles(doc, { rtl: isRtlLanguage(options.targetLanguage || '') }), reportName: `relatorio-legendas-${base}.md`, report, cues: cues.length, failed: failed.size});
  }
  if (!results.length) throw new Error('Nenhum arquivo de legenda (.srt, .vtt, .ass) marcado Traduzir.');
  return {files: results, cues: results.reduce((n, r) => n + r.cues, 0), failed: results.reduce((n, r) => n + r.failed, 0)};
}

// Oficina de legendas: sincronia, sobreposição, duração, leitura/segundo.
export function parseTime(t){
 const m=String(t||'').match(/(?:(\d+):)?(\d{1,2}):(\d{2})[,.](\d{1,3})/);
 if(!m)return 0;
 return ((Number(m[1]||0)*60+Number(m[2]))*60+Number(m[3]))*1000+Number(m[4].padEnd(3,'0'));
}
export function formatTime(ms,format='srt'){
 const total=Math.max(0,Math.round(ms));
 const h=Math.floor(total/3600000),m=Math.floor(total%3600000/60000),s=Math.floor(total%60000/1000),mmm=total%1000;
 const sep=format==='ass'||format==='ssa'?'.':(format==='vtt'?'.':',');
 const frac=format==='ass'||format==='ssa'?String(Math.floor(mmm/10)).padStart(2,'0'):String(mmm).padStart(3,'0');
 return `${format==='ass'||format==='ssa'?h:String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}${sep}${frac}`;
}
export function shiftCues(doc,deltaMs){
 for(const cue of doc.cues||[]){
  cue.start=formatTime(parseTime(cue.start)+deltaMs,doc.format);
  cue.end=formatTime(parseTime(cue.end)+deltaMs,doc.format);
  syncAssParts(doc,cue);
 }
 return doc;
}
function syncAssParts(doc,cue){
 if((doc.format==='ass'||doc.format==='ssa')&&cue.fields&&cue.parts){
  cue.parts[cue.fields.indexOf('start')]=cue.start;
  cue.parts[cue.fields.indexOf('end')]=cue.end;
  if(cue.speaker&&cue.fields.includes('name'))cue.parts[cue.fields.indexOf('name')]=cue.speaker;
 }
}
export function fixOverlaps(doc,{minGapMs=80,minDurationMs=800}={}){
 const cues=[...(doc.cues||[])].sort((a,b)=>parseTime(a.start)-parseTime(b.start));
 let fixed=0;
 cues.forEach((cue,i)=>{
  let start=parseTime(cue.start),end=parseTime(cue.end);
  if(end-start<minDurationMs){end=start+minDurationMs;fixed++}
  const next=cues[i+1];
  if(next&&end>parseTime(next.start)-minGapMs){end=Math.max(start+minDurationMs,parseTime(next.start)-minGapMs);fixed++}
  cue.start=formatTime(start,doc.format);cue.end=formatTime(end,doc.format);syncAssParts(doc,cue);
 });
 return {doc,fixed};
}
export function cueStats(doc){
 return (doc.cues||[]).map((cue,i)=>{
  const durationMs=Math.max(1,parseTime(cue.end)-parseTime(cue.start));
  const chars=visibleLength(String(cue.text||'').replace(/<[^>]+>/g,'').replace(/\s+/g,' '));
  const cps=Math.round(chars/(durationMs/1000)*10)/10;
  return {index:i+1,start:cue.start,end:cue.end,durationMs,chars,cps,speaker:cue.speaker||'',
   warnings:[...(cps>20?['leitura rápida demais (>20 caracteres/segundo)']:[]),...(durationMs<800?['duração curta (<0,8s)']:[]),...(durationMs>7000?['duração longa (>7s)']:[])]};
 });
}
export function speakersOf(doc){return [...new Set((doc.cues||[]).map(c=>c.speaker).filter(Boolean))]}
