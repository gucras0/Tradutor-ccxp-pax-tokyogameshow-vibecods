// Gustavo: markdown com as mesmas marcas do LaTeX (id/tipo/bbox,
// onomatopeia legenda numerada igual ao .tex), nada some.
import assert from 'node:assert/strict';
import { gerarMarkdownMarcas, gerarLatexManga }
  from '../assets/latex-export.js';
const paginas = [{ numero: 9, regioes: [
  { id: 6, type: 'fala', text: 'わーきれい', translation: 'Uau, limpo!',
    bbox: { x0: .78, y0: .41, x1: .84, y1: .49 } },
  { id: 7, type: 'onomatopeia', text: 'ゴシゴシ', translation: 'Esfrega',
    romaji: 'goshi', bbox: { x0: .1, y0: .2, x1: .2, y1: .3 } },
  { id: 8, type: 'onomatopeia', text: 'バキッ', translation: 'Crack',
    bbox: { x0: .3, y0: .2, x1: .4, y1: .3 } },
]}];
const md = gerarMarkdownMarcas(paginas);
assert.match(md, /## Página 9/);
assert.match(md, /\[#6 fala 0\.7800,0\.4100,0\.8400,0\.4900\] わーきれい -> Uau, limpo!/);
assert.match(md, /\[\*1 onomatopeia/);
assert.match(md, /Legenda onomatopeia: \*1 Esfrega · \*2 Crack/);
const tex = gerarLatexManga(paginas);
assert.match(tex, /\*1/); assert.match(tex, /\*2/);
console.log('markdown-marcas-latex-1341 ok');
