// SPDX-License-Identifier: AGPL-3.0-only
// toBlob pode devolver null (falta de memoria/canvas grande demais):
// a pagina tem de falhar com erro nomeado, nunca esperar para sempre.
import assert from 'node:assert/strict';
import { canvasBytes } from '../assets/manga.js';

const prazo = p => Promise.race([p,
  new Promise((_, rej) => setTimeout(() => rej(new Error('travou')), 1000))]);

await assert.rejects(prazo(canvasBytes({ toBlob: cb => cb(null) })),
  /pagina-nao-codificada/);
await assert.rejects(prazo(canvasBytes({ toBlob: cb => cb({
  arrayBuffer: async () => { throw new Error('leitura-falhou'); } }) })),
  /leitura-falhou/);
const ok = await prazo(canvasBytes({ toBlob: cb =>
  cb(new Blob([new Uint8Array([1, 2, 3])])) }));
assert.deepEqual([...ok], [1, 2, 3]);
console.log('desenho-blob-nulo: ok');
