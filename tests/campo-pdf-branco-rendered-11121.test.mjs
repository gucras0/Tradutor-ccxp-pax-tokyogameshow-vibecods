// 1.1.122: a guarda anti-branco media o PLANO (placedChars), não o
// desenhado. Fonte sem glifo devolve run vazio no drawText, o plano
// contava o texto e o PDF saía branco só com o número da página
// (diagnóstico da IA externa lendo o pacote numerado, 16 partes).
// Agora renderPdfDocument conta renderedChars no ponto de desenho,
// a guarda usa renderedChars/páginas desenhadas, pdfReal e ticket
// levam pdfRendered/pdfRenderedPages/pdfRenderedFirst (só números).
import assert from 'node:assert'; import fs from 'node:fs'; import zlib from 'node:zlib';
import { exportPdfBook } from '../assets/api.js';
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
const makeProject = translatePage => {
  const pages = Array.from({ length: 83 }, (_, i) => i === 0 ? ''
    : 'Introduction brave heroes page ' + (i + 1) + ' ' + 'Hello brave world. '.repeat(60));
  const parts = [];
  for (let s = 1; s <= 83; s += 8) {
    const e = Math.min(83, s + 7); let translation = '';
    for (let p = s; p <= e; p++)
      translation += '<!-- página ' + p + ' -->\n' + translatePage(p) + '\n\n';
    parts.push({ start: s, end: e, translation });
  }
  return { pdfName: 'livro.pdf', targetLanguage: 'português brasileiro',
    pages, parts, pageSizes: pages.map(() => ({ width: 612, height: 792 })),
    layoutPages: pages.map((_, i) => ({ width: 612, height: 792, columns: 2,
      items: [], images: [], boxes: [], fonts: [], fontFiles: [], number: i + 1,
      margins: { marginX: 5000, marginY: 5000 } })) };
};
const normal = p => p === 1 ? ''
  : 'Introdução heróis corajosos aventura página ' + p + '. ' + 'Olá mundo novo corajoso. '.repeat(60);

// 1) PDF normal: renderedChars conta o desenhado e bate com os bytes.
{
  const project = makeProject(normal);
  project.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
  const bytes = await exportPdfBook(project, { pdfLib, swornPageNumbers: true });
  const partsChars = project.parts.reduce((n, p) => n + p.translation.length, 0);
  assert.ok(project.pdfReal.renderedChars > partsChars * 0.4,
    'renderedChars confere contra as partes: ' + project.pdfReal.renderedChars);
  assert.ok(project.pdfReal.renderedPagesWithText >= 80,
    'páginas desenhadas: ' + project.pdfReal.renderedPagesWithText);
  assert.equal(project.pdfReal.renderedFirstPage, 2, 'capa vazia, desenho começa p.2');
  assert.ok(pdfText(bytes).includes('ntrodu'), 'texto nos bytes');
}
// 2) Corpo que some (só nota de rodapé): guarda pelo desenhado
//    remonta simples e entrega texto, nunca branco.
{
  const project = makeProject(p => p === 1 ? ''
    : '[^1]: Introdução heróis corajosos página ' + p + '. ' + 'Olá mundo novo corajoso. '.repeat(60));
  project.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
  const bytes = await exportPdfBook(project, { pdfLib, swornPageNumbers: true });
  assert.equal(project.pdfReal.why, 'remontado-simples');
  assert.ok(project.pdfReal.renderedChars > 10000, 'desenhado após remontagem');
  assert.ok(pdfText(bytes).includes('ntrodu'), 'texto remontado nos bytes');
}
// 3) Ticket leva os números do desenhado; guarda usa renderedChars.
{
  const entry = sanitizeLogEntry('order-proof',
    { pdfRendered: 23456, pdfRenderedPages: 82, pdfRenderedFirst: 2, pdfPath: 'pagina' });
  assert.equal(entry.data.pdfRendered, 23456);
  assert.equal(entry.data.pdfRenderedPages, 82);
  const line = logEvent('pt', entry.kind, entry.data);
  assert.ok(line.includes('pdfRendered=23456') && line.includes('pdfRenderedPages=82'),
    'linha do ticket com pdfRendered');
  const api = fs.readFileSync('assets/api.js', 'utf8');
  assert.ok(api.includes('r.renderedChars ?? r.placedChars'), 'guarda mede desenhado');
  const layout = fs.readFileSync('assets/layout.js', 'utf8');
  assert.ok(layout.includes('countDrawn(sub.text') && layout.includes('renderedCount += text.length'), 'contador visível no drawText'); // 1.1.123: só dentro da caixa
  const basico = fs.readFileSync('assets/basico.js', 'utf8');
  assert.ok(basico.includes('pdfRendered:r.renderedChars'), 'basico loga pdfRendered');
}
console.log('campo-pdf-branco-rendered-11121 ok');
