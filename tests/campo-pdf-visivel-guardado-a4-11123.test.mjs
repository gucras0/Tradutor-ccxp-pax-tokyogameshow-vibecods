// 1.1.123: limites visíveis (CropBox/trim), hidratação do guardado
// na geração do PDF e remontagem A4 pura. Diagnóstico externo:
// renderedChars contava drawText cego — texto fora da caixa visível
// é cortado pelo visualizador e o PDF saía branco com guarda verde;
// e o checkpoint podia ter a tradução sem ela entrar nas partes.
import assert from 'node:assert'; import fs from 'node:fs'; import zlib from 'node:zlib';
import { exportPdfBook } from '../assets/api.js';
import { renderPdfDocument, createDocument } from '../assets/layout.js';
import { sanitizeLogEntry, logEvent } from '../assets/terminal.js';
let pdfLib = null;
for (const c of ['pdf-lib', '/tmp/pdf-lib.esm.min.js',
  process.env.HOME + '/workspace/ts-spaces/botao-de-traduzir-livro/node_modules/pdf-lib/dist/pdf-lib.esm.min.js'])
  try { pdfLib = await import(c); break; } catch {}
assert.ok(pdfLib, 'pdf-lib local');
const pdfText = bytes => {
  const s = Buffer.from(bytes).toString('latin1'); let out = '';
  for (const m of s.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
    let stream = m[1];
    try { stream = zlib.inflateSync(Buffer.from(m[1], 'latin1')).toString('latin1'); } catch {}
    for (const h of stream.matchAll(/<([0-9A-Fa-f]{4,})>\s*Tj/g))
      out += Buffer.from(h[1], 'hex').toString('latin1');
    out += '\n';
  }
  return out;
};
const normal = p => p === 1 ? ''
  : 'Introdução heróis corajosos aventura página ' + p + '. ' +
    'Olá mundo novo corajoso. '.repeat(60);
const makeProject = () => {
  const pages = Array.from({ length: 83 }, (_, i) => i === 0 ? ''
    : 'Introduction brave heroes page ' + (i + 1) + ' ' +
      'Hello brave world. '.repeat(60));
  const parts = [], cached = [];
  for (let s = 1; s <= 83; s += 8) {
    const e = Math.min(83, s + 7); let translation = '';
    for (let p = s; p <= e; p++)
      translation += '<!-- página ' + p + ' -->\n' + normal(p) + '\n\n';
    parts.push({ start: s, end: e, source: pages.slice(s - 1, e).join('\n'),
      translation: '' });
    cached.push(translation);
  }
  // Só a última parte na sessão; o resto só no guardado.
  parts[parts.length - 1].translation = cached[cached.length - 1];
  return { project: { pdfName: 'livro.pdf',
      targetLanguage: 'português brasileiro', pages, parts,
      pageSizes: pages.map(() => ({ width: 612, height: 792 })),
      layoutPages: pages.map((_, i) => ({ width: 612, height: 792,
        columns: 2, items: [], images: [], boxes: [], fonts: [],
        fontFiles: [], number: i + 1 })) },
    cached: cached.slice(0, -1) };
};

// 1) Hidratação: guardado entra na geração, sem retraduzir.
{
  const { project, cached } = makeProject();
  project.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
  const bytes = await exportPdfBook(project,
    { pdfLib, swornPageNumbers: true, preTranslations: cached });
  assert.equal(project.pdfReal.hydratedNow, cached.length,
    'partes hidratadas do guardado: ' + project.pdfReal.hydratedNow);
  assert.ok(project.pdfReal.cachedLoaded >= cached.length,
    'cachedLoaded: ' + project.pdfReal.cachedLoaded);
  assert.equal(project.pdfReal.missingParts, 0, 'nenhuma parte faltando');
  assert.ok(project.pdfReal.renderedChars > 10000,
    'visível após hidratação: ' + project.pdfReal.renderedChars);
  assert.equal(project.pdfReal.offBoxChars, 0, 'nada fora da caixa visível');
  assert.ok(pdfText(bytes).includes('ntrodu'), 'texto das primeiras páginas nos bytes');
}

// 2) Limites visíveis: corpo desenhado fora do trim não conta como
//    visível — vai p/ offBoxChars (visualizador cortaria tudo).
{
  const doc = createDocument({ kind: 'livro', title: 'capa',
    pages: [{ width: 612, height: 792, number: 1, columns: 2,
      language: 'português brasileiro',
      images: [{ x: 0, y: 0, width: 612, height: 792 }],
      originalItems: [
        { text: 'titulo', x: 5000, y: 80, width: 200, height: 14 },
        { text: 'corpo', x: 5000, y: 140, width: 200, height: 14 }],
      blocks: [{ type: 'paragraph',
        text: 'Introdução heróis corajosos. ' + 'Olá mundo novo. '.repeat(80) }] }] });
  const r = await renderPdfDocument(doc, pdfLib,
    { language: 'português brasileiro' });
  // 17/12/2026: geometria fora da folha reflui p/ dentro (P0 capa/
  // overlay) — nada cortado, visível de verdade, offBox honesto 0.
  assert.equal(r.offBoxChars, 0, 'nada fora da caixa: ' + r.offBoxChars);
  assert.ok(r.renderedChars > 100,
    'texto refluiu visível dentro da folha: ' + r.renderedChars);
  assert.deepEqual(r.cropBox, [0, 0, 612, 792], 'CropBox declarado');
}

// 3) Fallback A4 puro: corpo que some remonta em A4 digital
//    (CropBox 595x842), sem herdar geometria/perfil do scan.
{
  const { project, cached } = makeProject();
  project.parts.forEach((part, i) => {
    part.translation = (cached[i] || part.translation)
      .replace(/^/gm, '[^1]: '); });
  project.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
  const bytes = await exportPdfBook(project,
    { pdfLib, swornPageNumbers: true, profile: 'grafica' });
  assert.equal(project.pdfReal.why, 'remontado-simples');
  assert.deepEqual(project.pdfReal.cropBox, [0, 0, 595, 842],
    'A4 puro no fallback: ' + project.pdfReal.cropBox);
  assert.ok(project.pdfReal.renderedChars > 10000, 'visível no A4');
  assert.ok(pdfText(bytes).includes('ntrodu'), 'texto no A4');
}

// 4) Ticket leva a auditoria fechada (só números).
{
  const entry = sanitizeLogEntry('order-proof',
    { pdfRendered: 141200, pdfOffBox: 0, pdfCached: 10,
      pdfHydrated: 10, pdfMissing: 0, pdfPath: 'pagina' });
  assert.equal(entry.data.pdfOffBox, 0);
  assert.equal(entry.data.pdfCached, 10);
  const line = logEvent('pt', entry.kind, entry.data);
  assert.ok(line.includes('pdfOffBox=0') && line.includes('pdfCached=10') &&
    line.includes('pdfMissing=0'), 'linha do ticket com auditoria');
  const basico = fs.readFileSync('assets/basico.js', 'utf8');
  assert.ok(basico.includes('savedParts.get(opts.jobKey)'),
    'checkpoint entra na geração do PDF');
  const layout = fs.readFileSync('assets/layout.js', 'utf8');
  assert.ok(layout.includes("PDFName.of('CropBox')"), 'CropBox explícito');
  assert.ok(layout.includes('offBoxCount'), 'contador fora da caixa');
}
console.log('campo-pdf-visivel-guardado-a4-11123 ok');
