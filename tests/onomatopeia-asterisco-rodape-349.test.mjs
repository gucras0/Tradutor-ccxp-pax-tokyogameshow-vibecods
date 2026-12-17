// Proposta original do Gustavo, reafirmada 16/12 22:40: onomatopeia
// não pinta por cima da arte nem vira notinha solta ao lado. Fica o
// asterisco junto do som desenhado e a tradução no rodapé da página.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planMangaRedraw, planMangaSfxFootnotes } from '../assets/manga.js';

const W = 1350, H = 1920;
const plan = b => planMangaRedraw(b, {
  pageWidth: W, pageHeight: H, targetLanguage: 'português brasileiro' });

// Pequena ou grande, onomatopeia sempre preserva o som desenhado.
for (const bbox of [
  { x0: 500, y0: 300, x1: 760, y1: 520 },
  { x0: 100, y0: 200, x1: 900, y1: 900 },
]) {
  const p = plan({ text: 'ドキドキ', translation: 'tum-tum',
    type: 'onomatopeia', vision: true, confidence: 90, bbox,
    lineBoxes: [bbox] });
  assert.equal(p.action, 'note');
  assert.equal(p.reason, 'onomatopeia-asterisco-rodape');
  assert.deepEqual(p.maskRects, [], 'arte da onomatopeia fica intacta');
}

const measure = (text, size) => text.length * size * 0.55;
const notes = [
  { text: 'ドキドキ', translation: 'tum-tum do coração',
    bbox: { x0: 180, y0: 240, x1: 520, y1: 430 } },
  { text: 'バーン', translation: 'estrondo da porta batendo',
    bbox: { x0: 1030, y0: 760, x1: 1330, y1: 980 } },
  { text: 'シーン', translation: 'silêncio absoluto na sala',
    bbox: { x0: 420, y0: 1280, x1: 760, y1: 1450 } },
];
const foot = planMangaSfxFootnotes(notes, W, H, measure);
assert.deepEqual(foot.items.map(i => i.marker), ['*1', '*2', '*3']);
assert.ok(foot.items.every(i =>
  i.markerRect.x >= 0 && i.markerRect.y >= 0 &&
  i.markerRect.x + i.markerRect.width <= W &&
  i.markerRect.y + i.markerRect.height <= H),
  'asterisco fica dentro da página');
assert.ok(foot.items[0].markerRect.x >= notes[0].bbox.x1,
  'asterisco ao lado do som, sem cobrir o desenho');
assert.ok(foot.items[1].markerRect.x + foot.items[1].markerRect.width <= notes[1].bbox.x0,
  'perto da borda direita, asterisco muda para a esquerda');
assert.equal(foot.footer.y + foot.footer.height, H,
  'rodapé encosta no fim da página, sem mudar a altura');
assert.ok(foot.footer.height <= H * 0.22, 'rodapé não toma a página');
assert.deepEqual(foot.footer.lines.map(l => l.marker),
  ['*1', '*2', '*3'], 'cada asterisco tem sua linha no rodapé');
assert.match(foot.footer.lines[0].text, /tum-tum do coração/);
assert.match(foot.footer.lines[1].text, /estrondo da porta batendo/);
assert.match(foot.footer.lines[2].text, /silêncio absoluto na sala/);
assert.ok(foot.footer.lines.every(l =>
  l.x >= foot.footer.x && l.y >= foot.footer.y &&
  l.y < foot.footer.y + foot.footer.height),
  'traduções ficam dentro da faixa do rodapé');

// Uma só onomatopeia usa asterisco puro, como na proposta original.
const one = planMangaSfxFootnotes([notes[0]], W, H, measure);
assert.equal(one.items[0].marker, '*');
assert.equal(one.footer.lines[0].marker, '*');
assert.match(one.footer.lines[0].text, /^\* tum-tum/);

// Muitas onomatopeias: fonte encolhe/colunas antes de truncar calada.
const many = Array.from({ length: 12 }, (_, i) => ({
  text: 'ドン', translation: `som número ${i + 1} da cena`,
  bbox: { x0: 100 + (i % 3) * 380, y0: 120 + Math.floor(i / 3) * 360,
    x1: 360 + (i % 3) * 380, y1: 300 + Math.floor(i / 3) * 360 },
}));
const manyFoot = planMangaSfxFootnotes(many, W, H, measure);
assert.equal(manyFoot.footer.lines.length, 12,
  'nenhuma onomatopeia some do rodapé');
assert.ok(manyFoot.footer.height <= H * 0.3,
  'rodapé cheio continua faixa, não página nova');
assert.equal(manyFoot.footer.y + manyFoot.footer.height, H);

// O desenho real usa o plano: asterisco junto + faixa no rodapé,
// sem voltar para a notinha ao lado com a tradução inteira.
const manga = readFileSync(new URL('../assets/manga.js', import.meta.url), 'utf8');
assert.match(manga, /drawMangaSfxFootnotes\(ctx, onomatopoeias/);
assert.match(manga, /onomatopeia-asterisco-rodape/);
assert.doesNotMatch(manga,
  /sfx\.forEach\(\(b, i\) => \{ b\.marker[\s\S]{0,160}drawSfxNote/,
  'onomatopeia não volta para notinha ao lado');

console.log('onomatopeia-asterisco-rodape-349 ok');
