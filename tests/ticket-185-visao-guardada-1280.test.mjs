// Ticket #185 v1.2.58: visao replay guardado ~0,4s/pagina parecia
// leitura nova, volta a pagina 27 parecia loop, progresso 0 e
// ERR_SUDDEN_DEATH falso em curso. Causa: evento por pagina so do
// OCR, prova do ticket nao via visao, log de etapa sem detalhe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { provaMangaDoLog, codigoManga, rotEtapa }
  from '../assets/sensores-ticket.js';

const logVisao = [
  'ocr-manga-pagina p.1/72 fase=guardado baloes=9',
  'ocr-manga-pagina p.2/72 fase=guardado baloes=7',
  'ocr-manga-pagina p.27/72 fase=segunda-chance',
  'ocr-manga-pagina p.28/72 fase=lida baloes=5',
].join('\n');

test('#185 prova do ticket ve paginas da visao guardada e segunda chance', () => {
  const { manga } = provaMangaDoLog(logVisao);
  assert.equal(manga.paginas, 72);
  assert.equal(manga.paginasVistas, 3);
  assert.equal(manga.guardadas, 2);
  assert.equal(manga.segundaChance, 1);
  assert.equal(codigoManga({ manga },
    { stage: 'Visão lendo os balões — página 28 de 72…' }),
    'STATE_IN_PROGRESS');
});

test('#185 rotulo de etapa do ticket nomeia detalhe guardado/segunda chance', () => {
  assert.match(rotEtapa('Visão lendo os balões — página 27 de 72…',
    'segunda chance da visão na página 27 de 72'), /segunda chance/);
  assert.match(rotEtapa('Visão lendo os balões — página 1 de 72…',
    'página 1 de 72 recuperada da visão guardada — sem regastar'),
    /guardada/);
});

test('#185 manga emite evento por pagina da visao e basico grava detalhe', () => {
  const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
  assert.match(manga, /visaoPageEvent\(pageNumber, 'guardado'/);
  assert.match(manga, /visaoPageEvent\(pageNumber, 'lida'/);
  assert.match(manga, /visaoPageEvent\(index \+ 1, 'segunda-chance'/);
  const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
  assert.match(basico, /rotEtapa\(/);
});
