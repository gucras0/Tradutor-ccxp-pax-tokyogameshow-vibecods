// LIC-180: documento fornecido divergente nunca vira entrega e
// PDF gerado é reaberto antes de sair. Mock sem rede/fichinha.
import assert from 'node:assert/strict';
const api = await import('../assets/api.js');
const pdfLib = await import('pdf-lib');

const bom = () => ({
  parts: [{ source: 'Ola mundo. A porta azul esta aberta.',
    translation: 'Hello world. The blue door is open.', start: 1, end: 1 }],
  pages: ['Ola mundo. A porta azul esta aberta.'],
  targetLanguage: 'inglês', verifyFix: { ok: true },
  suspectParts: [], pendingRepair: [] });
const textoPdf = bytes => new TextDecoder('latin1').decode(bytes);

// 1) Negativo: documento trocado pelo chamador não pode sair no
// lugar do projeto conferido pelo gate. Remonta do projeto ou barra;
// nunca entrega o texto divergente como pronto.
{
  const project = bom();
  const divergente = api.buildBookDocument(project);
  divergente.pages[0].blocks = [{ type: 'paragraph',
    text: 'TEXTO DIVERGENTE QUE NAO PASSOU PELO GATE.' }];
  const bytes = await api.exportPdfBook(project,
    { pdfLib, document: divergente, enforceExportGate: true });
  assert.ok(!textoPdf(bytes).includes('DIVERGENTE'),
    'documento divergente vazou para o PDF');
  assert.equal(project.pdfReal?.documentSource, 'projeto',
    'PDF tem que nascer do projeto hidratado');
}

// 2) Negativo: options.pages divergente idem.
{
  const project = bom();
  const bytes = await api.exportPdfBook(project, { pdfLib,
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
    { pdfLib, enforceExportGate: true });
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
    { pdfLib: quebrado, enforceExportGate: true }), /reabr/i,
    'falha de reabertura tem que barrar');
}

// 4) exportBookFormats segue entregando PDF do projeto.
{
  const project = bom();
  const files = await api.exportBookFormats(project, ['pdf'], { pdfLib });
  assert.ok(files[0].data.length > 500, 'PDF via formatos');
  assert.equal(project.pdfReal?.reopened, true);
}

console.log('fazer-tudo-180 OK');
