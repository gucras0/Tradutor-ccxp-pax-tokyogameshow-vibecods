// Mock neurotradução local 17/12: o olho viu célula de tabela
// sobrepondo a vizinha com preflight verde. Palavra única maior que
// a célula não pode invadir a coluna seguinte; a largura nasce da
// maior palavra medida e o validador nomeia célula estourada.
import assert from 'node:assert/strict';
import { layoutBookPage, diagramacaoOriginalCheck } from '../assets/layout.js';

// Medida parecida com Helvetica: palavra larga de verdade.
const measure = (t, size = 10) => [...String(t)].reduce((n, ch) =>
  n + size * (ch === ' ' ? 0.28 : /[iljtfI.,']/.test(ch) ? 0.32
    : /[mwMW]/.test(ch) ? 0.86 : 0.56), 0);

const page = { width: 595, height: 842, columns: 2, images: [], figures: [],
  blocks: [{ type: 'table', rows: [
    ['Língua', 'Falantes consultados', 'Estado', 'Próxima prova'],
    ['Guarani', 'Aguardando revisão', 'Candidato', 'Leitura por falante'],
    ['Português', 'Revisão local', 'Conferido', 'Campo frio'],
    ['Inglês', 'Texto de origem', 'Original', 'Arquivo'],
  ] }] };
const lay = layoutBookPage(page, measure, { language: 'português brasileiro' });
const tableLines = lay.placed.filter(l => l.type === 'table');
assert.ok(tableLines.length >= 4, 'tabela colocada');
for (const line of tableLines) {
  assert.ok(Array.isArray(line.cellTextWidths),
    'linha de tabela carrega largura medida de cada célula');
  line.cellLines.forEach((cell, c) => {
    assert.ok(!cell.endsWith('-'),
      `célula de tabela não hifeniza palavra comum: ${cell}`);
    assert.ok(line.cellTextWidths[c] <= line.columnWidths[c] - 6 + 1,
      `célula “${cell}” mede ${line.cellTextWidths[c]} e invade ` +
      `coluna de ${line.columnWidths[c]}`);
  });
}
const chk = diagramacaoOriginalCheck(page, lay, 0);
assert.equal(chk.ok, true, chk.divergences.join('; '));

// Validador enxerga célula estourada mesmo se o plano vier torto.
const torto = structuredClone(lay);
const alvo = torto.placed.find(l => l.type === 'table');
alvo.cellTextWidths[0] = alvo.columnWidths[0] + 20;
const chkTorto = diagramacaoOriginalCheck(page, torto, 0);
assert.equal(chkTorto.ok, false);
assert.ok(chkTorto.divergences.some(d => /célula.*tabela|tabela.*célula/i.test(d)),
  chkTorto.divergences.join('; '));

// Linha que desvia da arte respira depois dela: não encosta na borda.
{
  const art = { x: 300, y: 120, width: 220, height: 180 };
  const pageArt = { width: 595, height: 842, columns: 2,
    images: [art], figures: [],
    blocks: [{ type: 'paragraph',
      text: Array.from({ length: 240 }, (_, i) => `palavra${i}`).join(' ') }] };
  const layArt = layoutBookPage(pageArt, measure,
    { language: 'português brasileiro' });
  const below = layArt.placed.filter(l => l.text && l.x >= 300 &&
    l.y >= art.y + art.height);
  assert.ok(below.length, 'texto continua abaixo da arte');
  assert.ok(Math.min(...below.map(l => l.y)) >= art.y + art.height + 4,
    'primeira linha abaixo da arte tem respiro de 4pt');
}

console.log('mock-neuro-diagramacao-tabela-354 ok');
