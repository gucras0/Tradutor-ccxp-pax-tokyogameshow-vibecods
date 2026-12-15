// 1.1.122 campo: PDF de 83 páginas saiu branco (só "Página 1 de
// 83") com tradução pronta, sem ticket novo aberto. A guarda
// anti-branco comparava plano x blocos que sobraram e nunca
// conferia o PDF montado contra as PARTES; teste anterior só
// conferia pdfPath, não o texto dentro dos bytes. Agora:
// verificação pós-render (placedChars x partes), remontagem
// simples A4/fonte padrão quando colocou <40%, topo saneado
// (marginY gigante não empurra o texto p/ fora da vista) e
// pdfPlaced/pdfBytes no log do ticket.
import assert from 'node:assert'; import fs from 'node:fs'; import zlib from 'node:zlib';
import { exportPdfBook } from '../assets/api.js';
import { layoutBookPage } from '../assets/layout.js';
import { sanitizeLogEntry, logEvent } from '../assets/terminal.js';
let pdfLib = null;
for (const c of ['pdf-lib', '/tmp/pdf-lib.esm.min.js',
  process.env.HOME + '/workspace/ts-spaces/botao-de-traduzir-livro/node_modules/pdf-lib/dist/pdf-lib.esm.min.js'])
  try { pdfLib = await import(c); break; } catch {}
assert.ok(pdfLib, 'pdf-lib local');

// Texto de verdade dentro dos bytes: infla os fluxos e decodifica
// as strings hexadecimais dos operadores Tj.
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
const makeProject = (translatePage, layout = {}) => {
  const pages = Array.from({ length: 83 }, (_, i) => i === 0 ? ''
    : 'Introduction brave heroes adventure world page ' + (i + 1) + ' ' + 'Hello brave world. '.repeat(60));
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
      margins: { marginX: 5000, marginY: 5000 }, ...layout })) };
};
const normal = p => p === 1 ? ''
  : p === 2 ? 'DESIGNAÇÃO DE IDENTIDADE West End Games WEG D6 System marcas Purgatory Publishing LICENÇA DE JOGO ABERTO versão 1.0a Wizards of the Coast. '.repeat(4)
  : 'Introdução heróis corajosos aventura mundo página ' + p + '. ' + 'Olá mundo novo corajoso. '.repeat(60);

// 1) Geometria envenenada: texto da tradução DENTRO dos bytes,
//    capa branca preservada, designação na p.2, 83 páginas.
{
  const project = makeProject(normal);
  project.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
  const bytes = await exportPdfBook(project, { pdfLib, swornPageNumbers: true });
  const text = pdfText(bytes);
  assert.ok(text.includes('DESIGNA'), 'designação nos bytes do PDF');
  assert.ok(text.includes('ntrodu'), 'introdução nos bytes do PDF');
  assert.equal(project.pdfReal.pages, 83);
  assert.equal(project.pdfReal.firstPage, 2, 'capa vazia é do livro');
  const partsChars = project.parts.reduce((n, p) => n + p.translation.length, 0);
  assert.ok(project.pdfReal.placedChars > partsChars * 0.4,
    'placedChars confere contra as partes: ' + project.pdfReal.placedChars);
  assert.ok(project.pdfReal.bytes > 50000, 'PDF com corpo não é folha em branco');
}

// 2) Corpo que some do plano (só nota de rodapé): remontagem
//    simples coloca o texto no corpo, sem entregar branco.
{
  const project = makeProject(p => p === 1 ? ''
    : '[^1]: Introdução heróis corajosos página ' + p + '. ' + 'Olá mundo novo corajoso. '.repeat(60));
  project.verifyFix ??= { ok: true }; // LIC-145: fixture completa carimbada
  const bytes = await exportPdfBook(project, { pdfLib, swornPageNumbers: true });
  const text = pdfText(bytes);
  assert.equal(project.pdfReal.why, 'remontado-simples',
    'verificação pós-render remontou simples');
  assert.ok(text.includes('ntrodu'), 'texto remontado nos bytes');
  assert.ok(project.pdfReal.placedChars > 10000, 'corpo colocado na folha');
}

// 3) Topo saneado: marginY gigante não empurra a 1ª linha p/
//    18% da folha (página parecia branca na tela).
{
  const layout = layoutBookPage(
    { width: 612, height: 792, columns: 2, marginX: 5000, marginY: 5000,
      blocks: [{ type: 'paragraph', text: 'Introdução heróis corajosos. '.repeat(40) }] },
    (t, size) => String(t).length * size * 0.5, { language: 'português' });
  const first = layout.placed.find(l => l.text);
  assert.ok(first && first.y <= 72, 'primeira linha no topo saneado: y=' + first?.y);
}

// 4) Ticket leva os números do PDF montado (só números).
{
  const entry = sanitizeLogEntry('order-proof',
    { pdfPlaced: 12345, pdfBytes: 67890, pdfPath: 'pagina' });
  assert.equal(entry.data.pdfPlaced, 12345);
  assert.equal(entry.data.pdfBytes, 67890);
  assert.ok(logEvent('pt', entry.kind, entry.data).includes('pdfPlaced=12345'), 'linha do ticket com pdfPlaced');
  const basico = fs.readFileSync('assets/basico.js', 'utf8');
  assert.ok(basico.includes('pdfPlaced:r.placedChars'), 'basico loga pdfPlaced');
}
console.log('campo-pdf-branco-11120 ok');
