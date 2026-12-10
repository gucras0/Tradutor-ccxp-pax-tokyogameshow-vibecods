// 1.1.106 campo: PDF ainda em inglês (página 3/83, sumário
// inclinado). Causa: overlay sobre página original e, no fallback,
// scan de página inteira voltando como arte quando a página tinha
// poucos itens de texto (<25). Regra nova: PDF traduzido SEMPRE
// diagramado, sem página original de fundo e sem imagem original.
import assert from 'node:assert'; import fs from 'node:fs';
import { tryOverlayPdf } from '../assets/basico.js';
import { buildBookDocument } from '../assets/api.js';

let report = null;
const overlay = await tryOverlayPdf(null, {}, { name: 'livro.pdf' },
  { onReport: r => { report = r; } });
assert.equal(overlay, null, 'overlay nunca entrega PDF');
assert.equal(report?.kind, 'diagramado-sempre');

// Sumário escaneado: poucos itens, imagem da página inteira.
const doc = buildBookDocument({
  pages: ['INTRODUCTION\nONE: PLAYER SECTION'],
  pageSizes: [{ width: 595, height: 842 }],
  layoutPages: [{ width: 595, height: 842, columns: 1,
    items: [{ text: 'INTRODUCTION', x: 50, y: 50, width: 200, height: 12 }],
    images: [{ x: 0, y: 0, width: 595, height: 842, bytes: new Uint8Array([1]) }] }],
  parts: [{ start: 1, end: 1, translation: '<!-- página 1 -->\n# INTRODUÇÃO\n\nUm: seção do jogador.' }]
});
assert.equal(doc.pages[0].images.length, 0, 'scan inteiro não volta');
assert.ok(JSON.stringify(doc.pages[0].blocks).includes('INTRODUÇÃO'));
assert.ok(!JSON.stringify(doc.pages[0].blocks).includes('PLAYER SECTION'),
  'bloco do PDF é só tradução');

// Scan em faixas: conjunto cobre a página, nenhuma volta.
const tiled = buildBookDocument({
  pages: ['Hello'], pageSizes: [{ width: 595, height: 842 }],
  layoutPages: [{ width: 595, height: 842, columns: 1, items: [],
    images: [0, 1, 2].map(i => ({ x: 0, y: i * 281, width: 595, height: 281 })) }],
  parts: [{ start: 1, end: 1, translation: 'Olá.' }]
});
assert.equal(tiled.pages[0].images.length, 0, 'scan em faixas não volta');

const basico = fs.readFileSync('assets/basico.js', 'utf8');
assert.ok(!basico.includes('Diagramando sobre a página original'),
  'nenhuma rota baixa PDF sobre a página original');
const api = fs.readFileSync('assets/api.js', 'utf8');
assert.ok(api.includes('keepOriginalArt') && api.includes('images: []'),
  'exportPdfBook tira imagem original do PDF traduzido');
console.log('pdf-diagramado-sempre-11104 ok');
