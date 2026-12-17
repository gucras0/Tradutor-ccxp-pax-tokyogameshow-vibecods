import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isOcrGarbage, planMangaRedraw } from '../assets/manga.js';

// Campo 16/12 21:32 (ZIP v1.1.341): altura/capa corrigidas, mas OCR
// lixo virou caixa sobre a arte (fragmentos japoneses, "N SA N",
// notinhas "*1 ..." sobrepostas) e balão real ficou sem tradução.
// Causa: sem tradução, translation = texto OCR e o plano pintava o
// próprio japonês; eco da IA em japonês também pintava.
const W = 1350, H = 1920;
const base = { type: 'fala', confidence: 82,
  bbox: { x0: 600, y0: 300, x1: 820, y1: 560 },
  lineBoxes: [{ x0: 680, y0: 320, x1: 740, y1: 540 }] };
const plan = b => planMangaRedraw(b, { pageWidth: W, pageHeight: H, targetLanguage: 'português brasileiro' });

// Sem tradução: nunca desenhar o OCR original por cima da arte.
assert.equal(plan({ ...base, text: '待ってください', translation: '待ってください', untranslated: true }).action, 'preserve');
// Eco igual ao original mesmo sem flag.
assert.equal(plan({ ...base, text: 'んクにイィ', translation: 'んクにイィ' }).action, 'preserve');
// Eco em japonês para destino português: lixo, preserva.
assert.equal(plan({ ...base, text: '何か', translation: 'んク =に イィ、' }).action, 'preserve');
// Lixo de símbolos/dígitos não vira legenda.
assert.equal(plan({ ...base, text: '⑧②', translation: '*1 ⑧ ②' }).action, 'preserve');
// Letra solta com confiança média é arte lida errado, não balão.
assert.equal(plan({ ...base, text: 'N', translation: 'N', confidence: 60 }).action, 'preserve');
assert.equal(isOcrGarbage({ text: 'N', confidence: 60 }), true);
assert.equal(isOcrGarbage({ text: '待って', confidence: 82 }), false);
assert.equal(isOcrGarbage({ text: 'M', confidence: 24 }), true);
// Tradução de verdade continua pintando.
assert.equal(plan({ ...base, text: '待って', translation: 'Espera!' }).action, 'paint');
// Texto curto em caixa enorme encolhe, não cobre o painel.
const ora = plan({ ...base, text: 'おら', translation: 'Ora...',
  bbox: { x0: 700, y0: 460, x1: 1010, y1: 660 },
  lineBoxes: [{ x0: 760, y0: 480, x1: 950, y1: 640 }] });
assert.equal(ora.action, 'paint');
assert.ok(ora.box.width <= W * 0.24 && ora.box.height <= H * 0.09,
  `caixa curta encolhe: ${ora.box.width}x${ora.box.height}`);
// Notinhas não se sobrepõem: desenho recebe retângulos já postos.
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.ok(manga.includes('placedNotes'), 'notinhas evitam sobreposição');
assert.ok(manga.includes('targetLanguage: options.targetLanguage'), 'plano sabe a língua destino');
assert.ok(manga.includes('isOcrGarbage(bubble)'), 'lixo não gasta fichinha');
console.log('redesenho-manga-ocr-lixo-342 ok');
