// ZIP72 (piloto p.35, v1.1.365): 7/7 traduzidos, 5 pintados,
// auditoria honesta incompleta — mas o português encostava/vazava
// da forma real: primeira linha colada no topo do oval, fala do
// balão estrelado saindo pela esquerda sobre a arte, "Uau...!!"
// encostado na borda direita e nota da placa como barra larga
// sobre a arte. Causa: quebra de linha retangular (largura igual
// em toda linha) ignorando a forma do balão; mangaOvalLineWidths
// existia sem uso no caminho de desenho.
import assert from 'node:assert/strict';
import {
  fitMangaPaintBox, layoutMangaShapeText, mangaOvalLineWidths,
  planMangaNoteLayout, planMangaRedraw,
} from '../assets/manga.js';

const measure = (text, size) => text.length * size * 0.52;

// 1) Layout ciente da forma: linhas das pontas mais estreitas que
// as do meio, nenhuma linha passa da largura útil da sua altura.
{
  const box = { x: 700, y: 20, width: 210, height: 270 };
  const layout = layoutMangaShapeText(
    'Mas o aluguel grátis só vale se você conseguir exorcizar o espírito.',
    box, measure, { pad: 12, maxFont: 26 });
  assert.ok(layout.fits, 'texto cabe no oval');
  // ZIP73: a régua mede na altura real de cada linha do bloco
  // centrado (lineH), não como se o bloco ocupasse o balão todo.
  const widths = mangaOvalLineWidths(box.width - 24, box.height - 24,
    layout.lines.length, layout.lineH);
  layout.lines.forEach((line, i) => {
    assert.ok(measure(line, layout.size) <= widths[i] + 1,
      `linha ${i} "${line}" dentro da forma (${Math.round(measure(line, layout.size))} <= ${Math.round(widths[i])})`);
  });
  assert.ok(layout.lines.length >= 4, 'quebra acompanha o oval');
  // Texto não cola no topo: primeira linha com respiro da borda.
  assert.ok(layout.startY - layout.lineH / 2 >= box.y + 8,
    'respiro no topo do balão');
}

// 2) fitMangaPaintBox com shape: texto do balão estrelado fica
// dentro da caixa com margem lateral, sem vazar pela esquerda.
{
  const box = { x: 315, y: 140, width: 126, height: 96 };
  const fitted = fitMangaPaintBox(box, 'Vou dar o meu melhor!!',
    959, 1400, [], measure, { shape: true });
  assert.ok(fitted, 'fala cabe');
  assert.ok(fitted.textRect.x >= box.x + 4,
    `texto não vaza à esquerda (${Math.round(fitted.textRect.x)} >= ${box.x + 4})`);
  assert.ok(fitted.textRect.x + fitted.textRect.width <=
    box.x + box.width - 4, 'texto não encosta na direita');
  const widths = mangaOvalLineWidths(
    fitted.box.width - 20, fitted.box.height - 20,
    fitted.layout.lines.length, fitted.layout.lineH);
  fitted.layout.lines.forEach((line, i) => {
    assert.ok(measure(line, fitted.layout.size) <= widths[i] + 14,
      `linha ${i} dentro da forma do balão`);
  });
}

// 3) Fala curta não encosta na borda ("Uau...!!").
{
  const box = { x: 792, y: 1092, width: 108, height: 144 };
  const fitted = fitMangaPaintBox(box, 'Uau...!!', 959, 1400, [],
    measure, { shape: true, strictInside: true, anchor: box });
  assert.ok(fitted, 'Uau cabe');
  assert.ok(fitted.textRect.x >= box.x + 8 &&
    fitted.textRect.x + fitted.textRect.width <= box.x + box.width - 8,
    'margem lateral dos dois lados');
}

// 4) Nota da placa: barra estreita em 2 linhas, não faixa larga
// cobrindo a arte.
{
  const note = planMangaNoteLayout(
    'Banho ao ar livre com vista panorâmica', 959, measure);
  assert.ok(note.width <= 959 * 0.46,
    `nota estreita (${note.width}px), não barra de página`);
  assert.ok(note.lines.length >= 2, 'nota quebra em linhas');
}

// 5) Máscara cobre resíduo abaixo da coluna do letreiro (pontos
// do japonês que sobraram sob a fala de baixo no ZIP72).
{
  const plan = planMangaRedraw({
    type: 'fala', text: '川でもない…滝でもない…',
    translation: 'Não é um rio... Nem uma cachoeira...',
    bbox: { x0: 330, y0: 1140, x1: 365, y1: 1240 },
    lineBoxes: [{ x0: 330, y0: 1140, x1: 365, y1: 1240 }],
    confidence: 95, vision: true,
  }, { pageWidth: 959, pageHeight: 1400 });
  assert.equal(plan.action, 'paint');
  const cover = plan.maskRects.some(r =>
    r.x <= 316 && r.y <= 1248 &&
    r.x + r.width >= 355 && r.y + r.height >= 1262);
  assert.ok(cover,
    `máscara alcança o resíduo sob a coluna: ${JSON.stringify(plan.maskRects)}`);
}

console.log('ok zip72-forma-texto-nota-366');
