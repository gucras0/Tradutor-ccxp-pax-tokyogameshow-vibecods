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
assert.ok(apiSrc.includes('cleanDigitalImage(im,pg,isScan)'), '1.1.138: imagem só arte limpa opt-in código, padrão fora (ticket #31)');
console.log('diagrama-boxes-cor-11135 ok');
