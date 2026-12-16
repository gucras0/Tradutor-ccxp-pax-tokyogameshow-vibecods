// 1.1.135: subtítulo colado vira título, comparePageVisual acusa
// inglês vazado, caixa markdown ganha borda (pageAccent) e api.js
// passa viewport.height + preserva boxes/headingColor não-escaneado.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseMarkdownBlocks, comparePageVisual } from '../assets/layout.js';

// 1) Título curto colado logo antes de parágrafo longo (sem linha vazia).
const mdColado = '# Capítulo Um\n\nCenas e Situações\n' +
  'Assim como os eventos de um programa, a jogabilidade acontece em cenas longas com muitos detalhes para testar o titulo colado.';
const blocks = parseMarkdownBlocks(mdColado);
assert.equal(blocks[1].type, 'heading', 'subtítulo colado promovido a heading');
assert.equal(blocks[1].text, 'Cenas e Situações');
// Cirílico/ucraniano também (caixa Unicode).
const mdUkr = '# Розділ один\n\nСцени та Ситуації\n' +
  'Український текст довжиною понад шістдесят символів для перевірки заголовка без порожнього рядка після нього тут.';
assert.equal(parseMarkdownBlocks(mdUkr)[1].type, 'heading', 'subtítulo ucraniano colado');

// 2) comparePageVisual acusa inglês vazado quando alvo não é inglês.
const cmp = comparePageVisual({
  width: 595, height: 842, columns: 2, language: 'português',
  originalItems: [{ text: 'Setting the Scene', x: 40, y: 100, width: 120, height: 12 }]
}, {
  placed: [{ text: 'Setting the Scene e outros termos', x: 40, y: 100, width: 200, size: 10 }],
  overflow: [], fits: true, fontSize: 10, columns: 2, columnWidth: 240
}, 0);
assert.ok(cmp.divergences.some(d => d.includes('Setting the Scene')), 'inglês vazado acusado');
// Alvo inglês: mesmo texto não é divergência.
const cmpEn = comparePageVisual({
  width: 595, height: 842, columns: 2, language: 'inglês',
  originalItems: [{ text: 'Setting the Scene', x: 40, y: 100, width: 120, height: 12 }]
}, {
  placed: [{ text: 'Setting the Scene and more', x: 40, y: 100, width: 200, size: 10 }],
  overflow: [], fits: true, fontSize: 10, columns: 2, columnWidth: 240
}, 0);
assert.ok(!cmpEn.divergences.some(d => d.includes('vazado')), 'alvo inglês sem falso positivo');

// 3) layout.js desenha caixa markdown e usa pageAccent.
const layoutSrc = readFileSync(new URL('../assets/layout.js', import.meta.url), 'utf8');
assert.ok(layoutSrc.includes('const pageAccent = print.pureBlack ? pureBlackColor : headingRgb;'));
assert.ok(layoutSrc.includes("if (l.type === 'box' && l.text)"));

// 4) api.js: viewport.height nos dois pontos + stripOriginal seguro.
const apiSrc = readFileSync(new URL('../assets/api.js', import.meta.url), 'utf8');
assert.equal(apiSrc.split('itemsToText(items, viewport.width, viewport.height)').length - 1, 2);
assert.ok(apiSrc.includes('headingColor: isScan ? null : (pg.headingColor || null)'));
assert.ok(apiSrc.includes('boxes: isScan ? []'), 'scan segue sem caixa');
// Contrato atual (substitui o opt-in padrão-fora da 1.1.146): o gate
// LIC-276 cobrava a arte recolocada e o render a apagava, então livro
// digital com arte nunca baixava PDF. Arte limpa recoloca por padrão
// (diagramação igual), desligável com keepOriginalArt:false, e só com
// as travas anti-inglês: scan/OCR nunca, bytes, tamanho/área teto e
// zero texto original sobreposto. Comportamento provado em
// anti-ingles-arte-11136 (padrão recoloca, desligado/scan marcam).
assert.ok(apiSrc.includes('const keepDigitalArt = options?.keepOriginalArt !== false;'),
  'arte limpa por padrão, desligável (gate LIC-276)');
assert.ok(apiSrc.includes('retained.filter(im => cleanDigitalImage(im, pg, isScan))'),
  'imagem só entra pelo filtro de arte limpa (ticket #31)');
assert.ok(apiSrc.includes('if (!keepDigitalArt || isScan || !im?.bytes?.length) return false;'),
  'trava: desligado, scan ou sem bytes não embute');
assert.ok(apiSrc.includes('im.width*im.height>w*h*0.45||im.width>w*0.75||im.height>h*0.75'),
  'trava: arte grande demais (fundo com texto) não embute');
assert.ok(apiSrc.includes('items.some(it=>it?.text?.trim()'),
  'trava: texto original sobreposto não embute');
console.log('diagrama-boxes-cor-11135 ok');
