// Ticket #14 (1.1.72): livro principal 287 págs a ~9s/pág, barra 0%.
// Causa: extração completa sequencial (operadores/arte/fontes) antes
// de traduzir, embora o PDF só nasça no clique de baixar (1.1.60).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as api from '../assets/api.js';
const apiSrc = readFileSync('assets/api.js', 'utf8');
const basicoSrc = readFileSync('assets/basico.js', 'utf8');
// caminho deferArt: texto+layout paralelo, sem operadores/arte/fontes
const defer = apiSrc.slice(apiSrc.indexOf('if (deferArt)'), apiSrc.indexOf('for (const number of wanted'));
assert.ok(defer.length > 500);
assert.doesNotMatch(defer, /getOperatorList|extractPageArt|extractPageFonts/);
assert.match(defer, /itemsToText/); assert.match(defer, /Math\.min\(4/);
assert.match(defer, /artDeferred: true/); assert.match(defer, /raceAbort/);
// segunda passada existe, funde em ordem, orçamento na entrega
assert.equal(typeof api.extractPdfArt, 'function');
assert.match(apiSrc, /export async function extractPdfArt/);
assert.match(apiSrc, /delete lp\.artDeferred/);
// livro principal usa deferArt; arte só no baixar PDF
assert.match(basicoSrc, /deferArt: true, signal: entry\.abort\.signal/);
assert.match(basicoSrc, /api\.extractPdfArt\(book, \{ layoutPages: project\.layoutPages/);
assert.match(basicoSrc, /Recolhendo arte e fontes do original/);
// Parar alcança a extração em andamento
assert.match(basicoSrc, /for \(const e of extractingMap\.values\(\)\) e\.abort\?\.abort\(\)/);
// progresso da leitura com % real visível (não só barra geral 0%)
assert.match(basicoSrc, /% da leitura/);
// página escaneada continua detectada mesmo sem arte recolhida
assert.deepEqual(api.scannedPageNumbers(['', 'texto '.repeat(10)],
  [{ artDeferred: true, images: [] }, { artDeferred: true, images: [] }]), [1]);
// sem página deferida, extractPdfArt é no-op sem abrir PDF
const lp = [{ number: 1, images: [] }];
assert.deepEqual((await api.extractPdfArt(null, { layoutPages: lp })).layoutPages, lp);
console.log('ticket14 extração livro OK: deferArt paralelo, arte no baixar, Parar e % da leitura');
