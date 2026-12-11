import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { scannedPageNumbers, mergeOcrPages, ocrPageMarker, buildPrompt, buildFixPrompt, createProject, exportReport, alignmentRecord } from '../assets/api.js';
import { ocrPagesWith } from '../assets/manga.js';

// Detecção: página quase sem texto + imagem = escaneada/só imagem.
// Texto normal não é; página em branco sem imagem também não.
const pages = ['Texto normal da página, bem mais de vinte caracteres.', '', '12', ''];
const layout = [{ images: [{}] }, { images: [{}] }, { images: [{}] }, { images: [] }];
assert.deepEqual(scannedPageNumbers(pages, layout), [2, 3]);
assert.deepEqual(scannedPageNumbers(pages), [2, 3, 4], 'sem geometria (textOnly), só o texto julga');
assert.deepEqual(scannedPageNumbers(['x'.repeat(30)]), []);

// Fusão: só preenche página vazia, marcado para revisão; nunca
// sobrescreve texto extraível; OCR vazio/erro não inventa nada.
const merged = mergeOcrPages(pages, [
  { page: 1, text: 'OCR não pode sobrescrever', confidence: 99 },
  { page: 2, text: 'Texto reconhecido da imagem.', confidence: 87.4 },
  { page: 3, text: '   ', confidence: 10 },
  { page: 99, text: 'fora do livro', confidence: 50 },
]);
assert.equal(merged.pages[0], pages[0]);
assert.equal(merged.pages[1], `${ocrPageMarker(2)}\nTexto reconhecido da imagem.`);
assert.equal(merged.pages[2], '12', 'OCR vazio mantém a página como estava');
assert.deepEqual(merged.ocrPages, [{ page: 2, confidence: 87.4, chars: 28,
  rawChars: 28, afterOcrCleanChars: 28, ocrRemovedChars: 0 }]);
assert.deepEqual(merged.failed, [3]);

// Prompt: regra do marcador OCR só entra quando há página de OCR —
// manter o marcador, traduzir só o reconhecido, não inventar.
const partOcr = { source: `<!-- página 2 -->\n${merged.pages[1]}` };
assert.match(buildPrompt(partOcr, []), /marcador <!-- OCR página N -->/);
assert.match(buildPrompt(partOcr, []), /não invente palavra que o OCR não leu/);
assert.match(buildFixPrompt(partOcr, [], []), /não invente palavra que o OCR não leu/);
assert.doesNotMatch(buildPrompt({ source: '<!-- página 1 -->\nTexto normal.' }, []), /OCR página/);

// Relatório e alinhamento marcam a página de OCR para conferir.
const project = createProject({ pages: merged.pages, pdfName: 'escaneado.pdf' });
project.ocrPages = merged.ocrPages; project.ocrFailed = merged.failed;
assert.match(exportReport(project), /OCR \(conferir\): 1 página escaneada reconhecida \(p\. 2, 87%\)/);
assert.match(exportReport(project), /Sem texto reconhecido: p\. 3/);
assert.match(alignmentRecord(project), /Página 2:.*OCR da imagem escaneada \(conferir\)/);

// Orquestração página a página: uma de cada vez (memória do Android),
// canvas solto ao fim de cada página, erro numa não derruba o resto.
let active = 0, maxActive = 0;
const canvases = [], progress = [];
const results = await ocrPagesWith([2, 3, 4], {
  onProgress: p => progress.push(p),
  renderPage: async page => { const c = { width: 1800, height: 2400, page }; canvases.push(c); return c; },
  recognize: async canvas => {
    active++; maxActive = Math.max(maxActive, active);
    await new Promise(r => setTimeout(r, 5));
    active--;
    if (canvas.page === 3) throw new Error('falha simulada');
    return { text: `texto da página ${canvas.page}`, confidence: 90 };
  },
});
assert.equal(maxActive, 1, 'OCR uma página de cada vez');
assert.ok(canvases.every(c => c.width === 0 && c.height === 0), 'canvas solto por página');
assert.deepEqual([...new Set(progress.map(p => p.page))], [2, 3, 4], 'páginas em ordem');
assert.equal(progress[progress.length - 1].done, 3, 'progresso conta prontas + ETA');
assert.deepEqual(results.map(r => [r.page, r.text, r.error || null]),
  [[2, 'texto da página 2', null], [3, '', 'falha simulada'], [4, 'texto da página 4', null]]);

// UI/fluxo: desligado por padrão, em Mais opções, sem redesenhar a
// primeira página; livro todo escaneado sem OCR para (não inventa);
// com OCR ligado, reaproveita o Tesseract do mangá e avisa o tempo.
const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
const api = readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(app, /ocrScanned:false/, 'OCR desligado por padrão');
assert.match(app, /moreOptions\('Mais opções: prévia, estimativa, testar chave, só diagramar, tipo e exemplo'[\s\S]*?\.\.\.ocrToggleNodes\(\)/);
assert.match(app, /cerca de meio minuto a um minuto por página/, 'avisa o tempo na UI');
assert.match(app, /pages\.every\(t=>String\(t\|\|''\)\.trim\(\)\.length<20\)/, 'livro todo sem texto e sem OCR para');
assert.match(app, /a IA não deve inventar/);
assert.match(app, /load\('manga'\)[\s\S]{0,200}ocrScannedPdfPages\(bookFile/);
assert.match(app, /OCR da página escaneada \$\{index\} de \$\{total\}/);
assert.match(api, /scannedPages = collectPages \? scannedPageNumbers\(pages, textOnly \? null : layoutPages\) : \[\]/);
assert.match(manga, /export async function ocrScannedPdfPages/);
assert.match(manga, /tessedit_pageseg_mode: '3'/, 'segmentação de página de livro, não de balão');
assert.match(manga, /'por\+eng'/, 'língua automática no livro não usa o jpn+eng do mangá');

// Textos novos nas 37 línguas, guarani em segundo, chaves em paridade.
const keys = JSON.parse(readFileSync(new URL('../assets/i18n/keys.json', import.meta.url), 'utf8'));
for (let i = 85; i <= 92; i++) assert.ok(keys[`y${i}`]?.trim(), `keys.y${i}`);
assert.match(keys.y85, /desligado por padrão/);
const gn = JSON.parse(readFileSync(new URL('../assets/i18n/gn.json', import.meta.url), 'utf8'));
for (let i = 85; i <= 92; i++) {
  assert.ok(gn[`y${i}`]?.trim() && gn[`y${i}`] !== keys[`y${i}`], `gn.y${i} traduzido`);
  assert.deepEqual([...gn[`y${i}`].matchAll(/\{\d+\}/g)].map(m => m[0]),
    [...keys[`y${i}`].matchAll(/\{\d+\}/g)].map(m => m[0]), `gn.y${i} placeholders`);
}
console.log('ocr-livro-escaneado ok — detecção, OCR opcional página a página, marcado p/ revisão, 37 línguas');
