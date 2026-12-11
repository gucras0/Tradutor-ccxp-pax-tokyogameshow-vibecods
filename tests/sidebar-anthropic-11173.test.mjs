// 1.1.173 Anthropic: marcador traduzido/negrito/título imprimia ou
// deixava linha solta na fronteira de página/parte.
// [Início da Barra Lateral], [Caixa de Texto Lateral],
// **[Begin Sidebar]**, [Begin Sidebar: Tip], [Sidebar Begin],
// início sem fim e fim sem início (continuação) viram caixa.
import assert from 'node:assert/strict';
import { parseMarkdownBlocks, normalizeSidebarMarkers, layoutBookPage }
  from '../assets/layout.js';
import { cleanTranslationText } from '../assets/api.js';

const boxesOf = md => parseMarkdownBlocks(md).filter(b => b.type === 'box');
const noMarker = md => {
  const all = JSON.stringify(parseMarkdownBlocks(md)) + cleanTranslationText(md);
  assert.ok(!/Begin Sidebar|End Sidebar|Barra Lateral|Caixa de Texto Lateral|Sidebar Begin|Sidebar End/.test(all),
    'marcador imprimiu: ' + all);
  assert.ok(!all.includes('**[') && !all.includes(']**'), 'negrito lixo: ' + all);
};

// Traduzido, com/sem preposição, caixa de texto lateral.
for (const md of [
  'Antes.\n\n[Início da Barra Lateral]\nTítulo\nCorpo.\n[Fim da Barra Lateral]\n\nDepois.',
  '[Início da Caixa de Texto Lateral]\nCorpo.\n[Fim da Caixa de Texto Lateral]',
  '[Barra Lateral]\nCorpo.\n[Fim da Barra Lateral]',
  '[Início da Caixa Lateral]\nCorpo.\n[Fim da Caixa Lateral]'
]) {
  noMarker(md);
  assert.equal(boxesOf(md).length, 1, md);
  assert.ok(boxesOf(md)[0].text.includes('Corpo.'));
  assert.ok(/^> /m.test(cleanTranslationText(md)), 'clean sem caixa: ' + md);
}

// Negrito em volta do marcador não vira lixo '**' solto.
for (const md of [
  '**[Begin Sidebar]**\nCorpo caixa.\n**[End Sidebar]**\n\nDepois.',
  'Texto. **[Begin Sidebar]** Corpo. **[End Sidebar]** Depois.',
  '**[Início da Barra Lateral]**\nCorpo.\n**[Fim da Barra Lateral]**',
  '### **[Begin Sidebar: Tip]**\nCorpo.\n**[End Sidebar]**'
]) {
  noMarker(md);
  const blocks = parseMarkdownBlocks(md);
  assert.ok(!blocks.some(b => b.text.trim() === '**'), 'bloco ** lixo');
  assert.equal(boxesOf(md).length, 1, md);
}

// Título após ':' fica como 1ª linha da caixa (não some).
{
  const md = '[Begin Sidebar: Tip]\nCorpo dica.\n[End Sidebar]';
  noMarker(md);
  assert.equal(boxesOf(md).length, 1);
  assert.ok(boxesOf(md)[0].text.startsWith('**Tip**'));
  assert.ok(boxesOf(md)[0].text.includes('Corpo dica.'));
  const pt = '[Início da Barra Lateral: Dica]\nCorpo.\n[Fim da Barra Lateral]';
  assert.ok(boxesOf(pt)[0].text.startsWith('**Dica**'));
}

// Verbo depois do substantivo.
for (const md of [
  '[Sidebar Begin]\nCorpo.\n[Sidebar End]',
  '[Sidebar: Begin]\nCorpo.\n[Sidebar: End]\nDepois.'
]) {
  noMarker(md);
  assert.equal(boxesOf(md).length, 1, md);
}

// Fronteira página/parte: início sem fim = caixa até o fim do
// trecho (linhas não ficam soltas como parágrafo).
{
  const md = 'Antes.\n\n[Begin Sidebar]\nTítulo caixa\nLinha um\nLinha dois';
  noMarker(md);
  const blocks = parseMarkdownBlocks(md);
  assert.equal(blocks[0].type, 'paragraph');
  assert.equal(boxesOf(md).length, 1);
  assert.ok(boxesOf(md)[0].text.includes('Linha dois'));
  assert.ok(cleanTranslationText(md).includes('> Linha dois'),
    'clean apagou o órfão antes do layout');
}
// Fim sem início = continuação da caixa da página/parte anterior.
{
  const md = 'Continuação linha um\nlinha dois\n[End Sidebar]\n\nDepois corpo.';
  noMarker(md);
  const blocks = parseMarkdownBlocks(md);
  assert.equal(blocks[0].type, 'box');
  assert.ok(blocks[0].text.includes('linha dois'));
  assert.equal(blocks[1].type, 'paragraph');
}
// Os dois órfãos no mesmo trecho.
{
  const md = 'Cont. caixa.\n[Fim da Barra Lateral]\nCorpo normal.\n' +
    '[Início da Barra Lateral: Nota]\nCaixa nova sem fim';
  noMarker(md);
  assert.deepEqual(parseMarkdownBlocks(md).map(b => b.type),
    ['box', 'paragraph', 'box']);
}

// Duas caixas fechadas seguidas seguem duas; início repetido sem
// fim entre é continuação (uma caixa só).
assert.equal(boxesOf('[Begin Sidebar]\nUm.\n[End Sidebar]\n' +
  '[Begin Sidebar]\nDois.\n[End Sidebar]').length, 2);
assert.equal(boxesOf('[Begin Sidebar]\nUm.\n[Begin Sidebar]\nDois.\n' +
  '[End Sidebar]').length, 1);

// Negativo: colchete comum e negrito comum não viram caixa.
{
  const md = 'Ver [caixa de ferramentas] e [sidebar do site] no texto.\n\n' +
    '**Negrito normal** fica.';
  assert.equal(boxesOf(md).length, 0);
  assert.equal(cleanTranslationText(md), md);
}

// Idempotente: guardado reexportado não ganha '>>' nem reabre.
{
  const once = normalizeSidebarMarkers('[Begin Sidebar: Tip]\nCorpo.\n[End Sidebar]');
  assert.equal(normalizeSidebarMarkers(once), once);
  assert.equal(cleanTranslationText(once), once);
}

// Desenho: linhas da caixa órfã entram no layout como type box
// (o agrupamento de borda em renderPdfDocument usa esse tipo).
{
  const blocks = parseMarkdownBlocks(
    'Antes.\n\n**[Início da Barra Lateral]**\nLinha caixa um\nLinha caixa dois');
  const page = { width: 612, height: 792, columns: 1, blocks,
    images: [], boxes: [], originalItems: [] };
  const layout = layoutBookPage(page, (t, size) => String(t).length * size * 0.5, {});
  const placedBox = layout.placed.filter(l => l.type === 'box' && l.text);
  assert.ok(placedBox.some(l => l.text.includes('Linha caixa um')));
  assert.ok(placedBox.some(l => l.text.includes('Linha caixa dois')));
  assert.ok(!layout.placed.some(l => /Barra Lateral|\*\*/.test(l.text || '')));
}
console.log('sidebar anthropic 1.1.173: variantes, negrito, título e fronteira ok');
