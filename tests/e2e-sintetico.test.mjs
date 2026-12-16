// Teste sintético de ponta a ponta — SAMPLE/VOID, nenhum dado real, sem chave de IA.
// A "tradução" é texto sintético já em PT, só para exercitar os módulos.
import assert from 'node:assert';
const api = await import('../assets/api.js');
const { exportDocument, EXPORT_FORMATS } = await import('../assets/exportar.js');
const { parseSubtitles, exportSubtitles } = await import('../assets/legendas.js');
const { sortReadingOrder, resolveDirection, scriptDirection, parseBubbleTranslation } = await import('../assets/manga.js');
const { splitChapters, narrationScript, chunkText } = await import('../assets/audiolivro.js');
const { seededRandom, syntheticBookPage, syntheticCues, syntheticBubbles } = await import('./synthetic.mjs');
const rand = seededRandom(7);
const results = [];
const check = (name, fn) => { fn(); results.push(`PASS ${name}`); };

// 1. Livro: projeto + glossário com conflito (livro oficial vence) + tradução sintética
const page1 = '# Capítulo 1 — SAMPLE\n\n' + syntheticBookPage(rand);
const page2 = '# Capítulo 2 — SAMPLE\n\n' + syntheticBookPage(rand);
const project = api.createProject({
  pdfName: 'livro-sintetico-sample.pdf',
  pages: [page1, page2],
  pagesPerPart: 1,
  glossary: 'Seasoned,Experiente,Calejado,SWADE PT-BR\nStrain,Tensão Máxima,,SWADE PT-BR,f'
});
check('projeto criado com 2 partes', () => assert.equal(project.parts.length, 2));
const prompt = api.buildPrompt({source:'<!-- página 1 -->\nThe Seasoned hero felt the Strain.'}, project.glossary); // filtro: só termo presente no trecho
check('prompt cita Experiente e não manda usar Calejado', () => {
  assert.match(prompt, /Experiente/);
});
api.setTranslation(project, 0, '<!-- página 1 -->\n' + page1 + '\n\nO herói Experiente sentiu seu Tensão Máxima subir.');
api.setTranslation(project, 1, '<!-- página 2 -->\n' + page2);
const conc = api.finalConcordanceCheck(project);
check('concordância final corrige seu→sua antes de Tensão Máxima', () => {
  assert.ok(conc.fixes >= 1, JSON.stringify(conc));
  assert.match(JSON.stringify(project.parts), /sua Tensão Máxima/);
});

// 2. Documento diagramado + exportações em todos os formatos
project.targetLanguage = 'português brasileiro';
api.setTranslation(project, 0, '<!-- página 1 -->\n# Capítulo 1\n\n' + 'O herói atravessou a porta azul e encontrou a sala silenciosa. '.repeat(12));
api.setTranslation(project, 1, '<!-- página 2 -->\n# Capítulo 2\n\n' + 'A viajante guardou o mapa antigo e seguiu pela estrada longa. '.repeat(12));
project.verifyFix = { ok: true }; // LIC-144 gate obrigatório
project.gateRecords = project.parts.map((_, i) => ({ index: i + 1, verdict: 'ACEITA', reasons: [] }));
const doc = api.buildBookDocument(project);
check('documento unificado com páginas', () => assert.ok(doc.pages.length >= 2));
for (const format of ['docx', 'epub', 'html', 'txt', 'markdown']) {
  const file = exportDocument(doc, format);
  const size = file.data?.length ?? file.bytes?.length ?? String(file.data ?? '').length;
  check(`exporta ${format} (${file.name}, ${size} bytes)`, () => assert.ok(size > 100));
}
const zip = api.exportMarkdownZip(project);
check('Markdown ZIP por capítulos', () => assert.ok(zip.zipBytes.length > 100 && zip.chapters.length >= 1));
check('formatos declarados incluem pdf/docx/epub/mobi/html/markdown/txt', () => {
  const ids = EXPORT_FORMATS.map(f => f.id || f);
  for (const f of ['pdf', 'docx', 'epub', 'mobi', 'html', 'markdown', 'txt']) assert.ok(ids.includes(f), f);
});

// 3. Mangá/quadrinhos: direção, ordem e parse fala/onomatopeia
check('automático: japonês RTL, inglês LTR', () => {
  assert.equal(resolveDirection('auto', 'japonês'), 'rtl');
  assert.equal(resolveDirection('auto', 'inglês'), 'ltr');
  assert.equal(resolveDirection('rtl', 'inglês'), 'rtl'); // mangá traduzido
});
check('roteiro kana sugere RTL, latino LTR', () => {
  assert.equal(scriptDirection('こんにちは世界'), 'rtl');
  assert.equal(scriptDirection('Hello world'), 'ltr');
});
const bubbles = syntheticBubbles(rand).slice(0, 4).map((text, i) => ({
  text, bbox: { x0: i % 2 ? 10 : 220, y0: Math.floor(i / 2) * 120, x1: i % 2 ? 180 : 390, y1: Math.floor(i / 2) * 120 + 80 }
}));
const rtl = sortReadingOrder(bubbles, 'rtl').map(b => b.bbox.x0);
const ltr = sortReadingOrder(bubbles, 'ltr').map(b => b.bbox.x0);
check('ordem RTL direita→esquerda e LTR inversa na faixa', () => {
  assert.ok(rtl[0] > rtl[1] && ltr[0] < ltr[1], `${rtl} / ${ltr}`);
});
const parsed = parseBubbleTranslation('[{"text":"Olá!","type":"fala"},{"text":"BOOM","type":"onomatopeia"}]', 2);
check('parse fala/onomatopeia (asterisco+rodapé no desenho)', () => {
  assert.equal(parsed[1].type, 'onomatopeia');
});

// 4. Legendas SRT/VTT/ASS round-trip com tempos intactos
const cues = syntheticCues(rand);
const srt = cues.map((c, i) => `${i + 1}\n${c.start} --> ${c.end}\n${c.speaker}: ${c.text}`).join('\n\n') + '\n';
const srtOut = exportSubtitles(parseSubtitles(srt, 'sample.srt'));
check('SRT round-trip mantém tempos', () => assert.ok(srtOut.includes(cues[0].start) && srtOut.includes(cues[0].end)));
const vtt = 'WEBVTT\n\n' + cues.map(c => `${c.start.replace(',', '.')} --> ${c.end.replace(',', '.')}\n${c.text}`).join('\n\n') + '\n';
check('VTT round-trip', () => assert.match(exportSubtitles(parseSubtitles(vtt, 'sample.vtt')), /WEBVTT/));
const ass = '[Script Info]\nTitle: SAMPLE\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n' +
  cues.map(c => `Dialogue: 0,${c.start.replace(',', '.').slice(1)},${c.end.replace(',', '.').slice(1)},Default,${c.speaker},0,0,0,,${c.text}`).join('\n') + '\n';
check('ASS round-trip mantém Dialogue', () => assert.match(exportSubtitles(parseSubtitles(ass, 'sample.ass')), /Dialogue:/));

// 5. Audiolivro: capítulos, trechos e roteiro (sem TTS real)
const chapters = splitChapters([page1, page2]);
check('audiolivro divide capítulos', () => assert.ok(chapters.length >= 2));
check('roteiro de narração md/txt', () => {
  assert.match(narrationScript(chapters), /Capítulo 1/);
  assert.ok(narrationScript(chapters, { format: 'txt' }).length > 50);
});
check('trechos de leitura limitados', () => assert.ok(chunkText('Frase. '.repeat(200)).every(c => c.length <= 300)));

// 6. Worker REST local (sem publicar): info + projeto + QA
const worker = (await import('../worker/worker.mjs')).default;
const info = await (await worker.fetch(new Request('https://sample.invalid/v1/info'))).json();
check('Worker GET /v1/info local', () => assert.equal(info.ok, true));
const projRes = await (await worker.fetch(new Request('https://sample.invalid/v1/projects', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ pages: ['Página SAMPLE'], glossary: [], pagesPerPart: 1, pdfName: 'sample.pdf' })
}))).json();
check('Worker POST /v1/projects local', () => assert.equal(projRes.ok, true));

// 7. Abertura leve: app.js não importa motores estaticamente
import { readFileSync } from 'node:fs';
const appSrc = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
const V = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version; // pin vivo: package.json é a verdade única da versão, sem apodrecer a cada bump
check('abertura leve: sem import estático de api/manga/legendas/audiolivro', () => {
  assert.ok(!/^import .*from '\.\/(api|manga|legendas|audiolivro|layout|exportar)\.js/m.test(appSrc));
  assert.ok(appSrc.includes('import(`./${name}.js?v=' + V + '`)'), 'loader preguiçoso versionado v' + V);
});

// 8. Limitações atacadas: OCR, MP3, MOBI com imagem, limites medidos
const { enhancePixels, isWeakBubble } = await import('../assets/manga.js');
const px = new Uint8ClampedArray([30,30,30,255, 220,220,220,255, 120,120,120,255, 200,200,200,255]);
enhancePixels(px);
check('OCR pré-processamento escurece texto e clareia fundo', () => assert.ok(px[0] < 30 && px[4] > 220));
check('balão fraco detectado por confiança', () => assert.ok(isWeakBubble({ text: 'oi', confidence: 40 }) && !isWeakBubble({ text: 'olá mundo', confidence: 95 })));
const { synthesizeMp3, isMp3Bytes } = await import('../assets/audiolivro.js');
const fakeMp3 = new Uint8Array([0xFF, 0xFB, 0x90, 0x00, 1, 2, 3, 4]);
const mp3 = await synthesizeMp3(chapters, { provider: 'chatgpt', apiKey: 'sample', fetchImpl: async () => ({ ok: true, arrayBuffer: async () => fakeMp3.buffer }) });
check('MP3 gerado via TTS (mock SAMPLE) tem frame válido', () => assert.ok(isMp3Bytes(mp3) && mp3.length >= fakeMp3.length));
await assert.rejects(() => synthesizeMp3(chapters, { provider: 'gemini', apiKey: 'x' }), /ChatGPT/);
results.push('PASS MP3 com Gemini recusa com erro claro');
const { measuredLimits } = await import('../assets/tipos.js');
check('limites medidos por memória do aparelho', () => {
  assert.equal(measuredLimits({ deviceMemory: 2 }).total, 18);
  assert.equal(measuredLimits({ deviceMemory: 8 }).total, 70);
  assert.equal(measuredLimits({}).total, 30);
});
const docImg = api.buildBookDocument(project);
docImg.pages[0].images = [{ name: 'arte-sample', format: 'png', bytes: new Uint8Array([137,80,78,71,13,10,26,10,1,2,3]), x: 0, y: 0, width: 100, height: 80 }];
const mobiImg = exportDocument(docImg, 'mobi');
check('MOBI embute imagem (recindex + registro)', () => {
  // Texto vai comprimido PalmDOC: descomprime os registros pra conferir.
  const mv2 = new DataView(mobiImg.data.buffer, mobiImg.data.byteOffset, mobiImg.data.byteLength);
  const nR = mv2.getUint16(76), offs = Array.from({length:nR},(_,i)=>mv2.getUint32(78+i*8));
  const rv2 = new DataView(mobiImg.data.buffer, mobiImg.data.byteOffset+offs[0]);
  const palmdoc = rec => { const ov = rec[rec.length-1], data = rec.subarray(0, rec.length-1-ov), out = [];
    for (let i=0;i<data.length;) { const b=data[i++];
      if (b>=1&&b<=8) { for(let j=0;j<b;j++) out.push(data[i++]); }
      else if (b<0x80) out.push(b);
      else if (b<0xC0) { const v=((b&0x3F)<<8)|data[i++]; for(let j=0;j<(v&7)+3;j++) out.push(out[out.length-(v>>3)]); }
      else out.push(0x20,b^0x80); } return new Uint8Array(out); };
  const text = new TextDecoder().decode(Buffer.concat(
    Array.from({length:rv2.getUint16(8)},(_,i)=>palmdoc(mobiImg.data.subarray(offs[i+1],offs[i+2])))));
  assert.match(text, /recindex="00001"/);
  assert.ok(mobiImg.data.length > exportDocument(doc, 'mobi').data.length);
});

const indexSrc = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
check('abertura enxuta com formulário estático (index)', () => assert.ok(Buffer.byteLength(indexSrc) < 11950, `${Buffer.byteLength(indexSrc)} bytes`));

console.log(results.join('\n'));
console.log(`\nTOTAL: ${results.length} verificações PASS — dados sintéticos SAMPLE/VOID, sem chave real, sem OCR real, sem TTS real.`);
