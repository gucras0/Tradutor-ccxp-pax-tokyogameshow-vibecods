// SPDX-License-Identifier: AGPL-3.0-only
// v1.2.29: id_regiao existia mas app nunca chamava (so teste).
// Registro por regiao ligado na traducao real: local completo,
// baixar sanitizado sem texto (posicoes/tamanhos/len/hash/booleanos).
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { mangaLogRegiao, mangaLogRegiaoTicket } from '../assets/manga.js';

const manga = await readFile(new URL('../assets/manga.js', import.meta.url), 'utf8');
const basico = await readFile(new URL('../assets/basico.js', import.meta.url), 'utf8');
const app = await readFile(new URL('../assets/app.js', import.meta.url), 'utf8');
// Chamado no caminho real (alem da definicao exportada).
assert.ok((manga.match(/mangaLogRegiao\(/g) || []).length >= 2,
  'mangaLogRegiao chamado na traducao, nao so definido/teste');
assert.ok((manga.match(/mangaLogRegiaoTicket\(/g) || []).length >= 2,
  'ticket sanitizado gerado na traducao');
assert.match(manga, /regionLogTicketText/, 'makeManga devolve texto sanitizado');
assert.match(manga, /regionLogLocal/, 'makeManga devolve log local completo');
assert.match(basico, /posicoes-sem-texto\.json/, 'botao baixar posicoes sem texto (basico)');
assert.match(app, /posicoes-sem-texto\.json/, 'baixar posicoes sem texto (app)');

// Sanitizado nunca carrega texto, em qualquer lingua.
for (const [texto, idioma] of [['秘密の本文です', 'ja'], ['segredo da fala', 'pt'],
    ['secret speech here', 'en'], ['نص سري هنا', 'ar']]) {
  const log = mangaLogRegiao({ page: 1, type: 'fala', text: texto,
    bbox: { x0: 10, y0: 20, x1: 110, y1: 120 },
    bboxOriginal: { x0: 20, y0: 30, x1: 100, y1: 110 },
    coverRects: [{ x: 20, y: 30, width: 80, height: 80 }],
    renderLog: { estado: 'pintado', textoRect: { x: 25, y: 35, width: 70, height: 70 } },
    saidaLocalLog: { bruto: texto + ' / no_think', pos: texto, caminho: 'residente' } },
    { indice: 1, pageWidth: 1000, pageHeight: 1400, idiomaOrigem: idioma, idiomaDestino: 'pt' });
  const ticket = JSON.stringify(mangaLogRegiaoTicket(log));
  assert.ok(!ticket.includes(texto), `sem texto ${idioma} no sanitizado`);
  assert.match(ticket, /id_regiao/, 'id_regiao presente');
  assert.match(ticket, /bbox_relativa/, 'posicao presente');
  assert.match(ticket, /sha256_prefix/, 'hash presente');
  assert.equal(log.origem.texto_origem, texto, 'local completo guarda texto');
}
console.log('log-regiao-ligado-1227 ok');
