// Campo Tradutor PDF p.2/408 (1.1.176): contracapa com frases
// embaralhadas, código de barras OCR virando "~I I II 1...", página
// de título com autor duplicado e título-slug com hífens.
// Fixture 100% sintética, sem livro protegido.
import assert from 'node:assert/strict';
import { parseMarkdownBlocks, itemsToText, detectColumns, isBarcodeNoise, cleanOcrNoiseText } from '../assets/layout.js';
import { mergeOcrPages } from '../assets/api.js';

// Ruído de barras: linha inteira e rabo colado em frase.
assert.equal(isBarcodeNoise('~I I II 1 1 1 111 I I II II I II'), true);
assert.equal(cleanOcrNoiseText('Frase da contracapa termina aqui. ~I I II 1 1 1 111 I I II'), 'Frase da contracapa termina aqui.');
assert.equal(cleanOcrNoiseText('Texto bom.\n~I I II 1 1 1 111\nOutro texto.'), 'Texto bom.\n\nOutro texto.');
// Negativos: ISBN, página, tabela e romano de verdade ficam.
assert.equal(isBarcodeNoise('ISBN 978-85-000-0000-0'), false);
assert.equal(isBarcodeNoise('1 22 Page of'), false);
assert.equal(cleanOcrNoiseText('Capítulo II\n| 1 | 11 | 111 |'), 'Capítulo II\n| 1 | 11 | 111 |');

// Página de título: autor duplicado sai uma vez, slug vira título.
const titleBlocks = parseMarkdownBlocks([
  'POR AUTORA EXEMPLO', '',
  'TRILOGIA-DO-ANO-DO-ESCARAVELHO', 'LIVRO UM', '',
  'POR AUTORA EXEMPLO'
].join('\n'));
const titleText = titleBlocks.map(b => b.text).join(' | ');
assert.equal((titleText.match(/POR AUTORA EXEMPLO/g) || []).length, 1, titleText);
assert.ok(titleText.includes('TRILOGIA DO ANO DO ESCARAVELHO'), titleText);
assert.ok(!titleText.includes('TRILOGIA-DO'), titleText);
// Hífen legítimo em frase não é slug.
assert.ok(parseMarkdownBlocks('Um guarda-chuva bem conhecido da vila inteira.')[0].text.includes('guarda-chuva'));
// Refrão curto repetido longe do início não é duplicata de título.
const refrain = parseMarkdownBlocks([
  '# Capítulo', '', 'Texto longo de abertura do capítulo com bastante conteúdo aqui.', '',
  'Volta pra casa', '', 'Outro parágrafo longo de desenvolvimento da cena inteira aqui.', '',
  'Mais um parágrafo longo de desenvolvimento da cena inteira aqui.', '',
  'Volta pra casa'
].join('\n'));
assert.equal(refrain.filter(b => b.text === 'Volta pra casa').length, 2);

// Contracapa esparsa: linhas largas + barras/preço à direita não
// fingem 2 colunas; ordem das frases é a vertical, sem barras.
const coverItems = [
  ...Array.from({ length: 8 }, (_, i) => ({
    text: 'frase da contracapa linha ' + i, x: 40, y: 80 + i * 22, width: 500, height: 12 })),
  { text: '~I I II 1 1 1 111 I I II II I II', x: 420, y: 300, width: 140, height: 12 },
  { text: 'R$ 49,90', x: 470, y: 330, width: 80, height: 12 },
  { text: 'ISBN 978-85-000-0000-0', x: 400, y: 355, width: 150, height: 12 }
];
assert.equal(detectColumns(coverItems, 612, 792), 1);
const cover = itemsToText(coverItems, 612, 792);
assert.ok(cover.text.indexOf('linha 0') < cover.text.indexOf('linha 7'), cover.text);
assert.ok(!cover.text.includes('~I'), cover.text);
assert.ok(cover.text.includes('ISBN'), cover.text);

// Item largo no pé não pula pra frente das colunas.
const twoCol = [
  ...Array.from({ length: 5 }, (_, k) => ({ text: 'Esq ' + k, x: 40, y: 90 + k * 20, width: 180, height: 10 })),
  ...Array.from({ length: 5 }, (_, k) => ({ text: 'Dir ' + k, x: 320, y: 90 + k * 20, width: 180, height: 10 })),
  { text: 'Rodapé largo da página', x: 40, y: 500, width: 500, height: 12 }
];
const extracted = itemsToText(twoCol, 595, 842);
assert.equal(extracted.columns, 2);
assert.ok(extracted.text.indexOf('Dir 4') < extracted.text.indexOf('Rodapé largo'), extracted.text);
assert.ok(extracted.text.indexOf('Esq 4') < extracted.text.indexOf('Dir 0'), extracted.text);

// OCR fundido já entra limpo, sem gastar tradução com barras.
const merged = mergeOcrPages([''], [{ page: 1, text: 'Texto da contracapa.\n~I I II 1 1 1 111 I I II', confidence: 80 }]);
assert.ok(!merged.pages[0].includes('~I'), merged.pages[0]);
assert.ok(merged.pages[0].includes('Texto da contracapa.'));

console.log('contracapa/titulo 1.1.176: barras fora, autor uma vez, slug titulo, ordem preservada');
