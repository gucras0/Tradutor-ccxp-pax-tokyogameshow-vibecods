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
const { comPrazo, descarregarMotorAntesDeDesenhar } = await import('../assets/manga.js');
await assert.rejects(comPrazo(new Promise(() => {}), 20, 'x'), /prazo-esgotado: x/);
await prazo(descarregarMotorAntesDeDesenhar({ descarregar: () => new Promise(() => {}) }, 20));
const { carregarFontesManga } = await import('../assets/manga-fontes.js');
const fontes = await prazo(carregarFontesManga({ prazoMs: 20, fetchFn: () => new Promise(() => {}), FontFaceCtor: class {}, fonts: {} }));
assert.ok(fontes.fontes.every(f => f.erro === 'fonte-prazo-esgotado'));
const { sensoresHumano } = await import('../assets/sensores-ticket.js');
globalThis.localStorage = { getItem: k => k === 'tradutor-manga-pre-fase' ? JSON.stringify({ fase: 'encode', pagina: 4, total: 15, versao: '1.2.24', em: 'x' }) : null };
assert.match(sensoresHumano({ gravarLog: true }), /fase de desenho salva: encode · página 4\/15/);
const { mangaGravarCheckpointDesenho } = await import('../assets/checkpoint-desenho.js');
await assert.rejects(prazo(mangaGravarCheckpointDesenho({ set: () => new Promise(() => {}) }, 1, {}, { prazoMs: 20 })), /prazo-esgotado/);
console.log('prazos e ultima fase: ok');
