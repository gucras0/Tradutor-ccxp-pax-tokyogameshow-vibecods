import assert from 'node:assert/strict';
import {
  fitMangaPaintBox,
  mangaVisionCacheDecision,
  planMangaRedraw,
  planMangaSfxFootnotes,
} from '../assets/manga.js';

// Campo 00:01 v1.1.352: 52/52 páginas vieram do guardado, mas o
// cache antigo preservou eco:69/caixa-gigante:4 para sempre. Os
// candidatos rejeitados não estão no JSON antigo; página legada com
// motivo recuperável precisa reler uma vez, sem perder o guardado
// se a releitura falhar. Schema novo não relê em loop.
assert.equal(mangaVisionCacheDecision({
  schema: 3, bubbles: [{}], rejected: 3,
  rejectedReasons: { eco: 2, 'caixa-gigante': 1 },
}), 'reler-recuperavel');
assert.equal(mangaVisionCacheDecision({
  schema: 4, bubbles: [{}], rejected: 3,
  rejectedReasons: { eco: 2, 'caixa-gigante': 1 },
}), 'usar');
assert.equal(mangaVisionCacheDecision({
  schema: 3, bubbles: [{}], rejected: 0, rejectedReasons: {},
}), 'usar');
assert.equal(mangaVisionCacheDecision({
  schema: 2, bubbles: [{}], rejected: 1,
  rejectedReasons: { 'confianca-baixa': 1 },
}), 'usar');

// Caixa gigante não pode pintar máscara do tamanho do painel só
// porque a fala é curta ou porque é legenda/manuscrito.
for (const type of ['fala', 'legenda', 'manuscrito']) {
  const plan = planMangaRedraw({
    text: '元の文', translation: 'Desculpe!', type, confidence: 95,
    bbox: { x0: 20, y0: 200, x1: 720, y1: 1100 },
    lineBoxes: [{ x0: 20, y0: 200, x1: 720, y1: 1100 }],
    vision: true,
  }, { pageWidth: 1000, pageHeight: 1400, targetLanguage: 'português brasileiro' });
  assert.equal(plan.action, 'note', `${type} gigante vira nota`);
  assert.equal(plan.maskRects.length, 0, `${type} gigante não apaga arte`);
}

// Ajuste de pintura: candidato e retângulo real do texto ficam
// dentro da página e abaixo do teto de área/altura.
const measure = (text, size) => text.length * size * 0.55;
const fitted = fitMangaPaintBox(
  { x: 650, y: 100, width: 340, height: 700 },
  'Uma fala comprida que precisa caber sem cortar na borda direita',
  1000, 1400, [], measure);
assert.ok(fitted, 'caixa de borda ainda encontra ajuste seguro');
for (const cand of fitted.candidates) {
  assert.ok(cand.box.x >= 2 && cand.box.y >= 2);
  assert.ok(cand.box.x + cand.box.width <= 998);
  assert.ok(cand.box.y + cand.box.height <= 1398);
  assert.ok(cand.box.width * cand.box.height <= 1000 * 1400 * 0.08,
    'candidato pintado não vira painel gigante');
  assert.ok(cand.box.height <= 1400 * 0.34);
  assert.ok(cand.textRect.x >= 2 && cand.textRect.y >= 2);
  assert.ok(cand.textRect.x + cand.textRect.width <= 998);
  assert.ok(cand.textRect.y + cand.textRect.height <= 1398);
}

// Rodapé com muitas onomatopeias: faixa limitada, nenhuma linha
// cortada na largura e asterisco fora da faixa do rodapé.
const notes = Array.from({ length: 18 }, (_, i) => ({
  translation: `som número ${i + 1} com explicação comprida para conferir`,
  bbox: { x0: 80 + (i % 5) * 160, y0: 120 + i * 62,
    x1: 190 + (i % 5) * 160, y1: 170 + i * 62 },
}));
const sfx = planMangaSfxFootnotes(notes, 1000, 1400, measure, []);
assert.ok(sfx.footer.height <= 1400 * 0.22,
  `rodapé limitado: ${sfx.footer.height}`);
assert.ok(sfx.footer.y >= 0);
assert.equal(new Set(sfx.footer.lines.map(l => l.marker).filter(Boolean)).size, 18,
  'todas as traduções continuam no rodapé');
for (const line of sfx.footer.lines) {
  assert.ok(line.x >= 0 && line.x + line.width <= 1000);
  assert.ok(measure(line.text, sfx.footer.size) <= line.width + 1,
    `linha do rodapé não corta: ${line.text}`);
  assert.ok(line.y >= sfx.footer.y &&
    line.y + sfx.footer.lineH <= sfx.footer.y + sfx.footer.height + 1);
}
for (const item of sfx.items) {
  assert.ok(item.markerRect.y + item.markerRect.height <= sfx.footer.y,
    'asterisco não fica escondido atrás do rodapé');
}

console.log('eco cache caixa gigante rodape 353: ok');
