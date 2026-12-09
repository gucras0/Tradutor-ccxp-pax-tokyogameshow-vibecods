// Estudo em fases (Voyager/Minetester) conferido contra 1.1.8:
// já existia subglossário/4 paralelo/QA imediato/reparo pontual.
// Faltava: pré-estudo local de candidatos, nota aprendida pras
// partes seguintes e métricas do episódio.
import assert from 'node:assert';
import { candidateTerms, noteTermsFromTranslation, buildPrompt, createProject, automateTranslation, exportReport } from '../assets/api.js';

const pages = [
  'The **Fumble** rule. Fumble again. Fumble once more. The Dark Lord waits. Dark Lord speaks. Dark Lord leaves.',
  'More Fumble here and the Dark Lord returns for another Fumble.'];
const cand = candidateTerms(pages, [{ original: 'Dark Lord', translation: 'Senhor das Trevas' }]);
assert.ok(cand.some(c => c.term === 'Fumble'), 'candidato fora do glossário: ' + JSON.stringify(cand));
assert.ok(!cand.some(c => c.term === 'Dark Lord'), 'termo do glossário não é candidato');
assert.deepEqual(noteTermsFromTranslation('sofreu fumble [N. do T.: falha crítica] e caiu'), ['fumble']);
const prompt = buildPrompt({ source: '<!-- página 1 -->\nOn a fumble, drop it. Fumble again.' }, [],
  { noteTerms: ['fumble'], candidateTerms: cand });
assert.ok(prompt.includes('já anotados') && prompt.includes('fumble'), 'nota aprendida vai no prompt seguinte');

// Episódio completo com IA simulada: métricas + aprendizado entre partes.
const book = Array.from({ length: 6 }, (_, i) =>
  `Pagina ${i + 1} Fumble Fumble Fumble texto suficiente para traduzir conferir. `.repeat(60));
const prompts = [];
const fetchImpl = async (url, init) => {
  const text = JSON.parse(init.body).contents[0].parts[0].text;
  prompts.push(text);
  const n = text.match(/Pagina (\d+)/)[1];
  return { ok: true, status: 200, headers: { get: () => null },
    json: async () => ({ candidates: [{ content: { parts: [{ text:
      `<!-- página ${n} -->\nTraduzido fumble [N. do T.: sem equivalente consagrado; falha crítica] ` + 'texto '.repeat(80) }] } }] }) };
};
const project = createProject({ pages: book, glossary: [] });
const result = await automateTranslation(project, { provider: 'gemini', apiKey: 'x',
  targetLanguage: 'português brasileiro', concurrency: 1, fetchImpl, maxFixRounds: 0 });
assert.ok(result.metrics.attempted >= 2 && result.metrics.firstPassRate >= 0, 'métricas do episódio');
assert.ok(result.metrics.candidateTerms.some(c => /fumble/i.test(c.term)), 'pré-estudo no episódio');
assert.ok(result.metrics.noteTerms.includes('fumble'), 'nota aprendida registrada');
assert.ok(prompts.slice(1).some(p => p.includes('já anotados')), 'parte seguinte recebe a nota aprendida');
assert.ok(exportReport(project).includes('Episódio:'), 'relatório traz métricas');
console.log('ok estudo-ondas-metricas', result.metrics);

// Segredos conferidos: footerNotes em todos os formatos, não só TXT.
import { createDocument } from '../assets/layout.js';
import { exportTxt, exportMarkdownDoc, exportHtml, exportDocx, exportEpub, exportMobi } from '../assets/exportar.js';
const fdoc = createDocument({ kind: 'livro', title: 'T', pages: [{ width: 400, height: 600, number: 1, columns: 1, images: [],
  blocks: [{ type: 'paragraph', text: 'Corpo.' }], footerNotes: ['Nota de rodapé secreta.'] }] });
for (const [name, out] of [['txt', exportTxt(fdoc)], ['md', exportMarkdownDoc(fdoc)], ['html', exportHtml(fdoc)],
  ['docx', new TextDecoder().decode(exportDocx(fdoc))], ['epub', new TextDecoder().decode(exportEpub(fdoc))],
  ])
  assert.ok(out.includes('Nota de rodapé secreta'), 'footerNotes no ' + name);
const mobi = exportMobi(fdoc), mv = new DataView(mobi.buffer, mobi.byteOffset, mobi.byteLength);
const n = mv.getUint16(76), offs = Array.from({length:n},(_,i)=>mv.getUint32(78+i*8));
const rec = mobi.subarray(offs[1], offs[2]), data = rec.subarray(0, rec.length-1-rec[rec.length-1]), out=[];
for (let i=0;i<data.length;) { const b=data[i++];
  if (b>=1&&b<=8) for(let j=0;j<b;j++) out.push(data[i++]);
  else if (b<0x80) out.push(b);
  else if (b<0xC0) { const v=((b&0x3F)<<8)|data[i++]; for(let j=0;j<(v&7)+3;j++) out.push(out[out.length-(v>>3)]); }
  else out.push(0x20,b^0x80); }
assert.ok(new TextDecoder().decode(new Uint8Array(out)).includes('Nota de rodapé secreta'), 'footerNotes no mobi');
console.log('ok footerNotes todos formatos');
