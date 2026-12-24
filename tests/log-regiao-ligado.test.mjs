// SPDX-License-Identifier: AGPL-3.0-only
// O registro por região precisa ser chamado pelo app e sair sem texto.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mangaLogRegiao, mangaLogRegiaoTicket } from '../assets/manga.js';

const base = { page: 1, type: 'fala', text: '秘密', translation: 'segredo',
  bbox: { x0: 100, y0: 100, x1: 300, y1: 400 },
  noteBox: { x: 312, y: 100, width: 280, height: 160 },
  leituraLog: { bbox: { x0: 110, y0: 120, x1: 290, y1: 380 },
    linhas: [{ x0: 150, y0: 130, x1: 180, y1: 370 }] },
  maskRects: [{ x: 100, y: 100, width: 200, height: 300 }] };
const dim = { pageWidth: 1000, pageHeight: 1000 };
const pintado = mangaLogRegiaoTicket(mangaLogRegiao({ ...base,
  redraw: 'paint', renderLog: { estado: 'pintado',
    textoRect: { x: 120, y: 200, width: 160, height: 60 } } }, dim));
assert.equal(pintado.destino.tipo, 'balao', 'noteBox do QC não vira nota');
assert.equal(pintado.leitura.bbox_relativa.x0, 0.11);
assert.equal(pintado.leitura.linhas_relativas[0].y1, 0.37);
assert.equal(pintado.mascara.apagar_relativas.length, 1);
const nota = mangaLogRegiaoTicket(mangaLogRegiao({ ...base, redraw: 'note',
  notaRect: { x: 500, y: 700, width: 200, height: 60 } }, dim));
assert.equal(nota.destino.tipo, 'nota');
assert.equal(nota.destino.bbox_relativa.x0, 0.5, 'nota onde foi desenhada');
for (const t of [pintado, nota])
  assert.ok(!/秘密|segredo/.test(JSON.stringify(t)), 'sem texto');

const ler = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const manga = ler('../assets/manga.js');
assert.ok(/registrarLogsRegiao\(bubbles/.test(manga) && /mangaLogsRegiaoPagina/.test(manga),
  'a tradução chama o registro');
assert.ok(/audit\.regioes = regionLogTicket/.test(manga));
assert.ok(/posicoes-sem-texto\.json/.test(ler('../assets/basico.js')),
  'arquivo para baixar');
console.log('log-regiao-ligado ok');
