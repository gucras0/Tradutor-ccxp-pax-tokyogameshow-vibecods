// Worker de CPU: ZIP grande, PDF overlay, render-pdf (montagem
// pdf-lib fora da tela) e pixel-eye (olho canvas em OffscreenCanvas
// quando houver, sempre devolvendo inBuffer p/ não zerar o PDF).
// PDF.js/Tesseract já têm worker próprio. Sem rede de tradução:
// só motor/fonte pública via cdn.js, como na tela.
import { createZip } from './zip.js';
import { renderOverlayPdf } from './diagrama.js';
import { renderPdfDocument } from './layout.js';
import { loadPdfLib, loadFontkit, loadPdfJs } from './cdn.js';

self.onmessage = async e => {
  const { id, type, files } = e.data || {};
  try {
    if (type === 'pipeline-regioes') {
      // Aulas professor: lane CPU deterministica (sem canvas/modelo):
      // ordem painel/spread + checklist P0 + QC por tipo fora da tela.
      const { ordenarLeituraPainelSpread, checklistP0Pagina, qcPorTipo } =
        await import('./manga-page-pipeline.js');
      const regioes = e.data.regioes || [];
      const ordem = ordenarLeituraPainelSpread(regioes,
        { largura: e.data.largura || 0, altura: e.data.altura || 0,
          direcao: e.data.direcao || 'rtl' });
      self.postMessage({ id, ok: true, lane: e.data.lane || 'lettering-qc',
        result: { spread: ordem.spread,
          ordemIds: ordem.regioes.map(r => r.id_regiao || r.id || null),
          checklist: checklistP0Pagina(regioes, e.data.checklist || {}),
          qc: qcPorTipo(regioes) } });
      return;
    }
    if (type === 'zip') {
      const zip = createZip((files || []).map(f => ({
        name: f.name, data: new Uint8Array(f.data),
      })));
      const buffer = zip.buffer.slice(zip.byteOffset, zip.byteOffset + zip.byteLength);
      self.postMessage({ id, ok: true, buffer }, [buffer]);
      return;
    }
    if (type === 'diagrama') {
      const pdfLib = await loadPdfLib();
      const { data, report } = await renderOverlayPdf({ pdfLib,
        originalBytes: new Uint8Array(e.data.originalBytes),
        pagesText: e.data.pagesText || [],
        layoutPages: e.data.layoutPages || [],
        onProgress: progress => self.postMessage({ id, progress }) });
      const buffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
      self.postMessage({ id, ok: true, buffer, report }, [buffer]);
      return;
    }
    if (type === 'render-pdf') {
      const [pdfLib, fontkit] = await Promise.all([
        loadPdfLib(),
        e.data.withFontkit ? loadFontkit().catch(() => null) : Promise.resolve(null)
      ]);
      const opts = { ...(e.data.options || {}), ...(fontkit ? { fontkit } : {}) };
      const rendered = await renderPdfDocument(e.data.doc, pdfLib, opts);
      const bytes = rendered.pdfBytes;
      const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
      const { pdfBytes: _omit, ...meta } = rendered;
      self.postMessage({ id, ok: true, buffer, result: meta }, [buffer]);
      return;
    }
    if (type === 'pixel-eye') {
      const inBuffer = e.data.pdfBuffer;
      if (typeof OffscreenCanvas === 'undefined') {
        self.postMessage({ id, ok: false, fallback: true, inBuffer,
          error: 'sem OffscreenCanvas no worker' }, inBuffer ? [inBuffer] : []);
        return;
      }
      const { inspectPdfPixels } = await import('./api.js');
      const pdfjsLib = await loadPdfJs();
      const report = await inspectPdfPixels(new Uint8Array(inBuffer),
        e.data.expectedPages || [], {
          pdfjsLib, maxPages: e.data.maxPages,
          suspectPages: e.data.suspectPages,
          createCanvas: (w, h) => new OffscreenCanvas(w, h)
        });
      self.postMessage({ id, ok: true, inBuffer, report }, [inBuffer]);
      return;
    }
    throw new Error('tarefa desconhecida: ' + type);
  } catch (error) {
    const inBuffer = e.data?.pdfBuffer || null;
    self.postMessage(
      { id, ok: false, fallback: true, inBuffer,
        error: String(error?.message || error) },
      inBuffer instanceof ArrayBuffer ? [inBuffer] : []);
  }
};
