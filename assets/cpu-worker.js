// Worker de CPU: ZIP grande (CRC + montagem) fora da thread
// principal, buffers transferíveis (zero cópia na volta). PDF.js e
// Tesseract já têm worker próprio; este cobre o que sobrava.
import { createZip } from './zip.js';

self.onmessage = e => {
  const { id, type, files } = e.data || {};
  try {
    if (type !== 'zip') throw new Error('tarefa desconhecida: ' + type);
    const zip = createZip((files || []).map(f => ({
      name: f.name, data: new Uint8Array(f.data),
    })));
    const buffer = zip.buffer.slice(zip.byteOffset, zip.byteOffset + zip.byteLength);
    self.postMessage({ id, ok: true, buffer }, [buffer]);
  } catch (error) {
    self.postMessage({ id, ok: false, error: String(error?.message || error) });
  }
};
