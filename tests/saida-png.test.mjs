import assert from 'node:assert/strict';
import { mangaPaginasPng } from '../assets/manga.js';
import { createZip } from '../assets/zip.js';
globalThis.createImageBitmap = async () => ({ width: 2, height: 2, close() {} });
globalThis.document = { createElement: () => ({ width: 0, height: 0,
  getContext: () => ({ drawImage() {} }),
  toBlob(cb, type) { cb(new Blob(['png-falso'], { type })); } }) };
const cbz = createZip([{ name: 'pagina-001.jpg', data: new Uint8Array([1, 2]) },
  { name: 'ComicInfo.xml', data: '<x/>' }, { name: 'pagina-002.jpg', data: new Uint8Array([3]) }]);
const zip = new TextDecoder().decode(await mangaPaginasPng(cbz));
assert.ok(zip.includes('pagina-001.png') && zip.includes('pagina-002.png'));
assert.ok(!zip.includes('ComicInfo'));
console.log('ok paginas png');
