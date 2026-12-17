// 17/12/2026 (ChatGPT/Gustavo): caixa de renderização nasce do
// texto traduzido MEDIDO, não inflada pela área original nem até a
// margem. Cobertura (apagar o original) mantém a área original:
// caixa de renderização ≠ área de cobertura.
import assert from 'node:assert/strict';
import { layoutBookPage, reconstructBoxes, ocrCoverRects,
  measuredTextBox } from '../assets/layout.js';

const measure = (t, s) => String(t).length * s * 0.5;
const W = 595.2, H = 841.92;
// Linha única curta à esquerda; à direita, espaço livre até a calha.
const linha = { text: 'The blue door is open and wide.',
  x: 0.11, y: 0.20, width: 0.30, height: 0.025 };

// 1. Tradução curta NÃO alarga até a margem/calha: largura = texto
// medido + respiro, menor que a caixa original e muito menor que a
// região editorial disponível.
const curta = reconstructBoxes([linha], W, H, 1, [],
  { texts: ['Porta azul.'], measure });
const esperado = measure('Porta azul.', curta[0].fontSize) + 6;
assert.ok(Math.abs(curta[0].width - esperado) < 1,
  `caixa curta ${curta[0].width} != texto medido ${esperado}`);
assert.ok(curta[0].width < linha.width * W,
  'tradução curta encolhe a caixa de renderização');
assert.equal(curta[0].measuredText, true);
assert.equal(curta[0].textLines, 1);
// Cobertura continua a área original inteira (apaga o inglês todo).
const cover = ocrCoverRects([linha], W, H)[0];
assert.ok(cover.width >= linha.width * W,
  'cobertura mantém a área original');
assert.ok(curta[0].coverWidth >= linha.width * W - 1,
  'caixa declara a cobertura original separada da renderização');
// Altura de uma linha não cresce cega (+2,6 fontes) sem texto p/ isso.
assert.ok(curta[0].height <= linha.height * H + 8,
  `altura inflada sem texto: ${curta[0].height}`);

// 2. Tradução mais longa que a linha original alarga SÓ o medido,
// sem ir até a margem quando o texto não pede.
const media = 'A porta azul abriu.';
const longa = reconstructBoxes([linha], W, H, 1, [],
  { texts: [media], measure });
const espLonga = measure(media, longa[0].fontSize) + 6;
assert.ok(Math.abs(longa[0].width - espLonga) < 1,
  `caixa ${longa[0].width} != medido ${espLonga}`);
assert.ok(longa[0].width < W * 0.50 - longa[0].x,
  'não alarga até a calha sem o texto pedir');

// 3. measuredTextBox: parágrafo que quebra em mais linhas que o
// original cresce em altura pelas linhas medidas, largura da coluna
// original (não vira bloco largo até a margem).
const para = measuredTextBox(
  'Uma frase traduzida bem mais longa que o original curto da caixa.',
  { x: 60, y: 100, width: 220, height: 60, originalWidth: 220,
    originalHeight: 34, originalLines: 2, linePitch: 17,
    fontSize: 14, singleLine: false }, measure);
assert.ok(para.lines > 2, `linhas medidas ${para.lines}`);
assert.equal(para.width, 220, 'parágrafo mantém largura da coluna');
assert.ok(para.height > 34 && para.height <= 60,
  `altura pelas linhas medidas: ${para.height}`);

// 4. Sem texto medido (chamada antiga), comportamento de sempre:
// caixa de uma linha ainda pode alargar p/ a região editorial.
const legado = reconstructBoxes([linha], W, H, 1, []);
assert.ok(legado[0].width > linha.width * W,
  'sem texto, região editorial de sempre (compatibilidade)');

// 5. No layout real, a linha colocada carrega a largura MEDIDA do
// texto, não a largura gigante da região: width == textWidth.
const page = { width: W, height: H, columns: 2, language: 'português',
  blocks: [{ type: 'paragraph', text: 'Porta azul.',
    box: { x: 65, y: 168, width: 230, height: 60, fontSize: 14,
      originalLines: 1, singleLine: true } }],
  images: [], figures: [], covers: [], ocrLines: [], originalItems: [] };
const lay = layoutBookPage(page, measure, {});
const placed = lay.placed.find(l => l.text.includes('Porta'));
assert.ok(placed, 'linha colocada');
assert.ok(Math.abs(placed.width - placed.textWidth) < 0.6,
  `width ${placed.width} != textWidth ${placed.textWidth}`);
assert.ok(placed.width < 100, 'linha não carrega caixa gigante');

console.log('diagramacao-caixa-texto-medido-355: ok');
