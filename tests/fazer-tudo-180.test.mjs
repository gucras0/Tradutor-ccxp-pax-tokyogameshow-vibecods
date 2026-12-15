// LIC-180: documento fornecido divergente nunca vira entrega e
// PDF gerado é reaberto antes de sair. Mock sem rede/fichinha.
import assert from 'node:assert/strict';
import { inflateSync } from 'node:zlib';
const api = await import('../assets/api.js');
const pdfLib = await import('pdf-lib');

const bom = () => ({
  parts: [{ source: 'Ola mundo. A porta azul esta aberta.',
    translation: 'Hello world. The blue door is open.', start: 1, end: 1 }],
  pages: ['Ola mundo. A porta azul esta aberta.'],
  targetLanguage: 'inglês', verifyFix: { ok: true },
  suspectParts: [], pendingRepair: [] });
const textoPdf = bytes => {
  const b = Buffer.from(bytes); let i = 0, out = '';
  while ((i = b.indexOf('stream', i)) >= 0) {
    let start = i + 6;
    if (b[start] === 13) start++;
    if (b[start] === 10) start++;
    const end = b.indexOf('endstream', start);
    if (end < 0) break;
    try { out += inflateSync(b.subarray(start, end)).toString('latin1'); } catch {}
    i = end + 9;
  }
  // Tj em hex WinAnsi: decodifica p/ texto de verdade.
  return out.replace(/<([0-9A-Fa-f\s]+)>\s*Tj/g, (_, hex) =>
    Buffer.from(hex.replace(/\s/g, ''), 'hex').toString('latin1'));
};

// 1) Negativo: documento trocado pelo chamador não pode sair no
// lugar do projeto conferido pelo gate. Remonta do projeto ou barra;
// nunca entrega o texto divergente como pronto.
{
  const project = bom();
  const divergente = api.buildBookDocument(project);
  divergente.pages[0].blocks = [{ type: 'paragraph',
    text: 'TEXTO DIVERGENTE QUE NAO PASSOU PELO GATE.' }];
  const bytes = await api.exportPdfBook(project,
    { pdfLib, fontkit: null, unicodeFonts: null, pixelEye: false, document: divergente, enforceExportGate: true });
  assert.ok(!textoPdf(bytes).includes('DIVERGENTE'),
    'documento divergente vazou para o PDF');
  assert.ok(textoPdf(bytes).includes('Hello world'), 'texto do projeto presente');
  assert.equal(project.pdfReal?.documentIgnored, 1, 'documento externo ignorado fica visível');
  assert.equal(project.pdfReal?.documentSource, 'projeto',
    'PDF tem que nascer do projeto hidratado');
}

// 2) Negativo: options.pages divergente idem.
{
  const project = bom();
  const bytes = await api.exportPdfBook(project, { pdfLib, fontkit: null, unicodeFonts: null, pixelEye: false,
    pages: [{ number: 1, width: 612, height: 792,
      blocks: [{ type: 'paragraph', text: 'PAGINA DIVERGENTE EXTERNA.' }] }],
    enforceExportGate: true });
  assert.ok(!textoPdf(bytes).includes('DIVERGENTE'),
    'options.pages divergente vazou para o PDF');
}

// 3) Reabertura: positivo reabre e conta páginas; se reabrir falha,
// barra honesto em vez de entregar bytes não conferidos.
{
  const project = bom();
  const bytes = await api.exportPdfBook(project,
    { pdfLib, fontkit: null, unicodeFonts: null, pixelEye: false, enforceExportGate: true });
  assert.ok(bytes.length > 500, 'PDF positivo gerado');
  assert.equal(project.pdfReal?.reopened, true, 'PDF reaberto antes de entregar');
  assert.equal(project.pdfReal?.reopenedPages, 1, 'páginas reabertas conferidas');
  const reopened = await pdfLib.PDFDocument.load(bytes);
  assert.equal(reopened.getPageCount(), 1);
}
{
  const project = bom();
  const quebrado = { ...pdfLib,
    PDFDocument: { create: pdfLib.PDFDocument.create,
      load: async () => { throw new Error('mock: nao reabre'); } } };
  await assert.rejects(() => api.exportPdfBook(project,
    { pdfLib: quebrado, fontkit: null, unicodeFonts: null, pixelEye: false, enforceExportGate: true }), /reabr/i,
    'falha de reabertura tem que barrar');
}

// 4) exportBookFormats segue entregando PDF do projeto.
{
  const project = bom();
  const files = await api.exportBookFormats(project, ['pdf'], { pdfLib, fontkit: null, unicodeFonts: null, pixelEye: false });
  assert.ok(files[0].data.length > 500, 'PDF via formatos');
  assert.equal(project.pdfReal?.reopened, true);
}

// 5) Swarm adversária: registro velho ACEITA + hidratação com
// cópia em inglês nunca avaliada não entrega. Re-gate pós-hidratação.
{
  const project = { parts: [{ source: 'Hello world. The blue door is open.',
      translation: '', start: 1, end: 1 }],
    pages: ['Hello world. The blue door is open.'],
    targetLanguage: 'guarani', verifyFix: { ok: true },
    gateRecords: [{ index: 1, verdict: 'ACEITA', reasons: [] }],
    suspectParts: [], pendingRepair: [] };
  await assert.rejects(() => api.exportPdfBook(project,
    { pdfLib, fontkit: null, unicodeFonts: null, pixelEye: false,
      preTranslations: ['<!-- página 1 -->\nHello world. The blue door is open.'],
      enforceExportGate: true }), /suspeita/i,
    'texto hidratado nunca avaliado não sai com registro velho');
}
// 6) Reabertura com contagem divergente barra igual.
{
  const project = bom();
  const errado = { ...pdfLib, PDFDocument: {
    create: pdfLib.PDFDocument.create,
    load: async () => ({ getPageCount: () => 2 }) } };
  await assert.rejects(() => api.exportPdfBook(project,
    { pdfLib: errado, fontkit: null, unicodeFonts: null, pixelEye: false,
      enforceExportGate: true }), /reaberto/i,
    'contagem reaberta divergente barra');
}

console.log('fazer-tudo-180 OK');
