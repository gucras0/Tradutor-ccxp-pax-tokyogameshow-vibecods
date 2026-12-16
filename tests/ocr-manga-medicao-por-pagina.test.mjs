// Campo v1.1.335 (CBZ 52 págs): o log mostrava "página 3 de 52" por 34s
// sem dizer a subetapa. Cada página emite ocr-manga-pagina só com números
// (página/fase/ms/contagens/código) — nunca texto do livro — e a linha tem
// de sobreviver ao saneador/formatter do log unificado do ticket.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sanitizeLogEntry, logEvent } from '../assets/terminal.js';

const src = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
for (const fase of ['inicio', 'reconhecendo', 'lida', 'guardado', 'falha'])
  assert.match(src, new RegExp(`pageEvent\\([^)]*'${fase}'`), 'fase ' + fase);
assert.match(src, /type: 'ocr-manga-pagina'/);
// só números/códigos: nada de texto do balão nos eventos
const evt = src.match(/pageEvent\([^\n]*\n?[^\n]*\)/g).join('\n');
assert.doesNotMatch(evt, /\.text\b|bubble\.text|\.join\(/, 'evento não leva texto do livro');
// o canal já cai no log unificado do ticket (tipo ocr-*)
const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
assert.match(basico, /onApiEvent:e=>feedEvent\(\{type:'api',\.\.\.e\},jobKey\)/);
assert.match(basico, /e\.type\?\.startsWith\('ocr-'\)\) \{ logUnified\(e\.type, e\)/);

// Comportamento: saneador mantém os campos e a linha do ticket os mostra.
const lida = sanitizeLogEntry('ocr-manga-pagina', {
  page: 3, total: 52, fase: 'lida', abrirMs: 120, prepararMs: 340,
  reconhecerMs: 21000, agruparMs: 15, segundaMs: 9000, totalMs: 30475,
  baloes: 14, fracos: 4, segundaPassada: 4, largura: 1600,
  texto: 'SEGREDO DO LIVRO', what: 'nome-do-arquivo.cbz',
});
const linha = logEvent('pt', lida.kind, lida.data, 0);
assert.match(linha, /ocr-manga-pagina p\.3\/52 fase=lida/);
assert.match(linha, /abrirMs=120 prepararMs=340 reconhecerMs=21000/);
assert.match(linha, /segundaMs=9000 totalMs=30475 baloes=14 fracos=4 segundaPassada=4 largura=1600/);
assert.doesNotMatch(linha + JSON.stringify(lida.data), /SEGREDO|nome-do-arquivo/);

const falha = sanitizeLogEntry('ocr-manga-pagina', {
  page: 4, total: 52, fase: 'falha', code: 'ocr-timeout', totalMs: 60001,
});
assert.match(logEvent('pt', falha.kind, falha.data, 0),
  /ocr-manga-pagina p\.4\/52 fase=falha totalMs=60001 codigo=ocr-timeout/);

// fase fora da lista fechada não entra como texto livre no ticket
const estranha = sanitizeLogEntry('ocr-manga-pagina', {
  page: 1, total: 52, fase: 'texto livre qualquer',
});
assert.equal(estranha.data.fase, undefined);
assert.match(logEvent('pt', estranha.kind, estranha.data, 0), /fase=nao-informada/);

console.log('ocr-manga-medicao-por-pagina ok');
