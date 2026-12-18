import assert from 'node:assert';
import { createBlobPdfRangeTransport, openPdfBlob, PDF_RANGE_WINDOW } from '../assets/cdn.js';
import { splitOversizeFiles } from '../assets/basico.js';

// Porta: PDF 100–300 MB entra pela rota em faixas; >300 recusado.
const MB = 1048576;
const split = splitOversizeFiles([
  { name: 'livro.pdf', size: 250 * MB },
  { name: 'gigante.pdf', size: 350 * MB },
  { name: 'pequeno.pdf', size: 5 * MB }]);
assert.deepEqual(split.ok.map(f => f.name), ['livro.pdf', 'pequeno.pdf']);
assert.deepEqual(split.refused.map(f => f.name), ['gigante.pdf']);

// Transporte comportamental: arquivo virtual de 150 MB, slice
// instrumentado; nenhuma janela passa de 1 MiB, pedido maior que a
// janela é fatiado, e arrayBuffer inteiro nunca é chamado.
class FakeTransport {
  constructor(length, initial, progressive, name) {
    this.length = length; this.received = [];
  }
  onDataRange(begin, chunk) { this.received.push([begin, chunk.byteLength]); }
}
const windows = [];
const fakeFile = {
  name: 'revista.pdf', size: 150 * MB,
  slice(begin, end) {
    windows.push(end - begin);
    return { arrayBuffer: async () => new ArrayBuffer(Math.min(end - begin, 1024)) };
  },
  arrayBuffer: async () => { throw new Error('arrayBuffer inteiro chamado'); },
};
const transport = createBlobPdfRangeTransport({ PDFDataRangeTransport: FakeTransport }, fakeFile);
assert.ok(transport, 'transporte criado');
// PDF.js pede faixa maior que a janela: tem que fatiar, não quebrar.
await transport.requestDataRange(0, 3 * MB + 17);
await transport.requestDataRange(149 * MB, 150 * MB);
assert.ok(Math.max(...windows) <= PDF_RANGE_WINDOW, `janela máxima ${Math.max(...windows)}`);
assert.ok(transport.received.length >= 4, 'sub-janelas entregues');
assert.equal(transport.stats.maxWindow <= PDF_RANGE_WINDOW, true);

// Abertura real pela porta única: getDocument falso pede faixas pelo
// transporte e resolve; disableStream/disableAutoFetch ligados e
// docParams não sobrescreve.
let seenParams = null, destroyed = false;
const fakePdfjs = {
  PDFDataRangeTransport: FakeTransport,
  getDocument(params) {
    seenParams = params;
    return {
      promise: (async () => {
        await params.range.requestDataRange(0, 2 * MB);
        await params.range.requestDataRange(150 * MB - 65536, 150 * MB);
        return { numPages: 521 };
      })(),
      destroy: async () => { destroyed = true; },
    };
  },
};
const pdf = await openPdfBlob(fakePdfjs, fakeFile,
  { disableStream: false, disableAutoFetch: false, fontExtraProperties: true });
assert.equal(pdf.numPages, 521);
assert.equal(seenParams.disableStream, true);
assert.equal(seenParams.disableAutoFetch, true);
assert.equal(seenParams.rangeChunkSize, PDF_RANGE_WINDOW);
assert.equal(seenParams.fontExtraProperties, true);

// Falha de faixa: erro nomeado, sem travar a abertura, tarefa destruída.
const brokenFile = {
  name: 'quebrado.pdf', size: 150 * MB,
  slice() { return { arrayBuffer: async () => { throw new Error('disco sumiu'); } }; },
  arrayBuffer: async () => { throw new Error('arrayBuffer inteiro chamado'); },
};
destroyed = false;
const hang = new Promise((_, reject) => setTimeout(() => reject(new Error('travou')), 3000));
await assert.rejects(Promise.race([openPdfBlob(fakePdfjs, brokenFile), hang]),
  e => e.code === 'pdf-range-leitura-falhou');
assert.equal(destroyed, true, 'tarefa destruída na falha');

// Sem transporte e arquivo grande: nomeado fora, nunca cópia inteira.
await assert.rejects(openPdfBlob({}, fakeFile),
  e => e.code === 'pdf-range-indisponivel');
// Sem transporte e arquivo pequeno: cópia única antiga continua.
const small = new Blob(['%PDF-1.4 pequeno'], { type: 'application/pdf' });
let smallParams = null;
const pdfSmall = await openPdfBlob({
  getDocument(p) { smallParams = p; return { promise: Promise.resolve({ numPages: 1 }), destroy: async () => {} }; },
}, small);
assert.equal(pdfSmall.numPages, 1);
assert.ok(smallParams.data instanceof ArrayBuffer);

console.log('pdf-range-grande-392.test OK');
