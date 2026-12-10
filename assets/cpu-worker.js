// Worker de CPU: ZIP grande (CRC + montagem) e PDF overlay
// (FIM-DIAGRAMA: página original de fundo + caixas de tradução)
// fora da thread principal, buffers transferíveis. PDF.js e
// Tesseract já têm worker próprio; este cobre o que sobrava.
import { createZip } from './zip.js';
import { renderOverlayPdf } from './diagrama.js';
import { loadPdfLib } from './cdn.js';

self.onmessage = async e => {
  const { id, type, files } = e.data || {};
  try {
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
    throw new Error('tarefa desconhecida: ' + type);
  } catch (error) {
    self.postMessage({ id, ok: false, error: String(error?.message || error) });
  }
};
